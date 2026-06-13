# Architecture

> Immutable reference. Describes what was chosen and why.
> Update only when the stack fundamentally changes — add, don't rewrite.

## Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Desktop shell | Tauri 2 (Rust) | ~10MB installer, low RAM, OS keychain access, sign builds for Win/Mac/Linux |
| UI framework | React 18 + TypeScript + Vite | Fast dev loop, huge ecosystem |
| Styling | Tailwind CSS v4 + shadcn/ui | Polished accessible components; easy to restyle from Stitch designs |
| Routing | React Router v6 | Page-based nav, lazy loading |
| Client state | Zustand | Lightweight, zero boilerplate |
| Server/DB state | TanStack Query v5 | Cache + sync SQLite reads, invalidate on mutation |
| Local database | SQLite via `tauri-plugin-sql` | Single-file, embedded, zero user setup |
| Vault I/O | Tauri FS + Dialog plugins | Read/write user-chosen vault folder; folder picker dialog |
| Markdown render | `react-markdown` + `remark-gfm` | Render notes in-app |
| Markdown edit | CodeMirror 6 | Rich editing in Journal and Knowledge pages |
| AI — Claude | `@anthropic-ai/sdk` | Primary provider; tool-use + prompt caching |
| AI — OpenAI | `openai` | Secondary provider |
| AI — Gemini | `@google/generative-ai` | Tertiary provider |
| Secrets | `tauri-plugin-stronghold` (or OS keychain) | API keys never on disk in plaintext |
| Forms | React Hook Form + Zod | Validated onboarding, settings, trackers |
| Charts | Recharts | Macro/workout/mood trend visualisations |
| Testing | Vitest (unit) + Playwright (E2E) | Standard |

## Folder Structure

```
app/
├── src-tauri/                    # Rust — Tauri backend
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs
│   │   └── commands/             # Custom Tauri commands (vault FS, secrets, etc.)
│   └── tauri.conf.json
└── src/                          # React frontend
    ├── features/
    │   ├── onboarding/           # Guided setup wizard (replaces "run setup")
    │   ├── dashboard/            # Home: today at a glance
    │   ├── daily/                # Daily planner + hour blocks
    │   ├── calendar/             # Month/week navigation
    │   ├── journal/              # Daily journaling + AI memory layer
    │   ├── projects/             # 02 - Projects equivalent
    │   ├── areas/                # 03 - Areas (Health, Nutrition, Learning, Personal)
    │   ├── workouts/             # Health > workouts sub-feature
    │   ├── nutrition/            # Health > macros/meals sub-feature
    │   ├── courses/              # Learning > courses/assignments sub-feature
    │   ├── knowledge/            # 04 - Knowledge notes browser
    │   ├── inbox/                # 00 - Raw inbox (process raw)
    │   ├── weekly-review/        # Weekly reflection wizard
    │   ├── ai-chat/              # Persistent AI conversation + tool use
    │   ├── templates/            # 90 - Templates browser/editor
    │   ├── archive/              # 05 - Archive browser
    │   └── settings/             # API keys, vault path, theme, preferences
    ├── shared/
    │   ├── db/                   # SQLite schema migrations + query helpers
    │   ├── vault/                # React hooks only — state + lifecycle (no parsing, no invoke)
    │   │   ├── useJournalEntry.ts    # Load/save journal entry for a given date
    │   │   ├── useJournalDraft.ts    # sessionStorage draft helpers keyed by date
    │   │   └── useVaultFiles.ts      # List vault files by type from SQLite index
    │   ├── services/             # Side-effects — the only layer that calls invoke() or sessionStorage
    │   │   ├── vaultService.ts       # Wraps read_vault_file, write_vault_file, import_vault; journalFilePath()
    │   │   └── draftStorage.ts       # Generic sessionStorage read/write/clear
    │   ├── ai/
    │   │   ├── providers/        # Claude, OpenAI, Gemini implementations
    │   │   ├── client.ts         # Provider-agnostic interface
    │   │   ├── tools.ts          # All AI tool definitions
    │   │   └── prompts.ts        # System prompt builder (includes journal context)
    │   ├── ui/                   # Shared shadcn components, layout shell, sidebar
    │   └── lib/                  # Pure functions — no I/O, no React, no Tauri
    │       ├── dates.ts              # toISODate, fromISODate, formatLongLabel, formatShortLabel, addDays, isToday
    │       ├── frontmatter.ts        # parseFrontmatter, composeFrontmatter (generic YAML-like)
    │       ├── journalEntry.ts       # JournalEntry type, markdownToJournalEntry, journalEntryToMarkdown
    │       ├── store.ts              # Zustand app store (settings, activeProvider, apiKeys)
    │       └── utils.ts              # cn() Tailwind class merger
    └── App.tsx

00 - Raw/       ← vault inbox (existing)
01 - Daily/     ← vault daily notes including journal entries (existing)
02 - Projects/  ← vault projects (existing)
03 - Areas/     ← vault areas (existing)
04 - Knowledge/ ← vault knowledge (existing)
05 - Archive/   ← vault archive (existing)
90 - Templates/ ← vault templates (existing)
99 - System/    ← vault system config (existing)
```

## Key Patterns

- **State management:** Zustand for UI state; TanStack Query for SQLite-backed data
- **Data fetching:** Tauri commands (`invoke`) wrapped in TanStack Query hooks
- **Error handling:** Tauri commands return `Result<T, String>`; frontend handles via `isError` / `error` from TanStack Query
- **Validation:** Zod schemas at form boundaries; Tauri commands validate inputs in Rust
- **Auth:** No backend auth. API keys stored in OS keychain via Tauri stronghold plugin. User identity is the vault folder path.
- **AI tool use:** All three providers normalized to the same `AIClient.chat(messages, tools)` interface; tool results are handled identically regardless of provider.

## Frontend Layer Rule (Single Responsibility)

The React frontend enforces a strict four-layer dependency direction. A layer may only import from layers strictly below it:

```
Components  (features/*/*.tsx)      ← presentation only; never call invoke()
    ↓
Hooks       (shared/vault/use*.ts)  ← React state + lifecycle; never parse YAML
    ↓
Services    (shared/services/*.ts)  ← only layer that calls invoke() or sessionStorage
    ↓
Pure utils  (shared/lib/*.ts)       ← no I/O, no React, no Tauri; fully testable in isolation
```

This means:
- To fix a date formatting bug → edit `shared/lib/dates.ts` only
- To fix a vault read/write bug → edit `shared/services/vaultService.ts` only
- To fix a stale-state bug → edit the relevant hook only
- To fix a UI bug → edit the component only

## External Services

| Service | Purpose | Notes |
|---------|---------|-------|
| Anthropic API | Claude (primary AI) | User provides key; prompt caching enabled |
| OpenAI API | GPT-4o (secondary AI) | User provides key |
| Google AI Studio | Gemini (tertiary AI) | User provides key; free-tier key via AI Studio link |
