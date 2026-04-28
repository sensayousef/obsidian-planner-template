# Personal Planner Vault

## About This Vault
A comprehensive personal planning system for the vault owner. Contains all information needed to generate daily schedules, track projects, plan meals, and help with planning decisions.

> **First time here?** Run the onboarding setup: open this vault in Claude Code and say **"run setup"**. Claude will ask you questions and populate this file automatically.

## Folder Structure
- `00 - Raw/`: Unprocessed uploads, pastes, screenshots — staging area only. Nothing useful lives here long-term.
- `01 - Daily/`: Daily notes organised as `YYYY/MM - Month/Wxx/YYYY-MM-DD Day.md` (e.g. `2026/04 - April/W16/2026-04-15 Wed.md`)
  - `Weekly Reviews/`: End-of-week review notes (template: `90 - Templates/Weekly Review.md`)
- `02 - Projects/`: Active personal projects
- `03 - Areas/`: Ongoing life areas (Learning, Health & Fitness, Nutrition, Finance, etc.)
- `04 - Knowledge/`: Reference material, learnings, resources
- `05 - Archive/`: Completed projects and inactive notes
- `90 - Templates/`: Reusable note structures
- `99 - System/`: Vault configuration and AI instructions (CLAUDE.md, Onboarding, Reminders)

The active vault (`01` – `05`, `90`, `99`) contains **only useful files**. Any orphan goes to `00 - Raw/`.

## Daily Rhythm
- **Wake**: {{WAKE_TIME}}
- **In bed / wind down**: {{WIND_DOWN_TIME}}
- **Sleep**: {{SLEEP_TIME}}

When planning a day, the schedule runs {{WAKE_TIME}} → {{SLEEP_TIME}}.

---

## Personal Profile
- **Name**: {{USER_NAME}}
- **Age**: {{USER_AGE}}
- **Occupation**: {{USER_OCCUPATION}}
- **Location**: {{USER_LOCATION}}

---

## Health & Fitness Profile

### Workout
- **Schedule**: {{GYM_SCHEDULE}} (e.g. Push/Pull/Legs/Rest, Upper/Lower, Full Body)
- **Current Rotation Start**: {{GYM_ROTATION_START}}
- **Facility**: {{GYM_NAME}}

See: `03 - Areas/Health & Fitness/Gym/`

### Nutrition Goals
- **Goal**: {{NUTRITION_GOAL}}
- **Daily Calories**: {{CALORIE_TARGET}}
- **Protein**: {{PROTEIN_TARGET}}
- **Carbs**: {{CARBS_TARGET}}
- **Fats**: {{FATS_TARGET}}
- **Meals per day**: {{MEALS_PER_DAY}}
- **Diet**: {{DIET_TYPE}}

See: `03 - Areas/Nutrition/`

---

## Learning Profile

### Current Courses
| Code | Course | Lecturer |
|------|--------|----------|
| | | |
| | | |

### Weekly Schedule
See: `03 - Areas/Learning/University/Schedule.md`

### Assignment Tracking
See: `03 - Areas/Learning/University/Assignments.md`

### Exam Schedule
See: `03 - Areas/Learning/University/Exams.md`

---

## Active Projects

See: `02 - Projects/`

---

## Hobbies
See: `03 - Areas/Personal/Hobbies.md`

## Personal Goals
See: `03 - Areas/Personal/Goals.md`

---

## Career Goals

- **Direction**: {{CAREER_PATH}} (e.g. entrepreneurship, engineering, design, academia)
- **Short-term**: {{CAREER_SHORT_TERM_GOAL}}
- **Long-term**: {{CAREER_LONG_TERM_VISION}}

See: `03 - Areas/Career/Overview.md`

---

## Finance Profile

- **Monthly income**: {{MONTHLY_INCOME}}
- **Key spending categories**: {{SPENDING_CATEGORIES}}
- **Savings target**: {{SAVINGS_TARGET}}

See: `03 - Areas/Finance/Overview.md`

---

