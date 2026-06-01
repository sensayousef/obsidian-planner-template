import { addDays } from "../../shared/lib/dates";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

interface WeekNavigatorProps {
  mondayDate: Date;
  onChange: (newMonday: Date) => void;
}

function formatWeekLabel(monday: Date): string {
  const sunday = addDays(monday, 6);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${monday.toLocaleDateString("en-US", opts)} – ${sunday.toLocaleDateString("en-US", opts)}, ${sunday.getFullYear()}`;
}

function isCurrentWeek(monday: Date): boolean {
  const now = new Date();
  const thisMonday = addDays(now, now.getDay() === 0 ? -6 : 1 - now.getDay());
  return monday.toDateString() === thisMonday.toDateString();
}

export function WeekNavigator({ mondayDate, onChange }: WeekNavigatorProps) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => onChange(addDays(mondayDate, -7))}
        className="p-1.5 rounded-lg hover:bg-surface-container transition-colors"
        aria-label="Previous week"
      >
        <MaterialIcon name="chevron_left" size={20} />
      </button>

      <span className="font-medium text-on-surface" style={{ fontSize: 14, minWidth: 200, textAlign: "center" }}>
        {formatWeekLabel(mondayDate)}
      </span>

      <button
        onClick={() => onChange(addDays(mondayDate, 7))}
        disabled={isCurrentWeek(mondayDate)}
        className="p-1.5 rounded-lg hover:bg-surface-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Next week"
      >
        <MaterialIcon name="chevron_right" size={20} />
      </button>
    </div>
  );
}
