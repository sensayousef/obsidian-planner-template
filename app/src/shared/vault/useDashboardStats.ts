import { useMemo } from "react";
import { useVaultFiles } from "./useVaultFiles";
import { toISODate } from "../lib/dates";

export interface RecentJournalEntry {
  date: string;
  label: string;
  excerpt: string;
  mood: number | null;
  energy: number | null;
}

export interface DashboardStats {
  journalStreak: number;
  totalEntries: number;
  activeProjects: number;
  recentEntries: RecentJournalEntry[];
  loading: boolean;
}

function parseMeta(json: string | null): Record<string, unknown> | null {
  if (!json) return null;
  try { return JSON.parse(json) as Record<string, unknown>; } catch { return null; }
}

function dateLabel(isoDate: string): string {
  const today = toISODate(new Date());
  const yesterday = toISODate(new Date(Date.now() - 86400000));
  if (isoDate === today) return "Today";
  if (isoDate === yesterday) return "Yesterday";
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function useDashboardStats(): DashboardStats {
  const dailyState = useVaultFiles("daily");
  const projectsState = useVaultFiles("projects");

  return useMemo(() => {
    const loading = dailyState.status === "loading" || projectsState.status === "loading";

    const journalFiles = dailyState.status === "ready"
      ? dailyState.files.filter(f => parseMeta(f.frontmatter_json)?.type === "journal")
      : [];

    // Compute streak: consecutive days ending today that have an entry
    let journalStreak = 0;
    if (journalFiles.length > 0) {
      const dates = new Set(
        journalFiles.map(f => {
          const m = parseMeta(f.frontmatter_json);
          return typeof m?.date === "string" ? m.date : null;
        }).filter((d): d is string => d !== null)
      );
      const cursor = new Date();
      while (dates.has(toISODate(cursor))) {
        journalStreak++;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    // Recent entries (last 3 by date)
    const recentEntries: RecentJournalEntry[] = journalFiles
      .map(f => {
        const meta = parseMeta(f.frontmatter_json);
        const date = typeof meta?.date === "string" ? meta.date : f.title;
        const mood = typeof meta?.mood === "number" && meta.mood > 0 ? meta.mood : null;
        const energy = typeof meta?.energy === "number" && meta.energy > 0 ? meta.energy : null;
        const excerpt = f.body
          .split("\n")
          .filter(l => !/^- \[([ xX])\]/.test(l) && l.trim() !== "")
          .join(" ")
          .replace(/#+\s/g, "")
          .slice(0, 80)
          .trim();
        return { date, label: dateLabel(date), excerpt, mood, energy };
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3);

    // Active projects
    const activeProjects = projectsState.status === "ready"
      ? projectsState.files.filter(f => {
          const meta = parseMeta(f.frontmatter_json);
          const s = typeof meta?.status === "string" ? meta.status.toLowerCase() : "";
          return s.includes("active") || s.includes("in progress") || s.includes("ongoing");
        }).length
      : 0;

    return {
      journalStreak,
      totalEntries: journalFiles.length,
      activeProjects,
      recentEntries,
      loading,
    };
  }, [dailyState, projectsState]);
}
