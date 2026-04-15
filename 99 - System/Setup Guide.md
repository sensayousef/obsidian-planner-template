---
type: system
---

# Setup Guide

## What is this vault?

A structured personal planning system that works with Claude Code (AI assistant) to help you:
- Plan your days with hour-by-hour schedules
- Track projects, assignments, and deadlines
- Monitor fitness and nutrition goals
- Reflect weekly and stay on top of your life

---

## Prerequisites

1. **Claude Code** — [claude.ai/code](https://claude.ai/code) or the VS Code extension
2. **Obsidian** (optional but recommended) — for viewing and navigating the vault as linked notes

---

## First-Time Setup

### Option A — Guided (recommended)

1. Open this folder in Claude Code
2. Type: `run setup`
3. Answer the questions — Claude will populate the entire system for you

### Option B — Manual

1. Edit `99 - System/CLAUDE.md` — replace every `{{PLACEHOLDER}}` with your own values
2. Fill in your courses in `03 - Areas/Learning/University/`
3. Fill in your workout routine in `03 - Areas/Health & Fitness/Gym/`
4. Fill in nutrition targets in `03 - Areas/Nutrition/Goals.md`
5. Add your projects to `02 - Projects/`
6. Fill in `03 - Areas/Personal/Hobbies.md` and `Goals.md`

---

## Day-to-Day Usage

| Command | What it does |
|---------|--------------|
| `plan today` | Generates a full daily schedule for today |
| `plan [date]` | Generates a schedule for a specific date |
| `weekly review` | Creates a weekly reflection note |
| `process raw` | Files everything in `00 - Raw/` into the right places |

---

## Folder Structure

```
00 - Raw/        Staging area — drop anything here temporarily
01 - Daily/      Daily notes by date
02 - Projects/   Active projects
03 - Areas/      Life areas (Health, Learning, Nutrition, etc.)
04 - Knowledge/  Reference notes and learnings
05 - Archive/    Completed / inactive items
90 - Templates/  Reusable note structures
99 - System/     Vault config (this folder)
```

---

## Tips

- Keep `99 - System/Reminders.md` updated with upcoming deadlines — Claude uses it when planning
- Drop files into `00 - Raw/` anytime, then say `process raw` to have Claude file them
- After a major life change (new semester, new job), update `CLAUDE.md` so Claude has accurate context
