import type { ChatMessage } from "../chatTypes";
import type { GenericTool, DetectedToolUse, ToolCallResponse } from "../toolSchemas";
import type { ToolTurn } from "../toolOrchestrator";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = "gpt-4o";
const MAX_TOKENS = 2048;

// ── Internal response shape ───────────────────────────────────────────────────

interface OpenAIMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: OpenAIToolCall[];
  tool_call_id?: string;
}

interface OpenAIToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

interface OpenAIApiResponse {
  choices: Array<{ message: OpenAIMessage }>;
}

// ── Pure: message formatting ──────────────────────────────────────────────────

/** Converts our ChatMessage[] into the OpenAI messages array format, prepending the system prompt. */
export function formatOpenAIMessages(
  messages: ChatMessage[],
  systemPrompt: string
): OpenAIMessage[] {
  return [
    { role: "system", content: systemPrompt },
    ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
  ];
}

// ── Pure: tool schema formatting ──────────────────────────────────────────────

/** Converts GenericTool[] into the OpenAI tools array format. */
export function formatOpenAITools(
  tools: GenericTool[]
): { type: "function"; function: { name: string; description: string; parameters: object } }[] {
  return tools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema,
    },
  }));
}

// ── Pure: resume conversation construction ────────────────────────────────────

/**
 * Builds the full messages array for an agentic tool conversation.
 * OpenAI requires each tool result as a separate "tool" role message.
 */
export function formatOpenAIResumeMessages(
  messages: ChatMessage[],
  systemPrompt: string,
  previousTurns: ToolTurn[]
): OpenAIMessage[] {
  const result: OpenAIMessage[] = [...formatOpenAIMessages(messages, systemPrompt)];

  for (const turn of previousTurns) {
    result.push(turn.toolUses[0]._providerContext as OpenAIMessage);
    for (const r of turn.results) {
      result.push({ role: "tool", content: r.content, tool_call_id: r.toolUseId });
    }
  }

  return result;
}

// ── Pure: response parsing ────────────────────────────────────────────────────

/** Extracts a normalized ToolCallResponse from a raw OpenAI API response. */
export function parseOpenAIResponse(data: OpenAIApiResponse): ToolCallResponse {
  const message = data.choices[0]?.message;
  if (!message) throw new Error("OpenAI returned an empty response");

  const toolUses: DetectedToolUse[] = (message.tool_calls ?? []).map((tc) => {
    let input: Record<string, string> = {};
    try {
      input = JSON.parse(tc.function.arguments) as Record<string, string>;
    } catch {
      // malformed arguments — best-effort empty input
    }
    return {
      id: tc.id,
      name: tc.function.name,
      input,
      _providerContext: message,
    };
  });

  return { text: message.content ?? "", toolUses };
}

// ── I/O: HTTP ─────────────────────────────────────────────────────────────────

/** Sends a request to the OpenAI API and returns the raw response. */
export async function postToOpenAI(
  apiKey: string,
  body: object
): Promise<OpenAIApiResponse> {
  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenAI error ${response.status}: ${text}`);
  }

  return response.json();
}

// ── Composed: plain chat ──────────────────────────────────────────────────────

export async function callOpenAI(
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string> {
  const data = await postToOpenAI(apiKey, {
    model: OPENAI_MODEL,
    max_tokens: MAX_TOKENS,
    messages: formatOpenAIMessages(messages, systemPrompt),
  });

  const text = data.choices[0]?.message?.content;
  if (!text) throw new Error("OpenAI returned an empty response");
  return text;
}

// ── Composed: tool use ────────────────────────────────────────────────────────

export async function callOpenAIWithTools(
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string,
  tools: GenericTool[],
  previousTurns: ToolTurn[]
): Promise<ToolCallResponse> {
  const apiMessages = previousTurns.length > 0
    ? formatOpenAIResumeMessages(messages, systemPrompt, previousTurns)
    : formatOpenAIMessages(messages, systemPrompt);

  const data = await postToOpenAI(apiKey, {
    model: OPENAI_MODEL,
    max_tokens: MAX_TOKENS,
    messages: apiMessages,
    tools: formatOpenAITools(tools),
    tool_choice: "auto",
  });

  return parseOpenAIResponse(data);
}
