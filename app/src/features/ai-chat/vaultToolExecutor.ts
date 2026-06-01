import { invoke } from "@tauri-apps/api/core";
import type { DetectedToolUse } from "../../shared/ai/toolSchemas";
import type { ToolAction } from "../../shared/ai/chatTypes";
import type { ToolExecutionResult } from "../../shared/ai/toolOrchestrator";
import { toISODate } from "../../shared/lib/dates";
import { readVaultFile, writeVaultFile, journalFilePath } from "../../shared/services/vaultService";
import { parseFrontmatter, composeFrontmatter } from "../../shared/lib/frontmatter";
import {
  extractSections,
  joinSections,
  parseHabitLines,
  ensureHabitInSection,
  toggleHabitInSection,
} from "../../shared/lib/dailyFile";
import { VAULT_FOLDERS } from "../../shared/vault/folders";
import type { Habit } from "../../shared/vault/useHabits";

type ToolHandler = (toolUse: DetectedToolUse, vaultPath: string) => Promise<ToolExecutionResult>;

const TOOL_HANDLERS: Record<string, ToolHandler> = {
  add_task: executeAddTask,
  toggle_habit: executeToggleHabit,
};

/**
 * Dispatches a vault tool call to the appropriate handler.
 * Responsibility: dispatch only — no React, no store.
 */
export async function executeVaultTool(
  toolUse: DetectedToolUse,
  vaultPath: string
): Promise<ToolExecutionResult> {
  if (!vaultPath) throw new Error("No vault path configured");

  const handler = TOOL_HANDLERS[toolUse.name];
  if (!handler) throw new Error(`Unknown tool: ${toolUse.name}`);

  return handler(toolUse, vaultPath);
}

async function executeAddTask(
  toolUse: DetectedToolUse,
  vaultPath: string
): Promise<ToolExecutionResult> {
  const date = toolUse.input.date || toISODate(new Date());
  const task = toolUse.input.task;

  if (!task) throw new Error("add_task: missing task parameter");

  await invoke("add_task", { date, task, vaultPath });

  const action: ToolAction = { toolName: "add_task", date, task };

  return {
    toolUseId: toolUse.id,
    content: `Task added to ${date}: "${task}"`,
    action,
  };
}

async function loadHabits(vaultPath: string): Promise<Habit[]> {
  try {
    const raw = await readVaultFile(`${vaultPath}/${VAULT_FOLDERS.system}/habits.json`);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Habit[];
  } catch { /* no habits file yet */ }
  return [];
}

async function executeToggleHabit(
  toolUse: DetectedToolUse,
  vaultPath: string
): Promise<ToolExecutionResult> {
  const date = toolUse.input.date || toISODate(new Date());
  const habitNameInput = toolUse.input.habit_name;

  if (!habitNameInput) throw new Error("toggle_habit: missing habit_name parameter");

  const habits = await loadHabits(vaultPath);
  const habit = habits.find(
    (h) => !h.archived && h.name.toLowerCase() === habitNameInput.toLowerCase()
  );

  if (!habit) {
    return {
      toolUseId: toolUse.id,
      content: `Could not find an active habit named "${habitNameInput}". Available habits: ${
        habits.filter((h) => !h.archived).map((h) => h.name).join(", ") || "none"
      }`,
      action: undefined,
    };
  }

  const filePath = journalFilePath(vaultPath, date);
  let raw = "";
  try { raw = await readVaultFile(filePath); } catch { /* new file */ }
  const { meta, body } = parseFrontmatter(raw);
  const { journalText, tasksSection, habitsSection } = extractSections(body);

  const withHabit = ensureHabitInSection(habitsSection, habit.id, habit.name);
  const newHabitsSection = toggleHabitInSection(withHabit, habit.id);

  const newDoneState = parseHabitLines(newHabitsSection).find((h) => h.id === habit.id)?.done ?? false;

  const newBody = joinSections(journalText, tasksSection, newHabitsSection);
  const fullMeta = Object.keys(meta).length > 0
    ? meta
    : { type: "journal", date, mood: "", energy: "", private: false };
  await writeVaultFile(filePath, composeFrontmatter(fullMeta, newBody), vaultPath);

  const action: ToolAction = {
    toolName: "toggle_habit",
    date,
    task: `${newDoneState ? "✓" : "○"} ${habit.name}`,
  };

  return {
    toolUseId: toolUse.id,
    content: `Habit "${habit.name}" marked as ${newDoneState ? "done" : "not done"} for ${date}.`,
    action,
  };
}
