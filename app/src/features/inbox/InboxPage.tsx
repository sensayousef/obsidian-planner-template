import { useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppStore } from "../../shared/lib/store";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { writeVaultFile, deleteVaultFile, renameVaultFile } from "../../shared/services/vaultService";
import { toISODate } from "../../shared/lib/dates";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { ProjectsList } from "../projects/ProjectsList";
import { WorkoutsList } from "../workouts/WorkoutsList";
import { NutritionList } from "../nutrition/NutritionList";
import { KnowledgeList } from "../knowledge/KnowledgeList";
import { firstLine, formatModifiedDate } from "../../shared/lib/vaultFileUtils";
import { VAULT_FOLDERS } from "../../shared/vault/folders";
import type { VaultFileRow } from "../../shared/db/client";

type TabId = "raw" | "projects" | "workouts" | "nutrition" | "knowledge";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "raw", label: "Raw", icon: "inbox" },
  { id: "projects", label: "Projects", icon: "tactic" },
  { id: "workouts", label: "Workouts", icon: "fitness_center" },
  { id: "nutrition", label: "Nutrition", icon: "restaurant" },
  { id: "knowledge", label: "Knowledge", icon: "database" },
];

type MoveTarget = "projects" | "knowledge" | "archive";

const MOVE_TARGETS: { id: MoveTarget; label: string; folder: string; icon: string }[] = [
  { id: "projects", label: "Projects", folder: VAULT_FOLDERS.projects, icon: "folder_open" },
  { id: "knowledge", label: "Knowledge", folder: VAULT_FOLDERS.knowledge, icon: "auto_stories" },
  { id: "archive", label: "Archive", folder: VAULT_FOLDERS.archive, icon: "inventory_2" },
];

