import { useState } from "react";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { scheduleLabel, type HabitSchedule } from "../../shared/lib/habitSchedule";
import type { Habit } from "../../shared/vault/useHabits";

// ── Types ─────────────────────────────────────────────────────────────────────

type ScheduleType = "daily" | "specific-days" | "every-n-days";

interface Props {
  habits: Habit[];
  onAdd: (name: string, schedule: HabitSchedule) => Promise<unknown>;
  onRename: (id: string, newName: string) => Promise<void>;
  onArchive: (id: string) => Promise<void>;
  onUnarchive: (id: string) => Promise<void>;
  onClose: () => void;
}

// ── Constants ─────────────────────────────────────────────────────────────────

// Mon-first order for display
const WEEK_DAYS = [
  { label: "Mo", value: 1 },
  { label: "Tu", value: 2 },
  { label: "We", value: 3 },
  { label: "Th", value: 4 },
  { label: "Fr", value: 5 },
  { label: "Sa", value: 6 },
  { label: "Su", value: 0 },
] as const;

const SCHEDULE_TYPE_LABELS: Record<ScheduleType, string> = {
  "daily": "Daily",
  "specific-days": "Specific days",
  "every-n-days": "Every N days",
};

// ── Sub-components ─────────────────────────────────────────────────────────────

function DayToggle({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-8 h-8 rounded-full text-xs font-medium transition-colors"
      style={{
        backgroundColor: active ? "var(--color-primary)" : "var(--color-surface-container)",
        color: active ? "var(--color-on-primary)" : "var(--color-on-surface-variant)",
      }}
    >
      {label}
    </button>
  );
}

