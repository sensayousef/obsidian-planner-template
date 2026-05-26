# Active Sprints

> Claude reads this on session start to know which sprint files to load.
> One line per active sprint. Remove a line when the sprint is complete.

| Sprint | File | Goal |
|--------|------|------|
| 5 (planned) | `tasks/sprints/sprint-05-ai-and-weekly-review.md` | All AI work + Weekly Review (kept together — Weekly Review depends on AI compression) |
| 6 (planned) | `tasks/sprints/sprint-06-claude-cli-integration.md` | Claude CLI subscription integration — spawn `claude` subprocess, user-consented API key fallback |

---

> When a sprint ends:
> 1. Move the sprint file to `tasks/archive/`
> 2. Remove its row from this table
> 3. Update `.context/current.md`