export function InboxPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") ?? "raw") as TabId;

  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const bumpVaultVersion = useAppStore((s) => s.bumpVaultVersion);
  const state = useVaultFiles("raw");

  const [showCapture, setShowCapture] = useState(false);
  const [moveMenuFor, setMoveMenuFor] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  function setTab(tab: TabId) {
    setSearchParams(tab === "raw" ? {} : { tab });
  }

  const handleDelete = useCallback(
    async (file: VaultFileRow) => {
      if (!vaultPath) return;
      setBusy(file.path);
      try {
        await deleteVaultFile(file.path, vaultPath);
        bumpVaultVersion();
      } finally {
        setBusy(null);
      }
    },
    [vaultPath, bumpVaultVersion]
  );

  const handleMove = useCallback(
    async (file: VaultFileRow, target: MoveTarget) => {
      if (!vaultPath) return;
      setMoveMenuFor(null);
      setBusy(file.path);
      try {
        const targetDef = MOVE_TARGETS.find((t) => t.id === target)!;
        const fileName = file.path.split("/").pop() ?? `${file.title}.md`;
        const newPath = `${vaultPath}/${targetDef.folder}/${fileName}`;
        await renameVaultFile(file.path, newPath, vaultPath);
        bumpVaultVersion();
      } finally {
        setBusy(null);
      }
    },
    [vaultPath, bumpVaultVersion]
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant shrink-0">
        <div>
          <h1 className="text-xl font-bold">Inbox</h1>
          {activeTab === "raw" && (
            <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
              Raw captures from{" "}
              <span className="font-mono text-on-surface">{VAULT_FOLDERS.raw}/</span>
            </p>
          )}
        </div>
        {activeTab === "raw" && (
          <button
            onClick={() => setShowCapture(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-medium text-sm hover:opacity-90 transition-opacity"
          >
            <MaterialIcon name="add" size={16} />
            New capture
          </button>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-1 px-4 pt-2 border-b border-outline-variant shrink-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setTab(tab.id)}
            className={
              activeTab === tab.id
                ? "flex items-center gap-1.5 px-4 py-2 border-b-2 border-primary text-primary font-medium transition-colors"
                : "flex items-center gap-1.5 px-4 py-2 border-b-2 border-transparent text-on-surface-variant hover:text-on-surface font-medium transition-colors"
            }
            style={{ fontSize: 13 }}
          >
            <MaterialIcon name={tab.icon} size={15} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {activeTab === "raw" ? (
        <div className="flex-1 overflow-y-auto p-6">
          {state.status === "no-vault" && (
            <EmptyState message="No vault connected. Go to Settings to set your vault path." icon="folder_off" />
          )}
          {state.status === "loading" && (
            <div className="flex justify-center pt-12">
              <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          )}
          {state.status === "empty" && (
            <EmptyState message="Nothing in your inbox yet. Tap 'New capture' to add a quick note." icon="inbox" />
          )}
          {state.status === "error" && (
            <EmptyState message={state.message} icon="error" error />
          )}
          {state.status === "ready" && (
            <ul className="space-y-2">
              {state.files.map((file) => (
                <InboxItem
                  key={file.path}
                  file={file}
                  isBusy={busy === file.path}
                  showMoveMenu={moveMenuFor === file.path}
                  onToggleMoveMenu={() =>
                    setMoveMenuFor((p) => (p === file.path ? null : file.path))
                  }
                  onMove={(target) => void handleMove(file, target)}
                  onDelete={() => void handleDelete(file)}
                />
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-hidden">
          {activeTab === "projects" && <ProjectsList />}
          {activeTab === "workouts" && <WorkoutsList />}
          {activeTab === "nutrition" && <NutritionList />}
          {activeTab === "knowledge" && <KnowledgeList />}
        </div>
      )}

      {showCapture && (
        <CaptureModal
          vaultPath={vaultPath}
          onDone={() => {
            setShowCapture(false);
            bumpVaultVersion();
          }}
          onClose={() => setShowCapture(false)}
        />
      )}

      {moveMenuFor && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setMoveMenuFor(null)}
        />
      )}
    </div>
  );
}

interface InboxItemProps {
  file: VaultFileRow;
  isBusy: boolean;
  showMoveMenu: boolean;
  onToggleMoveMenu: () => void;
  onMove: (target: MoveTarget) => void;
  onDelete: () => void;
}

function InboxItem({ file, isBusy, showMoveMenu, onToggleMoveMenu, onMove, onDelete }: InboxItemProps) {
  const preview = firstLine(file.body);

  return (
    <li className="flex items-start gap-3 p-4 rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors group">
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate" style={{ fontSize: 14 }}>{file.title}</p>
        {preview && (
          <p className="text-on-surface-variant truncate mt-0.5" style={{ fontSize: 12 }}>{preview}</p>
        )}
        <p className="text-on-surface-variant mt-1" style={{ fontSize: 11 }}>
          {formatModifiedDate(file.modified_at, true)}
        </p>
      </div>

      <div className="flex items-center gap-1 shrink-0 relative">
        {isBusy ? (
          <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        ) : (
          <>
            <div className="relative z-20">
              <button
                onClick={onToggleMoveMenu}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-highest transition-colors"
                title="Move to…"
              >
                <MaterialIcon name="drive_file_move" size={16} />
              </button>
              {showMoveMenu && (
                <div className="absolute right-0 top-full mt-1 bg-surface-container-highest border border-outline-variant rounded-xl shadow-lg py-1 w-44 z-30">
                  {MOVE_TARGETS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onMove(t.id)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-surface-container-high text-left transition-colors"
                      style={{ fontSize: 13 }}
                    >
                      <MaterialIcon name={t.icon} size={15} className="text-on-surface-variant" />
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={onDelete}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-error/10 hover:text-error transition-colors"
              title="Delete"
            >
              <MaterialIcon name="delete" size={16} />
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function EmptyState({ message, icon, error }: { message: string; icon: string; error?: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <MaterialIcon
        name={icon}
        size={40}
        className={error ? "text-error" : "text-on-surface-variant"}
      />
      <p className={`text-center max-w-xs ${error ? "text-error" : "text-on-surface-variant"}`} style={{ fontSize: 14 }}>
        {message}
      </p>
    </div>
  );
}

interface CaptureModalProps {
  vaultPath: string;
  onDone: () => void;
  onClose: () => void;
}

function CaptureModal({ vaultPath, onDone, onClose }: CaptureModalProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !vaultPath) return;
    setSaving(true);
    setError(null);
    try {
      const date = toISODate(new Date());
      const slug = trimmedTitle
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-") || "untitled";
      const filePath = `${vaultPath}/${VAULT_FOLDERS.raw}/${date}-${slug}.md`;
      const content = `---\ntitle: ${trimmedTitle}\ndate: ${date}\n---\n\n${body}`;
      await writeVaultFile(filePath, content, vaultPath);
      onDone();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
          <h2 className="font-semibold" style={{ fontSize: 16 }}>Quick capture</h2>
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface">
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium"
            style={{ fontSize: 14 }}
            autoFocus
          />
          <textarea
            placeholder="Body (optional)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            style={{ fontSize: 13 }}
          />
          {error && (
            <p className="text-error flex items-center gap-1.5" style={{ fontSize: 12 }}>
              <MaterialIcon name="error" size={14} />
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3 px-5 pb-5">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-outline-variant font-medium hover:bg-surface-container-high transition-colors"
            style={{ fontSize: 14 }}
          >
            Cancel
          </button>
          <button
            onClick={() => void handleSave()}
            disabled={!title.trim() || saving}
            className="flex-1 py-2.5 rounded-xl bg-primary text-on-primary font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
            style={{ fontSize: 14 }}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
