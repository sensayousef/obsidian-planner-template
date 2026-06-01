import { useState } from "react";
import { useAppStore, type AIProvider } from "../../shared/lib/store";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { cn } from "../../shared/lib/utils";
import { callAI } from "../../shared/ai/aiService";

interface ProviderConfig {
  id: AIProvider;
  name: string;
  description: string;
  recommended?: boolean;
  keyPlaceholder: string;
  keyLink?: string;
  keyLinkLabel?: string;
}

interface Props {
  provider: ProviderConfig;
  isActive: boolean;
  onSelect: () => void;
}

export function AIProviderCard({ provider, isActive, onSelect }: Props) {
  const { settings, updateSettings } = useAppStore();
  const storedKey = settings.apiKeys[provider.id] ?? "";
  const [key, setKey] = useState(storedKey);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"ok" | "fail" | null>(null);

  const handleSave = () => {
    const trimmed = key.trim();
    if (!trimmed) return;
    updateSettings({ apiKeys: { ...settings.apiKeys, [provider.id]: trimmed } });
    setSaved(true);
    setTestResult(null);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      await callAI(
        provider.id,
        key.trim(),
        [{ id: "ping", role: "user", content: "Reply with one word: ok", createdAt: Date.now() }],
        "You are a connection test. Reply with one word only."
      );
      setTestResult("ok");
    } catch {
      setTestResult("fail");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className={cn("rounded-xl border-2 p-4 transition-colors", isActive ? "border-primary bg-primary-fixed/20" : "border-outline-variant bg-surface-container-lowest")}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold" style={{ fontSize: 14 }}>{provider.name}</h3>
            {provider.recommended && (
              <span className="flex items-center gap-1 bg-primary-fixed/30 text-primary rounded-full px-2 py-0.5" style={{ fontSize: 10, fontWeight: 600 }}>
                <MaterialIcon name="star" size={10} filled />
                Recommended
              </span>
            )}
          </div>
          <p className="text-on-surface-variant mt-0.5 leading-relaxed" style={{ fontSize: 12 }}>{provider.description}</p>
        </div>
        <button
          onClick={onSelect}
          className={cn("shrink-0 rounded-lg border font-medium transition-colors px-3 py-1.5", isActive ? "bg-primary text-on-primary border-transparent" : "border-outline-variant hover:bg-surface-container")}
          style={{ fontSize: 12 }}
        >
          {isActive ? "Active" : "Use this"}
        </button>
      </div>
      <div className="space-y-2">
        <label className="text-on-surface-variant" style={{ fontSize: 12, fontWeight: 500 }}>API Key</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type={showKey ? "text" : "password"}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder={provider.keyPlaceholder}
              className="w-full px-3 py-1.5 pr-9 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
              style={{ fontSize: 13 }}
            />
            <button type="button" onClick={() => setShowKey((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface">
              <MaterialIcon name={showKey ? "visibility_off" : "visibility"} size={16} />
            </button>
          </div>
          <button onClick={handleSave} disabled={!key.trim()} className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-outline-variant font-medium disabled:opacity-40 transition-colors" style={{ fontSize: 12 }}>
            {saved ? "Saved!" : "Save"}
          </button>
          <button onClick={handleTest} disabled={testing || !key.trim()} className="px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container font-medium disabled:opacity-40 transition-colors" style={{ fontSize: 12 }}>
            {testing ? "Testing…" : "Test"}
          </button>
        </div>
        {testResult && (
          <div className={cn("flex items-center gap-1.5", testResult === "ok" ? "text-green-600" : "text-error")} style={{ fontSize: 12 }}>
            <MaterialIcon name={testResult === "ok" ? "check_circle" : "error"} size={13} />
            {testResult === "ok" ? "Connection successful!" : "Connection failed — check your key."}
          </div>
        )}
        {provider.keyLink && (
          <a href={provider.keyLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline" style={{ fontSize: 12 }}>
            <MaterialIcon name="open_in_new" size={11} />
            {provider.keyLinkLabel}
          </a>
        )}
      </div>
    </div>
  );
}
