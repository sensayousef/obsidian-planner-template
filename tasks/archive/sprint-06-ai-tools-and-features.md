# Sprint 6 — AI Tool Use + Core Features

**Status:** In progress (Phases 1–4 complete 2026-05-28; Phases 5–8 added 2026-05-29; Phases 5 + 5b complete 2026-05-29; Phase 6 complete 2026-05-29; Phase 7 complete 2026-05-29)  
**Goal:** Give the AI the ability to write tasks directly to the vault (tool use / function calling), then ship the remaining deferred features: onboarding wizard, inbox/quick-capture, workout/nutrition vault integration, habit tracker, sidebar consolidation, functional calendar, and habit scorecard in weekly review.

---

## Why this sprint exists

Sprint 5 made the AI a read-only planning assistant. This sprint closes the loop — the AI can now act on your vault, not just describe it. The remaining features (onboarding, inbox, workouts) have been deferred since Sprint 4 and are bundled here as they have no further blockers.

---

## Scope

### Phase 1 — AI Tool Use (write tasks to vault)

| # | Task | Notes |
|---|------|-------|
| 1 | Define tool schema: `add_task(date: string, task: string)` — adds a checkbox line to the `## Tasks` section of a daily note | Use Anthropic tool use API. Date defaults to today if not specified by user |
| 2 | Add `add_task` Tauri command (or reuse `write_vault_file`) on the Rust side — writes the task line into the correct daily note, creating the file if it doesn't exist | Must upsert the vault index after write and bump `vaultVersion` |
| 3 | Wire tool call handling into `useSendMessage` — detect `tool_use` blocks in the Anthropic response, execute the corresponding vault action, then send `tool_result` back to complete the turn | Keep tool execution in a dedicated `useAiTools.ts` hook — one responsibility |
| 4 | Show a visible "action taken" chip in the chat UI when the AI adds a task — e.g. "Added task to 2026-05-28" | Users must see what the AI did; silent writes are not acceptable |
| 5 | Guard: AI may only write to `01 - Daily/` via the task tool — no other vault paths | Validate path on the Rust side before writing |

### Phase 2 — Onboarding wizard

| # | Task | Notes |
|---|------|-------|
| 6 | Create `features/onboarding/OnboardingPage.tsx` — step-by-step first-run wizard | Steps: (1) welcome, (2) vault path selection, (3) API key entry (skippable), (4) done |
| 7 | Gate app on `settings.onboardingComplete` — redirect to `/onboarding` if false | Already in `AppSettings`; just needs the route guard |
| 8 | Mark onboarding complete and redirect to Dashboard on finish | Set `onboardingComplete: true` via `updateSettings` |

### Phase 3 — Inbox / quick-capture

| # | Task | Notes |
|---|------|-------|
| 9 | Create `features/inbox/InboxPage.tsx` — list of raw notes from `00 - Raw/` | Show title, date created, first line of body |
| 10 | Add "New capture" button — opens a minimal modal: title + body, saves to `00 - Raw/YYYY-MM-DD-title.md` | Reuse `useCreateNote` hook |
| 11 | Add "Move to Projects / Daily / Knowledge" action on each inbox item | Uses `rename_vault_file` Tauri command (add if missing) to move the file to the correct folder |

### Phase 4 — Workout & nutrition vault integration

| # | Task | Notes |
|---|------|-------|
| 12 | Connect WorkoutsPage to real vault data from `04 - Workouts/` | Follow the same pattern as ProjectsPage: `useVaultFiles("workouts")`, render file list with viewer panel |
| 13 | Connect NutritionPage (or add it) to real vault data from `05 - Nutrition/` | Same pattern |

### Phase 5 — Habit tracker

| # | Task | Status |
|---|------|--------|
| 14 | Define habit schema: `Habit = { id, name, targetCount, targetWindowDays, createdAt, archived }`. Store as JSON array at `99 - System/habits.json`. | [ ] |
| 15 | Add `useHabits.ts` hook (`shared/vault/useHabits.ts`) — reads/writes `habits.json` via `readVaultFile`/`writeVaultFile`. One responsibility: habit-definition CRUD. | [ ] |
| 16 | Extract shared daily-note parser into `shared/vault/dailyNoteParser.ts` — handles `## Tasks` and `## Habits` sections. Replace inline parsing in `useDailyTasks.ts`. | [ ] |
| 17 | Add `useDailyHabits.ts` hook — reads habit definitions + per-day completion from daily note, writes back on toggle. Parallels `useDailyTasks`. | [ ] |
| 18 | Render `HabitsSection` on `DailyPage` directly after `TasksSection` — checkbox list, progress bar, window progress chip per row ("3/5 this week"). | [ ] |
| 19 | Add `HabitsManageModal` — "Manage habits" button on the section opens a modal for add/rename/archive. No dedicated page. | [ ] |
| 20 | AI tool: `toggle_habit(date, habit_name)` — extends `toolSchemas.ts` and `useAiTools.ts`. Same path guard as `add_task`. | [ ] |

