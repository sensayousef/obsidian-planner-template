import { useState } from "react";
import { MaterialIcon } from "./MaterialIcon";
import { useCreateNote, type CreateNoteOpts, type NoteFolder } from "../vault/useCreateNote";

interface Props {
  folder: NoteFolder;
  onClose: () => void;
  onCreated?: () => void;
}

export function NewNoteModal({ folder, onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState("active");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { createNote } = useCreateNote();

  async function handleCreate() {
    if (!title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const opts: CreateNoteOpts = {
        title: title.trim(),
        folder,
        tags: folder === "knowledge"
          ? tags.split(",").map(t => t.trim()).filter(Boolean)
          : undefined,
        status: folder === "projects" ? status : undefined,
      };
      await createNote(opts);
      onCreated?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-2xl shadow-xl p-6 w-full max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold" style={{ fontSize: 16 }}>
            {folder === "knowledge" ? "New Note" : "New Project"}
          </h2>
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-on-surface-variant mb-1.5" style={{ fontSize: 12 }}>
              Title <span className="text-error">*</span>
            </label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") void handleCreate(); }}
              placeholder={folder === "knowledge" ? "Note title…" : "Project title…"}
              className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30"
              style={{ fontSize: 14 }}
            />
          </div>

          {folder === "knowledge" && (
            <div>
              <label className="block text-on-surface-variant mb-1.5" style={{ fontSize: 12 }}>
                Tags <span className="text-on-surface-variant/60">(comma-separated)</span>
              </label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. productivity, ideas"
                className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30"
                style={{ fontSize: 14 }}
              />
            </div>
          )}

          {folder === "projects" && (
            <div>
              <label className="block text-on-surface-variant mb-1.5" style={{ fontSize: 12 }}>
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30"
                style={{ fontSize: 14 }}
              >
                <option value="active">Active</option>
                <option value="planning">Planning</option>
                <option value="on-hold">On hold</option>
              </select>
            </div>
          )}

          {error && (
            <p className="text-error" style={{ fontSize: 12 }}>{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors font-medium"
              style={{ fontSize: 13 }}
            >
              Cancel
            </button>
            <button
              onClick={() => { void handleCreate(); }}
              disabled={!title.trim() || creating}
              className="bg-primary text-on-primary px-4 py-2 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 font-medium"
              style={{ fontSize: 13 }}
            >
              {creating ? "Creating…" : "Create"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
