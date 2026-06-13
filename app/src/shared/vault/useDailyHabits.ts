import { useCallback, useEffect, useState } from "react";
import { useAppStore } from "../lib/store";
import { toISODate } from "../lib/dates";
import { readVaultFile, writeVaultFile, journalFilePath } from "../services/vaultService";
import { parseFrontmatter, composeFrontmatter } from "../lib/frontmatter";
import {
  extractSections,
  joinSections,
  parseHabitLines,
  toggleHabitInSection,
  ensureHabitInSection,
} from "../lib/dailyFile";
import { isHabitDueOn, type HabitSchedule } from "../lib/habitSchedule";
import type { Habit } from "./useHabits";

export interface DailyHabitEntry {
  id: string;
  name: string;
  done: boolean;
  schedule: HabitSchedule;
}

type DailyHabitsState =
  | { status: "loading" }
  | { status: "no-vault" }
  | { status: "ready"; entries: DailyHabitEntry[] }
  | { status: "error"; message: string };

export function useDailyHabits(date: Date, habitDefs: Habit[]) {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const vaultVersion = useAppStore((s) => s.vaultVersion);
  const [state, setState] = useState<DailyHabitsState>({ status: "loading" });

  // Use a string primitive as the date dependency to avoid unstable Date references.
  const isoDate = toISODate(date);

  const load = useCallback(async () => {
    if (!vaultPath) { setState({ status: "no-vault" }); return; }

    // Reconstruct from the stable isoDate string so this function has no
    // Date-object dependency (Date objects are new references each render).
    const dateObj = new Date(isoDate + "T00:00:00");
    const dueHabits = habitDefs.filter((h) => isHabitDueOn(h.schedule, h.createdAt, dateObj));

    if (dueHabits.length === 0) {
      setState({ status: "ready", entries: [] });
      return;
    }

    const filePath = journalFilePath(vaultPath, isoDate);
    let habitsSection = "";
    try {
      const raw = await readVaultFile(filePath);
      const { body } = parseFrontmatter(raw);
      habitsSection = extractSections(body).habitsSection;
    } catch { /* day file doesn't exist yet — that's fine */ }

    const lineMap = new Map(
      parseHabitLines(habitsSection).map((l) => [l.id, l]),
    );

    const entries: DailyHabitEntry[] = dueHabits.map((h) => ({
      id: h.id,
      name: h.name,
      done: lineMap.get(h.id)?.done ?? false,
      schedule: h.schedule,
    }));

    setState({ status: "ready", entries });
  }, [vaultPath, isoDate, habitDefs]);

  useEffect(() => { void load(); }, [load, vaultVersion]);

  const toggle = useCallback(async (habitId: string) => {
    if (!vaultPath) return;
    const habitDef = habitDefs.find((h) => h.id === habitId);
    if (!habitDef) return;

    const filePath = journalFilePath(vaultPath, isoDate);
    let raw = "";
    try { raw = await readVaultFile(filePath); } catch { /* new file */ }

    const { meta, body } = parseFrontmatter(raw);
    const { journalText, tasksSection, habitsSection } = extractSections(body);
    const withHabit = ensureHabitInSection(habitsSection, habitId, habitDef.name);
    const newHabitsSection = toggleHabitInSection(withHabit, habitId);
    const newBody = joinSections(journalText, tasksSection, newHabitsSection);
    const fullMeta = Object.keys(meta).length > 0
      ? meta
      : { type: "journal", date: isoDate, mood: "", energy: "", private: false };

    await writeVaultFile(filePath, composeFrontmatter(fullMeta, newBody), vaultPath);

    // Optimistic flip — no need to re-read the file.
    setState((prev) => {
      if (prev.status !== "ready") return prev;
      return {
        ...prev,
        entries: prev.entries.map((e) =>
          e.id === habitId ? { ...e, done: !e.done } : e,
        ),
      };
    });
  }, [vaultPath, isoDate, habitDefs]);

  return { state, toggle };
}
