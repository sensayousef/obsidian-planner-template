import { useAppStore, type AIProvider } from "../../shared/lib/store";
import { AIProviderCard } from "./AIProviderCard";
import { SubscriptionModeSection } from "./SubscriptionModeSection";

interface ProviderConfig {
  id: AIProvider;
  name: string;
  description: string;
  recommended?: boolean;
  keyPlaceholder: string;
  keyLink?: string;
  keyLinkLabel?: string;
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: "anthropic",
    name: "Anthropic Claude",
    description: "The system prompts, tools, and journal memory are all tuned for Claude. Best results.",
    recommended: true,
    keyPlaceholder: "sk-ant-api03-…",
    keyLink: "https://console.anthropic.com/settings/keys",
    keyLinkLabel: "Open Anthropic Console",
  },
  {
    id: "openai",
    name: "OpenAI (GPT-4o)",
    description: "Compatible with all features. Requires an OpenAI API key — ChatGPT Plus subscriptions do not include API access.",
    keyPlaceholder: "sk-proj-…",
    keyLink: "https://platform.openai.com/api-keys",
    keyLinkLabel: "Open OpenAI Platform",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    description: "Compatible with all features. Get a free key from Google AI Studio — linked directly to your Google account.",
    keyPlaceholder: "AIza…",
    keyLink: "https://aistudio.google.com/apikey",
    keyLinkLabel: "Open Google AI Studio",
  },
];

export function AIProviderSection() {
  const { settings, updateSettings } = useAppStore();
  const showApiKeyCards = settings.aiMode !== "subscription";

  return (
    <>
      <SubscriptionModeSection />

      {showApiKeyCards && (
        <section className="mb-8">
          <h2 className="font-semibold mb-1" style={{ fontSize: 14 }}>API Key Provider</h2>
          <p className="text-on-surface-variant mb-3" style={{ fontSize: 12 }}>
            Used when AI mode is "API key only" or as a fallback in "Auto" mode.
          </p>
          <div className="space-y-3">
            {PROVIDERS.map((p) => (
              <AIProviderCard
                key={p.id}
                provider={p}
                isActive={settings.activeProvider === p.id}
                onSelect={() => updateSettings({ activeProvider: p.id })}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
