# Sprint 4 — Dashboard, Note Creation, Weekly Review, AI Memory

**Status:** Complete (closed 2026-05-26)
**Started:** 2026-05-07  
**Closed:** 2026-05-26  
**Goal:** Wire up the four remaining placeholder features with real vault data and AI integration.

---

## Scope

| # | Task | Status |
|---|------|--------|
| 1 | `useDashboardStats` hook — journal streak, recent entries, active project count | [x] |
| 2 | DashboardPage — replace demo content with real stats | [x] |
| 3 | `useCreateNote` hook — write a new `.md` file + re-index | [x] |
| 4 | `NewNoteModal` component — title + tags/status input | [x] |
| 5 | KnowledgePage — "New note" button wired to modal | [x] |
| 6 | ProjectsPage — "New project" button wired to modal | [x] |
| 7 | WeeklyReviewPage — 7-day journal summary, weekly stats, active projects | [x] |
| 8 | API key storage — add `apiKey` to AppSettings + wire SettingsPage save | [x] |
| 9 | `compressJournalWeek` — reads 7 days, calls AI provider, saves memory file | [x] |
| 10 | WeeklyReviewPage — "Compress with AI" button + memory file display | [x] |
| 11 | In-app note editor — edit body of Knowledge/Project notes directly in the viewer | [x] |
| 12 | Upgrade Gemini model to `gemini-2.5-flash` | [x] |
| 13 | `useDailyTasks` hook — parse/toggle/add/remove markdown checkboxes in daily note | [x] |
| 14 | DailyPage — interactive task section with progress bar, add/remove, completed styling | [x] |
| 15 | DashboardPage — Today's Tasks card wired to real vault tasks with inline toggle | [x] |
| 16 | AI Chat — fix context injection regex (plural forms), full planning context, quick actions, save-to-vault | [x] |

## Out of scope
- Secure OS keychain storage (Sprint 6)
- Full AI chat implementation (Sprint 6)
- Workout / nutrition vault integration

---

## Feature specs

### 1 — Dashboard real stats
- **Journal streak**: count consecutive days ending today that have a `type: journal` entry in the vault index
- **Recent entries**: last 3 journal entries (date + mood + energy) from vault index sorted by `modified_at`
- **Active projects**: count of files in `projects` folder-type where frontmatter `status` matches active patterns
- Replace `DEMO_TASKS` card with "Recent Journal Entries" showing real data
- Keep workout card as-is (out of scope)
- Journal card: if today's entry exists, show mood/energy badges instead of the static quote

### 2 — Note creation
- Folder mapping: `knowledge` → `04 - Knowledge/`, `projects` → `02 - Projects/`
- Knowledge note frontmatter: `type: knowledge`, `tags: []`
- Project note frontmatter: `type: project`, `status: active`
- After write: call `import_vault` + `bumpVaultVersion` so the list refreshes immediately
- Modal fields: title (required), tags or status depending on folder

### 3 — Weekly review page
- Shows Mon–Sun of the current (or most recent completed) week
- Each day: date label, journal entry excerpt (first 80 chars of body), mood + energy badges, or "No entry" if missing
- Stats row: entries written / 7, average mood, average energy (skip nulls)
- Active projects list (same data as dashboard)
- "Compress with AI" button — disabled + tooltip if no API key saved

