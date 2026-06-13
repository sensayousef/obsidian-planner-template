import type { VaultFileRow } from "../db/client";
import { buildTodayScheduleContext } from "./contextBuilders/todaySchedule";
import { buildJournal7dContext } from "./contextBuilders/journal7d";
import { buildActiveProjectsContext } from "./contextBuilders/activeProjects";

export type ContextChipId = "today_schedule" | "journal_7d" | "active_projects";

export function buildContextString(
  selectedChips: Set<ContextChipId>,
  dailyRows: VaultFileRow[],
  projectRows: VaultFileRow[]
): string {
  const sections: string[] = [];

  if (selectedChips.has("today_schedule")) sections.push(buildTodayScheduleContext(dailyRows));
  if (selectedChips.has("journal_7d")) sections.push(buildJournal7dContext(dailyRows));
  if (selectedChips.has("active_projects")) sections.push(buildActiveProjectsContext(projectRows));

  return sections.join("\n\n---\n\n");
}
