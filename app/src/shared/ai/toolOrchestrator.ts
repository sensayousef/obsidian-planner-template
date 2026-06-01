import type { AIProvider } from "../lib/store";
import type { ChatMessage, ToolAction } from "./chatTypes";
import type { GenericTool, DetectedToolUse } from "./toolSchemas";
import { callAIWithTools } from "./aiService";

export interface ToolExecutionResult {
  toolUseId: string;
  content: string;
  action?: ToolAction;
}

export interface ToolTurn {
  toolUses: DetectedToolUse[];
  results: { toolUseId: string; content: string }[];
}

export interface ConversationResult {
  text: string;
  toolActions: ToolAction[];
}

const MAX_TOOL_TURNS = 10;

/**
 * Agentic tool conversation loop.
 *
 * Each iteration:
 *   1. Call the AI (with all previous turns in context).
 *   2. If no tool calls → done, return final text.
 *   3. Execute all tool calls in parallel.
 *   4. Append results and loop.
 *
 * Caps at MAX_TOOL_TURNS iterations to prevent infinite loops.
 */
export async function runToolConversation(params: {
  provider: AIProvider;
  apiKey: string;
  messages: ChatMessage[];
  systemPrompt: string;
  tools: GenericTool[];
  executeToolCall: (toolUse: DetectedToolUse) => Promise<ToolExecutionResult>;
}): Promise<ConversationResult> {
  const { provider, apiKey, messages, systemPrompt, tools, executeToolCall } = params;

  const previousTurns: ToolTurn[] = [];
  const allToolActions: ToolAction[] = [];
  let lastText = "";

  for (let i = 0; i < MAX_TOOL_TURNS; i++) {
    const response = await callAIWithTools(provider, apiKey, messages, systemPrompt, tools, previousTurns);
    lastText = response.text;

    if (response.toolUses.length === 0) break;

    const executionResults = await Promise.all(response.toolUses.map(executeToolCall));

    for (const r of executionResults) {
      if (r.action) allToolActions.push(r.action);
    }

    previousTurns.push({
      toolUses: response.toolUses,
      results: executionResults.map((r) => ({ toolUseId: r.toolUseId, content: r.content })),
    });
  }

  return { text: lastText, toolActions: allToolActions };
}
