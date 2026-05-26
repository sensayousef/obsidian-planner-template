import { useCallback, useState } from "react";
import { useAppStore } from "../lib/store";
import { readVaultFile, writeVaultFile } from "../services/vaultService";

type EditState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; at: string }
  | { status: "error"; message: string };

export interface UseEditNoteResult {
  editState: EditState;
  saveBody: (filePath: string, newBody: string) => Promise<void>;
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
      const frontmatterMatch = raw.match(/^---\n[\s\S]*?\n---\n/);
      const frontmatter = frontmatterMatch ? frontmatterMatch[0] : "";
      const newContent = frontmatter + "\n" + newBody;
      await writeVaultFile(filePath, newContent, vaultPath);
      const savedAt = new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setEditState({ status: "saved", at: savedAt });
    } catch (e) {
      setEditState({
        status: "error",
        message: e instanceof Error ? e.message : String(e),
      });
    }
  }, [vaultPath]);

  return { editState, saveBody };
}
