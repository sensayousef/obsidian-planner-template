# Sprint 7 — Claude CLI Subscription Integration

**Status:** In progress — testing phase 2026-06-08  
**Goal:** Integrate the `claude` CLI subprocess as a first-class AI invocation path, using the user's existing Claude Pro/Max subscription instead of an API key. API key remains as a user-consented fallback.

---

## Why this sprint exists

The POC (`app/experiments/claude-cli-poc/`) validated on 2026-05-25 that:
- `claude -p` runs headless and authenticates via subscription OAuth — no API key needed
- `--output-format stream-json` produces incremental NDJSON chunks suitable for streaming UI
- Vault files can be injected via `@path` references in the prompt
- Missing `@path` files return exit 0 silently — must detect errors from response content, not exit code
- The CLI uses its own event schema (`system`, `assistant`, `rate_limit_event`, `result`) — **not** Anthropic API streaming format

**User requirement:** When subscription auth fails and the fallback to API key would activate, **the user must be asked for consent first**. Never silently switch billing modes.

---

## Ordering note

Sprint 5 (AI stack + Weekly Review) stabilises the existing API-key providers. Sprint 6 ships AI tool use and core app features. This sprint adds the CLI subscription layer on top and runs after Sprint 6.

---

## Scope

### Phase 1 — Rust backend

| # | Task | Notes |
|---|------|-------|
| 1 | Add `which` and `tokio` (full) crates to `app/src-tauri/Cargo.toml` | `tauri` already pulls in `tokio`; confirm features include `process` |
| 2 | Add `find_claude()` helper to `lib.rs` — resolves `claude` binary once at startup, caches path in `Mutex<Option<PathBuf>>` | `which::which("claude")` — fail with a clear message if missing |
| 3 | Add `claude_invoke` Tauri command — takes `prompt: String`, `vault_file: Option<String>`, returns `String` (full response) | One-shot mode first: `claude -p prompt [--vault file]`, scrub `ANTHROPIC_API_KEY` + `ANTHROPIC_AUTH_TOKEN`, capture stdout |
| 4 | Add `claude_stream` Tauri command — same args, returns via `tauri::ipc::Channel<String>` | Spawn with `--output-format stream-json`, pipe stdout line-by-line into the channel |
| 5 | Detect auth failure: parse stderr for "not logged in" / "Please run claude" — return structured error `{ kind: "auth_required" \| "binary_missing" \| "credit_exhausted" \| "unknown", message: String }` | Drives the user-consent dialog on the frontend |

### Phase 2 — Frontend: AI mode setting

| # | Task | Notes |
|---|------|-------|
| 6 | Add `aiMode: 'subscription' \| 'api_key' \| 'auto'` to `AppSettings` in `shared/lib/store.ts` | Default: `'subscription'`. Update the `merge` function with safe default |
| 7 | Add `SubscriptionModeSection` component to Settings — shows current mode toggle + subscription status indicator | Status: "Connected" / "Not logged in — run `claude` in a terminal to log in" |
| 8 | Wire `SubscriptionModeSection` into `features/settings/AIProviderSection.tsx` above the API key cards | Only show API key cards when mode is `'api_key'` or `'auto'` |

### Phase 3 — Frontend: Claude CLI service

| # | Task | Notes |
|---|------|-------|
| 9 | Create `shared/services/claudeCliService.ts` — wraps `invoke('claude_invoke')` and `invoke('claude_stream')` | Follows vaultService pattern: only file that calls `invoke()` for CLI ops |
| 10 | Create `shared/ai/claudeCliStream.ts` — parses stream-json NDJSON events, extracts text from `assistant` events | Event types from POC: `system`, `assistant`, `rate_limit_event`, `result`. Text lives in `event.message.content[].text` |
| 11 | Create `shared/ai/aiRouter.ts` — given `aiMode` and available credentials, picks the invocation path and handles fallback with user consent | Pure function: `(mode, hasClaudeCli, hasApiKey) => 'cli' \| 'api_key' \| 'ask_user'` |

### Phase 4 — User consent dialog

| # | Task | Notes |
|---|------|-------|
| 12 | Create `shared/ui/FallbackConsentDialog.tsx` — shown when subscription path fails and an API key is available | Shows reason for failure (e.g. "Claude CLI not found", "Not logged in", "Subscription credit exhausted"). Two buttons: "Use API key this time" / "Cancel". Never auto-proceeds |
| 13 | Wire consent dialog into `aiRouter.ts` — when `ask_user` is returned, show dialog and await decision | If user cancels: AI call fails with user-visible message. If user accepts: proceed with API key, record decision for session (not permanently) |

### Phase 5 — Wire into AI Chat

| # | Task | Notes |
|---|------|-------|
| 14 | Update `AiChatPage.tsx` to use `aiRouter.ts` for all AI calls | When mode is `subscription` or `auto`, route through `claudeCliService`. When mode is `api_key`, use existing provider SDK path |
| 15 | Show streaming text incrementally in the chat UI as NDJSON chunks arrive via Channel | Parse each line with `claudeCliStream.ts`, append text delta to the message bubble |
| 16 | Show a "via subscription" / "via API key" badge on each assistant message | Small chip in the message footer — users know which billing mode was used |

