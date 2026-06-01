import { useState, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../../shared/lib/store";
import { claudeStream, ClaudeCliError } from "../../shared/services/claudeCliService";
import type { ClaudeErrorKind } from "../../shared/services/claudeCliService";
import { parseStreamLine, extractTextDelta, parseCliActionBlock } from "../../shared/ai/claudeCliStream";
import { shouldOfferFallback, fallbackReason } from "../../shared/ai/aiRouter";
import { buildCliPrompt } from "../../shared/ai/promptBuilders";
import { runApiKeyRequest } from "../../shared/ai/apiKeyRequest";
import { useFallbackDialog } from "./useFallbackDialog";
import type { ChatMessage, ToolAction } from "../../shared/ai/chatTypes";
import { useAiTools } from "./useAiTools";

interface UseCliSendParams {
  messages: ChatMessage[];
  vaultContext: string;
  onUserMessage: (content: string) => void;
  onAssistantMessage: (content: string, toolActions?: ToolAction[], billing?: "subscription" | "api_key") => void;
  // Optional incremental streaming callbacks — when provided, text appears live in the bubble
  onStreamStart?: () => string;
  onStreamChunk?: (id: string, text: string) => void;
  onStreamFinalize?: (id: string, toolActions?: ToolAction[], billing?: "subscription" | "api_key") => void;
  onStreamAbort?: (id: string) => void;
}

export interface UseCliSendReturn {
  sending: boolean;
  error: string | null;
  pendingFallback: string | null;
  send: (content: string) => Promise<void>;
  acceptFallback: () => void;
  cancelFallback: () => void;
  clearError: () => void;
}

function detectErrorKind(message: string): ClaudeErrorKind {
  const lower = message.toLowerCase();
  if (lower.includes("auth") || lower.includes("login") || lower.includes("not logged") || lower.includes("sign in")) {
    return "auth_required";
  }
  if (lower.includes("credit") || lower.includes("quota") || lower.includes("rate limit") || lower.includes("usage limit")) {
    return "credit_exhausted";
  }
  return "unknown";
}

// Streams a CLI response and returns the full accumulated text.
// `onChunk` is called with the running accumulated text on every new token —
// used to update the streaming message bubble incrementally.
// Also parses result events to surface proper error kinds when Claude CLI
// exits non-zero but writes its error to the JSON stream (not stderr).
async function streamCliResponse(
  prompt: string,
  model?: string,
  vaultPath?: string,
  onChunk?: (text: string) => void
): Promise<string> {
  let accumulated = "";
  let streamErrorMsg: string | null = null;

  try {
    await claudeStream(prompt, undefined, model, vaultPath, (line) => {
      const event = parseStreamLine(line);
      if (!event) return;
      if (event.type === "result") {
        const isError = event.is_error === true || (event.subtype as string) !== "success";
        if (isError && streamErrorMsg === null) {
          streamErrorMsg = typeof event.result === "string" ? event.result : "Claude CLI request failed.";
        }
        return;
      }
      const delta = extractTextDelta(event);
      if (delta) {
        accumulated += delta;
        onChunk?.(accumulated);
      }
    });
  } catch (err) {
    // If the stream contained an error event, throw that with proper kind instead of the generic Rust error.
    if (streamErrorMsg) {
      throw new ClaudeCliError({ kind: detectErrorKind(streamErrorMsg), message: streamErrorMsg });
    }
    throw err;
  }

  if (streamErrorMsg) {
    throw new ClaudeCliError({ kind: detectErrorKind(streamErrorMsg), message: streamErrorMsg });
  }

  const text = accumulated.trim();
  if (!text) {
    throw new ClaudeCliError({
      kind: "unknown",
      message: "Claude CLI returned no output. Use the 'Debug CLI' button to diagnose the issue.",
    });
  }
  return text;
}

// Parses CLI action blocks from the response, executes each tool call, and returns
// the clean display text + collected ToolAction chips.
async function resolveCliActions(
  rawText: string,
  executeToolCall: (toolUse: import("../../shared/ai/toolSchemas").DetectedToolUse) => Promise<import("../../shared/ai/toolOrchestrator").ToolExecutionResult>
): Promise<{ displayText: string; toolActions: ToolAction[] }> {
  const { displayText, actions } = parseCliActionBlock(rawText);
  const toolActions: ToolAction[] = [];

  for (const action of actions) {
    try {
      const input: Record<string, string> = {};
      if (action.date) input.date = action.date;
      if (action.task) input.task = action.task;
      if (action.habit_name) input.habit_name = action.habit_name;

      const result = await executeToolCall({
        id: `cli-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: action.tool,
        input,
        _providerContext: null,
      });
      if (result.action) toolActions.push(result.action);
    } catch {
      // Don't let a failed tool call break the displayed response
    }
  }

  return { displayText, toolActions };
}

export function useCliSend({
  messages,
  vaultContext,
  onUserMessage,
  onAssistantMessage,
  onStreamStart,
  onStreamChunk,
  onStreamFinalize,
  onStreamAbort,
}: UseCliSendParams): UseCliSendReturn {
  const { settings, bumpVaultVersion } = useAppStore();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { executeToolCall } = useAiTools();
  const { pendingFallback, offer, consume, dismiss } = useFallbackDialog();
  // Once CLI fails and the user accepts a fallback, skip CLI for the rest of the session.
  const cliFailedInSession = useRef(false);

  const clearError = useCallback(() => setError(null), []);

  const executeApiFallback = useCallback(
    async (content: string) => {
      const result = await runApiKeyRequest(
        settings.activeProvider,
        settings.apiKeys?.[settings.activeProvider] ?? "",
        messages,
        content,
        vaultContext,
        executeToolCall
      );
      onAssistantMessage(
        result.text,
        result.toolActions.length > 0 ? result.toolActions : undefined,
        "api_key"
      );
    },
    [settings, messages, vaultContext, onAssistantMessage, executeToolCall]
  );

  const send = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed || sending) return;

      onUserMessage(trimmed);
      setSending(true);
      setError(null);

      try {
        if (settings.aiMode === "api_key" || cliFailedInSession.current) {
          await executeApiFallback(trimmed);
          return;
        }

        // subscription or auto: try CLI first, offer fallback on known errors
        let streamId: string | undefined;
        try {
          const prompt = buildCliPrompt(messages, vaultContext, trimmed);
          const model = settings.subscriptionModel || "sonnet";
          const vaultPath = settings.vaultPath || undefined;

          // Start streaming message bubble before first token arrives
          streamId = onStreamStart?.();
          const chunkCallback =
            streamId && onStreamChunk
              ? (text: string) => onStreamChunk(streamId!, text)
              : undefined;

          const response = await streamCliResponse(prompt, model, vaultPath, chunkCallback);

          // Parse any vault action blocks from the response, execute them, strip from display.
          const { displayText, toolActions } = await resolveCliActions(response, executeToolCall);

          if (streamId && onStreamFinalize) {
            // Update the bubble to the clean text (without the <vault_actions> block).
            if (displayText !== response) onStreamChunk?.(streamId, displayText);
            onStreamFinalize(
              streamId,
              toolActions.length > 0 ? toolActions : undefined,
              "subscription"
            );
          } else {
            onAssistantMessage(
              displayText,
              toolActions.length > 0 ? toolActions : undefined,
              "subscription"
            );
          }
          streamId = undefined;

          // Re-index vault so any files Claude wrote are visible immediately.
          if (vaultPath) {
            await invoke("import_vault", { vaultPath }).catch(() => {});
            bumpVaultVersion();
          }
        } catch (cliErr) {
          // Clean up streaming message before offering fallback or re-throwing
          if (streamId) {
            onStreamAbort?.(streamId);
            streamId = undefined;
          }
          const hasApiKey = Boolean(settings.apiKeys?.[settings.activeProvider]?.trim());
          if (cliErr instanceof ClaudeCliError && shouldOfferFallback(cliErr.kind, hasApiKey)) {
            offer(fallbackReason(cliErr.kind), trimmed);
            setSending(false);
            return;
          }
          throw cliErr;
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setSending(false);
      }
    },
    [sending, settings, messages, vaultContext, onUserMessage, onAssistantMessage, onStreamStart, onStreamChunk, onStreamFinalize, onStreamAbort, executeApiFallback, offer, bumpVaultVersion]
  );

  const acceptFallback = useCallback(async () => {
    const prompt = consume();
    if (!prompt) return;
    cliFailedInSession.current = true;
    setSending(true);
    try {
      await executeApiFallback(prompt);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSending(false);
    }
  }, [consume, executeApiFallback]);

  const cancelFallback = useCallback(() => {
    dismiss();
    setError("AI unavailable for this request. Add an API key in Settings to use it as backup.");
  }, [dismiss]);

  return { sending, error, pendingFallback, send, acceptFallback, cancelFallback, clearError };
}
