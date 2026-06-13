import { useCallback, useState } from "react";
import { useAppStore } from "../lib/store";
import { readVaultFile, writeVaultFile } from "../services/vaultService";
import { parseFrontmatter, composeFrontmatter } from "../lib/frontmatter";

type EditState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; at: string }
  | { status: "error"; message: string };

export interface UseEditNoteResult {
  editState: EditState;
  saveBody: (filePath: string, newBody: string) => Promise<void>;
  saveStatus: (filePath: string, newStatus: string) => Promise<void>;
}

function currentTimeLabel(): string {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function useEditNote(): UseEditNoteResult {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const [editState, setEditState] = useState<EditState>({ status: "idle" });

  const saveBody = useCallback(async (filePath: string, newBody: string) => {
    if (!vaultPath) {
      setEditState({ status: "error", message: "No vault connected" });
      return;
    }
    setEditState({ status: "saving" });
    try {
      const raw = await readVaultFile(filePath);
      const { meta } = parseFrontmatter(raw);
      const newContent = Object.keys(meta).length > 0
        ? composeFrontmatter(meta, newBody)
        : newBody;
      await writeVaultFile(filePath, newContent, vaultPath);
      setEditState({ status: "saved", at: currentTimeLabel() });
    } catch (e) {
      setEditState({ status: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }, [vaultPath]);

  const saveStatus = useCallback(async (filePath: string, newStatus: string) => {
    if (!vaultPath) {
      setEditState({ status: "error", message: "No vault connected" });
      return;
    }
    setEditState({ status: "saving" });
    try {
      const raw = await readVaultFile(filePath);
      const { meta, body } = parseFrontmatter(raw);
      const newContent = composeFrontmatter({ ...meta, status: newStatus }, body);
      await writeVaultFile(filePath, newContent, vaultPath);
      setEditState({ status: "saved", at: currentTimeLabel() });
    } catch (e) {
      setEditState({ status: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }, [vaultPath]);

  return { editState, saveBody, saveStatus };
}
