import type { AIProvider } from "../lib/store";
import type { ChatMessage } from "./chatTypes";
import type { GenericTool, ToolCallResponse } from "./toolSchemas";
import type { ToolTurn } from "./toolOrchestrator";
import { callAnthropic, callAnthropicWithTools } from "./providers/anthropic";
import { callOpenAI, callOpenAIWithTools } from "./providers/openai";
import { callGemini, callGeminiWithTools } from "./providers/gemini";

export async function callAI(
  provider: AIProvider,
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string
): Promise<string> {
  switch (provider) {
    case "anthropic":
      return callAnthropic(apiKey, messages, systemPrompt);
    case "openai":
      return callOpenAI(apiKey, messages, systemPrompt);
    case "gemini":
      return callGemini(apiKey, messages, systemPrompt);
  }
}

export async function callAIWithTools(
  provider: AIProvider,
  apiKey: string,
  messages: ChatMessage[],
  systemPrompt: string,
  tools: GenericTool[],
  previousTurns: ToolTurn[] = []
): Promise<ToolCallResponse> {
  switch (provider) {
    case "anthropic":
      return callAnthropicWithTools(apiKey, messages, systemPrompt, tools, previousTurns);
    case "openai":
      return callOpenAIWithTools(apiKey, messages, systemPrompt, tools, previousTurns);
    case "gemini":
      return callGeminiWithTools(apiKey, messages, systemPrompt, tools, previousTurns);
  }
}
