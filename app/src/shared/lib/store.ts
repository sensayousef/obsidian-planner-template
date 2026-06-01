import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ChatMessage, Conversation } from "../ai/chatTypes";

export type AIProvider = "anthropic" | "openai" | "gemini";
export type ThemeMode = "light" | "dark" | "system";
export type JournalMemoryMode = "off" | "shared_only" | "all";
export type AIMode = "subscription" | "api_key" | "auto";

interface AppSettings {
  activeProvider: AIProvider;
  apiKeys: Record<AIProvider, string>;
  vaultPath: string;
  theme: ThemeMode;
  journalMemoryMode: JournalMemoryMode;
  onboardingComplete: boolean;
  aiMode: AIMode;
  subscriptionModel: string;
}

interface AppState {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  commandBarOpen: boolean;
  setCommandBarOpen: (open: boolean) => void;
  vaultVersion: number;
  bumpVaultVersion: () => void;
  // In-memory only — survives route changes, clears on app close
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  // Persisted conversations list
  conversations: Conversation[];
  saveConversation: (conversation: Conversation) => void;
  deleteConversation: (id: string) => void;
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  activeProvider: "anthropic",
  apiKeys: { anthropic: "", openai: "", gemini: "" },
  vaultPath: "",
  theme: "system",
  journalMemoryMode: "shared_only",
  onboardingComplete: false,
  aiMode: "subscription",
  subscriptionModel: "sonnet",
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      settings: DEFAULT_SETTINGS,
      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
        })),
      commandBarOpen: false,
      setCommandBarOpen: (open) => set({ commandBarOpen: open }),
      vaultVersion: 0,
      bumpVaultVersion: () => set((s) => ({ vaultVersion: s.vaultVersion + 1 })),
      chatMessages: [],
      setChatMessages: (messages) => set({ chatMessages: messages }),
      conversations: [],
      saveConversation: (conversation) =>
        set((s) => {
          const existing = s.conversations.findIndex((c) => c.id === conversation.id);
          if (existing >= 0) {
            const updated = [...s.conversations];
            updated[existing] = conversation;
            return { conversations: updated };
          }
          return { conversations: [conversation, ...s.conversations] };
        }),
      deleteConversation: (id) =>
        set((s) => ({ conversations: s.conversations.filter((c) => c.id !== id) })),
      activeConversationId: null,
      setActiveConversationId: (id) => set({ activeConversationId: id }),
    }),
    {
      name: "planner-app-settings",
      partialize: (state) => ({ settings: state.settings, conversations: state.conversations }),
      merge: (persisted, current) => {
        const p = persisted as { settings?: Partial<AppSettings>; conversations?: Conversation[] } | undefined;
        return {
          ...current,
          settings: {
            ...DEFAULT_SETTINGS,
            ...p?.settings,
            apiKeys: {
              ...DEFAULT_SETTINGS.apiKeys,
              ...(p?.settings?.apiKeys ?? {}),
            },
          },
          conversations: p?.conversations ?? [],
        };
      },
    }
  )
);
