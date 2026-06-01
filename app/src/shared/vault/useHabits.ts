import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppStore } from "../lib/store";
import { readVaultFile, writeVaultFile } from "../services/vaultService";
import { VAULT_FOLDERS } from "./folders";
import { type HabitSchedule, normalizeSchedule } from "../lib/habitSchedule";

export type { HabitSchedule };

export interface Habit {
  id: string;
  name: string;
  schedule: HabitSchedule;
  createdAt: string;
  archived: boolean;
}

const HABITS_FILE = `${VAULT_FOLDERS.system}/habits.json`;

function habitsFilePath(vaultPath: string): string {
  return `${vaultPath}/${HABITS_FILE}`;
}

// Handles both the new shape and old records that had targetCount/targetWindowDays.
function normalizeHabit(raw: unknown): Habit {
  const h = raw as Record<string, unknown>;
  return {
    id: String(h.id ?? ""),
    name: String(h.name ?? ""),
    schedule: normalizeSchedule(h.schedule),
    createdAt: String(h.createdAt ?? new Date().toISOString().slice(0, 10)),
    archived: Boolean(h.archived),
  };
}

function parseHabitsJson(raw: string): Habit[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(normalizeHabit);
  } catch { /* empty or corrupt file */ }
  return [];
}

type HabitsState =
  | { status: "loading" }
  | { status: "no-vault" }
  | { status: "ready"; habits: Habit[] }
  | { status: "error"; message: string };

export function useHabits() {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const vaultVersion = useAppStore((s) => s.vaultVersion);
  const [state, setState] = useState<HabitsState>({ status: "loading" });

  const load = useCallback(async () => {
    if (!vaultPath) { setState({ status: "no-vault" }); return; }
    try {
      const raw = await readVaultFile(habitsFilePath(vaultPath));
      setState({ status: "ready", habits: parseHabitsJson(raw) });
    } catch {
      setState({ status: "ready", habits: [] });
    }
  }, [vaultPath]);

  useEffect(() => { void load(); }, [load, vaultVersion]);

  const save = useCallback(async (habits: Habit[]) => {
    if (!vaultPath) return;
    await writeVaultFile(
      habitsFilePath(vaultPath),
      JSON.stringify(habits, null, 2),
      vaultPath,
    );
    setState({ status: "ready", habits });
  }, [vaultPath]);

  const addHabit = useCallback(async (name: string, schedule: HabitSchedule): Promise<Habit> => {
    const current = state.status === "ready" ? state.habits : [];
    const habit: Habit = {
      id: `h${Date.now()}`,
      name: name.trim(),
      schedule,
      createdAt: new Date().toISOString().slice(0, 10),
      archived: false,
    };
    await save([...current, habit]);
    return habit;
  }, [state, save]);

  const renameHabit = useCallback(async (id: string, newName: string) => {
    if (state.status !== "ready") return;
    await save(state.habits.map((h) => h.id === id ? { ...h, name: newName.trim() } : h));
  }, [state, save]);

  const archiveHabit = useCallback(async (id: string) => {
    if (state.status !== "ready") return;
    await save(state.habits.map((h) => h.id === id ? { ...h, archived: true } : h));
  }, [state, save]);

  const unarchiveHabit = useCallback(async (id: string) => {
    if (state.status !== "ready") return;
    await save(state.habits.map((h) => h.id === id ? { ...h, archived: false } : h));
  }, [state, save]);

  // Stable reference: only recomputes when the underlying habits array changes.
  // This is critical — an unstable reference here causes useDailyHabits to
  // re-fire its load effect on every render, freezing the UI.
  const habits = useMemo(
    () => (state.status === "ready" ? state.habits : []),
    [state],
  );
  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived),
    [habits],
  );

  return { state, habits, activeHabits, addHabit, renameHabit, archiveHabit, unarchiveHabit };
}
