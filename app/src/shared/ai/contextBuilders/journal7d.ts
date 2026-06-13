import type { VaultFileRow } from "../../db/client";
import { extractSections } from "../../lib/dailyFile";
import { toISODate, addDays } from "../../lib/dates";
import { parseMeta } from "./parseMeta";

export function buildJournal7dContext(dailyRows: VaultFileRow[]): string {
  const cutoff = toISODate(addDays(new Date(), -7));

  const entries = dailyRows
    .map((r) => {
      const fm = parseMeta(r.frontmatter_json);
      const date = typeof fm.date === "string" ? fm.date : r.title;
      return { date, fm, body: r.body };
    })
    .filter(({ date }) => date >= cutoff)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  if (entries.length === 0) return "JOURNAL (last 7 days):\nNo entries found.";

  const lines = entries.map(({ date, fm, body }) => {
    const { journalText } = extractSections(body);
    const mood = typeof fm.mood === "number" ? ` | Mood: ${fm.mood}/5` : "";
    const energy = typeof fm.energy === "number" ? ` | Energy: ${fm.energy}/5` : "";
    const text = journalText.trim().slice(0, 300) || "(no text)";
    return `[${date}${mood}${energy}]\n${text}`;
  });

  return `JOURNAL (last 7 days):\n${lines.join("\n\n")}`;
}
