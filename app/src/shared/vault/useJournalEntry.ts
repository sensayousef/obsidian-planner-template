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
      // Preserve tasks and habits so saving journal text never wipes them.
      let existingTasksSection = "";
      let existingHabitsSection = "";
      try {
        const currentRaw = await readVaultFile(filePath);
        const { body } = parseFrontmatter(currentRaw);
        const sections = extractSections(body);
        existingTasksSection = sections.tasksSection;
        existingHabitsSection = sections.habitsSection;
      } catch { /* new file */ }
      const content = journalEntryToMarkdown(entry, isoDate, existingTasksSection, existingHabitsSection);
      await writeVaultFile(filePath, content, vaultPath);
      // Trust what we wrote — no need to re-read from disk.
      setState({ status: "ready", entry, forDate: isoDate });
    },
    [vaultPath, filePath, isoDate]
  );

  return { state, save, dateStr: isoDate };
}
