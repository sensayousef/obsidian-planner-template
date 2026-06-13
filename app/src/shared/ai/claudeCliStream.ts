// Parses NDJSON lines from `claude --output-format stream-json --verbose`.
// The CLI emits events with type: "system" | "assistant" | "result" | "rate_limit_event".
// Text deltas live inside assistant events: message.content[].text where type === "text".

export interface StreamEvent {
  type: string;
  [key: string]: unknown;
}

export function parseStreamLine(line: string): StreamEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as StreamEvent;
  } catch {
    return null;
  }
}

export function extractTextDelta(event: StreamEvent): string {
  // stream-json assistant event shape:
  // { type: "assistant", message: { content: [{ type: "text", text: "..." }] } }
  if (event.type !== "assistant") return "";
  const message = event.message as { content?: Array<{ type: string; text?: string }> } | undefined;
  if (!message?.content) return "";
  return message.content
    .filter((block) => block.type === "text")
    .map((block) => block.text ?? "")
    .join("");
}

export function isResultEvent(event: StreamEvent): boolean {
  return event.type === "result";
}

// ── CLI action block parsing ───────────────────────────────────────────────────
// Claude CLI responses may include a <vault_actions>[...]</vault_actions> block
// at the end when the user instructed it to make vault changes.

interface RawCliAction {
  tool: string;
  date?: string;
  task?: string;
  habit_name?: string;
}

export interface ParsedCliActions {
  /** Response text with the <vault_actions> block stripped out. */
  displayText: string;
  /** Validated actions extracted from the block. */
  actions: RawCliAction[];
}

export function parseCliActionBlock(text: string): ParsedCliActions {
  const blockPattern = /<vault_actions>\s*([\s\S]*?)\s*<\/vault_actions>/;
  const match = text.match(blockPattern);

  if (!match) return { displayText: text.trim(), actions: [] };

  const displayText = text.replace(blockPattern, "").trim();
  let actions: RawCliAction[] = [];

  try {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed)) {
      actions = parsed.filter(
        (a): a is RawCliAction =>
          typeof a === "object" && a !== null && typeof a.tool === "string"
      );
    }
  } catch {
    // Malformed JSON — treat as no actions
  }

  return { displayText, actions };
}

export function isRateLimitEvent(event: StreamEvent): boolean {
  return event.type === "rate_limit_event";
}

export function extractResultText(event: StreamEvent): string {
  // result event: { type: "result", result: "...", ... }
  if (event.type !== "result") return "";
  return typeof event.result === "string" ? event.result : "";
}
