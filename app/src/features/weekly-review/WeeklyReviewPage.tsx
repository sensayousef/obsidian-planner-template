import { useState, useCallback } from "react";
import { useAppStore } from "../../shared/lib/store";
import { isoWeekId } from "../../shared/lib/dates";
import { getMondayOfDate, useWeeklyData } from "./useWeeklyData";
import { useWeeklyCompression } from "./useWeeklyCompression";
import { useWeeklyReview } from "./useWeeklyReview";
import { useHabits } from "../../shared/vault/useHabits";
import { useHabitScorecard } from "./useHabitScorecard";
import { WeekNavigator } from "./WeekNavigator";
import { WeekGrid } from "./WeekGrid";
import { WeekStats } from "./WeekStats";
import { HabitScorecardView } from "./HabitScorecard";
import { MaterialIcon } from "../../shared/ui/MaterialIcon";

function todayMonday(): Date {
  return getMondayOfDate(new Date());
}

function formatSavedAt(ts: number): string {
  const diff = Math.round((Date.now() - ts) / 1000);
  if (diff < 5) return "just now";
  if (diff < 60) return `${diff}s ago`;
  return `${Math.round(diff / 60)}m ago`;
}

export function WeeklyReviewPage() {
  const { settings } = useAppStore();
  const [mondayDate, setMondayDate] = useState<Date>(todayMonday);

  const { weeklyData, loading, error } = useWeeklyData(mondayDate);
  const { summary, recommendations, compressing, error: compressionError, compress, clearError } =
    useWeeklyCompression({ mondayDate, vaultPath: settings.vaultPath ?? "" });
  const { text, setText, save, saving, savedAt } = useWeeklyReview(mondayDate);
  const { activeHabits } = useHabits();
  const { scorecard } = useHabitScorecard(mondayDate, activeHabits);

  const hasApiKey = Boolean(settings.apiKeys?.[settings.activeProvider]?.trim());
  const hasVault = Boolean(settings.vaultPath);
  const isSubscriptionMode = settings.aiMode === "subscription" || settings.aiMode === "auto";
  const canCompress = hasVault && (isSubscriptionMode || hasApiKey);

  const handleCompress = useCallback(() => {
    if (!weeklyData || !canCompress) return;
    compress(
      settings.activeProvider,
      settings.apiKeys?.[settings.activeProvider] ?? "",
      weeklyData.days,
      settings.vaultPath,
      mondayDate,
      settings.aiMode
    );
  }, [weeklyData, canCompress, compress, settings, mondayDate]);

  return (
    <div className="flex flex-col gap-6 p-6 max-w-5xl mx-auto w-full">
      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-semibold text-on-surface" style={{ fontSize: 20 }}>
            Weekly Review
          </h1>
          <p className="text-on-surface-variant" style={{ fontSize: 13 }}>
            Reflect on your week, then compress it to memory.
          </p>
        </div>
        <WeekNavigator mondayDate={mondayDate} onChange={setMondayDate} />
      </div>

      {/* Loading / error states */}
      {loading && (
        <p className="text-on-surface-variant text-center py-8" style={{ fontSize: 13 }}>
          Loading entries…
        </p>
      )}

      {error && (
        <div className="px-4 py-3 rounded-xl bg-error/10 text-error" style={{ fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Stats */}
      {weeklyData && <WeekStats days={weeklyData.days} />}

      {/* Habit scorecard */}
      {scorecard && <HabitScorecardView scorecard={scorecard} />}

      {/* Day grid */}
      {weeklyData && <WeekGrid days={weeklyData.days} />}

      {/* Review prose editor */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MaterialIcon name="edit_note" size={16} className="text-on-surface-variant" />
            <span className="font-semibold text-on-surface" style={{ fontSize: 14 }}>
              Review — {isoWeekId(mondayDate)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {savedAt && (
              <span className="text-on-surface-variant" style={{ fontSize: 12 }}>
                Saved {formatSavedAt(savedAt)}
              </span>
            )}
            <button
              onClick={() => void save(text)}
              disabled={saving}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container transition-colors disabled:opacity-40"
              style={{ fontSize: 13 }}
            >
              <MaterialIcon name={saving ? "hourglass_empty" : "save"} size={14} />
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`What went well this week?\nWhat would you do differently?\nWhat are you proud of?`}
          className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest p-4 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 text-on-surface"
          style={{ fontSize: 13, lineHeight: 1.7, minHeight: 160 }}
        />
      </div>

      {/* AI compression */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={handleCompress}
            disabled={!canCompress || compressing || !weeklyData}
            title={!canCompress ? "Configure AI in Settings to enable this." : undefined}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-on-primary font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
            style={{ fontSize: 13 }}
          >
            <MaterialIcon name={compressing ? "hourglass_empty" : "auto_awesome"} size={16} />
            {compressing ? "Compressing…" : "Compress with AI"}
          </button>

          {!canCompress && (
            <span className="text-on-surface-variant" style={{ fontSize: 12 }}>
              Configure AI (subscription or API key) in Settings to enable this.
            </span>
          )}
        </div>

        {compressionError && (
          <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-error/10 text-error" style={{ fontSize: 13 }}>
            <MaterialIcon name="error_outline" size={16} className="mt-0.5 shrink-0" />
            <span className="flex-1">{compressionError}</span>
            <button onClick={clearError} className="shrink-0 hover:opacity-70">
              <MaterialIcon name="close" size={14} />
            </button>
          </div>
        )}

        {summary && (
          <div className="flex flex-col gap-3">
            <div className="p-4 rounded-xl border border-outline-variant bg-surface-container/60">
              <div className="flex items-center gap-2 mb-3 text-on-surface-variant" style={{ fontSize: 12 }}>
                <MaterialIcon name="auto_awesome" size={14} />
                <span className="uppercase tracking-wide font-medium">AI Summary — saved to vault</span>
              </div>
              <p className="text-on-surface leading-relaxed" style={{ fontSize: 13 }}>
                {summary}
              </p>
            </div>

            {recommendations && (
              <div className="p-4 rounded-xl border border-primary/30 bg-primary/5">
                <div className="flex items-center gap-2 mb-3 text-primary" style={{ fontSize: 12 }}>
                  <MaterialIcon name="lightbulb" size={14} />
                  <span className="uppercase tracking-wide font-medium">Next Week — Recommendations</span>
                </div>
                <p className="text-on-surface leading-relaxed whitespace-pre-wrap" style={{ fontSize: 13 }}>
                  {recommendations}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
