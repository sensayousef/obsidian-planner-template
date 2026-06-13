import { useCallback, useState } from "react";
import { useAppStore } from "../lib/store";
import { deleteVaultFile } from "../services/vaultService";

type DeleteState =
  | { status: "idle" }
  | { status: "deleting" }
  | { status: "deleted" }
  | { status: "error"; message: string };

export interface UseDeleteNoteResult {
  deleteState: DeleteState;
  deleteFile: (filePath: string) => Promise<boolean>;
}

export function useDeleteNote(): UseDeleteNoteResult {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const [deleteState, setDeleteState] = useState<DeleteState>({ status: "idle" });

  const deleteFile = useCallback(
    async (filePath: string): Promise<boolean> => {
      if (!vaultPath) {
        setDeleteState({ status: "error", message: "No vault connected" });
        return false;
      }
      setDeleteState({ status: "deleting" });
      try {
        await deleteVaultFile(filePath, vaultPath);
        setDeleteState({ status: "deleted" });
        return true;
      } catch (e) {
        setDeleteState({
          status: "error",
          message: e instanceof Error ? e.message : String(e),
        });
        return false;
      }
    },
    [vaultPath]
  );

  return { deleteState, deleteFile };
}
