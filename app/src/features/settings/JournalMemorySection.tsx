import { useAppStore } from "../../shared/lib/store";
import { cn } from "../../shared/lib/utils";

export function JournalMemorySection() {
  const { settings, updateSettings } = useAppStore();
  return (
    <section className="mb-8">
      <h2 className="font-semibold mb-1" style={{ fontSize: 14 }}>Journal as AI Memory</h2>
      <p className="text-on-surface-variant mb-3" style={{ fontSize: 12 }}>
        Controls whether your journal entries are included in the AI's context. Your data stays on your device.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            { value: "shared_only", label: "Shared entries only" },
            { value: "all", label: "All entries" },
            { value: "off", label: "Off" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.value}
            onClick={() => updateSettings({ journalMemoryMode: opt.value })}
            className={cn("px-3 py-1.5 rounded-full border font-medium transition-colors", settings.journalMemoryMode === opt.value ? "bg-primary text-on-primary border-transparent" : "border-outline-variant hover:bg-surface-container")}
            style={{ fontSize: 12 }}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </section>
  );
}