### 4 — AI journal memory
- API key stored in `AppSettings.apiKey` (plain string, persisted in localStorage via zustand)
- SettingsPage: wire the existing "Save" button to actually call `updateSettings({ apiKey: key })`
- Compression: `compressJournalWeek(entries, provider, apiKey)` → calls provider API directly from frontend via `fetch`
  - Anthropic: `POST https://api.anthropic.com/v1/messages`
  - OpenAI: `POST https://api.openai.com/v1/chat/completions`
  - Gemini: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent`
- Prompt: summarise the week's journal entries into key themes, mood patterns, and intentions for next week (≤300 words)
- Output saved to `{vaultPath}/99 - System/ai-memory/YYYY-Www.md` with frontmatter `type: ai-memory, week: YYYY-Www`
- Memory file shown below the stats on the weekly review page

---

## File map

| File | Change |
|------|--------|
| `app/src/shared/vault/useDashboardStats.ts` | new |
| `app/src/features/dashboard/DashboardPage.tsx` | update |
| `app/src/shared/vault/useCreateNote.ts` | new |
| `app/src/shared/ui/NewNoteModal.tsx` | new |
| `app/src/features/knowledge/KnowledgePage.tsx` | update |
| `app/src/features/projects/ProjectsPage.tsx` | update |
| `app/src/features/weekly-review/WeeklyReviewPage.tsx` | replace placeholder |
| `app/src/shared/lib/store.ts` | add `apiKey` to AppSettings |
| `app/src/features/settings/SettingsPage.tsx` | wire API key save |
| `app/src/shared/ai/compressJournalWeek.ts` | new |

---

## Open Bugs

> List bugs discovered after tasks were checked off. Remove when fixed.

| # | Bug | Status |
|---|-----|--------|
| 1 | Weekly review AI summary clipped — no scroll on content box | Fixed |
| 2 | AI Chat send button/Enter key did nothing — API call not wired | Fixed |
| 3 | Dashboard/Weekly review queried `"journal"` folder type instead of `"daily"` | Fixed |
| 4 | AI Chat hallucinated vault data — false vault access claim in system prompt | Fixed |
| 5 | AI context regex didn't match plural forms ("tasks", "projects") | Fixed |
| 6 | Journal history/heatmap stale after save — `write_vault_file` didn't update in-memory VaultState | Fixed |
| 7 | Journal page shows wrong day's content on navigation — load effect fired with stale `state` before async file read completed; missing `forDate` guard (regression from Sprint 4 refactor) | Fixed |
| 8 | Project / Knowledge note viewer shows stale body after save — `selected` held a snapshot of the row; fixed by tracking `selectedPath` and re-deriving from latest `state.files` | Fixed 2026-05-25 |
| 9 | Settings page crashed with `undefined is not an object (settings.apiKeys[provider.id])` — older persisted state had no `apiKeys` field; fixed by adding a `merge` function to the zustand `persist` config | Fixed 2026-05-25 |
| 10 | ErrorBoundary fallback persisted after route change — required "Try again" click; fixed by keying `<ErrorBoundary>` with `useLocation().pathname` | Fixed 2026-05-25 |
| 11 | No way to delete a project — added `delete_vault_file` Tauri command + `useDeleteNote` hook + confirm dialog in ProjectViewer | Added 2026-05-25 |
| 12 | Weekly Review page is still a placeholder showing "Sprint 6" — moved to Sprint 5 (AI + Weekly Review) | Migrated |
| 13 | All AI bugs (chat regressions, provider audits, persistence) — moved to Sprint 5 to isolate AI churn | Migrated |

---

## Review

All 17 tasks complete. Key deliverables:
- Dashboard shows real streak, entries, active projects, today's tasks (interactive)
- Knowledge + Projects pages: create notes via modal, edit body in-app, re-index on save
- Daily page: full task management — add, toggle, remove, progress bar — stored as markdown checkboxes
- Weekly Review: 7-day grid, stats, AI compression with scrollable summary saved to vault
- AI Chat: planning mentor mode with auto-injected vault context, quick actions, save-to-vault
- AI Lab: developer test interface at `/ai-lab` (Settings → Developer → Open AI Lab)

---

## Post-sprint bug fixes + refactor (2026-05-24)

**Bug fixes:**
- Journal save-reload reversion: hook now does a read-after-write so React state reflects exactly what landed in the vault; draft cleared before save, restored on failure
- API keys not persisting: `apiKeys: Record<AIProvider, string>` added to `AppSettings`; `ProviderCard` wired to save per-provider; `AiChatPage.hasKey` reads real store value

**Decoupling refactor — new files:**

| File | Responsibility |
|------|----------------|
| `shared/lib/dates.ts` | All date math — was duplicated in 7 files |
| `shared/lib/frontmatter.ts` | Generic YAML-like parse/compose |
| `shared/lib/journalEntry.ts` | JournalEntry type + markdown converters |
| `shared/services/vaultService.ts` | Only file calling `invoke()` for vault ops |
| `shared/services/draftStorage.ts` | Generic sessionStorage read/write/clear |
| `shared/vault/useJournalDraft.ts` | Draft lifecycle hook |
| `features/journal/DateNavigator.tsx` | Date step buttons |
| `features/journal/JournalEditor.tsx` | Textarea + memory banner |
| `features/journal/MoodEnergyControls.tsx` | Toolbar: mood/energy/private/save |
| `features/journal/JournalHeatmap.tsx` | Monthly heatmap calendar |
| `features/journal/JournalHistory.tsx` | Recent entries sidebar |
| `features/settings/AIProviderCard.tsx` | Single provider key card |
| `features/settings/AIProviderSection.tsx` | All three provider cards |
| `features/settings/VaultImportSection.tsx` | Vault path + import progress |
| `features/settings/AppearanceSection.tsx` | Theme buttons |
| `features/settings/JournalMemorySection.tsx` | Memory mode selector |

**Deleted:** `shared/vault/writer.ts`, `shared/vault/importer.ts` → folded into `vaultService.ts`

**Line count reduction:** JournalPage 459→93, SettingsPage 430→21, useJournalEntry 137→57
