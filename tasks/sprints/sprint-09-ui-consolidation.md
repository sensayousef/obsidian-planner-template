# Sprint 9 — UI Consolidation

**Status:** Planned  
**Goal:** Collapse 16 sidebar routes into a smaller, coherent set. Remove dead UI, fix fake affordances, merge pages that read the same file, and extract the duplicated viewer pattern into a shared component.

---

## Why this sprint exists

After a full UI audit (2026-05-28), the app has 16 navigation items for ~5 real user concepts. Several items are stub pages with "coming soon" sprint labels visible to users, one page ships hardcoded demo data as if it were real, two routes render different sections of the same markdown file, and four feature pages are copy-paste of the same list-plus-viewer pattern. This sprint cleans all of that up before adding new features.

---

## Scope

### Phase 1 — Remove dead weight (no new code, just cuts)

These are the easiest wins. No feature trade-offs, just removing things that shouldn't be visible.

| # | Task | Notes |
|---|------|-------|
| 1 | Remove **Areas** and **Courses** from the sidebar nav | Keep the routes (for forward compatibility) but remove the `<NavItem>` entries in `AppShell.tsx`. A stub page behind a route the user can't reach is fine; a stub page in the nav is not. |
| 2 | Remove the **Notifications** and **Account** icon buttons from the top bar | `AppShell.tsx` top bar — both are non-functional dead clicks. Delete the button elements. |
| 3 | Fix the **Search affordance** in the top bar | The `<input>` is read-only and opens the command palette on focus. Replace it with an explicit `⌘K` button (a `<button>` styled as a pill label) so the affordance matches the behavior. |
| 4 | Remove **Calendar** from the sidebar | The current `CalendarPage` uses hardcoded `DEMO_DAY_DATA` — it renders fake colored dots. A fake calendar is worse than no calendar. Remove the nav item. Revisit when it reads real vault data. |

**Files touched:** `app/src/shared/ui/AppShell.tsx`, `app/src/App.tsx` (remove Calendar/Areas/Courses from `<Routes>` — or keep but guard with a `hidden` flag)

---

### Phase 2 — Extract shared VaultBrowser component

`WorkoutsPage`, `NutritionPage`, `TemplatesPage`, and `ArchivePage` all implement the same pattern: a file list on the left, a markdown viewer on the right, optional edit/delete. The Workouts and Nutrition viewers are 97% identical line-for-line.

| # | Task | Notes |
|---|------|-------|
| 5 | Create `shared/ui/VaultBrowser.tsx` | Props: `folder: VaultFolderType`, `title: string`, `allowEdit?: boolean`, `allowDelete?: boolean`, `allowCreate?: boolean`. Renders: sidebar file list + right-panel markdown viewer. Reuses `useVaultFiles`, `useEditNote`, `useDeleteNote`. |
| 6 | Replace `WorkoutsPage` with a thin wrapper around `<VaultBrowser>` | `<VaultBrowser folder="workouts" title="Workouts" allowEdit allowDelete />` — the current `WorkoutsPage.tsx` becomes ~10 lines. |
| 7 | Replace `NutritionPage` with a thin wrapper | Same as above with `folder="nutrition"`. |
| 8 | Replace `TemplatesPage` with a thin wrapper | `allowEdit={false}` `allowDelete={false}` — templates are read-only browse. |
| 9 | Replace `ArchivePage` with a thin wrapper | Same as templates — read-only. |

**Files touched:**
- `app/src/shared/ui/VaultBrowser.tsx` (new)
- `app/src/features/workouts/WorkoutsPage.tsx`
- `app/src/features/nutrition/NutritionPage.tsx`
- `app/src/features/templates/TemplatesPage.tsx`
- `app/src/features/archive/ArchivePage.tsx`

---

### Phase 3 — Merge Daily + Journal into a single "Today" page

`DailyPage` and `JournalPage` both read `01 - Daily/{date}.md`. Daily shows the tasks block; Journal shows the journal block. They are two routes over the same file. Users get bounced between pages for content that should be one cohesive view.

