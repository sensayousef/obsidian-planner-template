import { useEffect, useState } from "react";
import { toISODate, addDays } from "../../shared/lib/dates";
import { readVaultFile, journalFilePath } from "../../shared/services/vaultService";
import { parseFrontmatter } from "../../shared/lib/frontmatter";
import { extractSections, parseHabitLines } from "../../shared/lib/dailyFile";
import { isHabitDueOn } from "../../shared/lib/habitSchedule";
import { useAppStore } from "../../shared/lib/store";
import type { Habit } from "../../shared/vault/useHabits";

export interface HabitScorecardRow {
  id: string;
  name: string;
  days: boolean[];   // index 0 = Monday, 6 = Sunday
  done: number;
  target: number;
  metTarget: boolean;
}

export interface HabitScorecard {
  rows: HabitScorecardRow[];
  habitsMetTarget: number;
  totalHabits: number;
}

async function readDayHabits(
  vaultPath: string,
  date: Date
): Promise<Map<string, boolean>> {
  const result = new Map<string, boolean>();
  try {
    const raw = await readVaultFile(journalFilePath(vaultPath, toISODate(date)));
    const { body } = parseFrontmatter(raw);
    const { habitsSection } = extractSections(body);
    for (const line of parseHabitLines(habitsSection)) {
      result.set(line.id, line.done);
    }
  } catch { /* day has no file */ }
  return result;
}

export function useHabitScorecard(
  mondayDate: Date,
  habitDefs: Habit[]
): { scorecard: HabitScorecard | null; loading: boolean } {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const vaultVersion = useAppStore((s) => s.vaultVersion);
  const [scorecard, setScorecard] = useState<HabitScorecard | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!vaultPath || habitDefs.length === 0) {
      setScorecard(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const week = Array.from({ length: 7 }, (_, i) => addDays(mondayDate, i));

    Promise.all(week.map((d) => readDayHabits(vaultPath, d)))
      .then((dayMaps) => {
        if (cancelled) return;

        const activeHabits = habitDefs.filter((h) => !h.archived);
        const rows: HabitScorecardRow[] = activeHabits.map((h) => {
          const days = dayMaps.map((m) => m.get(h.id) ?? false);
          const done = days.filter(Boolean).length;
          // How many days in this week was the habit scheduled?
          const target = week.filter((d) => isHabitDueOn(h.schedule, h.createdAt, d)).length;
          return {
            id: h.id,
            name: h.name,
            days,
            done,
            target,
            metTarget: done >= target,
          };
        });

        setScorecard({
          rows,
          habitsMetTarget: rows.filter((r) => r.metTarget).length,
          totalHabits: rows.length,
        });
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [vaultPath, mondayDate, habitDefs, vaultVersion]);

  return { scorecard, loading };
}
