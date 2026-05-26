# Sprint 6 — Claude CLI Subscription Integration

**Status:** Planned  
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

Sprint 5 (AI stack + Weekly Review) stabilises the existing API-key providers. This sprint adds the CLI subscription layer on top. Sprint 6 can run after Sprint 5, or in parallel if the AI Chat wiring from Sprint 5 is complete.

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

## Open questions

- Should `auto` mode try subscription first every call, or remember the outcome for the session and skip to API key after the first failure?
- Should the "via subscription / via API key" badge be visible by default, or hidden behind a developer toggle?
