import type { AIMode, AIProvider } from "../lib/store";
import type { JournalEntry } from "../lib/journalEntry";
import { callAI } from "./aiService";
import { getCompressionSystemPrompt } from "./systemPrompts";
import { claudeInvoke, ClaudeCliError } from "../services/claudeCliService";
import { shouldOfferFallback } from "./aiRouter";

export interface WeekEntryInput {
  date: string;
  entry: JournalEntry | null;
}

export interface CompressionResult {
  text: string;
  recommendations: string;
  billing: "subscription" | "api_key";
}

export function splitCompressionOutput(raw: string): { summary: string; recommendations: string } {
  const parts = raw.split(/^##\s*Next Week\s*$/im);
  if (parts.length < 2) return { summary: raw.trim(), recommendations: "" };
  const summary = parts[0].replace(/^##\s*Summary\s*$/im, "").trim();
  const recommendations = parts[1].trim();
  return { summary, recommendations };
}

function formatEntriesForPrompt(entries: WeekEntryInput[]): string {
  return entries
    .map(({ date, entry }) => {
      if (!entry || !entry.body.trim()) return `${date}: No entry`;
      const mood = entry.mood != null ? `Mood: ${entry.mood}/5` : "";
      const energy = entry.energy != null ? `Energy: ${entry.energy}/5` : "";
      const meta = [mood, energy].filter(Boolean).join(", ");
      return `${date}${meta ? ` (${meta})` : ""}:\n${entry.body.trim()}`;
    })
    .join("\n\n---\n\n");
}

function buildCompressionPrompt(entries: WeekEntryInput[]): string {
  const systemPrompt = getCompressionSystemPrompt();
  const entriesText = formatEntriesForPrompt(entries);
  return `${systemPrompt}\n\nJournal entries:\n\n${entriesText}`;
}

async function compressViaCli(prompt: string): Promise<string> {
  const text = await claudeInvoke(prompt);
  return text.trim();
}

async function compressViaApiKey(
  provider: AIProvider,
  apiKey: string,
  entries: WeekEntryInput[]
): Promise<string> {
  const entriesText = formatEntriesForPrompt(entries);
  const systemPrompt = getCompressionSystemPrompt();
  return callAI(
    provider,
    apiKey,
    [{ id: "1", role: "user", content: entriesText, createdAt: Date.now() }],
    systemPrompt
  );
}

export async function compressJournalWeek(
  provider: AIProvider,
  apiKey: string,
  entries: WeekEntryInput[],
  aiMode: AIMode = "api_key"
): Promise<CompressionResult> {
  if (aiMode === "subscription" || aiMode === "auto") {
    try {
      const raw = await compressViaCli(buildCompressionPrompt(entries));
      const { summary, recommendations } = splitCompressionOutput(raw);
      return { text: summary, recommendations, billing: "subscription" };
    } catch (err) {
      const canFallback =
        err instanceof ClaudeCliError &&
        shouldOfferFallback(err.kind, Boolean(apiKey?.trim())) &&
        apiKey?.trim();
      if (!canFallback) throw err;
      // Fall through to API key path silently — no consent dialog for background compression.
    }
  }

  const raw = await compressViaApiKey(provider, apiKey, entries);
  const { summary, recommendations } = splitCompressionOutput(raw);
  return { text: summary, recommendations, billing: "api_key" };
}
