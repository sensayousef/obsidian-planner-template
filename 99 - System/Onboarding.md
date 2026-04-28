# Onboarding — Vault Setup Script

> This file is for Claude Code. When the user says **"run setup"**, follow this script exactly.
> After setup is complete, move this file to `05 - Archive/` so it doesn't re-trigger.

---

## How to Run

Read this file when the user says "run setup", "set up my planner", or similar. Use the `AskUserQuestion` tool to ask questions one section at a time. After each section, immediately write the answers into the appropriate vault files by replacing `{{PLACEHOLDER}}` tokens. At the end, generate today's daily note as a first example.

Keep questions friendly and conversational. Multiple-choice where sensible, free text otherwise. Never ask for more than 5 things at once.

---

## Section 1 — Identity
*Writes to: `99 - System/CLAUDE.md`*

Ask the user:
1. What's your name?
2. How old are you?
3. What's your occupation? (e.g. student, software engineer, designer, freelancer)
4. What city/country are you based in?

Then ask:
5. What time do you wake up?
6. What time do you go to sleep?
7. What time do you like to start winding down / getting ready for bed?

**Write:** Replace in `99 - System/CLAUDE.md`:
- `{{USER_NAME}}` → name
- `{{USER_AGE}}` → age
- `{{USER_OCCUPATION}}` → occupation
- `{{USER_LOCATION}}` → city, country
- `{{WAKE_TIME}}` → wake time (HH:MM)
- `{{WIND_DOWN_TIME}}` → wind-down time
- `{{SLEEP_TIME}}` → sleep time

Also update the Daily Planning template (`01 - Daily/Templates/Daily Planning.md`) with the correct wake/sleep times.

---

## Section 2 — Daily Rituals & Anchors
*Writes to: `99 - System/CLAUDE.md`, `01 - Daily/Templates/Daily Planning.md`*

Ask the user:
1. Do you have any fixed daily rituals or anchors that structure your day? (e.g. prayer times, morning meditation, evening walk, journaling)
2. If yes — what are they and roughly what times?

**Write:** Update the "Daily Rituals" table in the Daily Planning template and note ritual anchors in CLAUDE.md under "Daily Rhythm".

If the user observes Islamic prayer times: note their city so Claude can reference Fajr/Dhuhr/Asr/Maghrib/Isha times when planning daily notes.

---

## Section 3 — Health & Fitness
*Writes to: `99 - System/CLAUDE.md`, `03 - Areas/Health & Fitness/Gym/Schedule.md`, `03 - Areas/Health & Fitness/Gym/Routine.md`*

Ask the user:
1. Do you work out / go to the gym? (yes / no / sometimes)

