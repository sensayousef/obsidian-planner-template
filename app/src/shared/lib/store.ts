import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AIProvider = "anthropic" | "openai" | "gemini";
export type ThemeMode = "light" | "dark" | "system";
export type JournalMemoryMode = "off" | "shared_only" | "all";

interface AppSettings {
  activeProvider: AIProvider;
  apiKeys: Record<AIProvider, string>;
  vaultPath: string;
  theme: ThemeMode;
  journalMemoryMode: JournalMemoryMode;
  onboardingComplete: boolean;
}

interface AppState {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  commandBarOpen: boolean;
  setCommandBarOpen: (open: boolean) => void;
  vaultVersion: number;
  bumpVaultVersion: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  activeProvider: "anthropic",
  apiKeys: { anthropic: "", openai: "", gemini: "" },
  vaultPath: "",
  theme: "system",
  journalMemoryMode: "shared_only",
  onboardingComplete: false,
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
    }),
    {
      name: "planner-app-settings",
      partialize: (state) => ({ settings: state.settings }),
      merge: (persisted, current) => {
        const persistedSettings = (persisted as { settings?: Partial<AppSettings> } | undefined)?.settings;
        return {
          ...current,
          settings: {
            ...DEFAULT_SETTINGS,
            ...persistedSettings,
            apiKeys: {
              ...DEFAULT_SETTINGS.apiKeys,
              ...(persistedSettings?.apiKeys ?? {}),
            },
          },
        };
      },
    }
  )
);
