# Lessons

> Append-only. Never delete entries.
> After any correction from the user — add to `## Active` immediately.
> When a lesson hasn't been violated in 2+ sprints, move it to `## Internalized`.

## Format
```
### [YYYY-MM-DD] Short title
**Problem:** What went wrong  
**Rule:** The rule to prevent it  
**Why:** The reason this matters
```

---

## Active
> Lessons that still need active enforcement. Claude reads these with full attention.

### [2026-05-26] Keep journal text and tasks in separate sections; handle legacy files on read
**Problem:** `useDailyTasks` appended tasks to the end of the whole body, so they appeared in the journal editor. Editing the journal body and removing a task line permanently deleted that task. Additionally, existing files written before the section header was introduced had checkbox lines mixed in the body — `extractSections` returned empty `tasksSection` for those files, making old tasks invisible to the hook.
**Rule:** Any daily note that holds both free-form journal text and structured tasks must split them into named sections (`## Tasks` header). `extractSections` must auto-detect checkbox lines in legacy (header-free) bodies and separate them on every read — the first write then migrates the file. Each hook reads/writes only its own section; the other is preserved verbatim.
**Why:** Section markers create a contract: each concern owns exactly one slice of the file. Legacy migration must happen at the read layer, not on a separate migration script, so it's transparent and doesn't require a one-time run.

### [2026-05-25] Persisted zustand stores must merge with defaults, not replace
**Problem:** Adding `apiKeys` to `AppSettings` broke the Settings page for anyone with an older persisted state. zustand persist's default behavior overwrites the in-memory initial state with the persisted blob, so `settings.apiKeys` was `undefined` — every read like `settings.apiKeys[provider.id]` threw and crashed the page.
**Rule:** Any zustand `persist` store must supply a `merge` function that deep-merges persisted values onto fresh defaults, especially for record fields that may grow new keys over time (`apiKeys`, future provider lists, etc.). Never assume a persisted blob has every field the current schema declares.
**Why:** Persisted state is effectively a database migration surface. Schema additions without a merge strategy silently produce `undefined` for new fields and crash code that trusts the type.

### [2026-05-25] Don't snapshot list rows into selection state — track an ID and re-derive
**Problem:** `ProjectsPage` and `KnowledgePage` stored the selected file as `useState<VaultFileRow | null>`. After saving an edit, the underlying list re-fetched with the new body, but the viewer kept showing the *snapshot* taken at click-time. The fresh data was only picked up when the user navigated away and back, re-clicking the row.
**Rule:** When selecting an item from a list that can be mutated, store only its stable identifier (path, id, key) and look up the current row from the latest list on every render: `const selected = files.find(f => f.id === selectedId)`. Never store the full row.
**Why:** A captured object reference is frozen at capture time. Any subsequent re-fetch updates the *list*, not the captured copy. Tracking the ID keeps the viewer eventually consistent with the source of truth — for free.

### [2026-05-25] Reset ErrorBoundary on route change with a location key
**Problem:** After the Settings page threw, switching routes did nothing — the error UI persisted until the user clicked "Try again". The boundary's `crashed=true` state outlived the navigation because React kept the same component instance across routes.
**Rule:** Any top-level ErrorBoundary that wraps `<Outlet />` must be keyed by `useLocation().pathname` so a route change forces a fresh instance: `<ErrorBoundary key={location.pathname}>`.
**Why:** ErrorBoundary state is local React state. Without a key change, navigating away doesn't reset it. The shell looks broken even though the next page would render fine.

### [2026-05-24] Tag async state with the date it belongs to (forDate guard)
**Problem:** When the user navigates dates quickly, the load effect in JournalPage fires with a stale `state` (still holding the previous day's entry) but the new `dateStr`. Since `state.status === "ready"` and `loadedRef.current !== dateStr`, it loaded the wrong day's body into the editor — and then `loadedRef.current` was set, blocking the correct data from ever loading.
**Rule:** Any async state that corresponds to a specific date must include a `forDate` field. The consumer (JournalPage load effect) must check `state.forDate === dateStr` before treating the state as valid for the current date.
**Why:** React effects fire asynchronously. When a dependency changes (e.g., dateStr), other dependencies (state) may still carry data from the previous render cycle. Without the guard, stale state triggers premature loads that permanently override correct data.

### [2026-05-24] Single Responsibility Principle — one function, one concern
**Problem:** NoteViewer and ProjectViewer components were doing both UI rendering and file I/O (readVaultFile, writeVaultFile) inline. When bugs appeared it was impossible to tell whether the problem was in the display logic or the persistence logic.
**Rule:** Every function, hook, and component must own exactly one concern. File I/O belongs in a hook (e.g., `useEditNote`). Display belongs in a component. Orchestration (which page to show, which modal to open) belongs in the page-level component. Never mix concerns.
**Why:** When each unit has one responsibility, bugs can be traced to exactly one place. Mixing concerns creates ambiguity about where to look and makes fixes risky (changing a component to fix a bug might inadvertently break rendering or vice versa).

### [2026-05-24] Wrap all page routes in ErrorBoundary to prevent blank screens
**Problem:** Settings page navigation blanked the entire app because a runtime error in any statically-imported page module propagated up and crashed the root React tree — including the sidebar. Users had to kill and restart the app.
**Rule:** Always wrap `<Outlet />` (or each route's content area) in an `ErrorBoundary`. Page-level crashes must show a friendly error message, never a blank screen. The sidebar and shell must remain intact.
**Why:** App.tsx imports all pages statically. Any runtime error in any page crashes the entire React tree. An ErrorBoundary is the only way to contain a crash to the affected route without taking down the navigation.

### [2026-05-24] Always update in-memory index after any vault write
**Problem:** `write_vault_file` wrote to disk but left `VaultState.files` stale. Every read-back (history, heatmap, dashboard) was reading from the old index. Users saw saves "disappear."
**Rule:** Any Rust command that writes a vault file must also upsert the entry into `VaultState` and persist the index. The frontend must bump `vaultVersion` after every write so reactive hooks re-query.
**Why:** The in-memory index is the single source of truth for all `get_vault_files` queries. Disk and index must stay in sync on every write, not just on explicit re-import.

---

## Internalized
> Lessons that are no longer being violated. Kept for reference, not daily enforcement.

<!-- Lessons migrate here from Active when they've been consistently followed -->
