export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatLongLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export function formatShortLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function addDays(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + delta);
  return next;
}

export function isToday(date: Date): boolean {
  return toISODate(date) === toISODate(new Date());
}

export function getMondayOfDate(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Returns the ISO week identifier for a date, e.g. "2026-W22". */
export function isoWeekId(date: Date): string {
  const monday = getMondayOfDate(date);
  const jan4 = new Date(monday.getFullYear(), 0, 4);
  const startOfWeek1 = getMondayOfDate(jan4);
  const weekNum = Math.round((monday.getTime() - startOfWeek1.getTime()) / (7 * 86400000)) + 1;
  const year = monday >= new Date(monday.getFullYear(), 11, 29)
    ? monday.getFullYear() + 1
    : monday.getFullYear();
  return `${year}-W${String(weekNum).padStart(2, "0")}`;
}
