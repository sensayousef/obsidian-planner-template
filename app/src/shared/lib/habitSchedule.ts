// Pure functions for habit schedule logic.
// No React, no side effects — import freely from hooks, components, or tests.

export type HabitSchedule =
  | { type: "daily" }
  | { type: "specific-days"; days: number[] }   // 0=Sun 1=Mon … 6=Sat
  | { type: "every-n-days"; interval: number };  // interval >= 2

// Day abbreviations indexed by getDay() (0=Sun … 6=Sat)
const DAY_ABBR = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

// Mon-first display order used for sorting specific-days labels
const MON_FIRST_ORDER = [1, 2, 3, 4, 5, 6, 0];

/**
 * Returns true when a habit with the given schedule is due on `date`.
 *
 * @param schedule  The habit's schedule definition
 * @param createdAt ISO date string (YYYY-MM-DD) — anchor for every-n-days
 * @param date      The date to check
 */
export function isHabitDueOn(
  schedule: HabitSchedule,
  createdAt: string,
  date: Date,
): boolean {
  if (schedule.type === "daily") return true;

  if (schedule.type === "specific-days") {
    return schedule.days.includes(date.getDay());
  }

  // every-n-days: day 0 is createdAt, due every `interval` days after that
  const start = new Date(createdAt + "T00:00:00");
  const msPerDay = 86_400_000;
  const daysDiff = Math.round((date.getTime() - start.getTime()) / msPerDay);
  return daysDiff >= 0 && daysDiff % schedule.interval === 0;
}

/**
 * Returns a short, human-readable label for a schedule.
 * Examples: "Daily", "Mo · We · Fr", "Every 2 days"
 */
export function scheduleLabel(schedule: HabitSchedule): string {
  if (schedule.type === "daily") return "Daily";

  if (schedule.type === "every-n-days") {
    const n = schedule.interval;
    return `Every ${n} day${n === 1 ? "" : "s"}`;
  }

  const sorted = [...schedule.days].sort(
    (a, b) => MON_FIRST_ORDER.indexOf(a) - MON_FIRST_ORDER.indexOf(b),
  );
  return sorted.map((d) => DAY_ABBR[d]).join(" · ");
}

/**
 * Coerces a raw JSON value (possibly from an old habits.json) into a valid
 * HabitSchedule. Old records used targetCount / targetWindowDays — those
 * are normalised to { type: "daily" } since 5-in-7 is effectively daily.
 */
export function normalizeSchedule(raw: unknown): HabitSchedule {
  if (!raw || typeof raw !== "object") return { type: "daily" };
  const s = raw as Record<string, unknown>;
  if (s.type === "specific-days" && Array.isArray(s.days)) {
    return { type: "specific-days", days: s.days as number[] };
  }
  if (s.type === "every-n-days" && typeof s.interval === "number" && s.interval >= 2) {
    return { type: "every-n-days", interval: s.interval };
  }
  return { type: "daily" };
}
