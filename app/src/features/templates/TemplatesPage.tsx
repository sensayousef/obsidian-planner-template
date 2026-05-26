import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { cn } from "../../shared/lib/utils";
import type { VaultFileRow } from "../../shared/db/client";

function EmptyState({ reason }: { reason: "no-vault" | "empty" }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 text-on-surface-variant" style={{ minHeight: 320 }}>
      <MaterialIcon name="description" size={40} />
      {reason === "no-vault" ? (
        <>
          <p className="font-medium" style={{ fontSize: 15 }}>No vault connected</p>
          <p style={{ fontSize: 13 }}>Go to Settings → Vault Location and import your vault.</p>
        </>
      ) : (
        <>
          <p className="font-medium" style={{ fontSize: 15 }}>No templates found</p>
          <p style={{ fontSize: 13 }}>Add markdown files to 90 - Templates in your vault and reimport.</p>
        </>
      )}
    </div>
  );
}

function TemplateCard({ file, onOpen }: { file: VaultFileRow; onOpen: () => void }) {
  const meta = file.frontmatter_json ? (() => {
    try { return JSON.parse(file.frontmatter_json) as Record<string, unknown>; } catch { return null; }
  })() : null;

  const description = (typeof meta?.description === "string" ? meta.description : null)
    ?? file.body.slice(0, 100).replace(/#+\s/g, "").trim();

  const icon = (typeof meta?.icon === "string" ? meta.icon : null) ?? "description";

  return (
    <button
      onClick={onOpen}
      className="text-left rounded-xl border border-outline-variant bg-surface-container-lowest hover:bg-surface-container hover:border-primary/40 transition-colors p-4 flex flex-col gap-2"
    >
      <div className="flex items-center gap-2">
        <div className="flex items-center justify-center rounded-lg bg-primary/10 text-primary" style={{ width: 36, height: 36 }}>
          <MaterialIcon name={icon} size={18} />
        </div>
        <span className="font-semibold truncate" style={{ fontSize: 13 }}>{file.title}</span>
      </div>
      {description && (
        <p className="text-on-surface-variant leading-relaxed line-clamp-2" style={{ fontSize: 12 }}>{description}</p>
      )}
    </button>
  );
}

export function TemplatesPage() {
  const state = useVaultFiles("templates");
  const [selected, setSelected] = useState<VaultFileRow | null>(null);

  if (state.status === "no-vault" || state.status === "empty") {
    return (
      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <h1 className="font-bold mb-6" style={{ fontSize: 22 }}>Templates</h1>
        <EmptyState reason={state.status} />
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="bg-background min-h-full flex items-center justify-center" style={{ padding: 24 }}>
        <div className="text-on-surface-variant" style={{ fontSize: 14 }}>Loading templates…</div>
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
      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <div className="mb-4">
          <button
            onClick={() => setSelected(null)}
            className={cn(
              "flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors"
            )}
            style={{ fontSize: 13 }}
          >
            <MaterialIcon name="arrow_back" size={15} />
            Back to templates
          </button>
        </div>
        <h1 className="font-bold mb-4" style={{ fontSize: 22 }}>{selected.title}</h1>
        <div className="prose prose-sm max-w-3xl">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{selected.body}</ReactMarkdown>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div style={{ maxWidth: 900 }}>
        <h1 className="font-bold mb-1" style={{ fontSize: 22 }}>Templates</h1>
        <p className="text-on-surface-variant mb-6" style={{ fontSize: 14 }}>
          {state.files.length} template{state.files.length !== 1 ? "s" : ""} from your vault
        </p>
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
        >
          {state.files.map((f) => (
            <TemplateCard key={f.path} file={f} onOpen={() => setSelected(f)} />
          ))}
        </div>
      </div>
    </div>
  );
}
