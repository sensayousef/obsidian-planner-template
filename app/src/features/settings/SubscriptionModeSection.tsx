import { useEffect, useState } from "react";
import { useAppStore, type AIMode } from "../../shared/lib/store";
import { claudeCheckStatus } from "../../shared/services/claudeCliService";

const MODEL_OPTIONS: { value: string; label: string; description: string }[] = [
  { value: "sonnet", label: "Sonnet", description: "Balanced — recommended" },
  { value: "haiku",  label: "Haiku",  description: "Fastest, lightest" },
  { value: "opus",   label: "Opus",   description: "Most capable" },
];

const MODE_OPTIONS: { value: AIMode; label: string; description: string }[] = [
  {
    value: "subscription",
    label: "Claude subscription",
    description: "Use your Claude Pro/Max subscription. No API key needed.",
  },
  {
    value: "auto",
    label: "Auto (subscription first)",
    description: "Try subscription first; ask before falling back to API key.",
  },
  {
    value: "api_key",
    label: "API key only",
    description: "Always use an API key. Subscription is not used.",
  },
];

export function SubscriptionModeSection() {
  const { settings, updateSettings } = useAppStore();
  const [cliAvailable, setCliAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    claudeCheckStatus().then(setCliAvailable);
  }, []);

  const statusText =
    cliAvailable === null
      ? "Checking…"
      : cliAvailable
      ? "Claude CLI detected"
      : "Claude CLI not found — install with: npm i -g @anthropic-ai/claude-code";

  const statusColor = cliAvailable ? "#22c55e" : "#ef4444";

  return (
    <section className="mb-8">
      <h2 className="font-semibold mb-1" style={{ fontSize: 14 }}>
        AI Mode
      </h2>
      <p className="text-on-surface-variant mb-3" style={{ fontSize: 12 }}>
        How the app invokes AI. Subscription mode uses your Claude Pro/Max plan — no API costs.
      </p>

      <div
        className="flex items-center gap-2 mb-4 px-3 py-2 rounded-lg"
        style={{ background: "var(--color-surface-variant, #f1f5f9)", fontSize: 12 }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: cliAvailable === null ? "#94a3b8" : statusColor,
            flexShrink: 0,
          }}
        />
        <span className="text-on-surface-variant">{statusText}</span>
      </div>

      <div className="space-y-2">
        {MODE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            className="w-full text-left px-4 py-3 rounded-xl border transition-colors"
            style={{
              borderColor:
                settings.aiMode === opt.value
                  ? "var(--color-primary, #6366f1)"
                  : "var(--color-outline, #e2e8f0)",
              background:
                settings.aiMode === opt.value
                  ? "var(--color-primary-container, #eef2ff)"
                  : "transparent",
            }}
            onClick={() => updateSettings({ aiMode: opt.value })}
          >
            <div className="font-medium" style={{ fontSize: 13 }}>
              {opt.label}
            </div>
            <div className="text-on-surface-variant mt-0.5" style={{ fontSize: 12 }}>
              {opt.description}
            </div>
          </button>
        ))}
      </div>

      {settings.aiMode !== "api_key" && (
        <div className="mt-6">
          <h3 className="font-semibold mb-1" style={{ fontSize: 13 }}>
            Claude model
          </h3>
          <p className="text-on-surface-variant mb-3" style={{ fontSize: 12 }}>
            Which Claude model to use for the subscription path.
          </p>
          <div className="flex gap-2">
            {MODEL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className="flex-1 px-3 py-2 rounded-xl border transition-colors text-center"
                style={{
                  borderColor:
                    (settings.subscriptionModel || "sonnet") === opt.value
                      ? "var(--color-primary, #6366f1)"
                      : "var(--color-outline, #e2e8f0)",
                  background:
                    (settings.subscriptionModel || "sonnet") === opt.value
                      ? "var(--color-primary-container, #eef2ff)"
                      : "transparent",
                }}
                onClick={() => updateSettings({ subscriptionModel: opt.value })}
              >
                <div className="font-medium" style={{ fontSize: 13 }}>
                  {opt.label}
                </div>
                <div className="text-on-surface-variant mt-0.5" style={{ fontSize: 11 }}>
                  {opt.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
