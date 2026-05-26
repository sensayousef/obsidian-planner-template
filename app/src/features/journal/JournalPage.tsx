import { useEffect, useRef, useState } from "react";
import { type JournalEntry } from "../../shared/lib/journalEntry";

import { useJournalEntry } from "../../shared/vault/useJournalEntry";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { readJournalDraft, writeJournalDraft, clearJournalDraft } from "../../shared/vault/useJournalDraft";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { DateNavigator } from "./DateNavigator";
import { JournalEditor } from "./JournalEditor";
import { MoodEnergyControls } from "./MoodEnergyControls";
import { JournalHeatmap } from "./JournalHeatmap";
import { JournalHistory } from "./JournalHistory";

export function JournalPage() {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const { state, save, dateStr } = useJournalEntry(currentDate);

  const [body, setBody] = useState("");
  const [mood, setMood] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [memoryDismissed, setMemoryDismissed] = useState(false);

  const historyState = useVaultFiles("daily");
  const loadedRef = useRef<string | null>(null);

  useEffect(() => {
    if (state.status !== "ready" || state.forDate !== dateStr || loadedRef.current === dateStr) return;
    loadedRef.current = dateStr;
    const draft = readJournalDraft(dateStr);
    if (draft) {
      setBody(draft.body ?? "");
      setMood(draft.mood ?? null);
      setEnergy(draft.energy ?? null);
      setIsPrivate(draft.isPrivate ?? false);
    } else {
      setBody(state.entry.body);
      setMood(state.entry.mood);
      setEnergy(state.entry.energy);
      setIsPrivate(state.entry.isPrivate);
    }
    setSavedAt(null);
    setSaveError(null);
  }, [state, dateStr]);

  useEffect(() => {
    if (loadedRef.current !== dateStr) return;
    writeJournalDraft(dateStr, { body, mood, energy, isPrivate });
  }, [body, mood, energy, isPrivate, dateStr]);

  function handleDateChange(next: Date) {
    setCurrentDate(next);
    loadedRef.current = null;
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    const entry: JournalEntry = { body, mood, energy, isPrivate };
    clearJournalDraft(dateStr);
    try {
      await save(entry);
      clearJournalDraft(dateStr);
      setSavedAt(new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      writeJournalDraft(dateStr, entry);
      setSaveError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const noVault = state.status === "no-vault";
  const historyFiles =
    historyState.status === "ready"
      ? historyState.files.filter((f) => {
          try {
            const m = f.frontmatter_json
              ? (JSON.parse(f.frontmatter_json) as Record<string, unknown>)
              : null;
            return m?.type === "journal";
          } catch { return false; }
        })
        .sort((a, b) => b.modified_at - a.modified_at)
        .slice(0, 5)
      : [];

  return (
    <div className="flex bg-background" style={{ minHeight: "calc(100vh - 56px)" }}>
      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex justify-center px-6 sm:px-12 py-10 overflow-y-auto">
          <div className="w-full" style={{ maxWidth: 700 }}>
            <header className="mb-8">
              <DateNavigator date={currentDate} onChange={handleDateChange} />
            </header>

            {noVault ? (
              <div className="flex flex-col items-center justify-center gap-3 text-on-surface-variant" style={{ minHeight: 200 }}>
                <MaterialIcon name="folder_open" size={36} />
                <p className="font-medium" style={{ fontSize: 15 }}>No vault connected</p>
                <p style={{ fontSize: 13 }}>Go to Settings and import your vault first.</p>
              </div>
            ) : (
              <JournalEditor
                body={body}
                date={currentDate}
                loading={state.status === "loading"}
                memoryDismissed={memoryDismissed}
                onBodyChange={setBody}
                onDismissMemory={() => setMemoryDismissed(true)}
              />
            )}
          </div>
        </div>

        {!noVault && (
          <MoodEnergyControls
            mood={mood}
            energy={energy}
            isPrivate={isPrivate}
            saving={saving}
            savedAt={savedAt}
            saveError={saveError}
            disabled={state.status === "loading"}
            onMoodChange={setMood}
            onEnergyChange={setEnergy}
            onPrivateChange={setIsPrivate}
            onSave={handleSave}
          />
        )}
      </div>

      <aside
        className="hidden xl:flex flex-col border-l border-outline-variant bg-surface-bright overflow-y-auto shrink-0"
        style={{ width: 320 }}
      >
        <div className="p-6">
          <h3 className="font-semibold mb-6" style={{ fontSize: 16 }}>Journal History</h3>
          {historyState.status === "ready" && <JournalHeatmap files={historyState.files} />}
          <JournalHistory
            entries={historyFiles}
            loading={historyState.status === "loading"}
            onSelect={handleDateChange}
          />
        </div>
      </aside>
    </div>
  );
}