| # | Task | Notes |
|---|------|-------|
| 10 | Create `features/today/TodayPage.tsx` | Two-panel layout: left = task list (current `DailyPage` tasks section) + journal entry preview; right = full journal editor (current `JournalPage` editor). Date navigator at top (single navigator, shared state). History sidebar from `JournalPage` collapsible on the right. |
| 11 | Wire `TodayPage` as the index route `/` | Replace `DashboardPage` as the landing page. The Dashboard stats bar content can be condensed into a small header strip on `TodayPage` (streak, entry count). |
| 12 | Keep `/daily` and `/journal` routes pointing to `TodayPage` | No broken links, but both routes render the same component. Eventually consolidate to `/today`. |
| 13 | Move `features/daily/` and `features/journal/` to archive comment | Don't delete yet — keep as reference during `TodayPage` build. Once `TodayPage` is stable, the old files can be removed. |
| 14 | Update sidebar: replace "Daily" and "Journal" rows with a single "Today" row | One nav item, same icon group as before (calendar_today). |

**Files touched:**
- `app/src/features/today/TodayPage.tsx` (new)
- `app/src/App.tsx` (update routes)
- `app/src/shared/ui/AppShell.tsx` (update nav)
- `app/src/features/daily/DailyPage.tsx` (deprecate)
- `app/src/features/journal/JournalPage.tsx` (deprecate)

**Hooks to reuse (do not duplicate):**
- `shared/vault/useDailyTasks.ts` — task management
- `shared/vault/useJournalEntry.ts` — journal read/write
- `shared/vault/useJournalDraft.ts` — draft lifecycle
- Existing sub-components: `DateNavigator`, `JournalEditor`, `MoodEnergyControls`, `JournalHeatmap`, `JournalHistory` from `features/journal/`

---

### Phase 4 — Unify note creation

Two separate "new note" modals exist:
- `shared/ui/NewNoteModal.tsx` — used by Projects + Knowledge, supports `NoteFolder = "knowledge" | "projects"` only
- `features/inbox/InboxPage.tsx` — has its own `CaptureModal` for `00 - Raw/`

They do the same job with different inputs.

| # | Task | Notes |
|---|------|-------|
| 15 | Extend `NewNoteModal` to accept `folder: VaultFolderType` | Widen the `NoteFolder` type to include `"raw"`. Pass `folder` as a prop. The slug/filename pattern can be shared. |
| 16 | Replace `CaptureModal` in `InboxPage` with `<NewNoteModal folder="raw" />` | Delete the inline `CaptureModal` — it becomes a duplicate once `NewNoteModal` supports `"raw"`. |
| 17 | Update `VaultBrowser` `allowCreate` prop to use `<NewNoteModal folder={folder} />` | So any `VaultBrowser`-based page can create notes in its folder without custom modal code. |

**Files touched:**
- `app/src/shared/ui/NewNoteModal.tsx`
- `app/src/features/inbox/InboxPage.tsx`
- `app/src/shared/ui/VaultBrowser.tsx`

---

### Phase 5 — Dashboard decision

The Dashboard currently shows: greeting, streak, entry count, projects count, Today's Tasks interactive preview, "today's workout coming soon" stub, recent journal entries. After `TodayPage` exists, the Dashboard is mostly redundant.

Two options — **pick one before implementing Phase 3**:

**Option A — Delete Dashboard, Today is the landing page**  
The `/` route becomes `TodayPage`. The streak/stats strip moves to `TodayPage`'s header. Removes one route and one page.

**Option B — Repurpose Dashboard as a "this week at a glance" view**  
Strip the duplicate content (tasks, journal), keep it as a read-only summary: this week's mood/energy trend (from Weekly Review data), active projects count, streak. No editing, just summary. Becomes genuinely different from `TodayPage`.

> **Default plan: Option A.** Mark this as a decision point in the sprint — if you prefer Option B, scope it explicitly before starting Phase 3.

---

### Out of scope for this sprint

