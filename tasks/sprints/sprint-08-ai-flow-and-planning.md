# Sprint 8 — AI Flow: On-Demand Context, Capture & Two-Phase Planning

**Status:** Planned
**Goal:** Implement the finalized system intelligence flow — make the AI read domain files on demand, write to them with user consent, anchor planning to a Goals file, and split the weekly cycle into a two-phase **Weekly Review → Plan Ahead** loop.

---

## Why this sprint exists

A flow-design brainstorm (2026-06-01, see `docs/decisions.md` / plan doc) locked the corrected information flow. The current app only injects **3 fixed context sources** (`today_schedule`, `journal_7d`, `active_projects`) whether or not they're relevant, the only AI write path is `add_task` / `toggle_habit`, there are no goals to plan against, and the weekly loop dead-ends at a static review. This sprint builds the four pieces that turn the app from a vault viewer into a planning engine.

### The locked flow

```
GOALS FILE ◄──────────── north star (flat list, stable, longer horizon)
   ▲ informs      │ measures
DOMAIN / CONTEXT FILES  (Raw · Projects · Workouts · Nutrition · Knowledge · Inbox)
   ▲ READ (on-demand)    │ WRITE (AI proposes → user confirms → append)
   └──────┐         ┌────┘
        ┌──┴────────┴──┐
        │   AI chat    │  bidirectional with the files
        └──────┬───────┘
               │ add_task → tasks
               ▼
      Tasks · Habits · Journal   ← fixed 7-day window
               ▼
      Weekly Review (PHASE 1: reflect + measure vs goals)
               │ insights (opt-in →)
               ▼
      Plan Ahead (PHASE 2: generate next week toward goals; pulls goals + context)
               ▼
      next week's daily notes ──► loops to top   └──► AI memory (99 - System/ai-memory)
```

---

## Scope

### Phase 1 — On-demand context retrieval (READ tool)

Replace always-on context injection with an AI-driven read tool, so the model fetches only the files a query needs (gym question → workout files; meal question → nutrition files).

| # | Task | Notes |
|---|------|-------|
| 1 | Add `read_vault_file` + `search_vault` to `VAULT_TOOLS` | New entries in `app/src/shared/ai/toolSchemas.ts`. `search_vault(query, folder?)` returns matching file titles/paths; `read_vault_file(path)` returns that file's body. |
| 2 | Implement executors over the loaded vault index | Add cases in `app/src/features/ai-chat/vaultToolExecutor.ts`. Read from the in-memory `VaultFileRow` index (same source as `buildVaultContext.ts`) — no new Rust I/O needed for reads. Enforce path stays inside the vault. |
| 3 | Update the system prompt to teach the read tool | `app/src/shared/ai/systemPrompts.ts` — instruct the model to search/read relevant domain files before answering domain questions, instead of expecting pre-loaded context. |
| 4 | Retire the fixed context chips (incremental) | Keep `ContextChips` working but make them optional; the AI no longer depends on them. Mark `buildVaultContext.ts` + `contextBuilders/*` for eventual removal once the read tool proves out. Do **not** delete yet — they're the fallback. |

**Files:** `shared/ai/toolSchemas.ts`, `features/ai-chat/vaultToolExecutor.ts`, `shared/ai/systemPrompts.ts`, (touch) `features/ai-chat/useVaultContext.ts`, `features/ai-chat/ContextChips.tsx`

---

### Phase 2 — Consent-gated capture (WRITE tool)

When the AI notices something worth saving in conversation, it **proposes** an append to a named existing file; the content is written **only after the user confirms**.

| # | Task | Notes |
|---|------|-------|
| 5 | Add `propose_capture` (a.k.a. `append_to_vault_file`) tool | `toolSchemas.ts`. Inputs: `path` (existing file), `content` (extracted bullet points), `summary` (what/why, shown in the confirm dialog). |
| 6 | Add a Rust `append_vault_file` command (or reuse `write_vault_file`) | `app/src-tauri/src/lib.rs` — append to an existing file with the same path-safety guard as `add_task`/`write_vault_file`. If reuse: executor reads body, appends, writes back. |
| 7 | Gate execution behind user confirmation | The tool loop currently auto-executes (`toolOrchestrator.ts` `runToolConversation`). For capture, the executor must surface a confirm dialog and await the user's decision before writing. Reuse the existing consent pattern in `shared/ui/FallbackConsentDialog.tsx`. On decline → return a tool_result saying the user declined (no write). |
| 8 | Show the capture as an action chip | Reuse the `ToolAction` chip in `features/ai-chat/ChatMessageItem.tsx` so every write is visible after the fact, exactly like `add_task`. |

**Files:** `shared/ai/toolSchemas.ts`, `features/ai-chat/vaultToolExecutor.ts`, `shared/ai/toolOrchestrator.ts`, `shared/ui/FallbackConsentDialog.tsx` (reuse/generalize), `features/ai-chat/ChatMessageItem.tsx`, `app/src-tauri/src/lib.rs`

> **Design note (consent in an agentic loop):** the cleanest approach is a promise-based confirmation — the executor returns a pending state that resolves when the user clicks confirm/decline in the dialog. Keep this logic in the executor/hook layer, not in `runToolConversation` (the orchestrator stays generic).

---

### Phase 3 — Goals file (the north star)

A flat list of active goals the planning phases read against.

