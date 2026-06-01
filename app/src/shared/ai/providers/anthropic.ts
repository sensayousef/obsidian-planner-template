import type { ChatMessage } from "../chatTypes";
import type { GenericTool, DetectedToolUse, ToolCallResponse } from "../toolSchemas";
import type { ToolTurn } from "../toolOrchestrator";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 2048;

// ── Internal response shape ───────────────────────────────────────────────────

type AnthropicContentBlock =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Record<string, string> };

interface AnthropicApiResponse {
  content: AnthropicContentBlock[];
  stop_reason: string;
}

// ── Pure: message formatting ──────────────────────────────────────────────────

/** Converts our ChatMessage[] into the Anthropic messages array format. */
export function formatAnthropicMessages(
  messages: ChatMessage[]
): { role: string; content: string }[] {
  return messages.map((m) => ({ role: m.role, content: m.content }));
}

// ── Pure: tool schema formatting ──────────────────────────────────────────────

/** Converts GenericTool[] into the Anthropic tools array format. */
export function formatAnthropicTools(
  tools: GenericTool[]
): { name: string; description: string; input_schema: GenericTool["input_schema"] }[] {
  return tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.input_schema,
  }));
}

// ── Pure: resume conversation construction ────────────────────────────────────

/**
 * Builds the full messages array for an agentic tool conversation.
 * Appends one assistant+user pair per completed tool turn.
 */
export function formatAnthropicResumeMessages(
  messages: ChatMessage[],
  previousTurns: ToolTurn[]
): object[] {
  const result: object[] = [...formatAnthropicMessages(messages)];

  for (const turn of previousTurns) {
    const assistantContent = turn.toolUses[0]._providerContext as AnthropicContentBlock[];
    result.push({ role: "assistant", content: assistantContent });
    result.push({
      role: "user",
      content: turn.results.map((r) => ({
        type: "tool_result",
        tool_use_id: r.toolUseId,
        content: r.content,
      })),
    });
  }

  return result;
}

// ── Pure: response parsing ────────────────────────────────────────────────────

/** Extracts a normalized ToolCallResponse from a raw Anthropic API response. */
export function parseAnthropicResponse(data: AnthropicApiResponse): ToolCallResponse {
  const textBlock = data.content.find(
    (b): b is { type: "text"; text: string } => b.type === "text"
  );

  const toolUses: DetectedToolUse[] = data.content
    .filter(
      (b): b is { type: "tool_use"; id: string; name: string; input: Record<string, string> } =>
        b.type === "tool_use"
    )
    .map((b) => ({
      id: b.id,
      name: b.name,
      input: b.input,
      _providerContext: data.content,
    }));

  return { text: textBlock?.text ?? "", toolUses };
}

// ── I/O: HTTP ─────────────────────────────────────────────────────────────────

/** Sends a request to the Anthropic API and returns the raw response. */
export async function postToAnthropic(
  apiKey: string,
  body: object
): Promise<AnthropicApiResponse> {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Anthropic error ${response.status}: ${text}`);
  }

  return response.json();
}

// ── Composed: plain chat ──────────────────────────────────────────────────────

export async function callAnthropic(
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string> {
  const data = await postToAnthropic(apiKey, {
    model: ANTHROPIC_MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt,
    messages: formatAnthropicMessages(messages),
  });

  const block = data.content.find((b): b is { type: "text"; text: string } => b.type === "text");
  if (!block?.text) throw new Error("Anthropic returned an empty response");
  return block.text;
}

// ── Composed: tool use ────────────────────────────────────────────────────────

export async function callAnthropicWithTools(
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string,
  tools: GenericTool[],
  previousTurns: ToolTurn[]
): Promise<ToolCallResponse> {
  const apiMessages = previousTurns.length > 0
    ? formatAnthropicResumeMessages(messages, previousTurns)
    : formatAnthropicMessages(messages);

  const data = await postToAnthropic(apiKey, {
    model: ANTHROPIC_MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt,
    tools: formatAnthropicTools(tools),
    messages: apiMessages,
  });

  return parseAnthropicResponse(data);
}
