// ── Generic tool definition ───────────────────────────────────────────────────
// All three providers accept JSON-Schema-style tool definitions.
// This is the canonical format — each provider adapter converts it internally.

export interface GenericTool {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, { type: string; description: string }>;
    required: string[];
  };
}

// ── Normalized tool call types ────────────────────────────────────────────────
// Returned by every provider adapter after turn 1.
// The caller passes DetectedToolUse back into the same adapter for turn 2.

export interface DetectedToolUse {
  id: string;
  name: string;
  input: Record<string, string>;
  // Opaque blob the adapter stores from turn 1 and uses to build turn 2 messages.
  // Never inspected by the caller — only passed through.
  _providerContext: unknown;
}

export interface ToolCallResponse {
  text: string;
  toolUses: DetectedToolUse[];
}

// ── Tool definitions ──────────────────────────────────────────────────────────

export const VAULT_TOOLS: GenericTool[] = [
  {
    name: "add_task",
    description:
      "Add a task checkbox to a daily note in the user's vault. Use this when the user asks you to add, create, or schedule a task. The task will appear in the ## Tasks section of the specified date's daily note. If no date is mentioned, default to today.",
    input_schema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description:
            "The date for the daily note in YYYY-MM-DD format (e.g. 2026-05-28). Defaults to today if not specified.",
        },
        task: {
          type: "string",
          description:
            "The task description to add (without the checkbox prefix — that is added automatically).",
        },
      },
      required: ["date", "task"],
    },
  },
  {
    name: "toggle_habit",
    description:
      "Toggle a habit as done or not done for a specific day in the user's vault. Use this when the user asks you to mark a habit as done, complete a habit, or undo a habit completion. The habit must already exist in the user's habit list — do not invent new habits.",
    input_schema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description:
            "The date for the daily note in YYYY-MM-DD format (e.g. 2026-05-28). Defaults to today if not specified.",
        },
        habit_name: {
          type: "string",
          description:
            "The name of the habit to toggle (must match an existing habit name, case-insensitive).",
        },
      },
      required: ["date", "habit_name"],
    },
  },
];
