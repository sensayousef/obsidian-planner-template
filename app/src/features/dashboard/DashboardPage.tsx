import { Link } from "react-router-dom";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { useDashboardStats, type DashboardStats } from "../../shared/vault/useDashboardStats";
import { useDailyTasks } from "../../shared/vault/useDailyTasks";

// ── Helpers ───────────────────────────────────────────────────────────────────

function QuickAction({ label, icon, to }: { label: string; icon: string; to: string }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 bg-primary text-on-primary rounded-full px-4 py-2 font-medium hover:opacity-90 transition-opacity shadow-sm"
      style={{ fontSize: 13, fontWeight: 500 }}
    >
      <MaterialIcon name={icon} size={16} />
      {label}
    </Link>
  );
}

interface OverviewCardProps {
  title: string;
  icon: string;
  to: string;
  children: React.ReactNode;
}

function OverviewCard({ title, icon, to, children }: OverviewCardProps) {
  return (
    <div className="flex-1 bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] min-w-0">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <MaterialIcon name={icon} size={18} className="text-on-surface-variant" />
          <span className="font-semibold" style={{ fontSize: 14 }}>{title}</span>
        </div>
        <Link
          to={to}
          className="text-primary hover:underline flex items-center gap-0.5"
          style={{ fontSize: 12 }}
        >
          View all
          <MaterialIcon name="chevron_right" size={14} />
        </Link>
      </div>
      {children}
    </div>
  );
}

// ── Stats bar ─────────────────────────────────────────────────────────────────

function StatChip({ icon, value, label }: { icon: string; value: string | number; label: string }) {
  return (
    <div className="flex items-center gap-2 bg-surface-container-lowest border border-outline-variant/40 rounded-xl px-4 py-3">
      <MaterialIcon name={icon} size={18} className="text-primary" />
      <div>
        <div className="font-bold leading-none" style={{ fontSize: 18 }}>{value}</div>
        <div className="text-on-surface-variant leading-none mt-0.5" style={{ fontSize: 11 }}>{label}</div>
      </div>
    </div>
  );
}

// ── Today's tasks card ────────────────────────────────────────────────────────

function TasksCard() {
  const today = new Date();
  const { state, toggle } = useDailyTasks(today);

  const tasks = state.status === "ready" ? state.tasks : [];
  const loading = state.status === "loading";

  if (loading) {
    return (
      <div className="text-on-surface-variant" style={{ fontSize: 13 }}>Loading…</div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-4 text-on-surface-variant">
        <MaterialIcon name="check_circle" size={28} className="opacity-30" />
        <p style={{ fontSize: 13 }}>No tasks yet.</p>
        <Link to="/daily" className="text-primary hover:underline" style={{ fontSize: 12 }}>
          Go to Daily to add some
        </Link>
      </div>
    );
  }

  const visible = tasks.slice(0, 5);
  const completed = tasks.filter(t => t.done).length;

  return (
    <div>
      {/* Progress bar */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 h-1.5 bg-surface-container rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: tasks.length > 0 ? `${(completed / tasks.length) * 100}%` : "0%" }}
          />
        </div>
        <span className="text-on-surface-variant shrink-0" style={{ fontSize: 11 }}>
          {completed}/{tasks.length}
        </span>
      </div>

      <ul className="space-y-2">
        {visible.map(task => (
          <li key={task.id} className="flex items-start gap-3">
            <button
              onClick={() => void toggle(task.id)}
              className="mt-0.5 w-4 h-4 rounded border-2 shrink-0 flex items-center justify-center transition-colors"
              style={{
                borderColor: task.done ? "var(--color-primary)" : "var(--color-outline-variant)",
                backgroundColor: task.done ? "var(--color-primary)" : "transparent",
              }}
            >
              {task.done && <MaterialIcon name="check" size={10} className="text-on-primary" />}
            </button>
            <span
              className="text-on-surface"
              style={{
                fontSize: 13,
                lineHeight: 1.5,
                textDecoration: task.done ? "line-through" : "none",
                opacity: task.done ? 0.5 : 1,
              }}
            >
              {task.text}
            </span>
          </li>
        ))}
      </ul>

      {tasks.length > 5 && (
        <Link
          to="/daily"
          className="mt-3 block text-primary hover:underline"
          style={{ fontSize: 12 }}
        >
          +{tasks.length - 5} more
        </Link>
      )}
    </div>
  );
}

// ── Recent journal entries card ───────────────────────────────────────────────

