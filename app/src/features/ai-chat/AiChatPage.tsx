import { useAppStore } from "../../shared/lib/store";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

const PROVIDER_LABELS: Record<string, string> = {
  anthropic: "Claude",
  openai: "GPT-4o",
  gemini: "Gemini",
};

const CONTEXT_CHIPS = [
  "Today's schedule",
  "Journal: last 7 days",
  "Active projects",
  "Workout history",
];

export function AiChatPage() {
  const { settings } = useAppStore();
  const providerLabel = PROVIDER_LABELS[settings.activeProvider] ?? settings.activeProvider;
  const hasKey = Boolean(settings.apiKeys?.[settings.activeProvider]?.trim());

  return (
    <div className="flex bg-background" style={{ height: "100%" }}>
      {/* Conversation list */}
      <aside
        className="border-r border-outline-variant bg-surface flex flex-col shrink-0"
        style={{ width: 200 }}
      >
        <div className="p-3 border-b border-outline-variant">
          <button
            className="w-full text-left px-3 py-2 rounded-full bg-primary/10 text-primary font-medium hover:bg-primary/15 transition-colors"
            style={{ fontSize: 13 }}
          >
            + New conversation
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <p className="text-on-surface-variant text-center mt-8" style={{ fontSize: 12 }}>
            No conversations yet
          </p>
        </div>
        {/* Provider badge */}
        <div className="p-3 border-t border-outline-variant">
          <div className="flex items-center gap-1.5 text-on-surface-variant" style={{ fontSize: 12 }}>
            <MaterialIcon name="smart_toy" size={14} />
            <span>{providerLabel}</span>
            {settings.activeProvider === "anthropic" && (
              <MaterialIcon name="star" size={12} className="text-primary" filled />
            )}
          </div>
        </div>
      </aside>

      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center">
          {!hasKey ? (
            <div className="text-center" style={{ maxWidth: 360 }}>
              <div className="text-on-surface-variant opacity-30 mb-4 flex justify-center">
                <MaterialIcon name="smart_toy" size={48} />
              </div>
              <h2 className="font-semibold mb-2" style={{ fontSize: 16 }}>
                Connect your AI first
              </h2>
              <p className="text-on-surface-variant mb-4" style={{ fontSize: 13 }}>
                Head to Settings and add your {providerLabel} API key to start chatting. Your key is stored securely on your device.
              </p>
              <a
                href="/settings"
                className="inline-block bg-primary text-on-primary rounded-lg px-4 py-2 font-medium hover:opacity-90 transition-opacity"
                style={{ fontSize: 13 }}
              >
                Go to Settings
              </a>
            </div>
          ) : (
            <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
              Start a conversation…
            </p>
          )}
        </div>

        {/* Context chips */}
        <div
          className="px-4 py-2 border-t border-outline-variant flex gap-2 overflow-x-auto"
        >
          {CONTEXT_CHIPS.map((chip) => (
            <button
              key={chip}
              className="shrink-0 px-2.5 py-1 rounded-full border border-outline-variant hover:bg-surface-container transition-colors text-on-surface-variant"
              style={{ fontSize: 12 }}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input bar */}
        <div className="p-4 border-t border-outline-variant">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={`Ask ${providerLabel} anything…`}
              disabled={!hasKey}
              className="flex-1 px-3 py-2 rounded-xl border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
              style={{ fontSize: 14 }}
            />
            <button
              disabled={!hasKey}
              className="p-2 rounded-xl bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 transition-opacity flex items-center justify-center"
            >
              <MaterialIcon name="send" size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
