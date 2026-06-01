import type { HabitScorecard } from "./useHabitScorecard";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

interface Props {
  scorecard: HabitScorecard;
}

export function HabitScorecardView({ scorecard }: Props) {
  if (scorecard.rows.length === 0) return null;

  return (
    <div className="bg-surface rounded-xl border border-outline-variant/40 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <MaterialIcon name="repeat" size={16} className="text-on-surface-variant" />
          <span className="font-semibold text-on-surface" style={{ fontSize: 14 }}>Habit Scorecard</span>
        </div>
        <span className="text-on-surface-variant" style={{ fontSize: 12 }}>
          {scorecard.habitsMetTarget}/{scorecard.totalHabits} habits met target
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full" style={{ fontSize: 12 }}>
          <thead>
            <tr>
              <th className="text-left font-medium text-on-surface-variant pb-2 pr-4" style={{ minWidth: 120 }}>
                Habit
              </th>
              {DAY_LABELS.map((d, i) => (
                <th key={i} className="font-medium text-on-surface-variant pb-2 text-center w-7">
                  {d}
                </th>
              ))}
              <th className="font-medium text-on-surface-variant pb-2 text-center px-3">Done</th>
              <th className="font-medium text-on-surface-variant pb-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {scorecard.rows.map((row) => (
              <tr key={row.id} className="border-t border-outline-variant/20">
                <td className="py-2 pr-4 text-on-surface font-medium" style={{ fontSize: 13 }}>
                  {row.name}
                </td>
                {row.days.map((done, i) => (
                  <td key={i} className="py-2 text-center">
                    {done ? (
                      <span className="text-tertiary font-bold">✓</span>
                    ) : (
                      <span className="text-on-surface-variant opacity-30">·</span>
                    )}
                  </td>
                ))}
                <td className="py-2 text-center text-on-surface-variant px-3">
                  {row.done}/{row.target}
                </td>
                <td className="py-2 text-right">
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: row.metTarget
                        ? "var(--color-tertiary-container)"
                        : "var(--color-error-container)",
                      color: row.metTarget
                        ? "var(--color-on-tertiary-container)"
                        : "var(--color-on-error-container)",
                    }}
                  >
                    {row.metTarget ? "▲ Met" : "▼ Short"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