function JournalCard({ stats }: { stats: DashboardStats }) {
  if (stats.loading) {
    return <div className="text-on-surface-variant" style={{ fontSize: 13 }}>Loading…</div>;
  }

  if (stats.recentEntries.length === 0) {
    return (
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4">
        <p className="text-on-surface-variant italic mb-3" style={{ fontSize: 13, lineHeight: 1.6 }}>
          "What is one thing you can do today that will make tomorrow easier?"
        </p>
        <Link
          to="/journal"
          className="flex items-center gap-1 text-primary hover:underline"
          style={{ fontSize: 13 }}
        >
          <MaterialIcon name="edit" size={14} />
          Write entry
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {stats.recentEntries.map(entry => (
        <Link
          key={entry.date}
          to="/journal"
          className="block p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 hover:border-primary/40 hover:bg-surface-container transition-all"
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium text-primary" style={{ fontSize: 12 }}>{entry.label}</span>
            <div className="flex gap-1.5">
              {entry.mood !== null && (
                <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-primary-container text-on-primary-container" style={{ fontSize: 10 }}>
                  <MaterialIcon name="sentiment_satisfied" size={11} />
                  {entry.mood}
                </span>
              )}
              {entry.energy !== null && (
                <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container" style={{ fontSize: 10 }}>
                  <MaterialIcon name="bolt" size={11} />
                  {entry.energy}
                </span>
              )}
            </div>
          </div>
          {entry.excerpt && (
            <p className="text-on-surface-variant" style={{ fontSize: 12, lineHeight: 1.5 }}>
              {entry.excerpt}
            </p>
          )}
        </Link>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

const today = new Date().toLocaleDateString("en-US", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
}).toUpperCase();

const hour = new Date().getHours();
const greeting =
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

export function DashboardPage() {
  const stats = useDashboardStats();

  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        {/* Header */}
        <div className="mb-6">
          <p className="text-on-surface-variant mb-1" style={{ fontSize: 12 }}>{today}</p>
          <h1 className="font-bold tracking-tight" style={{ fontSize: 28, lineHeight: 1.3 }}>
            {greeting}! 👋
          </h1>
        </div>

        {/* Quick actions */}
        <div className="flex flex-wrap gap-3 mb-6">
          <QuickAction label="Plan today" icon="wb_sunny" to="/daily" />
          <QuickAction label="Journal" icon="edit_note" to="/journal" />
          <QuickAction label="AI Chat" icon="smart_toy" to="/ai-chat" />
          <QuickAction label="Quick add" icon="add" to="/inbox" />
        </div>

        {/* Stats bar */}
        {!stats.loading && (
          <div className="flex flex-wrap gap-3 mb-6">
            <StatChip
              icon="local_fire_department"
              value={stats.journalStreak}
              label={stats.journalStreak === 1 ? "day streak" : "days streak"}
            />
            <StatChip
              icon="menu_book"
              value={stats.totalEntries}
              label={stats.totalEntries === 1 ? "journal entry" : "journal entries"}
            />
            <StatChip
              icon="tactic"
              value={stats.activeProjects}
              label={stats.activeProjects === 1 ? "active project" : "active projects"}
            />
          </div>
        )}

        {/* Overview cards */}
        <div className="flex gap-4 mb-8" style={{ flexWrap: "wrap" }}>
          {/* Tasks */}
          <OverviewCard title="Today's Tasks" icon="check_circle" to="/daily">
            <TasksCard />
          </OverviewCard>

          {/* Workout (placeholder until sprint 5+) */}
          <OverviewCard title="Today's Workout" icon="fitness_center" to="/workouts">
            <div className="flex flex-col items-center justify-center py-4 gap-2">
              <MaterialIcon name="directions_run" size={40} className="text-on-surface-variant opacity-30" />
              <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
                Vault integration coming soon
              </p>
            </div>
          </OverviewCard>

          {/* Journal */}
          <OverviewCard title="Journal" icon="menu_book" to="/journal">
            <JournalCard stats={stats} />
          </OverviewCard>
        </div>

        {/* AI nudge */}
        <div className="bg-surface-container border border-outline-variant/50 rounded-xl p-5 flex items-center gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          <div className="p-2 bg-primary-container/30 rounded-lg flex items-center justify-center shrink-0">
            <MaterialIcon name="auto_awesome" size={22} className="text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-semibold mb-0.5" style={{ fontSize: 14 }}>Ask AI to plan your day</p>
            <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
              Let the intelligent assistant organise your tasks, meetings, and breaks based on your energy levels.
            </p>
          </div>
          <Link
            to="/ai-chat"
            className="bg-primary text-on-primary rounded-lg px-5 py-2.5 font-medium hover:opacity-90 transition-opacity shadow-sm shrink-0"
            style={{ fontSize: 13 }}
          >
            Generate Plan
          </Link>
        </div>
      </div>
    </div>
  );
}
