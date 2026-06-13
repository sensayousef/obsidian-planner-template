import { useState } from "react";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { scheduleLabel } from "../../shared/lib/habitSchedule";
import { useHabits } from "../../shared/vault/useHabits";
import { useDailyHabits } from "../../shared/vault/useDailyHabits";
import { HabitsManageModal } from "./HabitsManageModal";

interface Props {
  date: Date;
}

export function HabitsSection({ date }: Props) {
  const { habits, activeHabits, addHabit, renameHabit, archiveHabit, unarchiveHabit } = useHabits();
  const { state, toggle } = useDailyHabits(date, activeHabits);
  const [managing, setManaging] = useState(false);

  const entries = state.status === "ready" ? state.entries : [];
  const done = entries.filter((e) => e.done).length;
  const hasAnyHabits = activeHabits.length > 0;

  return (
    <>
      <div className="bg-surface rounded-xl border border-outline-variant/40 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 mb-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MaterialIcon name="repeat" size={18} className="text-on-surface-variant" />
            <span className="font-semibold" style={{ fontSize: 14 }}>Habits</span>
          </div>
          <div className="flex items-center gap-3">
            {entries.length > 0 && (
              <span className="text-on-surface-variant" style={{ fontSize: 12 }}>
                {done}/{entries.length} today
              </span>
            )}
            <button
              onClick={() => setManaging(true)}
              className="text-on-surface-variant hover:text-primary transition-colors"
              title="Manage habits"
            >
              <MaterialIcon name="settings" size={16} />
            </button>
          </div>
        </div>

        {/* Progress bar — only when habits are due today */}
        {entries.length > 0 && (
          <div className="h-1.5 bg-surface-container rounded-full overflow-hidden mb-4">
            <div
              className="h-full bg-tertiary rounded-full transition-all duration-300"
              style={{ width: `${(done / entries.length) * 100}%` }}
            />
          </div>
        )}

        {/* Body */}
        {state.status === "loading" ? (
          <p className="text-on-surface-variant" style={{ fontSize: 13 }}>Loading…</p>
        ) : !hasAnyHabits ? (
          <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
            No habits yet.{" "}
            <button
              onClick={() => setManaging(true)}
              className="text-primary hover:underline"
            >
              Add your first habit
            </button>
          </p>
        ) : entries.length === 0 ? (
          <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
            No habits scheduled for today.
          </p>
        ) : (
          <ul className="space-y-2">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3">
                <button
                  onClick={() => void toggle(entry.id)}
                  className="w-4 h-4 rounded border-2 shrink-0 flex items-center justify-center transition-colors"
                  style={{
                    borderColor: entry.done ? "var(--color-tertiary)" : "var(--color-outline-variant)",
                    backgroundColor: entry.done ? "var(--color-tertiary)" : "transparent",
                  }}
                >
                  {entry.done && (
                    <MaterialIcon name="check" size={10} className="text-on-tertiary" />
                  )}
                </button>
                <span
                  className="flex-1 text-on-surface"
                  style={{
                    fontSize: 13,
                    lineHeight: 1.5,
                    opacity: entry.done ? 0.5 : 1,
                  }}
                >
                  {entry.name}
                </span>
                <span
                  className="px-2 py-0.5 rounded-full"
                  style={{
                    fontSize: 11,
                    backgroundColor: "var(--color-surface-container)",
                    color: "var(--color-on-surface-variant)",
                  }}
                >
                  {scheduleLabel(entry.schedule)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {managing && (
        <HabitsManageModal
          habits={habits}
          onAdd={addHabit}
          onRename={renameHabit}
          onArchive={archiveHabit}
          onUnarchive={unarchiveHabit}
          onClose={() => setManaging(false)}
        />
      )}
    </>
  );
}
