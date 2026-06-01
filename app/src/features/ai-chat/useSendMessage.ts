import { useState, useCallback } from "react";
import type { ChatMessage, ToolAction } from "../../shared/ai/chatTypes";
import type { AIProvider } from "../../shared/lib/store";
import { runApiKeyRequest } from "../../shared/ai/apiKeyRequest";
import { useAiTools } from "./useAiTools";

interface UseSendMessageParams {
  provider: AIProvider;
  apiKey: string;
  messages: ChatMessage[];
  vaultContext: string;
  onUserMessage: (content: string) => void;
  onAssistantMessage: (content: string, toolActions?: ToolAction[], billingMode?: "subscription" | "api_key") => void;
}

interface UseSendMessageReturn {
  sending: boolean;
  error: string | null;
  send: (content: string) => Promise<void>;
  clearError: () => void;
}

export function useSendMessage({
  provider,
  apiKey,
  messages,
  vaultContext,
  onUserMessage,
  onAssistantMessage,
}: UseSendMessageParams): UseSendMessageReturn {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { executeToolCall } = useAiTools();

  const clearError = useCallback(() => setError(null), []);

  const send = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || sending) return;

      onUserMessage(trimmed);
      setSending(true);
      setError(null);

      try {
        const result = await runApiKeyRequest(
          provider,
          apiKey,
          messages,
          trimmed,
          vaultContext,
          executeToolCall
        );
        onAssistantMessage(
          result.text,
          result.toolActions.length > 0 ? result.toolActions : undefined,
          "api_key"
        );
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setSending(false);
      }
    },
    [sending, messages, provider, apiKey, vaultContext, onUserMessage, onAssistantMessage, executeToolCall]
  );

  return { sending, error, send, clearError };
}
