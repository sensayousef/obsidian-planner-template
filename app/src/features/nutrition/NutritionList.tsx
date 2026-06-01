import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { useDeleteNote } from "../../shared/vault/useDeleteNote";
import { useEditNote } from "../../shared/vault/useEditNote";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { firstLine, formatModifiedDate } from "../../shared/lib/vaultFileUtils";
import { VAULT_FOLDERS } from "../../shared/vault/folders";
import type { VaultFileRow } from "../../shared/db/client";

export function NutritionList() {
  const state = useVaultFiles("nutrition");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedFile =
    state.status === "ready" ? state.files.find((f) => f.path === selectedId) ?? null : null;

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-72 shrink-0 border-r border-outline-variant flex flex-col overflow-hidden">
        <div className="px-4 py-4 border-b border-outline-variant">
          <h1 className="text-lg font-bold flex items-center gap-2">
            <MaterialIcon name="restaurant" size={20} className="text-primary" />
            Nutrition
          </h1>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {state.status === "no-vault" && (
            <p className="px-4 py-3 text-on-surface-variant" style={{ fontSize: 13 }}>No vault connected.</p>
          )}
          {state.status === "loading" && (
            <div className="flex justify-center pt-8">
              <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          )}
          {state.status === "empty" && (
            <p className="px-4 py-3 text-on-surface-variant" style={{ fontSize: 13 }}>
              No nutrition notes yet. Add files to <span className="font-mono">{VAULT_FOLDERS.nutrition}/</span>.
            </p>
          )}
          {state.status === "error" && (
            <p className="px-4 py-3 text-error" style={{ fontSize: 13 }}>{state.message}</p>
          )}
          {state.status === "ready" && state.files.map((file) => (
            <button
              key={file.path}
              onClick={() => setSelectedId(file.path)}
              className={`w-full text-left px-4 py-3 border-b border-outline-variant/50 hover:bg-surface-container transition-colors ${selectedId === file.path ? "bg-primary-fixed/20" : ""}`}
            >
              <p className="font-medium truncate" style={{ fontSize: 13 }}>{file.title}</p>
              <p className="text-on-surface-variant truncate mt-0.5" style={{ fontSize: 11 }}>
                {firstLine(file.body) || formatModifiedDate(file.modified_at)}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {selectedFile ? (
          <NutritionViewer
            file={selectedFile}
            onBack={() => setSelectedId(null)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant gap-3">
            <MaterialIcon name="restaurant" size={40} />
            <p style={{ fontSize: 14 }}>Select a nutrition note to view it</p>
          </div>
        )}
      </div>
    </div>
  );
}

function NutritionViewer({ file, onBack }: { file: VaultFileRow; onBack: () => void }) {
  const { editState, saveBody } = useEditNote();
  const { deleteState, deleteFile } = useDeleteNote();
  const [editing, setEditing] = useState(false);
  const [draftBody, setDraftBody] = useState(file.body);

  const saving = editState.status === "saving";
  const deleting = deleteState.status === "deleting";

  async function handleSave() {
    await saveBody(file.path, draftBody);
    setEditing(false);
  }

  async function handleDelete() {
    const ok = await deleteFile(file.path);
    if (ok) onBack();
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-3 border-b border-outline-variant shrink-0">
        <button onClick={onBack} className="flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface" style={{ fontSize: 13 }}>
          <MaterialIcon name="arrow_back" size={15} />
          Back
        </button>
        <span className="font-semibold" style={{ fontSize: 15 }}>{file.title}</span>
        {editing ? (
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="px-3 py-1.5 rounded-lg border border-outline-variant text-sm hover:bg-surface-container">Cancel</button>
            <button onClick={() => void handleSave()} disabled={saving} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-sm disabled:opacity-50">
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        ) : (
          <div className="flex gap-1">
            <button onClick={() => { setDraftBody(file.body); setEditing(true); }} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container" title="Edit">
              <MaterialIcon name="edit" size={16} />
            </button>
            <button onClick={() => void handleDelete()} disabled={deleting} className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error/10 hover:text-error disabled:opacity-50" title="Delete">
              <MaterialIcon name="delete" size={16} />
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <textarea
          value={draftBody}
          onChange={(e) => setDraftBody(e.target.value)}
          className="flex-1 p-6 resize-none bg-surface focus:outline-none font-mono"
          style={{ fontSize: 13 }}
        />
      ) : (
        <div className="flex-1 overflow-y-auto px-6 py-4 prose prose-sm max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{file.body}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}
