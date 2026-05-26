import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { useAppStore } from "../../shared/lib/store";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { importVault, type ImportProgress } from "../../shared/services/vaultService";

type ImportState =
  | { status: "idle" }
  | { status: "running"; progress: ImportProgress }
  | { status: "done"; count: number }
  | { status: "error"; message: string };

export function VaultImportSection() {
  const { settings, updateSettings } = useAppStore();
  const [importState, setImportState] = useState<ImportState>({ status: "idle" });

  const handleBrowse = async () => {
    const selected = await open({ directory: true, multiple: false });
    if (typeof selected === "string") {
      updateSettings({ vaultPath: selected });
      setImportState({ status: "idle" });
    }
  };

  const handleImport = async () => {
    if (!settings.vaultPath) return;
    setImportState({ status: "running", progress: { total: 0, done: 0 } });
    try {
      const count = await importVault(settings.vaultPath, (progress) => {
        setImportState({ status: "running", progress });
      });
      setImportState({ status: "done", count });
    } catch (e) {
      setImportState({ status: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };

  const progressPct =
    importState.status === "running" && importState.progress.total > 0
      ? Math.round((importState.progress.done / importState.progress.total) * 100)
      : 0;

  return (
    <section className="mb-8">
      <h2 className="font-semibold mb-1" style={{ fontSize: 14 }}>Vault Location</h2>
      <p className="text-on-surface-variant mb-3" style={{ fontSize: 12 }}>
        The folder containing your planner's markdown files.
      </p>
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={settings.vaultPath || ""}
          onChange={(e) => { updateSettings({ vaultPath: e.target.value }); setImportState({ status: "idle" }); }}
          placeholder="Paste or type vault folder path…"
          className="flex-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
          style={{ fontSize: 13 }}
        />
        <button onClick={handleBrowse} className="px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container font-medium transition-colors" style={{ fontSize: 12 }}>
          Browse…
        </button>
        {settings.vaultPath && importState.status !== "running" && (
          <button onClick={handleImport} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-medium transition-colors hover:opacity-90" style={{ fontSize: 12 }}>
            <span className="flex items-center gap-1.5">
              <MaterialIcon name="sync" size={13} />
              Import vault
            </span>
          </button>
        )}
      </div>
      {importState.status === "running" && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-on-surface-variant" style={{ fontSize: 11 }}>
            <span>Importing notes…</span>
            <span>{importState.progress.done} / {importState.progress.total || "…"}</span>
          </div>
          <div className="h-1.5 rounded-full bg-surface-container-high overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-200" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}
      {importState.status === "done" && (
        <div className="flex items-center gap-1.5 text-green-600" style={{ fontSize: 12 }}>
          <MaterialIcon name="check_circle" size={13} />
          {importState.count} notes imported successfully.
        </div>
      )}
      {importState.status === "error" && (
        <div className="flex items-center gap-1.5 text-error" style={{ fontSize: 12 }}>
          <MaterialIcon name="error" size={13} />
          {importState.message}
        </div>
      )}
    </section>
  );
}
