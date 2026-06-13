import type { VaultFileRow } from "../../db/client";
import { extractSections, parseTaskLines } from "../../lib/dailyFile";
import { toISODate } from "../../lib/dates";
import { parseMeta } from "./parseMeta";

export function buildTodayScheduleContext(dailyRows: VaultFileRow[]): string {
  const today = toISODate(new Date());
  const row = dailyRows.find((r) => {
    const fm = parseMeta(r.frontmatter_json);
    return (typeof fm.date === "string" ? fm.date : r.title) === today;
  });

  if (!row) return "TODAY'S SCHEDULE:\nNo entry found for today.";

  const { tasksSection } = extractSections(row.body);
  const tasks = parseTaskLines(tasksSection);
  if (tasks.length === 0) return "TODAY'S SCHEDULE:\nNo tasks added for today.";

  const lines = tasks.map((t) => `- [${t.done ? "x" : " "}] ${t.text}`).join("\n");
  return `TODAY'S SCHEDULE (${today}):\n${lines}`;
}
