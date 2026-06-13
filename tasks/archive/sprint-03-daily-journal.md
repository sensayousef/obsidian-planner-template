# Sprint 3 — Daily & Journal Vault Read/Write

**Status:** Complete  
**Started:** 2026-05-07  
**Closed:** 2026-05-07  
**Goal:** Wire Journal and Daily pages to real vault files so entries are saved to and loaded from `01 - Daily/YYYY-MM-DD.md`.

---

## Scope

| # | Task | Status |
|---|------|--------|
| 1 | `useJournalEntry` hook — read/write a dated daily file | [x] |
| 2 | JournalPage load — pre-fill from today's vault file on mount | [x] |
| 3 | JournalPage save — write mood, energy, private, body to vault | [x] |
| 4 | JournalPage history — show real recent entries from vault index | [x] |
| 5 | DailyPage load — display today's markdown note from vault | [x] |

## Out of scope
- AI insight compression (Sprint 4)
- Voice dictation
- Note creation from Knowledge/Projects

## File format
Daily journal entries are stored at `{vaultPath}/01 - Daily/YYYY-MM-DD.md`:
```markdown
---
type: journal
date: YYYY-MM-DD
mood: 4
energy: 3
private: false
---

Free-form journal body here.
```

## Key decisions & bugs fixed
- Switched load path from `read_vault_file` (filesystem) to `get_vault_files` (vault index) — more reliable, same source as history panel
- Fixed stale state race: `forDate` tag on ready state prevents day N-1 data from initialising day N's textarea before the real load arrives
- Auto re-index after save (`import_vault` + `bumpVaultVersion`) so history panel updates immediately without a manual import
- SessionStorage draft persists unsaved text across tab switches
- All edits written to WSL path (`~/planner/app`) — Windows copy is the git repo only

---

## Review
All 5 tasks complete and tested:
- Save writes correctly to `01 - Daily/YYYY-MM-DD.md`
- Load on mount, tab-switch return, and date navigation all restore the correct entry
- History panel and heatmap reflect real vault data
- Daily page renders today's journal entry as markdown with mood/energy badges
