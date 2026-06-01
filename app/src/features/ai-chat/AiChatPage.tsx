import { useState, useCallback } from "react";
import { useAppStore } from "../../shared/lib/store";
import type { ContextChipId } from "../../shared/ai/buildVaultContext";
import type { Conversation, ToolAction } from "../../shared/ai/chatTypes";
import { useChatMessages } from "./useChatMessages";
import { useSendMessage } from "./useSendMessage";
import { useCliSend } from "./useCliSend";
import { useVaultContext } from "./useVaultContext";
import { ChatSidebar } from "./ChatSidebar";
import { ChatArea } from "./ChatArea";
import { ContextChips } from "./ContextChips";
import { ChatInput } from "./ChatInput";
import { FallbackConsentDialog } from "../../shared/ui/FallbackConsentDialog";

const PROVIDER_LABELS: Record<string, string> = {
  anthropic: "Claude",
  openai: "GPT-4o",
  gemini: "Gemini",
};

export function AiChatPage() {
  const { settings, activeConversationId, setActiveConversationId, deleteConversation, setChatMessages } = useAppStore();
  const providerLabel = PROVIDER_LABELS[settings.activeProvider] ?? settings.activeProvider;
  const hasKey = Boolean(settings.apiKeys?.[settings.activeProvider]?.trim());
  const isSubscriptionMode = settings.aiMode === "subscription" || settings.aiMode === "auto";

  const [selectedChips, setSelectedChips] = useState<Set<ContextChipId>>(new Set());
  const { getContextString } = useVaultContext();
  const vaultContext = getContextString(selectedChips);

  const toggleChip = useCallback((id: ContextChipId) => {
    setSelectedChips((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const {
    messages,
    appendUserMessage,
    appendAssistantMessage,
    clearMessages,
    saveCurrentConversation,
    startStreamingMessage,
    updateStreamingContent,
    finalizeStreamingMessage,
    removeMessage,
  } = useChatMessages();

  const onAssistantMessage = useCallback(
    (content: string, toolActions?: ToolAction[], billing?: "subscription" | "api_key") => {
      appendAssistantMessage(content, toolActions, billing);
    },
    [appendAssistantMessage]
  );

  const onStreamStart = useCallback(
    () => startStreamingMessage("subscription"),
    [startStreamingMessage]
  );
  const onStreamChunk = useCallback(
    (id: string, text: string) => updateStreamingContent(id, text),
    [updateStreamingContent]
  );
  const onStreamFinalize = useCallback(
    (id: string, toolActions?: ToolAction[], billing?: "subscription" | "api_key") =>
      finalizeStreamingMessage(id, toolActions, billing),
    [finalizeStreamingMessage]
  );
  const onStreamAbort = useCallback((id: string) => removeMessage(id), [removeMessage]);

  // CLI path (subscription / auto mode)
  const {
    sending: cliSending,
    error: cliError,
    pendingFallback,
    send: cliSend,
    acceptFallback,
    cancelFallback,
    clearError: clearCliError,
  } = useCliSend({
    messages,
    vaultContext,
    onUserMessage: appendUserMessage,
    onAssistantMessage,
    onStreamStart,
    onStreamChunk,
    onStreamFinalize,
    onStreamAbort,
  });

  // API key path (api_key mode)
  const {
    sending: apiSending,
    error: apiError,
    send: apiSend,
    clearError: clearApiError,
  } = useSendMessage({
    provider: settings.activeProvider,
    apiKey: settings.apiKeys?.[settings.activeProvider] ?? "",
    messages,
    vaultContext,
    onUserMessage: appendUserMessage,
    onAssistantMessage,
  });

  const sending = isSubscriptionMode ? cliSending : apiSending;
  const error = isSubscriptionMode ? cliError : apiError;
  const send = isSubscriptionMode ? cliSend : apiSend;
  const clearError = isSubscriptionMode ? clearCliError : clearApiError;

  // Chat is ready when: subscription mode (CLI active), or API key present
  const canSend = isSubscriptionMode || hasKey;

  const handleNewConversation = useCallback(() => {
    saveCurrentConversation();
    clearMessages();
    setActiveConversationId(null);
  }, [saveCurrentConversation, clearMessages, setActiveConversationId]);

  const handleSelectConversation = useCallback(
    (conv: Conversation) => {
      saveCurrentConversation();
      setChatMessages(conv.messages);
      setActiveConversationId(conv.id);
    },
    [saveCurrentConversation, setChatMessages, setActiveConversationId]
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      deleteConversation(id);
      if (activeConversationId === id) {
        clearMessages();
        setActiveConversationId(null);
      }
    },
    [deleteConversation, activeConversationId, clearMessages, setActiveConversationId]
  );

  return (
    <div className="flex bg-background" style={{ height: "100%" }}>
      {pendingFallback && (
        <FallbackConsentDialog
          reason={pendingFallback}
          onAccept={acceptFallback}
          onCancel={cancelFallback}
        />
      )}

      <ChatSidebar
        activeProvider={settings.activeProvider}
        isSubscriptionMode={isSubscriptionMode}
        activeConversationId={activeConversationId}
        onNewConversation={handleNewConversation}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <ChatArea
            messages={messages}
            sending={sending}
            error={error}
            hasKey={canSend}
            activeChipCount={selectedChips.size}
            providerLabel={isSubscriptionMode ? "Claude (subscription)" : providerLabel}
            onClearError={clearError}
          />
        </div>

        <ContextChips selected={selectedChips} onToggle={toggleChip} />

        <ChatInput
          disabled={!canSend}
          sending={sending}
          onSend={send}
          providerLabel={isSubscriptionMode ? "Claude (subscription)" : providerLabel}
        />
      </div>
    </div>
  );
}
