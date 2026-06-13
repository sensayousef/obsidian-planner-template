import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";
import { cn } from "../../shared/lib/utils";
import type { VaultFileRow } from "../../shared/db/client";
import { format, fromUnixTime } from "date-fns";

function ArchiveRow({ file, onOpen }: { file: VaultFileRow; onOpen: () => void }) {
  const date = file.modified_at > 0
    ? format(fromUnixTime(file.modified_at), "MMM d, yyyy")
    : null;

  const preview = file.body.slice(0, 80).replace(/#+\s/g, "").trim();

  return (
    <button
      onClick={onOpen}
      className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-surface-container-high transition-colors border border-transparent hover:border-outline-variant"
    >
      <MaterialIcon name="archive" size={16} className="text-on-surface-variant shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-medium truncate" style={{ fontSize: 13 }}>{file.title}</span>
          {date && (
            <span className="shrink-0 text-on-surface-variant" style={{ fontSize: 11 }}>{date}</span>
          )}
        </div>
        {preview && (
          <div className="text-on-surface-variant truncate mt-0.5" style={{ fontSize: 11 }}>{preview}</div>
        )}
      </div>
      <MaterialIcon name="chevron_right" size={14} className="text-on-surface-variant shrink-0" />
    </button>
  );
}

export function ArchivePage() {
  const state = useVaultFiles("archive");
  const [selected, setSelected] = useState<VaultFileRow | null>(null);
  const [search, setSearch] = useState("");

  if (state.status === "no-vault" || state.status === "empty") {
    return (
      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <h1 className="font-bold mb-6" style={{ fontSize: 22 }}>Archive</h1>
        <div className="flex flex-col items-center justify-center gap-3 text-on-surface-variant" style={{ minHeight: 320 }}>
          <MaterialIcon name="archive" size={40} />
          {state.status === "no-vault" ? (
            <>
              <p className="font-medium" style={{ fontSize: 15 }}>No vault connected</p>
              <p style={{ fontSize: 13 }}>Go to Settings → Vault Location and import your vault.</p>
            </>
          ) : (
            <>
              <p className="font-medium" style={{ fontSize: 15 }}>Archive is empty</p>
              <p style={{ fontSize: 13 }}>Archived notes from 05 - Archive will appear here after import.</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="bg-background min-h-full flex items-center justify-center" style={{ padding: 24 }}>
        <div className="text-on-surface-variant" style={{ fontSize: 14 }}>Loading archive…</div>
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
    const date = selected.modified_at > 0
      ? format(fromUnixTime(selected.modified_at), "MMMM d, yyyy")
      : null;

    return (
      <div className="bg-background min-h-full" style={{ padding: 24 }}>
        <div className="mb-4">
          <button
            onClick={() => setSelected(null)}
            className={cn("flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors")}
            style={{ fontSize: 13 }}
          >
            <MaterialIcon name="arrow_back" size={15} />
            Back to archive
          </button>
        </div>
        <h1 className="font-bold mb-1" style={{ fontSize: 22 }}>{selected.title}</h1>
        {date && <p className="text-on-surface-variant mb-6" style={{ fontSize: 12 }}>Last modified {date}</p>}
        <div className="prose prose-sm max-w-3xl">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{selected.body}</ReactMarkdown>
        </div>
      </div>
    );
  }

  const sorted = [...state.files].sort((a, b) => b.modified_at - a.modified_at);
  const filtered = search
    ? sorted.filter((f) => f.title.toLowerCase().includes(search.toLowerCase()))
    : sorted;

  return (
    <div className="bg-background min-h-full" style={{ padding: 24 }}>
      <div style={{ maxWidth: 720 }}>
        <h1 className="font-bold mb-2" style={{ fontSize: 22 }}>Archive</h1>
        <p className="text-on-surface-variant mb-4" style={{ fontSize: 14 }}>
          {state.files.length} archived note{state.files.length !== 1 ? "s" : ""}
        </p>

        <div className="relative mb-4">
          <MaterialIcon
            name="search"
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search archive…"
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
            style={{ fontSize: 13 }}
          />
        </div>

        <div className="space-y-0.5">
          {filtered.length === 0 ? (
            <p className="text-on-surface-variant px-4 py-3" style={{ fontSize: 13 }}>No results</p>
          ) : (
            filtered.map((f) => (
              <ArchiveRow key={f.path} file={f} onOpen={() => setSelected(f)} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
