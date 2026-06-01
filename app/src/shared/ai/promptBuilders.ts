import type { ChatMessage } from "./chatTypes";
import { getChatSystemPrompt } from "./systemPrompts";

const CLI_TOOL_INSTRUCTIONS = `
When you add a task or toggle a habit, append a machine-readable action block at the very end of your response (after all text):

<vault_actions>
[{"tool": "add_task", "date": "YYYY-MM-DD", "task": "task text here"}]
</vault_actions>

Rules:
- Only include this block when you are actually making a vault change.
- Multiple actions go inside the same JSON array.
- Use exact ISO dates (YYYY-MM-DD). Never use relative dates like "tomorrow".
- For habits use: {"tool": "toggle_habit", "date": "YYYY-MM-DD", "habit_name": "Habit Name"}
- This block is hidden from the user and executed automatically — do not describe it in your text.
`.trim();

// Converts chat history + new message into a single prompt string for the Claude CLI.
// The CLI receives one prompt string, so we linearise the conversation manually.
export function buildCliPrompt(
  messages: ChatMessage[],
  vaultContext: string,
  newContent: string
): string {
  const systemPrompt = getChatSystemPrompt(vaultContext);
  const historyText = messages
    .map((m) => `${m.role === "user" ? "Human" : "Assistant"}: ${m.content}`)
    .join("\n");
  const fullSystem = `${systemPrompt}\n\n${CLI_TOOL_INSTRUCTIONS}`;
  return historyText
    ? `${fullSystem}\n\n${historyText}\nHuman: ${newContent}`
    : `${fullSystem}\n\nHuman: ${newContent}`;
}
