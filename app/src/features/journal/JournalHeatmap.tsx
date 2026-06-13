import type { VaultFileRow } from "../../shared/db/client";


function buildHeatmap(files: VaultFileRow[]): (0 | 3)[] {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const stamps = new Set(
    files.flatMap((f) => {
      try {
        const m = f.frontmatter_json
          ? (JSON.parse(f.frontmatter_json) as Record<string, unknown>)
          : null;
        return typeof m?.date === "string" ? [m.date] : [];
      } catch { return []; }
    })
  );
  const cells: (0 | 3)[] = Array(startOffset).fill(0);
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push(stamps.has(ds) ? 3 : 0);
  }
  return cells;
}

interface Props {
  files: VaultFileRow[];
}

export function JournalHeatmap({ files }: Props) {
  const today = new Date();
  const heatmap = buildHeatmap(files);
  const monthLabel = today.toLocaleDateString("en-US", { month: "long" });
  const todayDayOfMonth = today.getDate();
  const startOffset = (new Date(today.getFullYear(), today.getMonth(), 1).getDay() + 6) % 7;
  const todayCell = startOffset + todayDayOfMonth - 1;

  return (
    <div className="bg-surface-container-lowest border border-outline-variant/60 rounded-xl p-4 mb-6">
      <p className="font-semibold mb-3" style={{ fontSize: 13 }}>{monthLabel}</p>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <div key={i} className="text-center text-outline" style={{ fontSize: 9, fontWeight: 500 }}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {heatmap.map((level, i) => {
          const isTodayCell = i === todayCell;
          return (
            <div
              key={i}
              className={`aspect-square rounded-sm relative ${
                level === 3 ? "bg-primary" : "bg-surface-variant/50 border border-outline-variant/30"
              } ${isTodayCell ? "ring-2 ring-primary/30 ring-offset-1" : ""}`}
            >
              {isTodayCell && (
                <span className="absolute inset-0 flex items-center justify-center text-on-primary font-bold" style={{ fontSize: 9 }}>
                  {todayDayOfMonth}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
