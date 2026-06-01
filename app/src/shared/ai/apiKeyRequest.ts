import type { AIProvider } from "../lib/store";
import type { ChatMessage, ToolAction } from "./chatTypes";
import type { DetectedToolUse } from "./toolSchemas";
import type { ToolExecutionResult } from "./toolOrchestrator";
import { getChatSystemPrompt } from "./systemPrompts";
import { VAULT_TOOLS } from "./toolSchemas";
import { runToolConversation } from "./toolOrchestrator";

export interface ApiKeyRequestResult {
  text: string;
  toolActions: ToolAction[];
}

// Executes a single API-key-based AI request through the full tool conversation loop.
// Owns only the "build history + call runToolConversation" concern.
// Does NOT touch React state — callers manage sending/error around this.
export async function runApiKeyRequest(
  provider: AIProvider,
  apiKey: string,
  messages: ChatMessage[],
  newContent: string,
  vaultContext: string,
  executeToolCall: (toolUse: DetectedToolUse) => Promise<ToolExecutionResult>
): Promise<ApiKeyRequestResult> {
  const systemPrompt = getChatSystemPrompt(vaultContext);
  const historyWithNew: ChatMessage[] = [
    ...messages,
    { id: "pending", role: "user", content: newContent, createdAt: Date.now() },
  ];
  return runToolConversation({
    provider,
    apiKey,
    messages: historyWithNew,
    systemPrompt,
    tools: VAULT_TOOLS,
    executeToolCall,
  });
}
