import { useRef, useEffect } from "react";
import type { ChatMessage } from "../../shared/ai/chatTypes";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { ChatMessageItem } from "./ChatMessageItem";

interface ChatAreaProps {
  messages: ChatMessage[];
  sending: boolean;
  error: string | null;
  hasKey: boolean;
  activeChipCount: number;
  providerLabel: string;
  onClearError: () => void;
}

function NoKeyPrompt({ providerLabel }: { providerLabel: string }) {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center" style={{ maxWidth: 360 }}>
        <div className="text-on-surface-variant opacity-30 mb-4 flex justify-center">
          <MaterialIcon name="smart_toy" size={48} />
        </div>
        <h2 className="font-semibold mb-2" style={{ fontSize: 16 }}>
          Connect your AI first
        </h2>
        <p className="text-on-surface-variant mb-4" style={{ fontSize: 13 }}>
          Head to Settings and add your {providerLabel} API key to start chatting.
        </p>
        <a
          href="/settings"
          className="inline-block bg-primary text-on-primary rounded-lg px-4 py-2 font-medium hover:opacity-90 transition-opacity"
          style={{ fontSize: 13 }}
        >
          Go to Settings
        </a>
      </div>
    </div>
  );
}

function EmptyState({ activeChipCount }: { activeChipCount: number }) {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center" style={{ maxWidth: 320 }}>
        <p className="text-on-surface-variant mb-2" style={{ fontSize: 13 }}>
          Start a conversation…
        </p>
        {activeChipCount === 0 ? (
          <p className="text-on-surface-variant opacity-60" style={{ fontSize: 12 }}>
            Tip: toggle a context chip below to give the AI access to your vault data.
          </p>
        ) : (
          <p className="text-primary" style={{ fontSize: 12 }}>
            {activeChipCount} context chip{activeChipCount > 1 ? "s" : ""} active — your vault data will be included.
          </p>
        )}
      </div>
    </div>
  );
}

export function ChatArea({
  messages,
  sending,
  error,
  hasKey,
  activeChipCount,
  providerLabel,
  onClearError,
}: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!hasKey) return <NoKeyPrompt providerLabel={providerLabel} />;
  if (messages.length === 0 && !sending) return <EmptyState activeChipCount={activeChipCount} />;

  return (
    <div className="flex flex-col gap-4">
      {messages.map((msg) => (
        <ChatMessageItem key={msg.id} message={msg} />
      ))}

      {sending && !messages[messages.length - 1]?.streaming && (
        <div className="flex gap-3">
          <div className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center shrink-0">
            <MaterialIcon name="smart_toy" size={14} className="text-on-surface-variant" />
          </div>
          <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-surface-container text-on-surface-variant" style={{ fontSize: 13 }}>
            Thinking…
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-error/10 text-error" style={{ fontSize: 13 }}>
          <MaterialIcon name="error_outline" size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={onClearError} className="shrink-0 hover:opacity-70">
            <MaterialIcon name="close" size={14} />
          </button>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
