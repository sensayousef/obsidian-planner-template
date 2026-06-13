# Sprint 5 — AI Stack + Weekly Review

**Status:** In Progress (started 2026-05-26)
**Goal:** Concentrate all AI work into one focused sprint, then build the Weekly Review feature (which depends on the AI compression pipeline).

---

## Why a dedicated AI sprint

User direction (2026-05-25): AI debugging is high-risk and time-consuming. Isolating it prevents AI churn from blocking unrelated work.

## Scope

### AI foundation (migrated out of Sprint 4)
| # | Task | Notes |
|---|------|-------|
| 1 | Audit `compressJournalWeek` against all three providers (Anthropic / OpenAI / Gemini) — make sure each call succeeds end-to-end | Verify model IDs, request shape, error surfaces |
| 2 | AI Chat — verify context injection (tasks/projects/journal) works for plural forms, present-day data, and no-data states | Pull from real vault, not mocks |
| 3 | AI Chat — fix all known regressions: empty responses, hung "thinking" state, swallowed errors | Visible error surface |
| 4 | AI Chat — message persistence: save conversations to vault, load history on return | Sprint 4 carryover |
| 5 | AI Lab — keep as developer-only test surface; verify rate / export / inspect still work | Behind /ai-lab |
| 6 | AI memory storage policy — finalize `99 - System/ai-memory/` schema, frontmatter, naming | Document in `docs/architecture.md` |
| 7 | Honest-AI system prompts — no hallucinated vault claims, no fabricated reads | Already enforced — confirm |

### Weekly Review (depends on AI items above)
| # | Task | Notes |
|---|------|-------|
| 8 | Replace `WeeklyReviewPage` placeholder with real Mon–Sun grid | Currently shows "Sprint 6" placeholder text |
| 9 | Per-day cells: date label, mood/energy badges, ~80-char excerpt or "No entry" | Read from journal index |
| 10 | Stats row: entries / 7, average mood, average energy (skipping nulls) | |
| 11 | Active projects list (reuse `useDashboardStats`) | |
| 12 | Week navigation: previous / next week | |
| 13 | "Compress with AI" button — disabled with tooltip when no API key | Depends on item 1 |
| 14 | Render compressed summary in scrollable container; persist to `99 - System/ai-memory/YYYY-Www.md` | |

### Bugfixes & improvements (added 2026-05-26)
| # | Task | Notes |
|---|------|-------|
| 15 | AI Chat — conversation survives tab switching | Move messages to zustand in-memory store so unmount/remount doesn't erase them |
| 16 | AI system prompt — shift from summarizer to proactive planner | Suggest new tasks, plan next week, treat journal as read-only context about the user — not content to echo back |

## Out of scope
- Function calling / AI tool use (later sprint)
- Onboarding wizard (later sprint)
- Inbox / quick-capture (later sprint)
- Workout / nutrition vault integration (later sprint)

## File map (anticipated)
| File | Change |
|------|--------|
| `app/src/features/weekly-review/WeeklyReviewPage.tsx` | Replace placeholder with real implementation |
| `app/src/features/weekly-review/WeekGrid.tsx` | new |
| `app/src/features/weekly-review/WeekStats.tsx` | new |
| `app/src/features/weekly-review/WeekNavigator.tsx` | new |
| `app/src/shared/ai/compressJournalWeek.ts` | audit + bugfix |
| `app/src/features/ai-chat/AiChatPage.tsx` | persistence + bugfix |
| `app/src/shared/ai/aiChat.ts` (or equivalent) | audit |
| `docs/architecture.md` | document AI memory schema |

## Open questions
- Should the Weekly Review week start on Monday or Sunday? (Confirm with user — currently Mon)
- Where should chat history live in the vault? (Proposed: `99 - System/ai-chats/YYYY-MM-DD.md`)
