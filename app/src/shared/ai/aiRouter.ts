import type { AIMode, AIProvider } from "../lib/store";
import type { ClaudeErrorKind } from "../services/claudeCliService";

export type InvocationPath = "cli" | "api_key" | "ask_user";

// Pure routing decision — no side effects.
export function resolveInvocationPath(
  mode: AIMode,
  hasClaudeCli: boolean,
  hasApiKey: boolean
): InvocationPath {
  if (mode === "api_key") {
    return hasApiKey ? "api_key" : "ask_user";
  }
  if (mode === "subscription") {
    if (hasClaudeCli) return "cli";
    return hasApiKey ? "ask_user" : "ask_user";
  }
  // auto: try CLI first, fall back to API key with consent
  if (hasClaudeCli) return "cli";
  return hasApiKey ? "ask_user" : "ask_user";
}

// After a CLI error, should we offer an API key fallback?
export function shouldOfferFallback(
  kind: ClaudeErrorKind,
  hasApiKey: boolean
): boolean {
  if (!hasApiKey) return false;
  return (
    kind === "auth_required" ||
    kind === "binary_missing" ||
    kind === "credit_exhausted" ||
    kind === "unknown"
  );
}

// Human-readable reason for the consent dialog.
export function fallbackReason(kind: ClaudeErrorKind): string {
  switch (kind) {
    case "auth_required":
      return "Not logged in to Claude. Open a terminal and run `claude` to complete login.";
    case "binary_missing":
      return "Claude CLI not found. Install it: `npm i -g @anthropic-ai/claude-code`, then restart the app.";
    case "credit_exhausted":
      return "Your Claude subscription's Agent credit is exhausted for this period.";
    default:
      return "The Claude CLI failed unexpectedly.";
  }
}

// The billing mode that ended up being used — shown in message badges.
export type BillingMode = "subscription" | "api_key";

export function billingModeLabel(mode: BillingMode): string {
  return mode === "subscription" ? "via subscription" : "via API key";
}

// Active provider for the API key fallback path (always anthropic for CLI fallback).
export const CLI_FALLBACK_PROVIDER: AIProvider = "anthropic";
