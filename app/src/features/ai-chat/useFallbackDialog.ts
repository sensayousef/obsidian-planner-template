import { useState, useRef, useCallback } from "react";

export interface UseFallbackDialogReturn {
  pendingFallback: string | null;
  offer: (reason: string, prompt: string) => void;
  consume: () => string | null;
  dismiss: () => void;
}

// Owns only the fallback consent dialog state.
// `offer`  — shows the dialog with a reason, stores the pending prompt.
// `consume` — clears state and returns the stored prompt (call on accept).
// `dismiss` — clears state without returning a prompt (call on cancel).
export function useFallbackDialog(): UseFallbackDialogReturn {
  const [pendingFallback, setPendingFallback] = useState<string | null>(null);
  const pendingPromptRef = useRef<string | null>(null);

  const offer = useCallback((reason: string, prompt: string) => {
    pendingPromptRef.current = prompt;
    setPendingFallback(reason);
  }, []);

  const consume = useCallback((): string | null => {
    const prompt = pendingPromptRef.current;
    pendingPromptRef.current = null;
    setPendingFallback(null);
    return prompt;
  }, []);

  const dismiss = useCallback(() => {
    pendingPromptRef.current = null;
    setPendingFallback(null);
  }, []);

  return { pendingFallback, offer, consume, dismiss };
}
