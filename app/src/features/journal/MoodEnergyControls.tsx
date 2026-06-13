
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

interface Props {
  mood: number | null;
  energy: number | null;
  isPrivate: boolean;
  saving: boolean;
  savedAt: string | null;
  saveError: string | null;
  disabled: boolean;
  onMoodChange: (v: number | null) => void;
  onEnergyChange: (v: number | null) => void;
  onPrivateChange: (v: boolean) => void;
  onSave: () => void;
}

export function MoodEnergyControls({
  mood, energy, isPrivate, saving, savedAt, saveError, disabled,
  onMoodChange, onEnergyChange, onPrivateChange, onSave,
}: Props) {
  return (
    <div className="shrink-0 border-t border-outline-variant bg-background">
      {saveError && (
        <div className="px-8 py-2 bg-error-container text-on-error-container flex items-center gap-2" style={{ fontSize: 13 }}>
          <MaterialIcon name="error" size={15} />
          {saveError}
        </div>
      )}
      <div className="px-8 sm:px-12 py-3 flex items-center justify-between">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <span className="text-on-surface-variant uppercase tracking-wide" style={{ fontSize: 11, fontWeight: 500 }}>Mood</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => onMoodChange(mood === n ? null : n)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    mood === n
                      ? "bg-primary-container text-on-primary-container shadow-sm"
                      : "border border-outline-variant text-on-surface-variant hover:bg-surface-container"
                  }`}
                  style={{ fontSize: 12, fontWeight: 500 }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-on-surface-variant uppercase tracking-wide" style={{ fontSize: 11, fontWeight: 500 }}>Energy</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => onEnergyChange(energy === n ? null : n)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                    energy === n
                      ? "bg-primary-container text-on-primary-container shadow-sm"
                      : "border border-outline-variant text-on-surface-variant hover:bg-surface-container"
                  }`}
                  style={{ fontSize: 12, fontWeight: 500 }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onPrivateChange(!isPrivate)}
            className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors px-2 py-1 rounded"
          >
            <MaterialIcon name="lock" size={15} />
            <span style={{ fontSize: 12, fontWeight: 500 }}>Private</span>
            <div className={`w-7 h-3.5 rounded-full relative ml-1 transition-colors ${isPrivate ? "bg-primary" : "bg-surface-variant"}`}>
              <div className={`w-2.5 h-2.5 bg-white rounded-full absolute top-0.5 shadow-sm transition-transform ${isPrivate ? "translate-x-3.5" : "translate-x-0.5"}`} />
            </div>
          </button>
          {savedAt && !saveError && (
            <span className="text-on-surface-variant" style={{ fontSize: 12 }}>Saved {savedAt}</span>
          )}
          <button
            onClick={onSave}
            disabled={saving || disabled}
            className="bg-primary text-on-primary rounded-lg px-4 py-2 font-medium hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50"
            style={{ fontSize: 13 }}
          >
            {saving ? "Saving…" : "Save Entry"}
          </button>
        </div>
      </div>
    </div>
  );
}
