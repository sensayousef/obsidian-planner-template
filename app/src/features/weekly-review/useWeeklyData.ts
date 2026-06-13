import { useEffect, useState } from "react";
import type { JournalEntry } from "../../shared/lib/journalEntry";
import { markdownToJournalEntry } from "../../shared/lib/journalEntry";
import { toISODate, addDays, getMondayOfDate } from "../../shared/lib/dates";
export { getMondayOfDate };
import { useAppStore } from "../../shared/lib/store";
import { readVaultFile, journalFilePath } from "../../shared/services/vaultService";

// ── Types ──────────────────────────────────────────────────────────────────────

export interface WeekDay {
  date: Date;
  isoDate: string;
  entry: JournalEntry | null;
}

export interface WeeklyData {
  days: WeekDay[];
  mondayDate: Date;
}

// ── Pure helpers ───────────────────────────────────────────────────────────────

/** Returns the 7 { date, isoDate } pairs for a week starting on monday. */
export function buildWeekDates(mondayDate: Date): Array<{ date: Date; isoDate: string }> {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(mondayDate, i);
    return { date, isoDate: toISODate(date) };
  });
}

/** Reads and parses a single day's file from disk. Returns null entry on missing file. */
export async function readWeekDay(
  vaultPath: string,
  date: Date,
  isoDate: string
): Promise<WeekDay> {
  try {
    const raw = await readVaultFile(journalFilePath(vaultPath, isoDate));
    return { date, isoDate, entry: markdownToJournalEntry(raw) };
  } catch {
    return { date, isoDate, entry: null };
  }
}

/** Reads all 7 days for a week directly from disk. */
export async function readWeek(vaultPath: string, mondayDate: Date): Promise<WeeklyData> {
  const days = await Promise.all(
    buildWeekDates(mondayDate).map(({ date, isoDate }) =>
      readWeekDay(vaultPath, date, isoDate)
    )
  );
  return { days, mondayDate };
}

// ── Hook ───────────────────────────────────────────────────────────────────────

export function useWeeklyData(mondayDate: Date): {
  weeklyData: WeeklyData | null;
  loading: boolean;
  error: string | null;
} {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const vaultVersion = useAppStore((s) => s.vaultVersion);
  const [weeklyData, setWeeklyData] = useState<WeeklyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!vaultPath) {
      setWeeklyData(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    readWeek(vaultPath, mondayDate)
      .then((data) => {
        if (cancelled) return;
        setWeeklyData(data);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [vaultPath, mondayDate, vaultVersion]);

  return { weeklyData, loading, error };
}
