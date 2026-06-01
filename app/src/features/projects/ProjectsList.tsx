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

type ProjectStatus = "active" | "on-hold" | "done" | "unknown";

function getStatus(meta: Record<string, unknown> | null): ProjectStatus {
  const raw = typeof meta?.status === "string" ? meta.status.toLowerCase() : "";
  if (raw.includes("active") || raw.includes("in progress") || raw.includes("ongoing"))
    return "active";
  if (raw.includes("hold") || raw.includes("paused") || raw.includes("waiting"))
    return "on-hold";
  if (raw.includes("done") || raw.includes("complete") || raw.includes("finished"))
    return "done";
  return "unknown";
}

const STATUS_STYLES: Record<ProjectStatus, string> = {
  active: "bg-green-100 text-green-700",
  "on-hold": "bg-amber-100 text-amber-700",
  done: "bg-surface-container text-on-surface-variant",
  unknown: "bg-surface-container text-on-surface-variant",
};

const STATUS_LABELS: Record<ProjectStatus, string> = {
  active: "Active",
  "on-hold": "On hold",
  done: "Done",
  unknown: "Unknown",
};

interface ProjectCardProps {
  file: VaultFileRow;
  onOpen: () => void;
}

function ProjectCard({ file, onOpen }: ProjectCardProps) {
  const meta = file.frontmatter_json
    ? (() => { try { return JSON.parse(file.frontmatter_json) as Record<string, unknown>; } catch { return null; } })()
    : null;

  const status = getStatus(meta);
  const goal =
    (typeof meta?.goal === "string" ? meta.goal : null) ??
    file.body.slice(0, 120).replace(/#+\s/g, "").trim();

  return (
    <button
      onClick={onOpen}
      className="text-left rounded-xl border border-outline-variant bg-surface-container-lowest hover:bg-surface-container hover:border-primary/40 transition-colors p-4 flex flex-col gap-2"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-semibold" style={{ fontSize: 14 }}>{file.title}</span>
        <span
          className={cn("shrink-0 rounded-full px-2 py-0.5 font-medium", STATUS_STYLES[status])}
          style={{ fontSize: 10 }}
        >
          {STATUS_LABELS[status]}
        </span>
      </div>
      {goal && (
        <p className="text-on-surface-variant leading-relaxed line-clamp-2" style={{ fontSize: 12 }}>
          {goal}
        </p>
      )}
    </button>
  );
}

interface ProjectViewerProps {
  file: VaultFileRow;
  onBack: () => void;
}

const STATUS_OPTIONS: ProjectStatus[] = ["active", "on-hold", "done"];

function ProjectViewer({ file, onBack }: ProjectViewerProps) {
  const { editState, saveBody, saveStatus } = useEditNote();
  const { deleteState, deleteFile } = useDeleteNote();
  const [editing, setEditing] = useState(false);
  const [draftBody, setDraftBody] = useState(file.body);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const meta = file.frontmatter_json
    ? (() => { try { return JSON.parse(file.frontmatter_json) as Record<string, unknown>; } catch { return null; } })()
    : null;
  const [currentStatus, setCurrentStatus] = useState<ProjectStatus>(getStatus(meta));

  async function handleDelete() {
    const ok = await deleteFile(file.path);
    if (ok) onBack();
  }

  async function handleStatusChange(newStatus: ProjectStatus) {
    setCurrentStatus(newStatus);
    await saveStatus(file.path, newStatus);
  }

  function startEditing() {
    setDraftBody(file.body);
    setEditing(true);
  }

  async function handleSave() {
    await saveBody(file.path, draftBody);
    setEditing(false);
  }

  const saving = editState.status === "saving";
  const savedAt = editState.status === "saved" ? editState.at : null;
  const saveError = editState.status === "error" ? editState.message : null;
  const deleting = deleteState.status === "deleting";
  const deleteError = deleteState.status === "error" ? deleteState.message : null;

  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors"
          style={{ fontSize: 13 }}
        >
          <MaterialIcon name="arrow_back" size={15} />
          Back to projects
        </button>

        <div className="flex items-center gap-2">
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

      <div className="flex items-center gap-3 mb-6">
        <h1 className="font-bold" style={{ fontSize: 22 }}>{file.title}</h1>
        <div className="relative">
          <select
            value={currentStatus === "unknown" ? "active" : currentStatus}
            onChange={(e) => void handleStatusChange(e.target.value as ProjectStatus)}
            disabled={editState.status === "saving"}
            className={cn(
              "appearance-none rounded-full px-2.5 py-1 font-medium cursor-pointer border-0 focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50",
              STATUS_STYLES[currentStatus]
            )}
            style={{ fontSize: 11 }}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <MaterialIcon
            name="expand_more"
            size={12}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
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
            <h2 className="font-bold mb-2" style={{ fontSize: 16 }}>
              Delete project?
            </h2>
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

      {editing ? (
        <textarea
          value={draftBody}
          onChange={(e) => setDraftBody(e.target.value)}
          className="w-full min-h-96 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
          style={{ fontSize: 13, lineHeight: 1.7, resize: "vertical", maxWidth: 900 }}
        />
      ) : (
        <div className="prose prose-sm max-w-3xl">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{file.body}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

export function ProjectsList() {
  const state = useVaultFiles("projects");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ProjectStatus>("all");
  const [showModal, setShowModal] = useState(false);

  const allFilesForLookup = state.status === "ready" ? state.files : [];
  const selected = selectedPath
    ? allFilesForLookup.find((f) => f.path === selectedPath) ?? null
    : null;

  if (state.status === "loading") {
    return (
      <div className="bg-background min-h-full flex items-center justify-center" style={{ padding: 24 }}>
        <div className="text-on-surface-variant" style={{ fontSize: 14 }}>Loading projects…</div>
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

  if (selected) {
    return (
      <>
        {showModal && (
          <NewNoteModal folder="projects" onClose={() => setShowModal(false)} />
        )}
        <ProjectViewer file={selected} onBack={() => setSelectedPath(null)} />
      </>
    );
  }

  if (state.status === "no-vault") {
    return (
      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-bold" style={{ fontSize: 22 }}>Projects</h1>
        </div>
        <div
          className="flex flex-col items-center justify-center gap-3 text-on-surface-variant"
          style={{ minHeight: 320 }}
        >
          <MaterialIcon name="tactic" size={40} />
          <p className="font-medium" style={{ fontSize: 15 }}>No vault connected</p>
          <p style={{ fontSize: 13 }}>
            Go to Settings → Vault Location and import your vault.
          </p>
        </div>
      </div>
    );
  }

  const FILTERS: Array<{ value: "all" | ProjectStatus; label: string }> = [
    { value: "all", label: "All" },
    { value: "active", label: "Active" },
    { value: "on-hold", label: "On hold" },
    { value: "done", label: "Done" },
  ];

  const allFiles = allFilesForLookup;
  const visible =
    filter === "all"
      ? allFiles
      : allFiles.filter((f) => {
          const meta = f.frontmatter_json
            ? (() => { try { return JSON.parse(f.frontmatter_json) as Record<string, unknown>; } catch { return null; } })()
            : null;
          return getStatus(meta) === filter;
        });

  return (
    <>
      {showModal && (
        <NewNoteModal folder="projects" onClose={() => setShowModal(false)} />
      )}

      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <div style={{ maxWidth: 900 }}>
          <div className="flex items-center justify-between mb-2">
            <h1 className="font-bold" style={{ fontSize: 22 }}>Projects</h1>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 bg-primary text-on-primary rounded-lg px-3 py-2 hover:opacity-90 transition-opacity font-medium"
              style={{ fontSize: 13 }}
            >
              <MaterialIcon name="add" size={16} />
              New project
            </button>
          </div>

          <div className="flex items-center gap-2 mb-6">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={cn(
                  "px-3 py-1 rounded-full border font-medium transition-colors",
                  filter === f.value
                    ? "bg-primary text-on-primary border-transparent"
                    : "border-outline-variant hover:bg-surface-container"
                )}
                style={{ fontSize: 12 }}
              >
                {f.label}
              </button>
            ))}
            <span className="ml-auto text-on-surface-variant" style={{ fontSize: 12 }}>
              {visible.length} project{visible.length !== 1 ? "s" : ""}
            </span>
          </div>

          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 text-on-surface-variant py-16">
              <MaterialIcon name="tactic" size={40} />
              <p className="font-medium" style={{ fontSize: 15 }}>No projects found</p>
              <p style={{ fontSize: 13 }}>
                {state.status === "empty"
                  ? "Create your first project using the button above."
                  : "No projects match this filter."}
              </p>
            </div>
          ) : (
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}
            >
              {visible.map((f) => (
                <ProjectCard key={f.path} file={f} onOpen={() => setSelectedPath(f.path)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