### Phase 5b — Habit scorecard + weekly review persistence

Scorecard is computed (not stored) — derives from `## Habits` in each day's daily note for the 7-day window:

```
Habit             M  T  W  T  F  S  S    Done   Target   Status
Meditate          ✓  ✓  ·  ✓  ✓  ✓  ✓    6/7    5/7      ▲ Met
Read 30min        ·  ✓  ✓  ·  ✓  ·  ·    3/7    4/7      ▼ Short
Overall: 2/2 habits hit target
```

| # | Task | Status |
|---|------|--------|
| 21 | Add `useHabitScorecard.ts` — pure function: inputs ISO week + `Habit[]` + 7 days of `HabitEntry[]`, outputs per-habit rows + overall totals. | [ ] |
| 22 | Render `HabitScorecard.tsx` on `WeeklyReviewPage` — insert between `<WeekStats>` and `<WeekGrid>`. | [ ] |
| 23 | Extract `isoWeekId(date)` and `getMondayOfDate(date)` helpers to `shared/lib/date.ts` for reuse across weekly-review hooks. | [ ] |
| 24 | Add `useWeeklyReview.ts` hook — one responsibility: load + save the weekly review file for a given ISO week. Uses `readVaultFile`/`writeVaultFile`. | [ ] |
| 25 | Persist weekly review to `01 - Daily/Weekly Reviews/{year}-W{week}.md`. Re-saving the same week overwrites (no prompt). Show "Saved 2026-W22 · just now" indicator. | [ ] |
| 26 | Pre-fill review editor from saved file on week change. Scorecard always recomputes live from daily notes — never stale. | [ ] |
| 27 | Add `WEEKLY_REVIEWS_DIR = "01 - Daily/Weekly Reviews"` constant to `vaultService.ts`. | [ ] |

### Phase 6 — Sidebar consolidation + Inbox hub

| # | Task | Status |
|---|------|--------|
| 28 | Extract page bodies to render-only subcomponents: `ProjectsList`, `WorkoutsList`, `NutritionList`, `KnowledgeList`. Standalone pages keep rendering them so direct URLs still work. | [ ] |
| 29 | Refactor `InboxPage` to tabbed layout — tabs: **Raw**, **Projects**, **Workouts**, **Nutrition**, **Knowledge**. `/inbox?tab=projects` selects Projects tab. | [ ] |
| 30 | Remove from `NAV_ITEMS` in `AppShell.tsx`: Projects, Areas, Workouts, Nutrition, Courses, Knowledge, Templates. Inbox stays as hub. Routes preserved in `App.tsx`. | [ ] |

Sidebar after: `Dashboard · Daily · Calendar · Journal · Inbox · Weekly Rev. · AI Chat · Archive · Settings` (9 items, down from 16)

### Phase 7 — Calendar functional

| # | Task | Status |
|---|------|--------|
| 31 | Add `useCalendarMonth(year, month)` hook — lists `01 - Daily/` via `useVaultFiles("daily")`, parses mood/energy from each note via `markdownToJournalEntry`. Returns `Map<isoDate, { hasNote, mood, energy, taskCount, habitCount }>`. | [ ] |
| 32 | Rewrite `CalendarPage` — replace `DEMO_DAY_DATA` with real data. Day cell: dot if `hasNote`, background tint by mood (red→green oklch ramp), hover tooltip with counts. | [ ] |
| 33 | Wire click handler — clicking a day navigates to `/daily?date=YYYY-MM-DD`. | [ ] |
| 34 | Add month prev/next/today navigation. | [ ] |

---

## Out of scope