### Phase 6 — Weekly Review compression via CLI

| # | Task | Notes |
|---|------|-------|
| 17 | Update `compressJournalWeek` to support CLI path | When mode is `subscription` or `auto`: build the prompt with the 7 daily file paths injected as `@path` references, call `claudeCliService.invoke()`. Existing API key path unchanged |
| 18 | Same consent dialog flow for Weekly Review compression if fallback is needed | Reuse `FallbackConsentDialog` — same component, same user experience |

### Phase 7 — Tool action chip for all providers

Gemini currently emits a visible action chip after every tool call (e.g. `task_alt  Added "gemini test" to 2026-05-31`). This chip does not appear when using the CLI subscription path or the Anthropic/OpenAI API key paths. All providers must emit it consistently.

- ~~**Task 19:** Emit `ToolAction` entries from the CLI tool executor (`useCliSend`) the same way the Gemini executor does.~~ **Done** — `resolveCliActions` in `useCliSend` parses `<vault_actions>` blocks, executes each via `executeToolCall`, collects `result.action`, and passes the array to `onStreamFinalize`. `CLI_TOOL_INSTRUCTIONS` in `promptBuilders.ts` ensures Claude emits the block on every vault write.
- ~~**Task 20:** Verify the chip renders for the Anthropic API key path as well.~~ **Done** — `runToolConversation` collects `r.action` from every tool execution into `allToolActions`, which flows through `runApiKeyRequest` → `useSendMessage` → `appendAssistantMessage` → `ChatMessageItem`. All three providers (Gemini, Anthropic, OpenAI) emit chips via the same `toolActions` field on the message.

### Phase 8 — Weekly Review enhancements (incomplete — revisit)

Current behaviour: compresses the current week's journal entries on demand.

| # | Task | Status | Notes |
|---|------|--------|-------|
| 21 | ~~Re-compress older weeks~~ | **Done** | `WeekNavigator` + `compress()` already fully wired. |
| 22 | Forward-looking recommendations — "What to do next week" | **Done** | System prompt outputs `## Summary` / `## Next Week`. `splitCompressionOutput` splits correctly. `useWeeklyCompression` stores both. `WeeklyReviewPage` renders both panels. Verified by code trace 2026-06-01. |

**Deferred from Phase 8** (too much scope):

- Task injection from review — AI writes recommended tasks directly into next week's daily files
- Habit analysis — cross-week pattern tracking and habit feedback section

---

### Phase 9 — Knowledge Areas (planning only — do not implement yet)

**Goal:** Build a persistent, structured user profile that the AI enriches automatically over time. The AI should know who the user is — their gym routine, diet, university schedule, purchases, ongoing plans — and use that context in every chat and review without the user having to re-explain it.

#### What the knowledge areas are

A set of named profile documents stored in `99 - System/knowledge/`:

| Area | File | What it tracks |
|------|------|----------------|
| Fitness | `fitness.md` | Gym schedule, current programme, PRs, injuries, weekly workout frequency |
| Nutrition | `nutrition.md` | Diet approach, meals tracked, calories/macros if mentioned, supplements |
| University | `university.md` | Courses, deadlines, exam dates, ongoing assignments, semester timeline |
| Purchases & finances | `purchases.md` | Notable purchases mentioned, budget patterns, spending flags |
| General profile | `profile.md` | Name, preferences, recurring life context that doesn't fit elsewhere |

Each file uses a consistent structure: YAML frontmatter with `last_updated`, then free-form markdown sections that the AI appends to or rewrites.

#### Extraction triggers

Two sources feed these files:

1. **Weekly review compression** — after `compressJournalWeek` runs, a second AI pass reads the week's entries and updates each knowledge area file with new facts. Only facts explicitly stated in the entries are written — no inference or invention.
2. **Chat extraction** — after a conversation that mentions plannable facts (schedule, purchases, diet changes, goals), a lightweight AI call extracts structured facts and appends them to the relevant area file. User must approve before write (an action chip + confirm button in the chat UI).

#### How the AI uses this context

- `buildVaultContext` gains a new `knowledge` chip. When selected, it injects the contents of all `99 - System/knowledge/` files into the system prompt.
- The weekly compression prompt gains a `[KNOWLEDGE]` section so the AI has prior context when summarising.
- Chat system prompt includes a `[KNOWN ABOUT YOU]` block when the knowledge chip is active.

#### Implementation phases (for the sprint that picks this up)

| Step | What |
|------|------|
| 1 | Create `99 - System/knowledge/` vault folder structure and empty seed files |
| 2 | Add `read_knowledge_areas` and `update_knowledge_area` Tauri commands |
| 3 | Add `KnowledgeAreas` context builder + chip to `buildVaultContext` |
| 4 | Add weekly review → knowledge extraction pass in `compressJournalWeek` |
| 5 | Add chat extraction with user-consent action chip |
| 6 | Add a `KnowledgePage` viewer/editor so the user can see and manually correct each area |

