import { useCallback } from "react";
import { useAppStore } from "../lib/store";
import { writeVaultFile } from "../services/vaultService";

export type NoteFolder = "knowledge" | "projects";

export interface CreateNoteOpts {
  title: string;
  folder: NoteFolder;
  tags?: string[];
  status?: string;
}

const FOLDER_MAP: Record<NoteFolder, string> = {
  knowledge: "04 - Knowledge",
  projects: "02 - Projects",
};

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim() || "untitled";
}

function buildContent(opts: CreateNoteOpts): string {
  if (opts.folder === "knowledge") {
    const tagsLine = opts.tags && opts.tags.length > 0
      ? `tags: [${opts.tags.join(", ")}]`
      : "tags: []";
    return `---\ntype: knowledge\ntitle: ${opts.title}\n${tagsLine}\n---\n\n`;
  }
  return `---\ntype: project\ntitle: ${opts.title}\nstatus: ${opts.status ?? "active"}\n---\n\n`;
}

export function useCreateNote() {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);

  const createNote = useCallback(async (opts: CreateNoteOpts): Promise<void> => {
    if (!vaultPath) throw new Error("No vault connected");
    const folder = FOLDER_MAP[opts.folder];
    const fileName = slugify(opts.title);
    const filePath = `${vaultPath}/${folder}/${fileName}.md`;
    await writeVaultFile(filePath, buildContent(opts), vaultPath);
  }, [vaultPath]);

  return { createNote };
}
