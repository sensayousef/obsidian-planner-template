import { AIProviderSection } from "./AIProviderSection";
import { VaultImportSection } from "./VaultImportSection";
import { AppearanceSection } from "./AppearanceSection";
import { JournalMemorySection } from "./JournalMemorySection";

export function SettingsPage() {
  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div style={{ maxWidth: 672, margin: "0 auto" }}>
        <h1 className="font-bold mb-1" style={{ fontSize: 22, lineHeight: 1.3 }}>Settings</h1>
        <p className="text-on-surface-variant mb-8" style={{ fontSize: 14 }}>
          Configure your AI provider, vault, and preferences.
        </p>
        <AIProviderSection />
        <VaultImportSection />
        <AppearanceSection />
        <JournalMemorySection />
      </div>
    </div>
  );
}
