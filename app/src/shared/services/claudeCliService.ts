import { invoke, Channel } from "@tauri-apps/api/core";

export type ClaudeErrorKind =
  | "auth_required"
  | "binary_missing"
  | "credit_exhausted"
  | "unknown";

export interface ClaudeStructuredError {
  kind: ClaudeErrorKind;
  message: string;
}

export class ClaudeCliError extends Error {
  kind: ClaudeErrorKind;
  constructor(structured: ClaudeStructuredError) {
    super(structured.message);
    this.kind = structured.kind;
    this.name = "ClaudeCliError";
  }
}

function parseError(raw: unknown): ClaudeCliError {
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as ClaudeStructuredError;
      if (parsed && typeof parsed.kind === "string") {
        return new ClaudeCliError(parsed);
      }
    } catch {
      // fall through
    }
    return new ClaudeCliError({ kind: "unknown", message: raw });
  }
  return new ClaudeCliError({
    kind: "unknown",
    message: raw instanceof Error ? raw.message : "Unknown CLI error",
  });
}

export async function claudeInvoke(
  prompt: string,
  vaultFile?: string,
  model?: string,
  vaultPath?: string
): Promise<string> {
  try {
    return await invoke<string>("claude_invoke", {
      prompt,
      vaultFile: vaultFile ?? null,
      model: model ?? null,
      vaultPath: vaultPath ?? null,
    });
  } catch (err) {
    throw parseError(err);
  }
}

export async function claudeStream(
  prompt: string,
  vaultFile: string | undefined,
  model: string | undefined,
  vaultPath: string | undefined,
  onLine: (line: string) => void
): Promise<void> {
  const channel = new Channel<string>();
  channel.onmessage = onLine;
  try {
    await invoke("claude_stream", {
      prompt,
      vaultFile: vaultFile ?? null,
      model: model ?? null,
      vaultPath: vaultPath ?? null,
      onEvent: channel,
    });
  } catch (err) {
    throw parseError(err);
  }
}

export async function claudeCheckStatus(): Promise<boolean> {
  try {
    return await invoke<boolean>("claude_check_status");
  } catch {
    return false;
  }
}