| # | Task | Notes |
|---|------|-------|
| 9 | Define the Goals file + a constant for its path | Default: `99 - System/goals.md` (flat checkbox list). Path as a named constant — no hardcoding scattered around. |
| 10 | Add `useGoals` hook (read/write) | `app/src/shared/vault/useGoals.ts` — read the flat list, add/toggle/remove a goal. Mirrors `useDailyTasks.ts` structure (markdown checkbox parsing). Single responsibility. |
| 11 | Goals UI surface | A simple Goals page or panel to view/edit the list. Reuse markdown-checkbox rendering patterns from `useDailyTasks`. Add a nav entry (coordinate with Sprint 9's nav restructure). |
| 12 | Expose goals to the read tool | The AI can `read_vault_file("99 - System/goals.md")` like any domain file — no special-casing needed beyond making the path discoverable in the system prompt. |

**Files:** `shared/vault/useGoals.ts` (new), a Goals page (new), `shared/ai/systemPrompts.ts` (mention goals)

---

### Phase 4 — Two-phase Weekly Review → Plan Ahead

Split reflection from planning. Phase 1 extends the existing review; Phase 2 is a new opt-in step.

| # | Task | Notes |
|---|------|-------|
| 13 | Make Weekly Review goal-aware (PHASE 1) | Extend `features/weekly-review/WeeklyReviewPage.tsx` (+ `WeekStats`, `HabitScorecard`) to measure the week against the Goals file — "did this week move toward goal X?". Inputs stay Tasks/Habits/Journal over the fixed 7-day window (`shared/lib/dates.ts`). Output = **insights**. |
| 14 | Build Plan Ahead (PHASE 2, opt-in) | New `features/plan-ahead/PlanAheadPage.tsx`. Consumes Phase-1 insights + Goals + on-demand context, and generates next week's proposed tasks/habits. Reachable as an explicit "Plan next week" step from the end of Weekly Review — never auto-runs. |
| 15 | Write generated tasks/habits into next week's daily notes | Reuse the `add_task` path / `useDailyTasks` to write into `01 - Daily/{next-week-dates}.md`. Each generated item is user-reviewable before commit (same consent spirit as Phase 2). |
| 16 | Feed the cycle into AI memory | After Plan Ahead, append a short plan summary to `99 - System/ai-memory/` alongside the existing `compressJournalWeek.ts` output, so next week's AI has continuity. |
| 17 | Routes + nav | Add `/plan-ahead` route in `App.tsx`; add nav entry in `AppShell.tsx` (coordinate with Sprint 9). |

**Files:** `features/weekly-review/WeeklyReviewPage.tsx`, `features/weekly-review/WeekStats.tsx`, `features/weekly-review/HabitScorecard.tsx`, `features/plan-ahead/PlanAheadPage.tsx` (new), `shared/vault/useDailyTasks.ts` (reuse), `shared/ai/compressJournalWeek.ts` (pattern), `app/src/App.tsx`, `app/src/shared/ui/AppShell.tsx`

---

## Out of scope for this sprint

- Inbox triage automation (AI auto-sorting inbox into folders) — capture-on-consent only this sprint
- Multi-horizon / hierarchical goals — flat list only (per design decision)
- User-configurable planning window — fixed 7-day only this sprint
- Replacing `add_task`/`toggle_habit` — they stay; new tools are additions
- The nav/route restructure itself — owned by Sprint 9 (this sprint just adds entries)

---

## Definition of done

- [ ] AI answers a domain question (e.g. gym) by reading only the relevant file(s) via the read tool — confirmed it does **not** rely on the fixed chips
- [ ] AI proposes a capture mid-conversation; nothing is written until the user confirms; declining writes nothing
- [ ] Every AI write shows an action chip after the fact
- [ ] A flat Goals file exists, is editable in-app, and is readable by the AI
- [ ] Weekly Review shows progress measured against goals
- [ ] Plan Ahead is opt-in, pulls goals + context, and proposes next week's tasks/habits
- [ ] Generated tasks land in the correct next-week daily notes after user review
- [ ] No new TypeScript or Rust errors; path-safety guard holds on all new write paths
- [ ] No hardcoded vault paths (Goals path is a constant)

---

## Open questions (resolve before/early in the sprint)

1. **Goals file location:** `99 - System/goals.md` (system area, near ai-memory) or a more user-facing path? Default is `99 - System/goals.md`.
2. **Capture target validation:** if the AI proposes a file that doesn't exist, should it offer to create it, or only ever append to existing files? (Design said "existing files" — confirm.)
3. **Plan Ahead commit granularity:** approve the whole generated plan at once, or item-by-item? (Item-by-item is safer but more clicks.)
4. **Read tool vs chips coexistence:** keep chips as a manual override indefinitely, or remove once the read tool is trusted?

---

## Verification

Run the app from WSL: `cd ~/planner/app && WEBKIT_DISABLE_COMPOSITING_MODE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 pnpm tauri dev`

1. **Phase 1:** Ask the AI "what should my gym week look like?" — confirm (via action chips / logs) it reads workout files, not nutrition/journal. Ask a nutrition question — confirm it reads nutrition files. Confirm answers are grounded in real file content.
2. **Phase 2:** In a chat, mention a new workout you did. Confirm the AI proposes "Add this to your workouts file?", the confirm dialog appears, declining writes nothing, confirming appends the points to the real file (check the markdown).
3. **Phase 3:** Open the Goals page, add a goal, confirm it persists to `99 - System/goals.md`. Ask the AI about your goals — confirm it reads them.
4. **Phase 4:** Run a Weekly Review for a past week — confirm goal-progress is shown. Click "Plan next week" — confirm it proposes tasks/habits referencing your goals, and on approval they appear in next week's daily notes. Confirm a plan summary lands in `99 - System/ai-memory/`.
