export type MessageRole = "user" | "assistant";

export interface ToolAction {
  toolName: string;
  date: string;
  task: string;
}

export type BillingMode = "subscription" | "api_key";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  toolActions?: ToolAction[];
  billingMode?: BillingMode;
  streaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
}
