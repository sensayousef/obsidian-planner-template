import { parseFrontmatter, composeFrontmatter } from "./frontmatter";
import { extractSections, joinSections } from "./dailyFile";

export interface JournalEntry {
  body: string;
  mood: number | null;
  energy: number | null;
  isPrivate: boolean;
}

/**
 * Parses a raw daily note into a JournalEntry. The `body` field contains
 * only the narrative journal text — the Tasks section is excluded so it
 * never appears in the journal editor.
 */
export function markdownToJournalEntry(raw: string): JournalEntry {
  const { meta, body } = parseFrontmatter(raw);
  const { journalText } = extractSections(body);
  return {
    body: journalText,
    mood: typeof meta.mood === "number" ? meta.mood : null,
    energy: typeof meta.energy === "number" ? meta.energy : null,
    isPrivate: meta.private === true,
  };
}

/**
 * Serialises a JournalEntry back to markdown. Pass existing tasks/habits
 * sections (read from the current file before saving) so they are preserved.
 */
export function journalEntryToMarkdown(
  entry: JournalEntry,
  isoDate: string,
  existingTasksSection = "",
  existingHabitsSection = ""
): string {
  return composeFrontmatter(
    {
      type: "journal",
      date: isoDate,
      mood: entry.mood ?? "",
      energy: entry.energy ?? "",
      private: entry.isPrivate,
    },
    joinSections(entry.body, existingTasksSection, existingHabitsSection)
  );
}
