import type { WeekDay } from "./useWeeklyData";
import { isToday } from "../../shared/lib/dates";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MOOD_COLORS: Record<number, string> = {
  1: "bg-red-100 text-red-700",
  2: "bg-orange-100 text-orange-700",
  3: "bg-yellow-100 text-yellow-700",
  4: "bg-lime-100 text-lime-700",
  5: "bg-green-100 text-green-700",
};

function MoodBadge({ value, label }: { value: number | null; label: string }) {
  if (value == null) return null;
  const color = MOOD_COLORS[value] ?? "bg-surface-container text-on-surface-variant";
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-medium ${color}`}>
      {label} {value}
    </span>
  );
}

function DayCell({ day, dayLabel }: { day: WeekDay; dayLabel: string }) {
  const today = isToday(day.date);
  const hasEntry = day.entry && day.entry.body.trim().length > 0;
  const excerpt = hasEntry
    ? day.entry!.body.trim().slice(0, 80) + (day.entry!.body.trim().length > 80 ? "…" : "")
    : null;

  return (
    <div
      className={`flex flex-col gap-1.5 p-3 rounded-xl border transition-colors ${
        today
          ? "border-primary bg-primary/5"
          : "border-outline-variant bg-surface-container/40"
      }`}
      style={{ minHeight: 120 }}
    >
      <div className="flex items-baseline justify-between">
        <span
          className={`font-semibold text-xs uppercase tracking-wide ${
            today ? "text-primary" : "text-on-surface-variant"
          }`}
        >
          {dayLabel}
        </span>
        <span className="text-on-surface-variant" style={{ fontSize: 11 }}>
          {day.date.getDate()}
        </span>
      </div>

      {day.entry && (
        <div className="flex gap-1 flex-wrap">
          <MoodBadge value={day.entry.mood} label="M" />
          <MoodBadge value={day.entry.energy} label="E" />
        </div>
      )}

      <p
        className={`flex-1 leading-snug ${
          hasEntry ? "text-on-surface" : "text-on-surface-variant opacity-50 italic"
        }`}
        style={{ fontSize: 11 }}
      >
        {excerpt ?? "No entry"}
      </p>
    </div>
  );
}

interface WeekGridProps {
  days: WeekDay[];
}

export function WeekGrid({ days }: WeekGridProps) {
  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((day, i) => (
        <DayCell key={day.isoDate} day={day} dayLabel={DAY_LABELS[i]} />
      ))}
    </div>
  );
}
