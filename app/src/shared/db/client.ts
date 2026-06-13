import { invoke } from "@tauri-apps/api/core";

export interface VaultFileRow {
  path: string;
  folder_type: string;
  title: string;
  frontmatter_json: string | null;
  body: string;
  modified_at: number;
}

export async function queryVaultFiles(folderType: string): Promise<VaultFileRow[]> {
  return invoke<VaultFileRow[]>("get_vault_files", { folderType });
}
