const TASKS_HEADER = "## Tasks";

const CHECKBOX_RE = /^- \[([ xX])\] .+$/;

/**
 * Splits a daily note body into the narrative journal text and the tasks
 * section (everything from "## Tasks" onward). The two sections are stored
 * in the same file but kept strictly independent so editing one never
 * affects the other.
 *
 * Legacy files (written before the ## Tasks section was introduced) may have
 * checkbox lines mixed into the body. Those are auto-detected and separated
 * on every read so the first write migrates the file to the new format.
 */
export function extractSections(body: string): {
  journalText: string;
  tasksSection: string;
} {
  // Modern format: explicit ## Tasks section header
  const marker = "\n" + TASKS_HEADER;
  const idx = body.indexOf(marker);
  if (idx !== -1) {
    return {
      journalText: body.slice(0, idx),
      tasksSection: body.slice(idx + 1),
    };
  }
  if (body.trimStart().startsWith(TASKS_HEADER)) {
    return { journalText: "", tasksSection: body.trimStart() };
  }

  // Legacy format: checkbox lines mixed into the body. Auto-separate them.
  if (CHECKBOX_RE.test(body)) {
    const journalLines: string[] = [];
    const taskLines: string[] = [];
    for (const line of body.split("\n")) {
      if (CHECKBOX_RE.test(line)) taskLines.push(line);
      else journalLines.push(line);
    }
    const tasksSection = taskLines.length > 0
      ? TASKS_HEADER + "\n" + taskLines.join("\n")
      : "";
    return { journalText: journalLines.join("\n"), tasksSection };
  }

  return { journalText: body, tasksSection: "" };
}

/** Reassembles journal text and tasks section into a single body string. */
export function joinSections(journalText: string, tasksSection: string): string {
  const j = journalText.trimEnd();
  if (!tasksSection) return j;
  return (j ? j + "\n\n" : "") + tasksSection;
}

/** Parses checkbox lines from a tasks section string. */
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
