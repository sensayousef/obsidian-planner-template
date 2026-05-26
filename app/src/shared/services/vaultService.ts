import { invoke } from "@tauri-apps/api/core";
import { useAppStore } from "../lib/store";


export interface ImportProgress {
  total: number;
  done: number;
}

export async function readVaultFile(path: string): Promise<string> {
  return invoke<string>("read_vault_file", { path });
}

export async function writeVaultFile(
  path: string,
  content: string,
  vaultPath: string
): Promise<void> {
  await invoke("write_vault_file", { path, content, vaultPath });
  useAppStore.getState().bumpVaultVersion();
}

export async function deleteVaultFile(
  path: string,
  vaultPath: string
): Promise<void> {
  await invoke("delete_vault_file", { path, vaultPath });
  useAppStore.getState().bumpVaultVersion();
}

export async function importVault(
  vaultPath: string,
  onProgress?: (progress: ImportProgress) => void
): Promise<number> {
  onProgress?.({ total: 0, done: 0 });
  const count = await invoke<number>("import_vault", { vaultPath });
  onProgress?.({ total: count, done: count });
  useAppStore.getState().bumpVaultVersion();
  return count;
}

export function journalFilePath(vaultPath: string, isoDate: string): string {
  return `${vaultPath}/01 - Daily/${isoDate}.md`;
}

/** One-shot helper used outside React — reads vault path from store. */
export async function writeVaultFileFromStore(path: string, content: string): Promise<void> {
  const vaultPath = useAppStore.getState().settings.vaultPath;
  await writeVaultFile(path, content, vaultPath);
}
