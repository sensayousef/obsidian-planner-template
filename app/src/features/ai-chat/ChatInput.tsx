import { useState, useRef, useCallback, KeyboardEvent } from "react";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

interface ChatInputProps {
  disabled: boolean;
  sending: boolean;
  onSend: (content: string) => void;
  providerLabel: string;
}

export function ChatInput({ disabled, sending, onSend, providerLabel }: ChatInputProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled || sending) return;
    onSend(trimmed);
    setValue("");
    inputRef.current?.focus();
  }, [value, disabled, sending, onSend]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  return (
    <div className="p-4 border-t border-outline-variant">
      <div className="flex gap-2 items-end">
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask ${providerLabel} anything… (Enter to send)`}
          disabled={disabled}
          className="flex-1 px-3 py-2 rounded-xl border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50 resize-none"
          style={{ fontSize: 14, maxHeight: 120, overflowY: "auto" }}
        />
        <button
          onClick={handleSend}
          disabled={disabled || sending || !value.trim()}
          className="p-2 rounded-xl bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 transition-opacity flex items-center justify-center shrink-0"
        >
          {sending ? (
            <MaterialIcon name="hourglass_empty" size={18} />
          ) : (
            <MaterialIcon name="send" size={18} />
          )}
        </button>
      </div>
    </div>
  );
}
