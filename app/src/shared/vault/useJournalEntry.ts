import { useCallback, useEffect, useState } from "react";
import { useAppStore } from "../lib/store";
import { toISODate } from "../lib/dates";
import { type JournalEntry, markdownToJournalEntry, journalEntryToMarkdown } from "../lib/journalEntry";
import { readVaultFile, writeVaultFile, journalFilePath } from "../services/vaultService";
import { parseFrontmatter } from "../lib/frontmatter";
import { extractSections } from "../lib/dailyFile";

export type { JournalEntry };

type EntryState =
  | { status: "loading" }
  | { status: "no-vault" }
  | { status: "ready"; entry: JournalEntry; forDate: string }
  | { status: "error"; message: string };

export function useJournalEntry(date: Date) {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const [state, setState] = useState<EntryState>({ status: "loading" });
  const isoDate = toISODate(date);
  const filePath = vaultPath ? journalFilePath(vaultPath, isoDate) : null;

  useEffect(() => {
    if (!vaultPath || !filePath) {
      setState({ status: "no-vault" });
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    readVaultFile(filePath)
      .then((raw) => {
        if (cancelled) return;
        setState({ status: "ready", entry: markdownToJournalEntry(raw), forDate: isoDate });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ status: "ready", entry: { body: "", mood: null, energy: null, isPrivate: false }, forDate: isoDate });
      });
    return () => { cancelled = true; };
  }, [vaultPath, filePath]);

  const save = useCallback(
    async (entry: JournalEntry): Promise<void> => {
      if (!vaultPath || !filePath) throw new Error("No vault connected");
      // Preserve the tasks section so saving journal text never wipes tasks.
      let existingTasksSection = "";
      try {
        const currentRaw = await readVaultFile(filePath);
        const { body } = parseFrontmatter(currentRaw);
        existingTasksSection = extractSections(body).tasksSection;
      } catch { /* new file — no tasks yet */ }
      const content = journalEntryToMarkdown(entry, isoDate, existingTasksSection);
      await writeVaultFile(filePath, content, vaultPath);
      // Re-read from disk so state reflects exactly what was persisted.
      try {
        const raw = await readVaultFile(filePath);
        setState({ status: "ready", entry: markdownToJournalEntry(raw), forDate: isoDate });
      } catch {
        setState({ status: "ready", entry, forDate: isoDate });
      }
    },
    [vaultPath, filePath, isoDate]
  );

  return { state, save, dateStr: isoDate };
}
