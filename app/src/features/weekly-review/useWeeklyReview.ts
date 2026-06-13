import { useCallback, useEffect, useState } from "react";
import { isoWeekId } from "../../shared/lib/dates";
import { useAppStore } from "../../shared/lib/store";
import { readVaultFile, writeVaultFile } from "../../shared/services/vaultService";
import { VAULT_FOLDERS } from "../../shared/vault/folders";

const WEEKLY_REVIEWS_DIR = VAULT_FOLDERS.weeklyReviews;

function reviewFilePath(vaultPath: string, mondayDate: Date): string {
  return `${vaultPath}/${WEEKLY_REVIEWS_DIR}/${isoWeekId(mondayDate)}.md`;
}

type ReviewState =
  | { status: "loading" }
  | { status: "ready"; text: string; savedAt: number | null };

export function useWeeklyReview(mondayDate: Date) {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const [state, setState] = useState<ReviewState>({ status: "loading" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!vaultPath) { setState({ status: "ready", text: "", savedAt: null }); return; }
    let cancelled = false;
    setState({ status: "loading" });
    readVaultFile(reviewFilePath(vaultPath, mondayDate))
      .then((raw) => {
        if (cancelled) return;
        setState({ status: "ready", text: raw, savedAt: null });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ status: "ready", text: "", savedAt: null });
      });
    return () => { cancelled = true; };
  }, [vaultPath, mondayDate]);

  const save = useCallback(async (text: string) => {
    if (!vaultPath) return;
    setSaving(true);
    await writeVaultFile(reviewFilePath(vaultPath, mondayDate), text, vaultPath);
    setSaving(false);
    setState({ status: "ready", text, savedAt: Date.now() });
  }, [vaultPath, mondayDate]);

  const setText = useCallback((text: string) => {
    setState((prev) => prev.status === "ready" ? { ...prev, text } : prev);
  }, []);

  const text = state.status === "ready" ? state.text : "";
  const savedAt = state.status === "ready" ? state.savedAt : null;

  return { state, text, setText, save, saving, savedAt };
}
