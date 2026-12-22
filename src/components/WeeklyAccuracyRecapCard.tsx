import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, TrendingUp } from 'lucide-react';
import { useAccuracyStats } from '@/hooks/useAccuracyStats';

/**
 * Compact verified accuracy recap powered strictly by settled rows in `predictions_history`.
 * Renders nothing when no settled accuracy data is available (zero fabricated metrics).
 */
export const WeeklyAccuracyRecapCard = () => {
  const { stats, loading } = useAccuracyStats();

  if (loading || !stats || stats.totalPredictions <= 0) {
    return null;
  }

  const latestWeek = [...stats.weekly]
    .reverse()
    .find((w) => Number.isFinite(w.accuracy) && w.accuracy > 0);
  const topLeague = [...stats.byLeague]
    .filter((l) => l.total >= 3 && Number.isFinite(l.accuracy))
    .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)[0];

  return (
    <section
      aria-label="Verified Model Accuracy Recap"
      data-testid="weekly-accuracy-recap"
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border/70 bg-card/70 px-3 py-2 text-[11px]"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
          <span>Verified Accuracy:</span>
          <strong className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {stats.overall.toFixed(1)}%
          </strong>
          <span className="font-normal text-muted-foreground">
            ({stats.totalPredictions.toLocaleString()} settled)
          </span>
        </span>

        {latestWeek && (
          <span className="inline-flex items-center gap-1 text-muted-foreground whitespace-nowrap">
            <TrendingUp className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
            <span>{latestWeek.week}:</span>
            <strong className="font-mono tabular-nums text-foreground">
              {latestWeek.accuracy.toFixed(1)}%
            </strong>
          </span>
        )}

        {topLeague && (
          <span className="text-muted-foreground truncate max-w-[260px]">
            Top league:{' '}
            <strong className="text-foreground font-semibold">{topLeague.league}</strong>{' '}
            <span className="font-mono tabular-nums">
              ({topLeague.accuracy.toFixed(0)}%)
            </span>
          </span>
        )}
      </div>

      <Link
        to="/model-transparency"
        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
      >
        <span>Transparency Ledger</span>
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
      </Link>
    </section>
  );
};