#### Open questions (resolve before implementing)

- Should chat extraction be automatic (after every message) or triggered manually?
- Should the user be able to disable extraction for specific areas (e.g. keep finances private)?
- How do we handle conflicting facts — does the new fact replace the old, or is it appended for the AI to reconcile?

---

## Out of scope

- Multi-turn session management (`--continue` / `--resume`) — later sprint
- Bundling `claude` binary as a sidecar (too heavy; user must install separately)
- `claude setup-token` flow in-app (user sets up via terminal, app detects)
- Secure OS keychain for API keys (later sprint, originally listed for Sprint 6)
- Function calling / AI tool use (later sprint)

---

## File map

| File | Change |
|------|--------|
| `app/src-tauri/Cargo.toml` | Add `which = "6"` |
| `app/src-tauri/src/lib.rs` | Add `find_claude`, `claude_invoke`, `claude_stream` commands |
| `app/src/shared/lib/store.ts` | Add `aiMode` to `AppSettings` + merge default |
| `app/src/shared/services/claudeCliService.ts` | **new** — wraps CLI Tauri commands |
| `app/src/shared/ai/claudeCliStream.ts` | **new** — NDJSON event parser |
| `app/src/shared/ai/aiRouter.ts` | **new** — routes between CLI and API key paths |
| `app/src/shared/ui/FallbackConsentDialog.tsx` | **new** — user consent for fallback billing |
| `app/src/features/settings/SubscriptionModeSection.tsx` | **new** — mode toggle + connection status |
| `app/src/features/settings/AIProviderSection.tsx` | Update — show/hide API key cards by mode |
| `app/src/features/ai-chat/AiChatPage.tsx` | Update — use `aiRouter`, stream via Channel, show billing badge |
| `app/src/shared/ai/compressJournalWeek.ts` | Update — add CLI path for compression |
| `docs/architecture.md` | Document AI auth modes, CLI integration pattern |

---

## Error states and user-facing messages

| Situation | Message shown |
|-----------|--------------|
| `claude` not on PATH | "Claude CLI not found. Install it: `npm i -g @anthropic-ai/claude-code`, then restart the app." |
| Not logged in | "Not logged in to Claude. Open a terminal and run `claude` to complete login." |
| Subscription credit exhausted | "Your Claude subscription's Agent credit is exhausted for this month. Use your API key instead?" → consent dialog |
| API key fallback declined | "AI unavailable for this request. Add an API key in Settings to use it as backup." |
| Missing `@path` file (silent exit 0) | Detect from empty/off-topic response — show "Could not read vault file. Try re-importing your vault." |

---

## Bug fixes log

| Date       | Bug                                                                                          | Fix                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 2026-05-30 | `(no response)` returned silently when CLI produced no text                                  | Changed `useCliSend.ts` to throw a `ClaudeCliError` — error now surfaces in the UI            |
| 2026-05-30 | Sidebar showed "Gemini" in subscription mode                                                 | Passed `isSubscriptionMode` into `ChatSidebar` and overrode provider label display            |
| 2026-05-30 | CLI prompt passed as cmd.exe argument — hit 8191-char Windows limit + special-char mangling  | Switched to stdin pipe: `claude -p` reads prompt from stdin, no positional arg                |
| 2026-05-30 | `@file` temp-file approach caused Claude to try a file-read tool call, asking for permission | Removed — replaced with stdin pipe (see above)                                                 |
| 2026-06-08 | Debug CLI output box appears on error and never dismisses — stays on screen permanently      | Fixed — `debugOutput` state and debug UI removed entirely from `AiChatPage`                    |

---

## Open tasks

- [x] **Verify stdin pipe works with Claude CLI `-p` flag on this machine** — confirmed 2026-06-08: `EXIT:0`, `STDOUT_BYTES:17670`. Debug CLI button removed from production UI.
- [x] **Vault file `@path` injection** — resolved: `read_vault_content` reads the file from disk; `build_prompt_with_vault` embeds the content inline. No `@` references used — CLI file-read permissions stay out of the loop entirely.
- [x] **Streaming incremental text** — implemented 2026-06-08: `streamCliResponse` now accepts `onChunk` and calls it with the running accumulated text on every `assistant` event delta. `useChatMessages` adds `startStreamingMessage` / `updateStreamingContent` / `finalizeStreamingMessage` / `removeMessage`. `useCliSend` creates a streaming message bubble before the first token, updates it live, and finalizes (or aborts) on completion/error. `ChatMessageItem` shows animated dots before the first token and a blinking cursor while text is arriving.

---

## Design decisions (resolved 2026-06-01)

- **`auto` mode retry** — Implemented: after the user accepts a fallback, `cliFailedInSession` ref is set in `useCliSend` and CLI is skipped for the rest of the session. The consent dialog is not shown again.
- **Billing badge visibility** — Visible by default. Badge already renders whenever `billingMode` is set on a message, which is all code paths. No developer toggle needed — users should know which billing mode was used.
