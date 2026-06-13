# Current Project State

**Last updated:** 2026-06-01  
**Active sprint:** Sprint 8 — AI Flow and Planning  
**Phase:** Feature development

## What this project is
A cross-platform desktop app (Tauri 2 + React + TypeScript) that wraps the existing personal planner markdown vault in a user-friendly GUI. Non-technical users can install it and use it without touching markdown or a terminal.

## What was completed in Sprint 2
- Vault import pipeline: Rust walks vault folders, parses frontmatter (serde_yaml), stores in atomic JSON index
- Templates, Knowledge, Projects, Archive pages connected to real vault data
- Vault writer (write_vault_file Tauri command with path safety check)
- Settings page: editable vault path input + import button with progress feedback
- Storage: JSON file with atomic write (temp → rename) for crash safety
- Running successfully in WSL2 with WEBKIT_DISABLE_COMPOSITING_MODE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1

## Stack
- Desktop: Tauri 2 (Rust backend, WebView frontend)
- UI: React 18 + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui
- Storage: Atomic JSON file (vault_index.json in app local data dir) + markdown vault (source of truth)
- AI: Claude (primary) / OpenAI / Gemini — user-supplied API key
- Journal: Daily markdown entries → weekly AI insight compression → persistent memory

## Dev environment
- Build: WSL2 (Ubuntu) — Windows WDAC policy blocks Rust build scripts on bare Windows
- Run command: `cd ~/planner/app && WEBKIT_DISABLE_COMPOSITING_MODE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 pnpm tauri dev`
- Vault path in WSL: `/mnt/c/Users/sensa/Downloads/Projects/Planner Template Mobile App`

## Vault location
`c:\Users\sensa\Downloads\Projects\Planner Template Mobile App\` (this folder)
App code lives in the `app/` subfolder.

## What was completed in Sprint 3
- `useJournalEntry` hook: reads from vault index, writes to `01 - Daily/YYYY-MM-DD.md`
- Journal page: save/load with mood, energy, private; date navigation; history panel; heatmap
- Daily page: renders today's journal entry as markdown with mood/energy badges
- Auto re-index after save so history updates immediately
- SessionStorage draft preserves unsaved text across tab switches
- Fixed stale-state race condition with `forDate` tag on ready state

## What was completed in Sprint 4
- `useDashboardStats` hook: journal streak, recent entries, active project count
- DashboardPage: real stats bar + recent journal entries (replaced demo tasks)
- `useCreateNote` hook + `NewNoteModal`: create notes/projects directly from Knowledge/Projects pages
- WeeklyReviewPage: 7-day journal summary, mood/energy stats, active projects, week navigation
- AI journal memory: `compressJournalWeek` calls Anthropic/OpenAI/Gemini, saves to `99 - System/ai-memory/`
- API key stored in AppSettings (zustand persist); SettingsPage save button wired; AiChatPage `hasKey` uses real value

## What was completed in Sprint 4
- `useDashboardStats`: journal streak, recent entries, active project count
- DashboardPage: real stats bar, recent journal entries, Today's Tasks card (interactive checkboxes)
- `useCreateNote` + `NewNoteModal`: create notes/projects from Knowledge/Projects pages
- `useEditNote`: edit note body in-app (Knowledge + Projects viewer panels)
- `useDailyTasks`: markdown checkbox tasks in daily notes — add, toggle, remove, progress bar
- DailyPage: full task management section above journal entry
- WeeklyReviewPage: 7-day grid, mood/energy stats, scrollable AI compression
- AI Chat: planning mentor mode, auto vault context injection, quick actions, save-to-vault
- AI Lab: developer test interface at `/ai-lab` — compose, inspect context, rate results, export
- AI: Gemini `gemini-2.5-flash`, honest system prompt, no hallucination

## Post-Sprint 4 — Decoupling refactor (completed 2026-05-24)
- Bug fix: journal save-and-reload now re-reads from disk (read-after-write), clearing draft before save so React state matches the vault
- Bug fix: API keys now persist — `apiKeys` field added to `AppSettings` store; `ProviderCard` wired to save; `AiChatPage.hasKey` reads real value
- Refactored frontend into four strict layers (pure utils → services → hooks → components):
  - `shared/lib/dates.ts` — all date math in one place (was duplicated in 7 files)
  - `shared/lib/frontmatter.ts` — generic YAML-like parser/composer
  - `shared/lib/journalEntry.ts` — JournalEntry domain type + markdown ↔ entry converters
  - `shared/services/vaultService.ts` — only file that calls `invoke()` for vault ops
  - `shared/services/draftStorage.ts` — generic sessionStorage read/write/clear
  - `shared/vault/useJournalDraft.ts` — draft lifecycle hook
  - Journal split: DateNavigator, JournalEditor, MoodEnergyControls, JournalHeatmap, JournalHistory
  - Settings split: AIProviderCard, AIProviderSection, VaultImportSection, AppearanceSection, JournalMemorySection
  - JournalPage: 459 → 93 lines; SettingsPage: 430 → 21 lines; useJournalEntry: 137 → 57 lines
  - Deleted: `shared/vault/writer.ts`, `shared/vault/importer.ts` (folded into vaultService)

## Sprint 4 bugfix tail (2026-05-25)
- Stale-view after save in Project / Knowledge viewers — fixed (track path, re-derive row)
- Settings page crash on `apiKeys` missing — fixed (zustand `merge` function)
- ErrorBoundary state leaked across route changes — fixed (`key={location.pathname}`)
- Delete project / delete note — added (`delete_vault_file` Tauri command + `useDeleteNote`)
- Weekly Review is still a placeholder ("Sprint 6") — migrated to Sprint 5
- All AI debugging/work — migrated to Sprint 5 (kept together since Weekly Review depends on AI compression)

## Sprint 5 — AI + Weekly Review (planned)
See `tasks/sprints/sprint-05-ai-and-weekly-review.md`. Goal: stabilise AI across all three providers, ship AI Chat persistence, then build the real Weekly Review page on top of the working compression pipeline.

## Sprint 6 — AI Tool Use + Core Features (complete 2026-05-28)

- AI tool use: `add_task` Tauri command + Anthropic multi-turn tool call flow
- `toolSchemas.ts` — Anthropic tool definitions
- `useAiTools.ts` — executor hook (single responsibility)
- `useSendMessage` — detects `tool_use` blocks, executes, sends `tool_result` back
- Action chip in `ChatMessageItem` — user sees every AI write
- Guard: `add_task` validates path stays inside `01 - Daily/`
- `rename_vault_file` Tauri command (used by Inbox move actions)
- Onboarding wizard (4 steps: welcome → vault → API key → done) with route guard
- Inbox page — raw notes list, new capture modal, move-to-folder menu
- Workouts page — connected to `06 - Workouts/` vault folder (real data)
- Nutrition page — connected to `07 - Nutrition/` vault folder (real data)
- New vault folders: `06 - Workouts/`, `07 - Nutrition/`

## Later sprints

- Sprint 7: Claude CLI subscription path (spawn `claude` subprocess)
- Sprint 8: AI flow — on-demand context read tool, consent-gated capture, Goals file, two-phase Weekly Review → Plan Ahead (from the 2026-06-01 flow-design brainstorm)
- Sprint 9: UI consolidation (pushed from Sprint 8) — collapse nav, VaultBrowser, Today page
- Sprint 10: Hermes AI agent (pushed from Sprint 9) — research required first
