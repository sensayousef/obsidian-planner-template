import { useEffect } from "react";
import { type JournalEntry } from "../lib/journalEntry";
import { readDraft, writeDraft, clearDraft } from "../services/draftStorage";

const DRAFT_PREFIX = "journal-draft-";

export function draftKey(isoDate: string): string {
  return `${DRAFT_PREFIX}${isoDate}`;
}

export function useJournalDraft(
  isoDate: string,
  entry: Partial<JournalEntry>,
  isLoaded: boolean
) {
  useEffect(() => {
    if (!isLoaded) return;
    writeDraft(draftKey(isoDate), entry);
  }, [isoDate, entry, isLoaded]);
}

export function readJournalDraft(isoDate: string): Partial<JournalEntry> | null {
  return readDraft<Partial<JournalEntry>>(draftKey(isoDate));
}

export function clearJournalDraft(isoDate: string): void {
  clearDraft(draftKey(isoDate));
}

export function writeJournalDraft(isoDate: string, entry: Partial<JournalEntry>): void {
  writeDraft(draftKey(isoDate), entry);
}
