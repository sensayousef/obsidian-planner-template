import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { VaultFileRow } from "../../shared/db/client";
import { toISODate, fromISODate } from "../../shared/lib/dates";
import { extractSections } from "../../shared/lib/dailyFile";

function entryDateLabel(file: VaultFileRow): string {
  const ds = (() => {
    try {
      const m = file.frontmatter_json
        ? (JSON.parse(file.frontmatter_json) as Record<string, unknown>)
        : null;
      return typeof m?.date === "string" ? m.date : null;
    } catch { return null; }
  })();
  if (ds) {
    const today = toISODate(new Date());
    const yesterday = toISODate(new Date(Date.now() - 86400000));
    if (ds === today) return "Today";
    if (ds === yesterday) return "Yesterday";
    const d = fromISODate(ds);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }
  return file.title;
}

interface Props {
  entries: VaultFileRow[];
  loading: boolean;
  onSelect: (date: Date) => void;
}

export function JournalHistory({ entries, loading, onSelect }: Props) {
  return (
    <div>
      <p className="text-outline uppercase tracking-wider mb-3" style={{ fontSize: 10, fontWeight: 500 }}>
        Recent Entries
      </p>
      {entries.length === 0 ? (
        <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
          {loading ? "Loading…" : "No journal entries yet."}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map((entry) => (
            <button
              key={entry.path}
              onClick={() => {
                try {
                  const m = entry.frontmatter_json
                    ? (JSON.parse(entry.frontmatter_json) as Record<string, unknown>)
                    : null;
                  const ds = typeof m?.date === "string" ? m.date : null;
                  if (ds) onSelect(fromISODate(ds));
                } catch { /* ignore */ }
              }}
              className="text-left p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 hover:border-outline-variant hover:bg-surface-container-low transition-all group"
            >
              <p className="font-medium group-hover:text-primary transition-colors mb-1" style={{ fontSize: 12 }}>
                {entryDateLabel(entry)}
              </p>
              <div
                className="text-on-surface-variant"
                style={{ fontSize: 12, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {extractSections(entry.body).journalText.trim().slice(0, 120)}
                </ReactMarkdown>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
