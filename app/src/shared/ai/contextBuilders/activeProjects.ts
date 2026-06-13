import type { VaultFileRow } from "../../db/client";
import { parseMeta } from "./parseMeta";

export function buildActiveProjectsContext(projectRows: VaultFileRow[]): string {
  const active = projectRows.filter((r) => {
    const fm = parseMeta(r.frontmatter_json);
    const status = typeof fm.status === "string" ? fm.status.toLowerCase() : "";
    return (
      status.includes("active") ||
      status.includes("in progress") ||
      status.includes("ongoing") ||
      status === ""
    );
  });

  if (active.length === 0) return "ACTIVE PROJECTS:\nNo active projects found.";

  const lines = active.map((r) => {
    const fm = parseMeta(r.frontmatter_json);
    const status = typeof fm.status === "string" ? fm.status : "unknown";
    const excerpt = r.body.trim().slice(0, 150) || "(no description)";
    return `- ${r.title} [${status}]: ${excerpt}`;
  });

  return `ACTIVE PROJECTS:\n${lines.join("\n")}`;
}
