/** Returns the first non-blank line of a vault file body. */
export function firstLine(body: string): string {
  return body.split("\n").find((l) => l.trim()) ?? "";
}

/** Formats a unix timestamp (seconds) as "Mon DD" or "Mon DD, YYYY". */
export function formatModifiedDate(ts: number, includeYear = false): string {
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  });
}
