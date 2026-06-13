import { useEffect, useState } from "react";
import { queryVaultFiles, type VaultFileRow } from "../db/client";
import { useAppStore } from "../lib/store";

type VaultState =
  | { status: "no-vault" }
  | { status: "loading" }
  | { status: "empty" }
  | { status: "ready"; files: VaultFileRow[] }
  | { status: "error"; message: string };

export function useVaultFiles(folderType: string): VaultState {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const vaultVersion = useAppStore((s) => s.vaultVersion);
  const [state, setState] = useState<VaultState>({ status: "loading" });

  useEffect(() => {
    if (!vaultPath) {
      setState({ status: "no-vault" });
      return;
    }

    let cancelled = false;
    setState({ status: "loading" });

    queryVaultFiles(folderType)
      .then((files) => {
        if (cancelled) return;
        if (files.length === 0) {
          setState({ status: "empty" });
        } else {
          setState({ status: "ready", files });
        }
      })
      .catch((e) => {
        if (cancelled) return;
        setState({ status: "error", message: e instanceof Error ? e.message : String(e) });
      });

    return () => {
      cancelled = true;
    };
  }, [folderType, vaultPath, vaultVersion]);

  return state;
}