- Adding "Move" to all note viewers (complex, defer to Sprint 10)
- Global quick-capture shortcut across all pages (defer to Sprint 10)
- Cross-feature search (needs Rust full-text index, defer to Sprint 10)
- Merging Knowledge + Templates + Archive into "Library" tab (Phase 2's `VaultBrowser` component is the foundation for this, but the nav restructure itself is deferred)
- Areas / Courses actual implementation (depends on user deciding what they want those pages to do)
- Mobile layout (different spike, not a consolidation)

---

## Sidebar before and after

**Before (16 items):**  
`Dashboard · Daily · Calendar · Journal · Projects · Areas · Workouts · Nutrition · Courses · Knowledge · Inbox · Weekly Review · AI Chat · Templates · Archive · Settings`

**After this sprint (~10 items):**  
`Today · Projects · Workouts · Nutrition · Knowledge · Templates · Archive · Inbox · Weekly Review · AI Chat · Settings`

Calendar, Areas, Courses, Dashboard, Daily, Journal removed from nav (routes preserved). Count drops from 16 to 11, with a clearer path to 6 once Templates/Archive become Library in Sprint 10.

---

## File map

| File | Change |
|------|--------|
| `app/src/shared/ui/AppShell.tsx` | Remove Areas, Courses, Calendar, Dashboard, Journal, Daily nav items; add Today; remove dead top bar buttons; fix search affordance |
| `app/src/App.tsx` | Update routes: `/` → `TodayPage`; redirect `/daily` and `/journal` to `/today` |
| `app/src/shared/ui/VaultBrowser.tsx` | **new** — shared list+viewer component |
| `app/src/shared/ui/NewNoteModal.tsx` | Extend to accept `VaultFolderType` |
| `app/src/features/today/TodayPage.tsx` | **new** — merged Daily + Journal |
| `app/src/features/workouts/WorkoutsPage.tsx` | Thin wrapper over VaultBrowser |
| `app/src/features/nutrition/NutritionPage.tsx` | Thin wrapper over VaultBrowser |
| `app/src/features/templates/TemplatesPage.tsx` | Thin wrapper over VaultBrowser |
| `app/src/features/archive/ArchivePage.tsx` | Thin wrapper over VaultBrowser |
| `app/src/features/inbox/InboxPage.tsx` | Remove inline CaptureModal; use NewNoteModal |
| `app/src/features/daily/DailyPage.tsx` | Deprecated (kept for reference) |
| `app/src/features/journal/JournalPage.tsx` | Deprecated (kept for reference) |
| `app/src/features/dashboard/DashboardPage.tsx` | Deleted or repurposed (Phase 5 decision) |

---

## Open questions (resolve before starting)

1. **Dashboard (Phase 5):** Option A (delete, Today is the landing) or Option B (repurpose as weekly summary)?
2. **"Track" tab:** Should Workouts + Nutrition be grouped under a single sidebar row with a category switcher, or stay as two separate items? (Phase 2 adds the shared component either way; the nav grouping is an additional step.)
3. **Today layout:** Should the journal editor be in the right panel by default (always visible), or in a collapsed/expandable section below the tasks? 

---

## Verification

After each phase:

1. **Phase 1:** Open the app. Confirm Areas, Courses, Calendar are not in the sidebar. Confirm notifications/account buttons are gone. Confirm ⌘K button works. Confirm no broken routes (direct URL still works).
2. **Phase 2:** Open Workouts, Nutrition, Templates, Archive. Confirm list + view behavior is identical to before. Edit a workout note; confirm save works. Delete a note; confirm deletion works. Confirm no `firstLine()` or `formatDate()` helpers are duplicated across those files.
3. **Phase 3:** Open Today (`/`). Navigate dates with the date navigator. Toggle tasks. Write and save a journal entry. Confirm history sidebar shows past entries. Confirm mood/energy controls work. Open `/daily` and `/journal` — confirm both redirect to Today.
4. **Phase 4:** Open Inbox. Create a new capture using the modal — confirm it still creates in `00 - Raw/`. Confirm the new capture modal looks identical to what it did before. Open Projects and Knowledge — confirm new note still works there.
5. **Phase 5:** Navigate to `/` — confirm it's Today (not Dashboard), and the streak/stats header strip is visible.
