import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { useEditNote } from "../../shared/vault/useEditNote";
import { useDeleteNote } from "../../shared/vault/useDeleteNote";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { NewNoteModal } from "../../shared/ui/NewNoteModal";
import { cn } from "../../shared/lib/utils";
import type { VaultFileRow } from "../../shared/db/client";

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ reason }: { reason: "no-vault" | "empty" }) {
  return (
    <div
      className="flex flex-col items-center justify-center h-full gap-3 text-on-surface-variant"
      style={{ minHeight: 320 }}
    >
      <MaterialIcon name="database" size={40} />
      {reason === "no-vault" ? (
        <>
          <p className="font-medium" style={{ fontSize: 15 }}>No vault connected</p>
          <p style={{ fontSize: 13 }}>
            Go to Settings → Vault Location, select your folder, then click Import.
          </p>
        </>
      ) : (
        <>
          <p className="font-medium" style={{ fontSize: 15 }}>No knowledge notes found</p>
          <p style={{ fontSize: 13 }}>
            Create a note using the New button, or add files to 04 - Knowledge in your vault.
          </p>
        </>
      )}
    </div>
  );
}

// ── Sidebar note card ─────────────────────────────────────────────────────────

interface NoteCardProps {
  file: VaultFileRow;
  isSelected: boolean;
  onSelect: () => void;
}

