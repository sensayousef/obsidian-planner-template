import type { ContextChipId } from "../../shared/ai/buildVaultContext";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

interface ChipDef {
  id: ContextChipId;
  label: string;
  icon: string;
}

const CHIPS: ChipDef[] = [
  { id: "today_schedule", label: "Today's schedule", icon: "today" },
  { id: "journal_7d", label: "Journal: last 7 days", icon: "book" },
  { id: "active_projects", label: "Active projects", icon: "folder_open" },
];

interface ContextChipsProps {
  selected: Set<ContextChipId>;
  onToggle: (id: ContextChipId) => void;
}

export function ContextChips({ selected, onToggle }: ContextChipsProps) {
  return (
    <div className="px-4 py-2 border-t border-outline-variant flex gap-2 overflow-x-auto">
      {CHIPS.map(({ id, label, icon }) => {
        const active = selected.has(id);
        return (
          <button
            key={id}
            onClick={() => onToggle(id)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-colors ${
              active
                ? "border-primary bg-primary/10 text-primary"
                : "border-outline-variant hover:bg-surface-container text-on-surface-variant"
            }`}
            style={{ fontSize: 12 }}
          >
            <MaterialIcon name={icon} size={13} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
