const TASKS_HEADER = "## Tasks";
const HABITS_HEADER = "## Habits";

const CHECKBOX_RE = /^- \[([ xX])\] .+$/;

/**
 * Splits a daily note body into three independent sections: the narrative
 * journal text, the tasks section, and the habits section.
 *
 * Layout order in the file: journalText → ## Tasks → ## Habits
 *
 * Legacy files (written before section headers existed) may have checkbox
 * lines mixed into the body. Those are auto-detected and separated as tasks
 * on every read so the first write migrates the file to the new format.
 */
export function extractSections(body: string): {
  journalText: string;
  tasksSection: string;
  habitsSection: string;
} {
  // Find ## Habits first so we can split tasks/habits cleanly.
  const habitsMarker = "\n" + HABITS_HEADER;
  const habitsIdx = body.indexOf(habitsMarker);
  let preHabits = body;
  let habitsSection = "";

  if (habitsIdx !== -1) {
    preHabits = body.slice(0, habitsIdx);
    habitsSection = body.slice(habitsIdx + 1); // drop leading \n
  } else if (body.trimStart().startsWith(HABITS_HEADER)) {
    preHabits = "";
    habitsSection = body.trimStart();
  }

  // Now extract tasks from the pre-habits chunk.
  const tasksMarker = "\n" + TASKS_HEADER;
  const tasksIdx = preHabits.indexOf(tasksMarker);

  if (tasksIdx !== -1) {
    return {
      journalText: preHabits.slice(0, tasksIdx),
      tasksSection: preHabits.slice(tasksIdx + 1),
      habitsSection,
    };
  }
  if (preHabits.trimStart().startsWith(TASKS_HEADER)) {
    return { journalText: "", tasksSection: preHabits.trimStart(), habitsSection };
  }

  // Legacy format: checkbox lines mixed into body — auto-separate as tasks.
  if (CHECKBOX_RE.test(preHabits)) {
    const journalLines: string[] = [];
    const taskLines: string[] = [];
    for (const line of preHabits.split("\n")) {
      if (CHECKBOX_RE.test(line)) taskLines.push(line);
      else journalLines.push(line);
    }
    const tasksSection = taskLines.length > 0
      ? TASKS_HEADER + "\n" + taskLines.join("\n")
      : "";
    return { journalText: journalLines.join("\n"), tasksSection, habitsSection };
  }

  return { journalText: preHabits, tasksSection: "", habitsSection };
}

/**
 * Reassembles journal text, tasks section, and habits section into a single
 * body string. Each section present is separated by a blank line.
 */
export function joinSections(
  journalText: string,
  tasksSection: string,
  habitsSection = ""
): string {
  const parts: string[] = [];
  const j = journalText.trimEnd();
  if (j) parts.push(j);
  if (tasksSection) parts.push(tasksSection);
  if (habitsSection) parts.push(habitsSection);
  return parts.join("\n\n");
}

// ── Tasks ──────────────────────────────────────────────────────────────────────

export interface DailyTask {
  id: string;
  text: string;
  done: boolean;
}

export function parseTaskLines(tasksSection: string): DailyTask[] {
  const tasks: DailyTask[] = [];
  let idx = 0;
  for (const line of tasksSection.split("\n")) {
    const m = line.match(/^- \[([ xX])\] (.+)$/);
    if (m) tasks.push({ id: String(idx++), text: m[2].trim(), done: m[1] !== " " });
  }
  return tasks;
}

export function toggleTaskInSection(tasksSection: string, taskId: string): string {
  let idx = 0;
  return tasksSection.split("\n").map((line) => {
    const m = line.match(/^(- \[)([ xX])(\] .+)$/);
    if (m) {
      if (String(idx++) === taskId) return m[1] + (m[2] === " " ? "x" : " ") + m[3];
    }
    return line;
  }).join("\n");
}

export function removeTaskFromSection(tasksSection: string, taskId: string): string {
  let idx = 0;
  return tasksSection.split("\n").filter((line) => {
    const m = line.match(/^- \[([ xX])\] .+$/);
    if (m) return String(idx++) !== taskId;
    return true;
  }).join("\n");
}

export function addTaskToSection(tasksSection: string, text: string): string {
  const base = tasksSection ? tasksSection.trimEnd() : TASKS_HEADER;
  return base + "\n- [ ] " + text;
}

// ── Habits ─────────────────────────────────────────────────────────────────────

export interface DailyHabitLine {
  id: string;
  name: string;
  done: boolean;
}

const HABIT_LINE_RE = /^- \[([ xX])\] habit:(\S+) (.+)$/;

export function parseHabitLines(habitsSection: string): DailyHabitLine[] {
  const result: DailyHabitLine[] = [];
  for (const line of habitsSection.split("\n")) {
    const m = line.match(HABIT_LINE_RE);
    if (m) result.push({ done: m[1] !== " ", id: m[2], name: m[3].trim() });
  }
  return result;
}

export function toggleHabitInSection(habitsSection: string, habitId: string): string {
  return habitsSection.split("\n").map((line) => {
    const m = line.match(/^(- \[)([ xX])(\] habit:\S+ .+)$/);
    if (m) {
      const idMatch = line.match(/habit:(\S+)/);
      if (idMatch?.[1] === habitId) {
        return m[1] + (m[2] === " " ? "x" : " ") + m[3];
      }
    }
    return line;
  }).join("\n");
}

export function addHabitToSection(
  habitsSection: string,
  habitId: string,
  habitName: string
): string {
  const base = habitsSection ? habitsSection.trimEnd() : HABITS_HEADER;
  return base + `\n- [ ] habit:${habitId} ${habitName}`;
}

export function removeHabitFromSection(habitsSection: string, habitId: string): string {
  return habitsSection.split("\n").filter((line) => {
    const m = line.match(HABIT_LINE_RE);
    if (m) return m[2] !== habitId;
    return true;
  }).join("\n");
}

export function ensureHabitInSection(
  habitsSection: string,
  habitId: string,
  habitName: string
): string {
  const existing = parseHabitLines(habitsSection);
  if (existing.some((h) => h.id === habitId)) return habitsSection;
  return addHabitToSection(habitsSection, habitId, habitName);
}

// ── Count helpers (operate on full body, not pre-split sections) ──────────────

export function countTasksInBody(body: string): number {
  const { tasksSection } = extractSections(body);
  return parseTaskLines(tasksSection).length;
}

export function countHabitsInBody(body: string): number {
  const { habitsSection } = extractSections(body);
  return parseHabitLines(habitsSection).length;
}
