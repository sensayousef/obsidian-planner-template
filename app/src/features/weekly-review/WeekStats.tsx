import type { WeekDay } from "./useWeeklyData";

function avg(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10) / 10;
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-5 py-3 rounded-xl bg-surface-container">
      <span className="font-semibold text-on-surface" style={{ fontSize: 22 }}>
        {value}
      </span>
      <span className="text-on-surface-variant uppercase tracking-wide" style={{ fontSize: 10 }}>
        {label}
      </span>
    </div>
  );
}

interface WeekStatsProps {
  days: WeekDay[];
}

export function WeekStats({ days }: WeekStatsProps) {
  const entriesWithText = days.filter((d) => d.entry && d.entry.body.trim().length > 0);
  const entryCount = entriesWithText.length;

  const moods = days.flatMap((d) => (d.entry?.mood != null ? [d.entry.mood] : []));
  const energies = days.flatMap((d) => (d.entry?.energy != null ? [d.entry.energy] : []));
  const avgMood = avg(moods);
  const avgEnergy = avg(energies);

  return (
    <div className="flex gap-3">
      <StatBox label="Entries" value={`${entryCount} / 7`} />
      <StatBox label="Avg mood" value={avgMood != null ? `${avgMood} / 5` : "—"} />
      <StatBox label="Avg energy" value={avgEnergy != null ? `${avgEnergy} / 5` : "—"} />
    </div>
  );
}