# Schedule System

## How to Generate Daily Schedule

When asked to plan a day, follow this exact process:

### Step 1: Get the Date
- Identify the date being planned
- Determine day of week

### Step 2: Learning Schedule
- Read `03 - Areas/Learning/University/Schedule.md`
- List all classes/sessions for that day with time, course, location

### Step 3: Workout Rotation
- Read `03 - Areas/Health & Fitness/Gym/Schedule.md`
- Determine today's workout type (e.g. Push, Pull, Legs, Rest)
- Note the focus only — the full routine is managed in `Routine.md`

### Step 4: Daily Rituals / Anchors
- Reference any fixed daily anchors from the user's profile (prayer times, meditation, walks)

### Step 5: Meals
- Read `03 - Areas/Nutrition/Weekly Plan.md`
- List meals for the day with calorie and protein targets

### Step 6: Projects
- Check `02 - Projects/` for active tasks
- List any project work that should be done

### Step 7: Hobbies
- Read `03 - Areas/Personal/Hobbies.md`
- Include hobby time blocks if appropriate

### Step 8: Compile Schedule
Output a time-block daily plan structured as:
1. Daily rituals table (top, prominent)
2. Hour-by-hour schedule table with ritual anchors woven in alongside classes, workout, meals, and tasks
3. Fitness: day type + time slot + single checkbox (no exercise list — separate app handles that)
4. Nutrition: meal table with calorie/protein targets
5. Learning: classes table + task list
6. Tasks: flat checklist
7. Notes: morning + evening fields

## Workout Rotation Calculation

Rotation started {{GYM_ROTATION_START}}:

To calculate any date: `(Target Date - Start Date) % {{ROTATION_CYCLE_LENGTH}}`

Update `03 - Areas/Health & Fitness/Gym/Schedule.md` if rotation is adjusted.

## Meal Planning

### Daily Targets
- Calories: {{CALORIE_TARGET}}
- Protein: {{PROTEIN_TARGET}}
- Carbs: {{CARBS_TARGET}}
- Fats: {{FATS_TARGET}}

### Meal Timing
- Adjust meal times around classes, workout, and sleep schedule

---

# Conventions

## File Naming
- Descriptive titles, no special characters.
- Dates in `YYYY-MM-DD` format.
- **Daily notes**: filename is `YYYY-MM-DD Day.md` where `Day` is `Mon`/`Tue`/`Wed`/`Thu`/`Fri`/`Sat`/`Sun`. Stored under `01 - Daily/YYYY/MM - MonthName/Wxx/`. `Wxx` is the ISO week number (e.g. `W16`).

## Links
- Use wikilinks `[[like this]]` for internal references — meals link to recipes, courses link to course pages, projects link to project overviews, workout days link to `Routine.md`.
- Wire up every connection you can: daily → course/project/meal, exam → course, project → related course, etc.
- Use relative paths for files in same vault.

## Raw Processing
When asked to "process raw" or similar:
1. List every file in `00 - Raw/`.
2. For each: **integrate** (merge into existing vault file), **relocate** (move to proper folder), or **discard** (delete redundant).
3. Leave `00 - Raw/` empty except its README.
4. Report what was done and why.

## Frontmatter
All notes should include frontmatter:
```yaml
---
type: [daily|project|area|note]
status: [active|planned|completed]
date: YYYY-MM-DD
---
```

## Tags
Use minimal tags:
- `#urgent` for time-sensitive
- `#waiting` for waiting on others
- `#review` for items needing review

---

# Reminders

See: `99 - System/Reminders.md`

---

# Emergency Adjustments

## If Sick
- Pause workout rotation (mark as rest)
- Reduce calories slightly if not eating normally
- Prioritize rest and recovery

## If Missed Workout
- Continue rotation from where left off
- Don't try to "catch up" — just resume

## If Schedule Changes
- Update `03 - Areas/Learning/University/Schedule.md` immediately
- Update CLAUDE.md if major changes

---

End of Vault Instructions
