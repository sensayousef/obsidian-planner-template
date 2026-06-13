import type { ChatMessage } from "../../shared/ai/chatTypes";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

interface ChatMessageItemProps {
  message: ChatMessage;
}

export function ChatMessageItem({ message }: ChatMessageItemProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div
        className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${
          isUser
            ? "bg-primary text-on-primary"
            : "bg-surface-container text-on-surface-variant"
        }`}
      >
        <MaterialIcon name={isUser ? "person" : "smart_toy"} size={14} />
      </div>

      <div className="flex flex-col gap-1.5 max-w-[75%]">
        {message.toolActions && message.toolActions.length > 0 && (
          <div className="flex flex-col gap-1">
            {message.toolActions.map((action, i) => {
              const isHabit = action.toolName === "toggle_habit";
              return (
                <div
                  key={i}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tertiary/15 text-tertiary w-fit text-xs font-medium"
                >
                  <MaterialIcon name={isHabit ? "check_circle" : "task_alt"} size={13} />
                  <span>
                    {isHabit
                      ? <>{action.task} on {action.date}</>
                      : <>Added &ldquo;{action.task}&rdquo; to {action.date}</>
                    }
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {(message.content || message.streaming) && (
          <div
            className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
              isUser
                ? "bg-primary text-on-primary rounded-tr-sm"
                : "bg-surface-container text-on-surface rounded-tl-sm"
            }`}
            style={{ fontSize: 13 }}
          >
            {message.streaming && !message.content ? (
              // Animated dots while waiting for first token
              <span className="flex gap-1 items-center h-4">
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: "300ms" }} />
              </span>
            ) : (
              <>
                {message.content}
                {message.streaming && (
                  // Blinking cursor while tokens are arriving
                  <span className="inline-block w-0.5 h-3.5 bg-current ml-0.5 align-middle animate-pulse" />
                )}
              </>
            )}
          </div>
        )}

        {!isUser && message.billingMode && (
          <div
            className="text-on-surface-variant"
            style={{ fontSize: 10, paddingLeft: 4 }}
          >
            {message.billingMode === "subscription" ? "via subscription" : "via API key"}
          </div>
        )}
      </div>
    </div>
  );
}
