import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { useJournalEntry } from "../../shared/vault/useJournalEntry";
import { useDailyTasks } from "../../shared/vault/useDailyTasks";
import { toISODate, formatShortLabel, addDays, fromISODate } from "../../shared/lib/dates";
import { HabitsSection } from "./HabitsSection";

// ── Tasks section ─────────────────────────────────────────────────────────────

function TasksSection({ date }: { date: Date }) {
  const { state, toggle, remove, add } = useDailyTasks(date);
  const [newText, setNewText] = useState("");
  const [adding, setAdding] = useState(false);

  const tasks = state.status === "ready" ? state.tasks : [];
  const completed = tasks.filter(t => t.done).length;

  async function handleAdd() {
    const text = newText.trim();
    if (!text) return;
    setNewText("");
    await add(text);
  }

  return (
    <div className="bg-surface rounded-xl border border-outline-variant/40 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-6 mb-6">
      {/* Header + progress */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <MaterialIcon name="check_circle" size={18} className="text-on-surface-variant" />
          <span className="font-semibold" style={{ fontSize: 14 }}>Tasks</span>
        </div>
        {tasks.length > 0 && (
          <span className="text-on-surface-variant" style={{ fontSize: 12 }}>
            {completed}/{tasks.length} done
          </span>
        )}
      </div>

      {tasks.length > 0 && (
        <div className="h-1.5 bg-surface-container rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-primary rounded-full transition-all duration-300"
            style={{ width: `${(completed / tasks.length) * 100}%` }}
          />
        </div>
      )}

      {/* Task list */}
      {state.status === "loading" ? (
        <p className="text-on-surface-variant" style={{ fontSize: 13 }}>Loading…</p>
      ) : tasks.length === 0 && !adding ? (
        <p className="text-on-surface-variant mb-3" style={{ fontSize: 13 }}>
          No tasks yet. Add one below.
        </p>
      ) : (
        <ul className="space-y-2 mb-3">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-3 group">
              <button
                onClick={() => void toggle(task.id)}
                className="w-4 h-4 rounded border-2 shrink-0 flex items-center justify-center transition-colors"
                style={{
                  borderColor: task.done ? "var(--color-primary)" : "var(--color-outline-variant)",
                  backgroundColor: task.done ? "var(--color-primary)" : "transparent",
                }}
              >
                {task.done && <MaterialIcon name="check" size={10} className="text-on-primary" />}
              </button>
              <span
                className="flex-1 text-on-surface"
                style={{
                  fontSize: 13,
                  lineHeight: 1.5,
                  textDecoration: task.done ? "line-through" : "none",
                  opacity: task.done ? 0.5 : 1,
                }}
              >
                {task.text}
              </span>
              <button
                onClick={() => void remove(task.id)}
                className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all"
              >
                <MaterialIcon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Add task inline */}
      {adding ? (
        <div className="flex items-center gap-2">
          <input
            autoFocus
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleAdd();
              if (e.key === "Escape") { setAdding(false); setNewText(""); }
            }}
            placeholder="New task…"
            className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30"
            style={{ fontSize: 13 }}
          />
          <button
            onClick={() => void handleAdd()}
            disabled={!newText.trim()}
            className="bg-primary text-on-primary px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40 font-medium"
            style={{ fontSize: 13 }}
          >
            Add
          </button>
          <button
            onClick={() => { setAdding(false); setNewText(""); }}
            className="text-on-surface-variant hover:text-on-surface transition-colors px-2 py-1.5"
            style={{ fontSize: 13 }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors"
          style={{ fontSize: 13 }}
        >
          <MaterialIcon name="add" size={16} />
          Add task
        </button>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function DailyPage() {
  const [searchParams] = useSearchParams();
  const [currentDate, setCurrentDate] = useState(() => {
    const dateParam = searchParams.get("date");
    return dateParam ? fromISODate(dateParam) : new Date();
  });
  const { state, dateStr } = useJournalEntry(currentDate);
  const todayStr = toISODate(new Date());
  const todayFlag = dateStr === todayStr;
  const isFuture = dateStr > todayStr;

  function stepDate(delta: number) {
    setCurrentDate((d) => addDays(d, delta));
  }

  // Tasks are already stripped by markdownToJournalEntry via extractSections
  const journalBody = state.status === "ready" ? state.entry.body.trim() : "";

  const hasJournalContent = journalBody.trim() !== "";
  const hasMoodEnergy = state.status === "ready" &&
    (state.entry.mood !== null || state.entry.energy !== null);

  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        {/* Header */}
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-outline-variant/30">
          <div className="flex items-center gap-2">
            <button
              onClick={() => stepDate(-1)}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-highest text-on-surface-variant transition-colors"
            >
              <MaterialIcon name="chevron_left" size={20} />
            </button>
            <h2 className="font-bold tracking-tight" style={{ fontSize: 22, lineHeight: 1.3 }}>
              {todayFlag ? `Today, ${formatShortLabel(currentDate)}` : formatShortLabel(currentDate)}
            </h2>
            <button
              onClick={() => stepDate(1)}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container-highest text-on-surface-variant transition-colors"
            >
              <MaterialIcon name="chevron_right" size={20} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {!todayFlag && (
              <button
                onClick={() => setCurrentDate(new Date())}
                className="text-primary hover:underline"
                style={{ fontSize: 13 }}
              >
                Back to today
              </button>
            )}
            <button
              className="bg-primary text-on-primary rounded-lg px-4 py-2 flex items-center gap-2 hover:opacity-90 transition-opacity shadow-sm font-medium"
              style={{ fontSize: 13 }}
            >
              <MaterialIcon name="auto_awesome" size={16} />
              Plan with AI
            </button>
          </div>
        </div>

        {state.status === "no-vault" ? (
          <div className="flex flex-col items-center justify-center gap-3 text-on-surface-variant" style={{ minHeight: 240 }}>
            <MaterialIcon name="folder_open" size={40} />
            <p className="font-medium" style={{ fontSize: 15 }}>No vault connected</p>
            <p style={{ fontSize: 13 }}>Go to Settings and import your vault.</p>
          </div>
        ) : (
          <>
            {/* Tasks section — always visible when vault connected */}
            <TasksSection date={currentDate} />

            {/* Habits section */}
            <HabitsSection date={currentDate} />

            {/* Journal entry section */}
            {state.status === "loading" ? (
              <div className="text-on-surface-variant" style={{ fontSize: 14 }}>Loading…</div>
            ) : (hasJournalContent || hasMoodEnergy) ? (
              <div className="bg-surface rounded-xl border border-outline-variant/40 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-8">
                <div className="flex items-center gap-2 mb-5">
                  <MaterialIcon name="menu_book" size={16} className="text-on-surface-variant" />
                  <span className="font-semibold text-on-surface-variant" style={{ fontSize: 13 }}>Journal entry</span>
                </div>

                {hasMoodEnergy && (
                  <div className="flex gap-3 mb-5">
                    {state.status === "ready" && state.entry.mood !== null && (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-medium">
                        <MaterialIcon name="sentiment_satisfied" size={13} />
                        Mood {state.entry.mood}/5
                      </span>
                    )}
                    {state.status === "ready" && state.entry.energy !== null && (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-medium">
                        <MaterialIcon name="bolt" size={13} />
                        Energy {state.entry.energy}/5
                      </span>
                    )}
                  </div>
                )}

                {hasJournalContent && (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{journalBody}</ReactMarkdown>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-on-surface-variant border border-dashed border-outline-variant rounded-xl">
                <MaterialIcon name="edit_note" size={28} className="opacity-40" />
                <p style={{ fontSize: 13 }}>
                  {isFuture
                    ? "Nothing planned yet — ask the AI to plan this day."
                    : todayFlag
                    ? "No journal entry yet — head to Journal to write one."
                    : "No entry for this day."}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
