import { useAppStore } from "../../shared/lib/store";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import type { AIProvider } from "../../shared/lib/store";
import type { Conversation } from "../../shared/ai/chatTypes";

const PROVIDER_LABELS: Record<AIProvider, string> = {
  anthropic: "Claude",
  openai: "GPT-4o",
  gemini: "Gemini",
};

interface ChatSidebarProps {
  activeProvider: AIProvider;
  isSubscriptionMode: boolean;
  activeConversationId: string | null;
  onNewConversation: () => void;
  onSelectConversation: (conversation: Conversation) => void;
  onDeleteConversation: (id: string) => void;
}

export function ChatSidebar({
  activeProvider,
  isSubscriptionMode,
  activeConversationId,
  onNewConversation,
  onSelectConversation,
  onDeleteConversation,
}: ChatSidebarProps) {
  const providerLabel = isSubscriptionMode ? "Claude (subscription)" : PROVIDER_LABELS[activeProvider];
  const conversations = useAppStore((s) => s.conversations);

  return (
    <aside
      className="border-r border-outline-variant bg-surface flex flex-col shrink-0"
      style={{ width: 200 }}
    >
      <div className="p-3 border-b border-outline-variant">
        <button
          onClick={onNewConversation}
          className="w-full text-left px-3 py-2 rounded-full bg-primary/10 text-primary font-medium hover:bg-primary/15 transition-colors"
          style={{ fontSize: 13 }}
        >
          + New conversation
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {conversations.length === 0 ? (
          <p className="text-on-surface-variant text-center mt-8" style={{ fontSize: 12 }}>
            No saved conversations yet
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {conversations.map((conv) => (
              <li key={conv.id} className="group relative">
                <button
                  onClick={() => onSelectConversation(conv)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors pr-8 ${
                    activeConversationId === conv.id
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-surface-container text-on-surface"
                  }`}
                  style={{ fontSize: 12 }}
                >
                  <span className="block truncate">{conv.title}</span>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id); }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 rounded hover:text-error transition-all"
                  title="Delete"
                >
                  <MaterialIcon name="close" size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="p-3 border-t border-outline-variant">
        <div className="flex items-center gap-1.5 text-on-surface-variant" style={{ fontSize: 12 }}>
          <MaterialIcon name="smart_toy" size={14} />
          <span>{providerLabel}</span>
          {(isSubscriptionMode || activeProvider === "anthropic") && (
            <MaterialIcon name="star" size={12} className="text-primary" filled />
          )}
        </div>
      </div>
    </aside>
  );
}
