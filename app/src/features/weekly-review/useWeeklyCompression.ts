import { useState, useCallback, useEffect } from "react";
import type { AIMode, AIProvider } from "../../shared/lib/store";
import type { WeekDay } from "./useWeeklyData";
import { compressJournalWeek, splitCompressionOutput } from "../../shared/ai/compressJournalWeek";
import { readVaultFile, writeVaultFile } from "../../shared/services/vaultService";
import { toISODate } from "../../shared/lib/dates";
import { VAULT_FOLDERS } from "../../shared/vault/folders";

function buildMemoryPath(mondayDate: Date): string {
  const year = mondayDate.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const weekNum = Math.ceil(
    ((mondayDate.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7
  );
  const w = String(weekNum).padStart(2, "0");
  return `${VAULT_FOLDERS.system}/ai-memory/${year}-W${w}.md`;
}

function buildMemoryContent(
  summary: string,
  recommendations: string,
  mondayDate: Date,
  sundayDate: Date
): string {
  const now = new Date().toISOString();
  const recSection = recommendations.trim()
    ? `\n\n## Next Week\n\n${recommendations.trim()}`
    : "";
  return `---
type: ai-memory
week_start: ${toISODate(mondayDate)}
week_end: ${toISODate(sundayDate)}
generated_at: ${now}
---

# Weekly Summary ${toISODate(mondayDate)} – ${toISODate(sundayDate)}

## Summary

${summary}${recSection}
`;
}

// Parses an existing ai-memory file back into summary + recommendations.
function parseMemoryFile(content: string): { summary: string; recommendations: string } | null {
  const withoutFrontmatter = content.replace(/^---[\s\S]*?---\n/, "");
  const withoutHeading = withoutFrontmatter.replace(/^#[^\n]*\n/, "").trim();
  const { summary, recommendations } = splitCompressionOutput(withoutHeading);
  return summary ? { summary, recommendations } : null;
}

interface UseWeeklyCompressionReturn {
  summary: string | null;
  recommendations: string | null;
  compressing: boolean;
  error: string | null;
  compress: (provider: AIProvider, apiKey: string, days: WeekDay[], vaultPath: string, mondayDate: Date, aiMode?: AIMode) => Promise<void>;
  clearError: () => void;
}

interface UseWeeklyCompressionParams {
  mondayDate: Date;
  vaultPath: string;
}

export function useWeeklyCompression({ mondayDate, vaultPath }: UseWeeklyCompressionParams): UseWeeklyCompressionReturn {
  const [summary, setSummary] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  // Load existing ai-memory file whenever the selected week or vault changes.
  useEffect(() => {
    setSummary(null);
    setRecommendations(null);
    if (!vaultPath) return;

    let cancelled = false;
    const fullPath = `${vaultPath}/${buildMemoryPath(mondayDate)}`;

    readVaultFile(fullPath)
      .then((content) => {
        if (cancelled) return;
        const parsed = parseMemoryFile(content);
        if (parsed) {
          setSummary(parsed.summary);
          setRecommendations(parsed.recommendations || null);
        }
      })
      .catch(() => {
        // File doesn't exist yet — leave panels empty.
      });

    return () => { cancelled = true; };
  }, [mondayDate, vaultPath]);

  const compress = useCallback(
    async (
      provider: AIProvider,
      apiKey: string,
      days: WeekDay[],
      vaultPath: string,
      mondayDate: Date,
      aiMode: AIMode = "api_key"
    ) => {
      setCompressing(true);
      setError(null);

      try {
        const entries = days.map((d) => ({ date: d.isoDate, entry: d.entry }));
        const result = await compressJournalWeek(provider, apiKey, entries, aiMode);
        setSummary(result.text);
        setRecommendations(result.recommendations || null);

        const sundayDate = new Date(mondayDate);
        sundayDate.setDate(mondayDate.getDate() + 6);
        const relativePath = buildMemoryPath(mondayDate);
        const fullPath = `${vaultPath}/${relativePath}`;
        const content = buildMemoryContent(result.text, result.recommendations, mondayDate, sundayDate);
        await writeVaultFile(fullPath, content, vaultPath);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setCompressing(false);
      }
    },
    []
  );

  return { summary, recommendations, compressing, error, compress, clearError };
}