- Multi-tool AI actions (delete, rename, move files via AI) — later sprint
- AI tool use for providers other than Anthropic — later sprint
- Claude CLI subscription path (Sprint 7)
- Secure OS keychain for API keys — later sprint
- Merging Templates + Archive + Knowledge into "Library" tab (Sprint 10)
- Habit categories / colors / reordering — single-list MVP only
- Cross-month aggregate calendar views

---

## File map

| File | Change |
|------|--------|
| `app/src/features/onboarding/OnboardingPage.tsx` | new — Phase 2 |
| `app/src/features/inbox/InboxPage.tsx` | new (Phase 3) → tabbed hub (Phase 6) |
| `app/src/features/ai-chat/useAiTools.ts` | new — tool call executor (Phase 1) + `toggle_habit` (Phase 5) |
| `app/src/features/ai-chat/useSendMessage.ts` | update — handle `tool_use` response blocks |
| `app/src/features/ai-chat/ChatMessageItem.tsx` | update — render "action taken" chip |
| `app/src/shared/ai/toolSchemas.ts` | new — Anthropic tool definitions + `toggle_habit` |
| `app/src/features/workouts/WorkoutsPage.tsx` | update — real vault data (Phase 4) |
| `app/src-tauri/src/lib.rs` | add `rename_vault_file` command if missing |
| `app/src/App.tsx` | add onboarding route guard |
| `99 - System/habits.json` | new (created on first habit add) |
| `app/src/shared/vault/useHabits.ts` | new |
| `app/src/shared/vault/useDailyHabits.ts` | new |
| `app/src/shared/vault/dailyNoteParser.ts` | new — shared `## Tasks` + `## Habits` parsing |
| `app/src/shared/lib/date.ts` | add `isoWeekId` + `getMondayOfDate` helpers |
| `app/src/features/daily/HabitsSection.tsx` | new |
| `app/src/features/daily/HabitsManageModal.tsx` | new |
| `app/src/features/daily/DailyPage.tsx` | insert `<HabitsSection>` after tasks |
| `app/src/features/weekly-review/useHabitScorecard.ts` | new — pure scoring function |
| `app/src/features/weekly-review/HabitScorecard.tsx` | new |
| `app/src/features/weekly-review/useWeeklyReview.ts` | new — load/save weekly review file |
| `app/src/features/weekly-review/WeeklyReviewPage.tsx` | insert scorecard + save action |
| `app/src/features/inbox/InboxTabs.tsx` | new — tab strip |
| `app/src/features/projects/ProjectsList.tsx` | extracted |
| `app/src/features/workouts/WorkoutsList.tsx` | extracted |
| `app/src/features/nutrition/NutritionList.tsx` | extracted |
| `app/src/features/knowledge/KnowledgeList.tsx` | extracted |
| `app/src/features/calendar/CalendarPage.tsx` | rewrite — remove `DEMO_DAY_DATA` |
| `app/src/features/calendar/useCalendarMonth.ts` | new |
| `app/src/shared/ui/AppShell.tsx` | trim `NAV_ITEMS` |
| `app/src/shared/services/vaultService.ts` | add `WEEKLY_REVIEWS_DIR` constant |

---

## Verification

**Phase 5 — Habits**
- Open Daily. Click "Manage habits", add "Meditate" (5×/7 days). Habit appears in the Habits box.
- Check it. Open the daily note file — confirm `## Habits` section has `- [x] habit:<id> Meditate`.
- Navigate to yesterday — independent completion state per day.
- Ask AI "mark Meditate done for today" — confirm `toggle_habit` fires and box updates.

**Phase 5b — Scorecard + weekly review persistence**
- Open Weekly Review. Confirm habit scorecard renders with per-day ✓/· grid and overall %.
- Click Save. Check `01 - Daily/Weekly Reviews/2026-W22.md` exists on disk.
- Edit the review prose, save again — file is overwritten, not duplicated.
- Switch weeks — prose loads from the correct file; scorecard recomputes.

**Phase 6 — Inbox hub**
- Sidebar shows 9 items. Inbox tab shows Raw / Projects / Workouts / Nutrition / Knowledge.
- `/projects`, `/workouts`, `/nutrition`, `/knowledge` direct URLs still render their pages.
- `/inbox?tab=workouts` lands on Workouts tab.

**Phase 7 — Calendar**
- No fake colored dots — only days with real notes show a dot.
- Mood tinting visible. Hover tooltip shows counts.
- Click a dotted day → `/daily?date=…`.
- Month stepper refetches.

**Type check:** `pnpm tsc --noEmit` clean after each phase.
