import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { useCalendarMonth, type DayInfo } from "./useCalendarMonth";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MOOD_TINTS: Record<number, string> = {
  1: "oklch(82% 0.10 25 / 0.25)",
  2: "oklch(84% 0.09 55 / 0.25)",
  3: "oklch(87% 0.07 90 / 0.25)",
  4: "oklch(83% 0.09 140 / 0.25)",
  5: "oklch(80% 0.11 158 / 0.25)",
};

function moodTint(mood: number | null): string | undefined {
  return mood !== null ? MOOD_TINTS[mood] : undefined;
}

function dayTooltip(info: DayInfo): string {
  const parts: string[] = [];
  if (info.mood !== null) parts.push(`Mood: ${info.mood}/5`);
  if (info.energy !== null) parts.push(`Energy: ${info.energy}/5`);
  if (info.taskCount > 0) parts.push(`Tasks: ${info.taskCount}`);
  if (info.habitCount > 0) parts.push(`Habits: ${info.habitCount}`);
  return parts.join(" · ");
}

function getMonthGrid(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  const cells: Array<{ day: number; type: "prev" | "current" | "next" }> = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push({ day: prevMonthDays - firstDay + 1 + i, type: "prev" });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, type: "current" });
  }
  while (cells.length < totalCells) {
    cells.push({ day: cells.length - firstDay - daysInMonth + 1, type: "next" });
  }
  return cells;
}

export function CalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const navigate = useNavigate();

  const dayMap = useCalendarMonth(year, month);

  const monthName = new Date(year, month).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };
  const goToday = () => {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

  const cells = getMonthGrid(year, month);

  const isToday = (d: number) =>
    d === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  const isoForDay = (d: number) => {
    const m = String(month + 1).padStart(2, "0");
    const day = String(d).padStart(2, "0");
    return `${year}-${m}-${day}`;
  };

  const isCurrentMonth =
    year === today.getFullYear() && month === today.getMonth();

  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-bold tracking-tight" style={{ fontSize: 22, lineHeight: 1.3 }}>
              {monthName}
            </h2>
            <p className="text-on-surface-variant mt-1" style={{ fontSize: 13 }}>
              Click a day to open its planner.
            </p>
          </div>
          <div className="flex items-center gap-1">
            {!isCurrentMonth && (
              <button
                onClick={goToday}
                className="px-3 h-8 flex items-center text-sm font-medium rounded-full hover:bg-surface-container-high text-on-surface-variant transition-colors mr-1"
              >
                Today
              </button>
            )}
            <button
              onClick={prevMonth}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high text-on-surface-variant transition-colors"
            >
              <MaterialIcon name="chevron_left" size={20} />
            </button>
            <button
              onClick={nextMonth}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-high text-on-surface-variant transition-colors"
            >
              <MaterialIcon name="chevron_right" size={20} />
            </button>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="bg-surface rounded-xl border border-outline-variant/40 shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-outline-variant/30">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="text-center py-3 text-on-surface-variant font-semibold"
                style={{ fontSize: 13 }}
              >
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {cells.map((cell, idx) => {
              const isCurrent = cell.type === "current";
              const iso = isCurrent ? isoForDay(cell.day) : "";
              const info = isCurrent ? dayMap.get(iso) : undefined;
              const todayCell = isToday(cell.day) && isCurrent;
              const isLastRow = idx >= cells.length - 7;
              const isLastCol = (idx + 1) % 7 === 0;
              const bgColor = info ? moodTint(info.mood) : undefined;
              const tooltip = info ? dayTooltip(info) : undefined;

              return (
                <div
                  key={idx}
                  title={tooltip}
                  onClick={() => isCurrent && navigate(`/daily?date=${iso}`)}
                  className={[
                    "relative flex flex-col p-2 transition-colors",
                    !isLastRow ? "border-b border-outline-variant/30" : "",
                    !isLastCol ? "border-r border-outline-variant/30" : "",
                    isCurrent
                      ? "cursor-pointer hover:bg-surface-container-low"
                      : "bg-surface-container-lowest/50 cursor-default",
                    todayCell ? "ring-2 ring-inset ring-primary" : "",
                  ].filter(Boolean).join(" ")}
                  style={{ minHeight: "6rem", backgroundColor: bgColor }}
                >
                  {/* Day number */}
                  {todayCell ? (
                    <span
                      className="bg-primary text-on-primary rounded-full w-7 h-7 flex items-center justify-center font-bold self-start"
                      style={{ fontSize: 13 }}
                    >
                      {cell.day}
                    </span>
                  ) : (
                    <span
                      className={`font-medium self-start ${!isCurrent ? "text-outline" : "text-on-surface"}`}
                      style={{ fontSize: 13 }}
                    >
                      {cell.day}
                    </span>
                  )}

                  {/* Note indicator dot */}
                  {info?.hasNote && (
                    <div className="flex gap-1 mt-auto pt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {info.taskCount > 0 && (
                        <span
                          className="text-on-surface-variant leading-none"
                          style={{ fontSize: 10 }}
                        >
                          {info.taskCount}t
                        </span>
                      )}
                      {info.habitCount > 0 && (
                        <span
                          className="text-on-surface-variant leading-none"
                          style={{ fontSize: 10 }}
                        >
                          {info.habitCount}h
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4" style={{ fontSize: 12 }}>
          <span className="text-on-surface-variant">Mood tint:</span>
          {[1, 2, 3, 4, 5].map((m) => (
            <span key={m} className="flex items-center gap-1">
              <span
                className="w-3 h-3 rounded-sm border border-outline-variant/40"
                style={{ backgroundColor: MOOD_TINTS[m] }}
              />
              <span className="text-on-surface-variant">{m}</span>
            </span>
          ))}
          <span className="text-on-surface-variant ml-2">· = journal entry</span>
        </div>
      </div>
    </div>
  );
}