function SchedulePicker({
  scheduleType,
  selectedDays,
  intervalDays,
  onTypeChange,
  onDayToggle,
  onIntervalChange,
}: {
  scheduleType: ScheduleType;
  selectedDays: number[];
  intervalDays: number;
  onTypeChange: (t: ScheduleType) => void;
  onDayToggle: (day: number) => void;
  onIntervalChange: (n: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* Type selector */}
      <div className="flex gap-1.5 flex-wrap">
        {(Object.keys(SCHEDULE_TYPE_LABELS) as ScheduleType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onTypeChange(type)}
            className="px-3 py-1 rounded-lg text-xs font-medium transition-colors border"
            style={{
              backgroundColor: scheduleType === type
                ? "var(--color-primary-container)"
                : "var(--color-surface-container)",
              color: scheduleType === type
                ? "var(--color-on-primary-container)"
                : "var(--color-on-surface-variant)",
              borderColor: scheduleType === type
                ? "var(--color-primary)"
                : "transparent",
            }}
          >
            {SCHEDULE_TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* Specific-days: day toggles */}
      {scheduleType === "specific-days" && (
        <div className="flex gap-1.5">
          {WEEK_DAYS.map(({ label, value }) => (
            <DayToggle
              key={value}
              label={label}
              active={selectedDays.includes(value)}
              onClick={() => onDayToggle(value)}
            />
          ))}
        </div>
      )}

      {/* Every-N-days: interval input */}
      {scheduleType === "every-n-days" && (
        <div className="flex items-center gap-2">
          <span className="text-on-surface-variant" style={{ fontSize: 12 }}>Every</span>
          <input
            type="number"
            min={2}
            max={30}
            value={intervalDays}
            onChange={(e) => onIntervalChange(Math.max(2, Number(e.target.value)))}
            className="w-14 px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest focus:outline-none text-center"
            style={{ fontSize: 13 }}
          />
          <span className="text-on-surface-variant" style={{ fontSize: 12 }}>days</span>
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function HabitsManageModal({
  habits,
  onAdd,
  onRename,
  onArchive,
  onUnarchive,
  onClose,
}: Props) {
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  // Schedule state for the add form
  const [scheduleType, setScheduleType] = useState<ScheduleType>("daily");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]); // Mon–Fri
  const [intervalDays, setIntervalDays] = useState(2);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);

  function buildSchedule(): HabitSchedule {
    if (scheduleType === "specific-days") {
      return { type: "specific-days", days: selectedDays };
    }
    if (scheduleType === "every-n-days") {
      return { type: "every-n-days", interval: intervalDays };
    }
    return { type: "daily" };
  }

  function toggleDay(day: number) {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }

  async function handleAdd() {
    const name = newName.trim();
    if (!name) return;
    if (scheduleType === "specific-days" && selectedDays.length === 0) return;
    await onAdd(name, buildSchedule());
    setNewName("");
    setAdding(false);
    setScheduleType("daily");
    setSelectedDays([1, 2, 3, 4, 5]);
    setIntervalDays(2);
  }

  async function handleRename(id: string) {
    const name = renameText.trim();
    if (!name) return;
    await onRename(id, name);
    setRenamingId(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-surface rounded-2xl shadow-xl border border-outline-variant/40 w-full flex flex-col gap-4"
        style={{ maxWidth: 480, padding: 24, maxHeight: "80vh", overflow: "auto" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-on-surface" style={{ fontSize: 16 }}>Manage Habits</h3>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        {/* Active habit list */}
        {active.length > 0 && (
          <ul className="flex flex-col gap-2">
            {active.map((h) => (
              <li key={h.id} className="flex items-center gap-2 group">
                {renamingId === h.id ? (
                  <>
                    <input
                      autoFocus
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleRename(h.id);
                        if (e.key === "Escape") setRenamingId(null);
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30"
                      style={{ fontSize: 13 }}
                    />
                    <button
                      onClick={() => void handleRename(h.id)}
                      className="bg-primary text-on-primary px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity font-medium"
                      style={{ fontSize: 13 }}
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setRenamingId(null)}
                      className="text-on-surface-variant hover:text-on-surface px-2 py-1.5 transition-colors"
                      style={{ fontSize: 13 }}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-on-surface" style={{ fontSize: 13 }}>
                      {h.name}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full"
                      style={{
                        fontSize: 11,
                        backgroundColor: "var(--color-surface-container)",
                        color: "var(--color-on-surface-variant)",
                      }}
                    >
                      {scheduleLabel(h.schedule)}
                    </span>
                    <button
                      onClick={() => { setRenamingId(h.id); setRenameText(h.name); }}
                      className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-primary transition-all"
                      title="Rename"
                    >
                      <MaterialIcon name="edit" size={14} />
                    </button>
                    <button
                      onClick={() => void onArchive(h.id)}
                      className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all"
                      title="Archive"
                    >
                      <MaterialIcon name="archive" size={14} />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {active.length === 0 && !adding && (
          <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
            No habits yet. Add your first one below.
          </p>
        )}

        {/* Add habit form */}
        {adding ? (
          <div className="flex flex-col gap-3 border-t border-outline-variant/30 pt-4">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleAdd();
                if (e.key === "Escape") setAdding(false);
              }}
              placeholder="Habit name (e.g. Read Quran)"
              className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30"
              style={{ fontSize: 13 }}
            />

            <SchedulePicker
              scheduleType={scheduleType}
              selectedDays={selectedDays}
              intervalDays={intervalDays}
              onTypeChange={setScheduleType}
              onDayToggle={toggleDay}
              onIntervalChange={setIntervalDays}
            />

            {scheduleType === "specific-days" && selectedDays.length === 0 && (
              <p className="text-error" style={{ fontSize: 11 }}>
                Select at least one day.
              </p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => void handleAdd()}
                disabled={!newName.trim() || (scheduleType === "specific-days" && selectedDays.length === 0)}
                className="bg-primary text-on-primary px-4 py-1.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40 font-medium"
                style={{ fontSize: 13 }}
              >
                Add
              </button>
              <button
                onClick={() => setAdding(false)}
                className="text-on-surface-variant hover:text-on-surface px-3 py-1.5 transition-colors"
                style={{ fontSize: 13 }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors self-start border-t border-outline-variant/30 pt-4 w-full"
            style={{ fontSize: 13 }}
          >
            <MaterialIcon name="add" size={16} />
            Add habit
          </button>
        )}

        {/* Archived section */}
        {archived.length > 0 && (
          <div className="border-t border-outline-variant/30 pt-4">
            <button
              onClick={() => setShowArchived((v) => !v)}
              className="flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors mb-2"
              style={{ fontSize: 12 }}
            >
              <MaterialIcon name={showArchived ? "expand_less" : "expand_more"} size={14} />
              Archived ({archived.length})
            </button>
            {showArchived && (
              <ul className="flex flex-col gap-2">
                {archived.map((h) => (
                  <li key={h.id} className="flex items-center gap-2 group">
                    <span className="flex-1 text-on-surface-variant line-through" style={{ fontSize: 13 }}>
                      {h.name}
                    </span>
                    <button
                      onClick={() => void onUnarchive(h.id)}
                      className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-primary transition-all"
                      title="Unarchive"
                    >
                      <MaterialIcon name="unarchive" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
