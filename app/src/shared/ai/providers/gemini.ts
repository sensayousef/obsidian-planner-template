import type { ChatMessage } from "../chatTypes";
import type { GenericTool, DetectedToolUse, ToolCallResponse } from "../toolSchemas";
import type { ToolTurn } from "../toolOrchestrator";

const GEMINI_MODEL = "gemini-2.5-flash";

const GEMINI_API_URL = (apiKey: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

// ── Internal response shape ───────────────────────────────────────────────────

interface GeminiPart {
  text?: string;
  functionCall?: { name: string; args: Record<string, string> };
  functionResponse?: { name: string; response: { name: string; content: string } };
}

interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

interface GeminiApiResponse {
  candidates: Array<{ content: GeminiContent }>;
}

// ── Pure: message formatting ──────────────────────────────────────────────────

/** Converts our ChatMessage[] into the Gemini contents array format. */
export function formatGeminiMessages(messages: ChatMessage[]): GeminiContent[] {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

// ── Pure: tool schema formatting ──────────────────────────────────────────────

/** Converts GenericTool[] into the Gemini functionDeclarations format. */
export function formatGeminiTools(
  tools: GenericTool[]
): { functionDeclarations: { name: string; description: string; parameters: object }[] }[] {
  return [
    {
      functionDeclarations: tools.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.input_schema,
      })),
    },
  ];
}

// ── Pure: resume conversation construction ────────────────────────────────────

/**
 * Builds the full contents array for an agentic tool conversation.
 * Each turn adds one model (functionCall) content and one user (functionResponse) content.
 */
export function formatGeminiResumeMessages(
  messages: ChatMessage[],
  previousTurns: ToolTurn[]
): GeminiContent[] {
  const result: GeminiContent[] = [...formatGeminiMessages(messages)];

  for (const turn of previousTurns) {
    result.push(turn.toolUses[0]._providerContext as GeminiContent);
    result.push({
      role: "user",
      parts: turn.results.map((r, i) => ({
        functionResponse: {
          name: turn.toolUses[i]?.name ?? "add_task",
          response: { name: turn.toolUses[i]?.name ?? "add_task", content: r.content },
        },
      })),
    });
  }

  return result;
}

// ── Pure: response parsing ────────────────────────────────────────────────────

/** Extracts a normalized ToolCallResponse from a raw Gemini API response. */
export function parseGeminiResponse(data: GeminiApiResponse): ToolCallResponse {
  const candidate = data.candidates?.[0];
  if (!candidate) throw new Error("Gemini returned an empty response");

  const parts = candidate.content.parts;
  const textPart = parts.find((p) => p.text != null);
  const now = Date.now();

  const toolUses: DetectedToolUse[] = parts
    .filter((p): p is GeminiPart & { functionCall: NonNullable<GeminiPart["functionCall"]> } =>
      p.functionCall != null
    )
    .map((p, i) => ({
      id: `gemini-${now}-${i}`,
      name: p.functionCall.name,
      input: p.functionCall.args,
      _providerContext: candidate.content,
    }));

  return { text: textPart?.text ?? "", toolUses };
}

// ── I/O: HTTP ─────────────────────────────────────────────────────────────────

/** Sends a request to the Gemini API and returns the raw response. */
export async function postToGemini(
  apiKey: string,
  body: object
): Promise<GeminiApiResponse> {
  const response = await fetch(GEMINI_API_URL(apiKey), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini error ${response.status}: ${text}`);
  }

  return response.json();
}

// ── Composed: plain chat ──────────────────────────────────────────────────────

export async function callGemini(
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string> {
  const data = await postToGemini(apiKey, {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: formatGeminiMessages(messages),
  });

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

// ── Composed: tool use ────────────────────────────────────────────────────────

export async function callGeminiWithTools(
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string,
  tools: GenericTool[],
  previousTurns: ToolTurn[]
): Promise<ToolCallResponse> {
  const contents = previousTurns.length > 0
    ? formatGeminiResumeMessages(messages, previousTurns)
    : formatGeminiMessages(messages);

  const data = await postToGemini(apiKey, {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    tools: formatGeminiTools(tools),
  });

  return parseGeminiResponse(data);
}
