import { useCallback, useEffect, useState } from "react";
import { useAppStore } from "../lib/store";
import { toISODate } from "../lib/dates";
import { readVaultFile, writeVaultFile, journalFilePath } from "../services/vaultService";
import { parseFrontmatter, composeFrontmatter } from "../lib/frontmatter";
import {
  type DailyTask,
  extractSections,
  joinSections,
  parseTaskLines,
  toggleTaskInSection,
  removeTaskFromSection,
  addTaskToSection,
} from "../lib/dailyFile";

export type { DailyTask };

type TasksState =
  | { status: "loading" }
  | { status: "no-vault" }
  | { status: "ready"; tasks: DailyTask[] }
  | { status: "error"; message: string };

export function useDailyTasks(date: Date) {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const vaultVersion = useAppStore((s) => s.vaultVersion);
  const [state, setState] = useState<TasksState>({ status: "loading" });
  const isoDate = toISODate(date);

  const load = useCallback(async () => {
    if (!vaultPath) { setState({ status: "no-vault" }); return; }
    const filePath = journalFilePath(vaultPath, isoDate);
    try {
      const raw = await readVaultFile(filePath);
      const { body } = parseFrontmatter(raw);
      const { tasksSection } = extractSections(body);
      setState({ status: "ready", tasks: parseTaskLines(tasksSection) });
    } catch {
      setState({ status: "ready", tasks: [] });
    }
  }, [vaultPath, isoDate]);

  useEffect(() => { void load(); }, [load, vaultVersion]);

  const mutate = useCallback(async (transform: (tasksSection: string) => string) => {
    if (!vaultPath) return;
    const filePath = journalFilePath(vaultPath, isoDate);
    let raw = "";
    try { raw = await readVaultFile(filePath); } catch { /* new file */ }
    const { meta, body } = parseFrontmatter(raw);
    const { journalText, tasksSection, habitsSection } = extractSections(body);
    const newTasksSection = transform(tasksSection);
    const newBody = joinSections(journalText, newTasksSection, habitsSection);
    const fullMeta = Object.keys(meta).length > 0
      ? meta
      : { type: "journal", date: isoDate, mood: "", energy: "", private: false };
    const content = composeFrontmatter(fullMeta, newBody);
    await writeVaultFile(filePath, content, vaultPath);
    setState({ status: "ready", tasks: parseTaskLines(newTasksSection) });
  }, [vaultPath, isoDate]);

  const toggle = useCallback(
    (id: string) => mutate((s) => toggleTaskInSection(s, id)),
    [mutate]
  );
  const remove = useCallback(
    (id: string) => mutate((s) => removeTaskFromSection(s, id)),
    [mutate]
  );
  const add = useCallback(
    (text: string) => mutate((s) => addTaskToSection(s, text)),
    [mutate]
  );

  return { state, toggle, remove, add };
}
