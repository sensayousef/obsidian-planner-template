import { useCallback } from "react";
import { useAppStore } from "../../shared/lib/store";
import type { BillingMode, ChatMessage, Conversation, MessageRole, ToolAction } from "../../shared/ai/chatTypes";

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeMessage(role: MessageRole, content: string, toolActions?: ToolAction[], billingMode?: BillingMode): ChatMessage {
  return { id: makeId(), role, content, createdAt: Date.now(), toolActions, billingMode };
}

function conversationTitle(messages: ChatMessage[]): string {
  const first = messages.find((m) => m.role === "user");
  if (!first) return "New conversation";
  return first.content.length > 45 ? first.content.slice(0, 45) + "…" : first.content;
}

interface UseChatMessagesReturn {
  messages: ChatMessage[];
  appendUserMessage: (content: string) => void;
  appendAssistantMessage: (content: string, toolActions?: ToolAction[], billingMode?: BillingMode) => void;
  clearMessages: () => void;
  saveCurrentConversation: () => string | null;
  // Incremental streaming support
  startStreamingMessage: (billingMode?: BillingMode) => string;
  updateStreamingContent: (id: string, content: string) => void;
  finalizeStreamingMessage: (id: string, toolActions?: ToolAction[], billingMode?: BillingMode) => void;
  removeMessage: (id: string) => void;
}

export function useChatMessages(): UseChatMessagesReturn {
  const messages = useAppStore((s) => s.chatMessages);
  const setChatMessages = useAppStore((s) => s.setChatMessages);
  const saveConversation = useAppStore((s) => s.saveConversation);
  const activeConversationId = useAppStore((s) => s.activeConversationId);

  const appendUserMessage = useCallback(
    (content: string) => {
      setChatMessages([...useAppStore.getState().chatMessages, makeMessage("user", content)]);
    },
    [setChatMessages]
  );

  const appendAssistantMessage = useCallback(
    (content: string, toolActions?: ToolAction[], billingMode?: BillingMode) => {
      setChatMessages([...useAppStore.getState().chatMessages, makeMessage("assistant", content, toolActions, billingMode)]);
    },
    [setChatMessages]
  );

  const clearMessages = useCallback(() => setChatMessages([]), [setChatMessages]);

  const startStreamingMessage = useCallback(
    (billingMode?: BillingMode): string => {
      const msg: ChatMessage = { ...makeMessage("assistant", "", undefined, billingMode), streaming: true };
      setChatMessages([...useAppStore.getState().chatMessages, msg]);
      return msg.id;
    },
    [setChatMessages]
  );

  const updateStreamingContent = useCallback(
    (id: string, content: string) => {
      setChatMessages(
        useAppStore.getState().chatMessages.map((m) => (m.id === id ? { ...m, content } : m))
      );
    },
    [setChatMessages]
  );

  const finalizeStreamingMessage = useCallback(
    (id: string, toolActions?: ToolAction[], billingMode?: BillingMode) => {
      setChatMessages(
        useAppStore.getState().chatMessages.map((m) =>
          m.id === id
            ? { ...m, streaming: false, toolActions, billingMode: billingMode ?? m.billingMode }
            : m
        )
      );
    },
    [setChatMessages]
  );

  const removeMessage = useCallback(
    (id: string) => {
      setChatMessages(useAppStore.getState().chatMessages.filter((m) => m.id !== id));
    },
    [setChatMessages]
  );

  const saveCurrentConversation = useCallback((): string | null => {
    const current = useAppStore.getState().chatMessages;
    if (current.length === 0) return null;
    const id = activeConversationId ?? makeId();
    const conversation: Conversation = {
      id,
      title: conversationTitle(current),
      messages: current,
      createdAt: Date.now(),
    };
    saveConversation(conversation);
    return id;
  }, [activeConversationId, saveConversation]);

  return {
    messages,
    appendUserMessage,
    appendAssistantMessage,
    clearMessages,
    saveCurrentConversation,
    startStreamingMessage,
    updateStreamingContent,
    finalizeStreamingMessage,
    removeMessage,
  };
}