function NoteCard({ file, isSelected, onSelect }: NoteCardProps) {
  const meta = file.frontmatter_json
    ? (() => { try { return JSON.parse(file.frontmatter_json) as Record<string, unknown>; } catch { return null; } })()
    : null;

  const tags: string[] = Array.isArray(meta?.tags)
    ? (meta.tags as unknown[]).map(String)
    : [];
  const preview = file.body.slice(0, 120).replace(/#+\s/g, "").trim();

  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full text-left px-3 py-2.5 rounded-lg border transition-colors",
        isSelected
          ? "bg-primary/10 border-primary"
          : "border-transparent hover:bg-surface-container-high"
      )}
    >
      <div className="font-medium truncate" style={{ fontSize: 13 }}>{file.title}</div>
      {preview && (
        <div className="text-on-surface-variant truncate mt-0.5" style={{ fontSize: 11 }}>
          {preview}
        </div>
      )}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {tags.slice(0, 3).map((t) => (
            <span
              key={t}
              className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant"
              style={{ fontSize: 10 }}
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

// ── Note viewer/editor ────────────────────────────────────────────────────────
// Responsibility: renders the selected note in read or edit mode.
// File I/O is delegated to useEditNote.

interface NoteViewerProps {
  file: VaultFileRow;
  onDeleted: () => void;
}

function NoteViewer({ file, onDeleted }: NoteViewerProps) {
  const { editState, saveBody } = useEditNote();
  const { deleteState, deleteFile } = useDeleteNote();
  const [editing, setEditing] = useState(false);
  const [draftBody, setDraftBody] = useState(file.body);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  function startEditing() {
    setDraftBody(file.body);
    setEditing(true);
  }

  async function handleSave() {
    await saveBody(file.path, draftBody);
    setEditing(false);
  }

  async function handleDelete() {
    const ok = await deleteFile(file.path);
    if (ok) onDeleted();
  }

  const saving = editState.status === "saving";
  const savedAt = editState.status === "saved" ? editState.at : null;
  const saveError = editState.status === "error" ? editState.message : null;
  const deleting = deleteState.status === "deleting";
  const deleteError = deleteState.status === "error" ? deleteState.message : null;

  return (
    <div>
      {/* Header row */}
      <div className="flex items-center justify-between mb-4 gap-4">
        <h2 className="font-bold" style={{ fontSize: 20 }}>{file.title}</h2>
        <div className="flex items-center gap-2 shrink-0">
          {savedAt && !editing && (
            <span className="text-on-surface-variant" style={{ fontSize: 12 }}>
              Saved {savedAt}
            </span>
          )}
          {editing ? (
            <>
              <button
                onClick={() => setEditing(false)}
                className="px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors font-medium"
                style={{ fontSize: 13 }}
              >
                Cancel
              </button>
              <button
                onClick={() => void handleSave()}
                disabled={saving}
                className="bg-primary text-on-primary px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 font-medium flex items-center gap-1.5"
                style={{ fontSize: 13 }}
              >
                <MaterialIcon name="save" size={14} />
                {saving ? "Saving…" : "Save"}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={startEditing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors font-medium"
                style={{ fontSize: 13 }}
              >
                <MaterialIcon name="edit" size={14} />
                Edit
              </button>
              <button
                onClick={() => setConfirmingDelete(true)}
                disabled={deleting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-error/10 hover:border-error hover:text-error transition-colors font-medium disabled:opacity-50"
                style={{ fontSize: 13 }}
              >
                <MaterialIcon name="delete" size={14} />
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {saveError && (
        <p className="text-error mb-3" style={{ fontSize: 12 }}>{saveError}</p>
      )}
      {deleteError && (
        <p className="text-error mb-3" style={{ fontSize: 12 }}>{deleteError}</p>
      )}

      {confirmingDelete && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => !deleting && setConfirmingDelete(false)}
        >
          <div
            className="bg-surface rounded-xl p-6 max-w-md w-full mx-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-bold mb-2" style={{ fontSize: 16 }}>Delete note?</h2>
            <p className="text-on-surface-variant mb-4" style={{ fontSize: 13 }}>
              This will permanently delete <strong>{file.title}</strong> from your vault. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors font-medium disabled:opacity-50"
                style={{ fontSize: 13 }}
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDelete()}
                disabled={deleting}
                className="px-3 py-1.5 rounded-lg bg-error text-on-primary hover:opacity-90 transition-opacity font-medium disabled:opacity-50"
                style={{ fontSize: 13 }}
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Body */}
      {editing ? (
        <textarea
          value={draftBody}
          onChange={(e) => setDraftBody(e.target.value)}
          className="w-full min-h-96 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
          style={{ fontSize: 13, lineHeight: 1.7, resize: "vertical" }}
        />
      ) : (
        <div className="prose prose-sm max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{file.body}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function KnowledgePage() {
  const state = useVaultFiles("knowledge");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const allFiles = state.status === "ready" ? state.files : [];
  const selected = selectedPath
    ? allFiles.find((f) => f.path === selectedPath) ?? null
    : null;

  if (state.status === "loading") {
    return (
      <div className="bg-background min-h-full flex items-center justify-center" style={{ padding: 24 }}>
        <div className="text-on-surface-variant" style={{ fontSize: 14 }}>Loading notes…</div>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="bg-background min-h-full flex items-center justify-center" style={{ padding: 24 }}>
        <div className="text-error" style={{ fontSize: 14 }}>{state.message}</div>
      </div>
    );
  }

  if (state.status === "no-vault") {
    return (
      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <h1 className="font-bold mb-6" style={{ fontSize: 22 }}>Knowledge</h1>
        <EmptyState reason="no-vault" />
      </div>
    );
  }

  const files = allFiles.filter((f) =>
    search ? f.title.toLowerCase().includes(search.toLowerCase()) : true
  );

  return (
    <>
      {showModal && (
        <NewNoteModal folder="knowledge" onClose={() => setShowModal(false)} />
      )}

      <div className="bg-background min-h-full flex" style={{ height: "100vh" }}>
        {/* Sidebar */}
        <div
          className="flex flex-col border-r border-outline-variant bg-surface-container-lowest shrink-0"
          style={{ width: 260, overflowY: "auto" }}
        >
          <div className="p-3 border-b border-outline-variant">
            <div className="flex items-center justify-between mb-2">
              <h1 className="font-bold" style={{ fontSize: 16 }}>Knowledge</h1>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1 bg-primary text-on-primary rounded-lg px-2.5 py-1 hover:opacity-90 transition-opacity font-medium"
                style={{ fontSize: 12 }}
                title="New note"
              >
                <MaterialIcon name="add" size={14} />
                New
              </button>
            </div>
            <div className="relative">
              <MaterialIcon
                name="search"
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes…"
                className="w-full pl-7 pr-3 py-1.5 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                style={{ fontSize: 12 }}
              />
            </div>
          </div>

          <div className="p-2 flex-1 space-y-0.5">
            {files.length === 0 ? (
              <div className="px-2 py-4">
                <EmptyState reason={state.status === "empty" ? "empty" : "empty"} />
              </div>
            ) : (
              files.map((f) => (
                <NoteCard
                  key={f.path}
                  file={f}
                  isSelected={selectedPath === f.path}
                  onSelect={() => setSelectedPath(f.path)}
                />
              ))
            )}
          </div>

          <div
            className="px-3 py-2 border-t border-outline-variant text-on-surface-variant"
            style={{ fontSize: 11 }}
          >
            {files.length} note{files.length !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Viewer / Editor */}
        <div className="flex-1 overflow-auto" style={{ padding: "24px 32px" }}>
          {selected ? (
            <NoteViewer file={selected} onDeleted={() => setSelectedPath(null)} />
          ) : (
            <div
              className="flex flex-col items-center justify-center h-full text-on-surface-variant gap-2"
              style={{ minHeight: 300 }}
            >
              <MaterialIcon name="article" size={32} />
              <p style={{ fontSize: 14 }}>Select a note to read it</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