If **yes**:
2. What split do you follow? (PPL — Push/Pull/Legs / Upper-Lower / Full Body / Custom — describe it)
3. How many days per week?
4. What date did your current rotation start? (or: what is today's workout type?)
5. Where do you train? (gym name, home, outdoor — optional)

If **no** or **sometimes**: skip the workout sections entirely, remove gym-related rows from CLAUDE.md.

**Write:**
- `{{GYM_SCHEDULE}}` → split description
- `{{GYM_ROTATION_START}}` → start date
- `{{ROTATION_CYCLE_LENGTH}}` → number of days in one full cycle
- `{{GYM_NAME}}` → facility name (or "Home" / "Outdoor")
- Scaffold `Routine.md` with the user's split structure (empty exercise slots)
- Scaffold `Schedule.md` with the rotation logic

---

## Section 4 — Nutrition
*Writes to: `99 - System/CLAUDE.md`, `03 - Areas/Nutrition/Goals.md`, `03 - Areas/Nutrition/Weekly Plan.md`*

Ask the user:
1. What's your current fitness/nutrition goal? (muscle gain / fat loss / maintain / general health)
2. Any dietary restrictions or preferences? (halal / kosher / vegan / vegetarian / gluten-free / none / other)
3. How many meals do you eat per day?
4. Do you know your daily calorie and protein targets? (if yes: enter them; if no: I can estimate from your bodyweight and goal)

If the user wants auto-calculation:
- Ask for bodyweight (kg or lbs)
- Calculate based on goal:
  - Muscle gain: ~38-40 kcal/kg, 1.8-2.2g protein/kg
  - Fat loss: ~28-32 kcal/kg, 2.0-2.4g protein/kg
  - Maintain: ~33-36 kcal/kg, 1.6-2.0g protein/kg

**Write:**
- `{{NUTRITION_GOAL}}` → goal
- `{{CALORIE_TARGET}}` → kcal range
- `{{PROTEIN_TARGET}}` → g range
- `{{CARBS_TARGET}}` → g range (remainder after protein + fats)
- `{{FATS_TARGET}}` → g range (~25-30% of calories)
- `{{MEALS_PER_DAY}}` → number
- `{{DIET_TYPE}}` → restrictions
- Populate `Goals.md` with these targets
- Create empty meal grid in `Weekly Plan.md`

---

## Section 5 — Learning / University
*Writes to: `03 - Areas/Learning/University/Courses.md`, `Schedule.md`, `Exams.md`*

Ask the user:
1. Are you currently a student? (yes / no)

If **yes**:
2. What are you studying? (degree/course name, institution)
3. List your current subjects/modules — for each: subject name, and lecturer/teacher if known
4. What does your weekly class schedule look like? (day + time + subject, e.g. "Monday 9am — Maths")
5. Do you have any upcoming exams or major deadlines? List them with dates.

**Write:**
- Populate `Courses.md` table with subject list
- Populate `Schedule.md` with weekly grid
- Populate `Exams.md` with exam dates
- Update the courses table in `99 - System/CLAUDE.md`

If **no**: skip the University section in CLAUDE.md, remove from daily template.

---

## Section 6 — Projects
*Writes to: `02 - Projects/`*

Ask the user:
1. Do you have any active personal projects you're working on? (e.g. side project, startup, creative work, freelance client)
2. If yes — list them. For each: project name + one-line description + current status

**Write:** For each project, create `02 - Projects/[Project Name]/Overview.md` from the Project Template, pre-filled with the name, description, and status.

---

## Section 6a — Finance
*Writes to: `03 - Areas/Finance/Overview.md`, `99 - System/CLAUDE.md`*

Ask the user:
1. Do you want to track finances in this planner? (yes / no / basic)
2. What is your approximate monthly income or allowance?
3. What are your main spending categories? (e.g. food, rent, transport, subscriptions)
4. Do you have a savings target per month?

If **no**: skip the Finance section in CLAUDE.md, remove from vault.

**Write:**
- `{{MONTHLY_INCOME}}` → monthly income/allowance
- `{{SPENDING_CATEGORIES}}` → comma-separated list
- `{{SAVINGS_TARGET}}` → monthly savings goal (or "not set")
- Populate `Finance/Overview.md` income and expenses tables

---

## Section 6b — Career Goals
*Writes to: `03 - Areas/Career/Overview.md`, `99 - System/CLAUDE.md`*

Ask the user:
1. What is your current career direction? (e.g. entrepreneurship, software engineering, design, academia, undecided)
2. What is your short-term career goal? (next 1-2 years)
3. What is your long-term vision? (5+ years)

If the user wants to skip: leave Career section with placeholder text.

**Write:**
- `{{CAREER_PATH}}` → direction
- `{{CAREER_SHORT_TERM_GOAL}}` → short-term goal
- `{{CAREER_LONG_TERM_VISION}}` → long-term vision
- Populate `Career/Overview.md` with the user's answers

---

## Section 7 — Hobbies & Goals
*Writes to: `03 - Areas/Personal/Hobbies.md`, `03 - Areas/Personal/Goals.md`*

Ask the user:
1. What are your main hobbies or things you enjoy doing outside of work/study?
2. What are your top 3 personal goals for this year?

**Write:** Populate `Hobbies.md` and `Goals.md` with the user's answers.

---

## Section 8 — Finalise
*Writes to: all files with remaining `{{}}` tokens*

1. Scan all files in the vault for any remaining `{{PLACEHOLDER}}` tokens. Replace or remove any that weren't covered.
2. Move (or delete) this `Onboarding.md` to `05 - Archive/Onboarding.md` so it doesn't re-trigger.
3. Generate today's daily note using the user's answers as a first example. Store it at the correct path: `01 - Daily/YYYY/MM - MonthName/Wxx/YYYY-MM-DD Day.md`.
4. Report to the user:

> "Your planner is set up! Here's what was configured: [brief summary of sections completed]. Tell me **'plan today'** to generate your first full daily schedule, or **'weekly review'** to create a review note."

---

## Notes for Claude

- Be conversational — this is onboarding, not a form. Say something like: *"Let's set up your planner — I'll ask a few questions and then everything will be ready. First, what's your name?"*
- If a section doesn't apply (e.g. the user isn't a student, or doesn't work out), skip it cleanly and remove the relevant placeholder sections from CLAUDE.md.
- Always confirm what was written at the end of each section before moving on.
- If the user wants to skip a section, that's fine — leave the placeholders commented out or removed.
