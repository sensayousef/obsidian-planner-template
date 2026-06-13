import { useAppStore } from "../../shared/lib/store";
import { cn } from "../../shared/lib/utils";

export function AppearanceSection() {
  const { settings, updateSettings } = useAppStore();
  return (
    <section className="mb-8">
      <h2 className="font-semibold mb-1" style={{ fontSize: 14 }}>Appearance</h2>
      <p className="text-on-surface-variant mb-3" style={{ fontSize: 12 }}>
        Choose your preferred colour scheme.
      </p>
      <div className="flex gap-2">
        {(["light", "dark", "system"] as const).map((mode) => (
          <button
            key={mode}
            onClick={() => updateSettings({ theme: mode })}
            className={cn("px-4 py-1.5 rounded-full border font-medium capitalize transition-colors", settings.theme === mode ? "bg-primary text-on-primary border-transparent" : "border-outline-variant hover:bg-surface-container")}
            style={{ fontSize: 13 }}
          >
            {mode}
          </button>
        ))}
      </div>
    </section>
  );
}
