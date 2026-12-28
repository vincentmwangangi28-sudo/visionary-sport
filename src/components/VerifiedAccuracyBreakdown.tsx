import React from 'react';
import { BarChart3, CheckCircle2, Layers, TrendingUp } from 'lucide-react';
import { useAccuracyStats } from '@/hooks/useAccuracyStats';

/**
 * Verified accuracy breakdown across leagues, confidence tiers, and recent weeks.
 * Powered strictly by settled rows in `predictions_history` (zero fabricated metrics).
 */
export const VerifiedAccuracyBreakdown: React.FC = () => {
  const { stats, loading } = useAccuracyStats();

  if (loading) {
    return (
      <div
        className="rounded-xl border border-border bg-card p-5 animate-pulse space-y-3"
        aria-hidden="true"
      >
        <div className="h-4 w-48 rounded bg-muted" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="h-16 rounded-lg bg-muted" />
          <div className="h-16 rounded-lg bg-muted" />
          <div className="h-16 rounded-lg bg-muted" />
          <div className="h-16 rounded-lg bg-muted" />
        </div>
      </div>
    );
  }

  if (!stats || stats.totalPredictions <= 0) {
    return (
      <section
        aria-label="Verified League and Confidence Accuracy Breakdown"
        data-testid="verified-accuracy-breakdown-empty"
        className="rounded-xl border border-border bg-card p-5 space-y-1.5"
      >
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-foreground">
            Verified Accuracy by League &amp; Confidence
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          No settled historical rows are available in this session right now. Completed fixture results appear here automatically once synced from the audited ledger.
        </p>
      </section>
    );
  }

  const latestWeek = [...stats.weekly]
    .reverse()
    .find((w) => Number.isFinite(w.accuracy) && w.accuracy > 0);
  const topLeague = [...stats.byLeague]
    .filter((l) => l.total >= 3 && Number.isFinite(l.accuracy))
    .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)[0];
  const activeConfidence = stats.byConfidence.filter((c) => c.total > 0);

  return (
    <section
      aria-label="Verified League and Confidence Accuracy Breakdown"
      data-testid="verified-accuracy-breakdown"
      className="rounded-xl border border-border bg-card p-5 space-y-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-foreground">
            Verified Accuracy by League &amp; Confidence
          </h2>
        </div>
        <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
          {stats.totalPredictions.toLocaleString()} settled rows
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
          <span className="text-[11px] font-medium text-muted-foreground block">Overall Hit Rate</span>
          <span className="text-xl font-mono font-black tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.overall.toFixed(1)}%
          </span>
        </div>
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
          <span className="text-[11px] font-medium text-muted-foreground block">Settled Matches</span>
          <span className="text-xl font-mono font-black tabular-nums text-foreground">
            {stats.totalPredictions.toLocaleString()}
          </span>
        </div>
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
          <span className="text-[11px] font-medium text-muted-foreground block">
            Latest Week {latestWeek ? `(${latestWeek.week})` : ''}
          </span>
          <span className="text-xl font-mono font-black tabular-nums text-primary">
            {latestWeek ? `${latestWeek.accuracy.toFixed(1)}%` : '—'}
          </span>
        </div>
        <div className="rounded-lg border border-border/70 bg-muted/30 p-3 min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground block">Top League</span>
          <span className="text-sm font-bold text-foreground block truncate">
            {topLeague ? topLeague.league : '—'}
          </span>
          {topLeague && (
            <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {topLeague.accuracy.toFixed(1)}% ({topLeague.total})
            </span>
          )}
        </div>
      </div>

      {/* League & Confidence Splits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            By Competition
          </h3>
          {stats.byLeague.length > 0 ? (
            <div className="space-y-2">
              {stats.byLeague.map((item) => (
                <div key={item.league} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-foreground truncate">{item.league}</span>
                    <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                      <strong className="text-foreground">{item.accuracy.toFixed(1)}%</strong> ({item.total})
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.max(4, Math.min(100, item.accuracy))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Waiting for more settled competition samples.</p>
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            By Model Confidence Band
          </h3>
          {activeConfidence.length > 0 ? (
            <div className="space-y-2">
              {activeConfidence.map((band) => (
                <div key={band.range} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-foreground font-mono tabular-nums">{band.range}</span>
                    <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                      <strong className="text-foreground">{band.accuracy.toFixed(1)}%</strong> ({band.total})
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${Math.max(4, Math.min(100, band.accuracy))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Confidence band breakdown will appear as picks settle.</p>
          )}
        </div>
      </div>

      {/* Weekly Trend */}
      {stats.weekly.length > 0 && (
        <div className="pt-3 border-t border-border/60 space-y-2">
          <h3 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            Recent Weekly Hit Rate
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stats.weekly.slice(-4).map((w) => (
              <div
                key={w.week}
                className="rounded-lg border border-border/60 bg-background/70 px-3 py-2 flex items-center justify-between text-xs"
              >
                <span className="text-muted-foreground truncate">{w.week}</span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  {Number.isFinite(w.accuracy) ? `${w.accuracy.toFixed(1)}%` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
