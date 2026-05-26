import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { formatLongLabel, isToday, addDays } from "../../shared/lib/dates";

interface Props {
  date: Date;
  onChange: (next: Date) => void;
}

export function DateNavigator({ date, onChange }: Props) {
  const today = isToday(date);
  return (
    <div className="flex items-center gap-2 mb-2">
      <button
        onClick={() => onChange(addDays(date, -1))}
        className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-surface-container-highest text-on-surface-variant transition-colors"
      >
        <MaterialIcon name="chevron_left" size={18} />
      </button>
      <h2 className="font-bold tracking-tight" style={{ fontSize: 26, lineHeight: 1.3 }}>
        {formatLongLabel(date)}
      </h2>
      {!today && (
        <button
          onClick={() => onChange(addDays(date, 1))}
          className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-surface-container-highest text-on-surface-variant transition-colors"
        >
          <MaterialIcon name="chevron_right" size={18} />
        </button>
      )}
    </div>
  );
}
