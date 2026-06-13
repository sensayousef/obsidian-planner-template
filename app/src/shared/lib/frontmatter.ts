export type FrontmatterValue = string | number | boolean | null;
export interface Frontmatter { [key: string]: FrontmatterValue }

export function parseFrontmatter(raw: string): { meta: Frontmatter; body: string } {
  const trimmed = raw.trimStart();
  if (!trimmed.startsWith("---")) return { meta: {}, body: raw };
  const rest = trimmed.slice(3);
  const end = rest.indexOf("\n---");
  if (end === -1) return { meta: {}, body: raw };
  const yamlLines = rest.slice(0, end).split("\n");
  const meta: Frontmatter = {};
  for (const line of yamlLines) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim();
    if (val === "true") meta[key] = true;
    else if (val === "false") meta[key] = false;
    else if (val !== "" && !isNaN(Number(val))) meta[key] = Number(val);
    else meta[key] = val;
  }
  const body = rest.slice(end + 4).trimStart();
  return { meta, body };
}

export function composeFrontmatter(meta: Frontmatter, body: string): string {
  const lines = ["---"];
  for (const [k, v] of Object.entries(meta)) {
    lines.push(`${k}: ${v ?? ""}`);
  }
  lines.push("---", "", body);
  return lines.join("\n");
}
