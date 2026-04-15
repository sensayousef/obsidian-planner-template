# Personal Planner — Claude Code Template

A structured personal planning vault that works with Claude Code to generate daily schedules, track projects, manage fitness and nutrition, and keep your life organised.

---

## What You Get

- **Daily planning** — hour-by-hour schedule generation based on your classes, workouts, meals, and tasks
- **Project tracking** — overview files for each active project
- **Fitness & nutrition** — workout rotation tracking, meal planning, macro targets
- **Learning** — course tracking, exam schedules, assignment deadlines
- **Weekly reviews** — structured reflection and planning
- **Guided onboarding** — Claude asks you questions and sets everything up automatically

---

## Prerequisites

- [Claude Code](https://claude.ai/code) (CLI or VS Code extension)
- [Obsidian](https://obsidian.md) (optional — for navigating the vault as linked notes)

---

## Quick Start

```bash
# 1. Clone this repo
git clone https://github.com/your-username/personal-planner.git
cd personal-planner

# 2. Open in Claude Code
# (or open the folder in VS Code with the Claude Code extension)

# 3. Run the guided setup
# Type this in the Claude Code chat:
run setup
```

Claude will ask you ~20 questions across 8 sections and populate the entire system in one pass.

---

## Day-to-Day Commands

Once set up, just talk to Claude naturally:

| Say this | What happens |
|----------|--------------|
| `plan today` | Full daily schedule for today |
| `plan Monday` / `plan 2026-05-01` | Schedule for a specific day |
| `weekly review` | Creates a weekly reflection note |
| `process raw` | Files everything in `00 - Raw/` into the right folders |

---

## Folder Structure

```
00 - Raw/          Drop files here — Claude files them on request
01 - Daily/        Daily notes organised by year / month / week
02 - Projects/     One folder per active project
03 - Areas/        Life areas: Health, Learning, Nutrition, Personal, etc.
04 - Knowledge/    Reference notes and learnings
05 - Archive/      Completed projects and old notes
90 - Templates/    Reusable note structures
99 - System/       Vault config + Claude instructions (CLAUDE.md)
```

---

## Customisation

The system adapts to you during onboarding — it can skip sections that don't apply:

- Not a student? The university section is skipped.
- Don't work out? The gym rotation is removed.
- No dietary restrictions? Nutrition targets are set to your goal and bodyweight.
- Different daily rituals? Prayer times, meditation anchors, or walks are all supported.

After onboarding you can manually edit any file in `99 - System/` or `03 - Areas/` to adjust your setup.

---

## Manual Setup

If you prefer to set up manually instead of using `run setup`, see [99 - System/Setup Guide.md](99%20-%20System/Setup%20Guide.md).

---

## License

MIT — use it, fork it, share it.
