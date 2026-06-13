import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useAppStore } from "../../shared/lib/store";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

type Step = "welcome" | "vault" | "apikey" | "done";

const STEPS: Step[] = ["welcome", "vault", "apikey", "done"];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { settings, updateSettings } = useAppStore();

  const [step, setStep] = useState<Step>("welcome");
  const [vaultPath, setVaultPath] = useState(settings.vaultPath ?? "");
  const [apiKey, setApiKey] = useState(settings.apiKeys?.anthropic ?? "");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);

  const stepIndex = STEPS.indexOf(step);

  const pickFolder = async () => {
    const selected = await open({ directory: true, multiple: false });
    if (selected && typeof selected === "string") {
      setVaultPath(selected);
      setImportError(null);
    }
  };

  const importVault = async () => {
    if (!vaultPath.trim()) return;
    setImporting(true);
    setImportError(null);
    try {
      await invoke("import_vault", { vaultPath: vaultPath.trim() });
      updateSettings({ vaultPath: vaultPath.trim() });
      setStep("apikey");
    } catch (err: unknown) {
      setImportError(err instanceof Error ? err.message : "Failed to import vault");
    } finally {
      setImporting(false);
    }
  };

  const saveKeyAndFinish = () => {
    if (apiKey.trim()) {
      updateSettings({
        apiKeys: { ...settings.apiKeys, anthropic: apiKey.trim() },
        activeProvider: "anthropic",
      });
    }
    setStep("done");
  };

  const finish = () => {
    updateSettings({ onboardingComplete: true });
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Progress dots */}
        <div className="flex justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`rounded-full transition-all ${
                i < stepIndex
                  ? "w-6 h-2 bg-primary"
                  : i === stepIndex
                  ? "w-8 h-2 bg-primary"
                  : "w-2 h-2 bg-outline-variant"
              }`}
            />
          ))}
        </div>

        {step === "welcome" && (
          <WelcomeStep onNext={() => setStep("vault")} />
        )}

        {step === "vault" && (
          <VaultStep
            vaultPath={vaultPath}
            importing={importing}
            error={importError}
            onPick={pickFolder}
            onImport={importVault}
            onManual={(p) => setVaultPath(p)}
          />
        )}

        {step === "apikey" && (
          <ApiKeyStep
            apiKey={apiKey}
            showKey={showKey}
            onChangeKey={setApiKey}
            onToggleShow={() => setShowKey((v) => !v)}
            onSave={saveKeyAndFinish}
            onSkip={() => setStep("done")}
          />
        )}

        {step === "done" && (
          <DoneStep onFinish={finish} />
        )}
      </div>
    </div>
  );
}

function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <div className="bg-surface-container rounded-3xl p-8 text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
        <MaterialIcon name="auto_stories" size={32} className="text-primary" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Welcome to Planner</h1>
        <p className="text-on-surface-variant leading-relaxed" style={{ fontSize: 14 }}>
          Your personal planning companion that lives on top of your markdown vault.
          Journal, track projects, and chat with an AI that knows your notes.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 pt-2">
        {[
          { icon: "edit_note", label: "Daily journal" },
          { icon: "folder_open", label: "Vault-powered" },
          { icon: "smart_toy", label: "AI assistant" },
        ].map(({ icon, label }) => (
          <div key={label} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-surface-container-lowest">
            <MaterialIcon name={icon} size={20} className="text-primary" />
            <span className="text-on-surface-variant text-center" style={{ fontSize: 11 }}>{label}</span>
          </div>
        ))}
      </div>
      <button
        onClick={onNext}
        className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold transition-opacity hover:opacity-90"
      >
        Get started
      </button>
    </div>
  );
}

interface VaultStepProps {
  vaultPath: string;
  importing: boolean;
  error: string | null;
  onPick: () => void;
  onImport: () => void;
  onManual: (path: string) => void;
}

function VaultStep({ vaultPath, importing, error, onPick, onImport, onManual }: VaultStepProps) {
  return (
    <div className="bg-surface-container rounded-3xl p-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">Set your vault path</h2>
        <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
          Point the app to your markdown vault folder. This is the folder that contains your daily notes, projects, and knowledge files.
        </p>
      </div>

      <div className="space-y-3">
        <button
          onClick={onPick}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-outline-variant hover:border-primary hover:bg-primary/5 transition-colors font-medium"
          style={{ fontSize: 14 }}
        >
          <MaterialIcon name="folder_open" size={18} />
          Browse for folder
        </button>

        {vaultPath ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant">
            <MaterialIcon name="check_circle" size={16} className="text-green-600 shrink-0" />
            <span className="text-on-surface font-mono text-xs truncate flex-1">{vaultPath}</span>
            <button onClick={() => onManual("")} className="text-on-surface-variant hover:text-on-surface shrink-0">
              <MaterialIcon name="close" size={14} />
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            <label className="text-on-surface-variant" style={{ fontSize: 12 }}>Or type the path manually</label>
            <input
              type="text"
              placeholder="/path/to/your/vault"
              onChange={(e) => onManual(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
              style={{ fontSize: 12 }}
            />
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-error" style={{ fontSize: 13 }}>
            <MaterialIcon name="error" size={15} />
            {error}
          </div>
        )}
      </div>

      <button
        onClick={onImport}
        disabled={!vaultPath.trim() || importing}
        className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {importing ? "Importing…" : "Import vault"}
      </button>
    </div>
  );
}

interface ApiKeyStepProps {
  apiKey: string;
  showKey: boolean;
  onChangeKey: (key: string) => void;
  onToggleShow: () => void;
  onSave: () => void;
  onSkip: () => void;
}

function ApiKeyStep({ apiKey, showKey, onChangeKey, onToggleShow, onSave, onSkip }: ApiKeyStepProps) {
  return (
    <div className="bg-surface-container rounded-3xl p-8 space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">Add your Anthropic key</h2>
        <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
          Optional — skip this if you want to add it later in Settings.
          Your key is stored locally and never leaves your device.
        </p>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <input
            type={showKey ? "text" : "password"}
            value={apiKey}
            onChange={(e) => onChangeKey(e.target.value)}
            placeholder="sk-ant-..."
            className="w-full px-3 py-2.5 pr-10 rounded-xl border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
            style={{ fontSize: 13 }}
          />
          <button
            type="button"
            onClick={onToggleShow}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
          >
            <MaterialIcon name={showKey ? "visibility_off" : "visibility"} size={16} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-on-surface-variant" style={{ fontSize: 12 }}>
          <MaterialIcon name="lock" size={13} />
          Stored only on your device
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onSkip}
          className="flex-1 py-3 rounded-xl border border-outline-variant font-medium hover:bg-surface-container-high transition-colors"
          style={{ fontSize: 14 }}
        >
          Skip for now
        </button>
        <button
          onClick={onSave}
          disabled={!apiKey.trim()}
          className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-semibold transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Save & continue
        </button>
      </div>
    </div>
  );
}

function DoneStep({ onFinish }: { onFinish: () => void }) {
  return (
    <div className="bg-surface-container rounded-3xl p-8 text-center space-y-6">
      <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
        <MaterialIcon name="check_circle" size={36} className="text-green-600" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-bold">You&rsquo;re all set!</h2>
        <p className="text-on-surface-variant" style={{ fontSize: 14 }}>
          Your vault is connected and ready. Head to the dashboard to start planning.
        </p>
      </div>
      <button
        onClick={onFinish}
        className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold transition-opacity hover:opacity-90"
      >
        Go to Dashboard
      </button>
    </div>
  );
}
