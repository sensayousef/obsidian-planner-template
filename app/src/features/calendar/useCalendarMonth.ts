import { useMemo } from "react";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { countTasksInBody, countHabitsInBody } from "../../shared/lib/dailyFile";

export interface DayInfo {
  hasNote: boolean;
  mood: number | null;
  energy: number | null;
  taskCount: number;
  habitCount: number;
}

export function useCalendarMonth(year: number, month: number): Map<string, DayInfo> {
  const state = useVaultFiles("daily");

  return useMemo(() => {
    const map = new Map<string, DayInfo>();
    if (state.status !== "ready") return map;

    for (const file of state.files) {
      const match = file.path.match(/(\d{4}-\d{2}-\d{2})\.md$/);
      if (!match) continue;

      const isoDate = match[1];
      const [y, m] = isoDate.split("-").map(Number);
      if (y !== year || m - 1 !== month) continue;

      let mood: number | null = null;
      let energy: number | null = null;
      if (file.frontmatter_json) {
        try {
          const fm = JSON.parse(file.frontmatter_json) as Record<string, unknown>;
          mood = typeof fm.mood === "number" ? fm.mood : null;
          energy = typeof fm.energy === "number" ? fm.energy : null;
        } catch {
          // ignore malformed frontmatter
        }
      }

      map.set(isoDate, {
        hasNote: true,
        mood,
        energy,
        taskCount: countTasksInBody(file.body),
        habitCount: countHabitsInBody(file.body),
      });
    }

    return map;
  }, [state, year, month]);
}
