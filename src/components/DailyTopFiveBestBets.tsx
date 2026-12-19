import React, { Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePredictions } from '@/hooks/usePredictions';
import { useAccuracyStats } from '@/hooks/useAccuracyStats';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { TeamLogo } from '@/components/TeamLogo';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { hapticService } from '@/services/hapticService';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import {
  selectDailyTop5BestBets,
  type BestBetMarketScope,
} from '@/services/dailyTopFiveSelector';
import type { Prediction } from '@/types/prediction';
import { Eye, RotateCcw, ArrowRight, Clock, ShieldCheck } from 'lucide-react';

const MatchAnalyticsModal = lazyWithRetry(() =>
  import('@/components/MatchAnalyticsModal').then((m) => ({ default: m.MatchAnalyticsModal }))
);

export const DailyTopFiveBestBets: React.FC = () => {
  const { data, isLoading, isError, refetch, isFetching, dataUpdatedAt } = usePredictions(1);
  const { stats: accuracyStats } = useAccuracyStats();
  const { formatKickoff } = useUserPreferences();

  const updatedLabel = useMemo(() => {
    if (!dataUpdatedAt || dataUpdatedAt <= 0) return null;
    try {
      return new Date(dataUpdatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return null;
    }
  }, [dataUpdatedAt]);

  const [marketScope, setMarketScope] = useState<BestBetMarketScope>('all');
  const [minConfidence, setMinConfidence] = useState<number>(65);
  const [inspectedMatch, setInspectedMatch] = useState<Prediction | null>(null);

  const sourcePool = useMemo(
    () => data?.allPredictions ?? data?.predictions ?? [],
    [data?.allPredictions, data?.predictions]
  );

  const topFiveMatches = useMemo(
    () =>
      selectDailyTop5BestBets(sourcePool, {
        marketScope,
        minConfidence,
      }),
    [sourcePool, marketScope, minConfidence]
  );

  return (
    <section
      id="section-daily-top-5"
      aria-label="Featured Matchday Probabilities"
      className="container mx-auto max-w-7xl px-4 sm:px-6 pt-5"
    >
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-3.5 border-b border-border">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-primary">Dixon-Coles Bivariate Poisson</span>
              <span aria-hidden="true">·</span>
              <span>6×6 Score Distribution</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Top 5 Ranked by Model Certainty</span>
              {accuracyStats && accuracyStats.totalPredictions > 0 && (
                <span
                  data-testid="daily-top-five-accuracy-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-mono tabular-nums font-semibold"
                >
                  <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {accuracyStats.overall.toFixed(1)}% · {accuracyStats.totalPredictions} audited
                  </span>
                </span>
              )}
              {updatedLabel && (
                <span
                  data-testid="daily-top-five-updated-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-muted/50 text-muted-foreground font-mono tabular-nums"
                >
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Updated {updatedLabel}</span>
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
              Featured Matchday Probabilities
            </h2>
            <p className="text-xs text-muted-foreground">
              Inspect statistical win probabilities, projected Expected Goals (xG), and scoreline distributions.{' '}
              <Link
                to="/match-centre"
                className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline whitespace-nowrap"
              >
                <span>View match centre</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 p-1 bg-muted/60 rounded-lg"
              role="group"
              aria-label="Filter statistical model focus"
            >
              {(
                [
                  { id: 'all', label: 'All Metrics' },
                  { id: '1x2', label: 'Match Result (1X2)' },
                  { id: 'goals', label: 'Goal Expectancy' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    hapticService.selection();
                    setMarketScope(tab.id);
                  }}
                  aria-pressed={marketScope === tab.id}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    marketScope === tab.id
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              className="flex items-center gap-1 p-1 bg-muted/60 rounded-lg"
              role="group"
              aria-label="Minimum model probability threshold"
            >
              {[65, 75, 80].map((floor) => (
                <button
                  key={floor}
                  type="button"
                  onClick={() => {
                    hapticService.selection();
                    setMinConfidence(floor);
                  }}
                  aria-pressed={minConfidence === floor}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    minConfidence === floor
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {floor}%+
                </button>
              ))}
            </div>
          </div>
        </div>

        {isLoading && topFiveMatches.length === 0 ? (
          <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden" aria-busy="true">
            {[0, 1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className="h-[64px] bg-muted/20 animate-pulse px-4"
              />
            ))}
          </div>
        ) : topFiveMatches.length === 0 ? (
          <div className="py-8 px-4 text-center space-y-2 rounded-xl border border-border bg-card">
            <p className="text-sm font-semibold text-foreground">
              {isError && sourcePool.length === 0
                ? 'Statistical fixture feed is temporarily unavailable.'
                : `No active fixtures meet the ${minConfidence}%+ statistical probability threshold.`}
            </p>
            <p className="text-xs text-muted-foreground">
              {isError && sourcePool.length === 0
                ? 'Retry the fixture sync or explore league tables and team intelligence.'
                : 'Lower the probability threshold or reset filters to inspect upcoming fixtures.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {isError && sourcePool.length === 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground cursor-pointer disabled:opacity-60"
                  >
                    <RotateCcw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>Retry Sync</span>
                  </button>
                  <Link
                    to="/standings"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/50 hover:bg-muted text-xs font-semibold text-foreground"
                  >
                    <span>League Tables</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMarketScope('all');
                    setMinConfidence(65);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden shadow-2xs">
            <div className="hidden md:grid md:grid-cols-[56px_minmax(0,1.5fr)_minmax(0,1fr)_180px_150px] items-center gap-4 px-4 py-2 bg-muted/35 text-[11px] font-medium text-muted-foreground">
              <span>Rank</span>
              <span>Matchup &amp; Competition</span>
              <span>Primary Statistical Signal</span>
              <span>Poisson &amp; Model xG</span>
              <span className="text-right">Analysis</span>
            </div>

            {topFiveMatches.map((item) => {
              const kickoffText = formatKickoff(item.matchDate, {
                includeWeekday: false,
                includeDate: false,
                includeTimezone: false,
              });
              const matchSlug = formatMatchSlug(item.homeTeam, item.awayTeam, item.matchDate);

              return (
                <article
                  key={item.prediction.id || `${item.rank}-${item.homeTeam}`}
                  className={`grid grid-cols-1 md:grid-cols-[56px_minmax(0,1.5fr)_minmax(0,1fr)_180px_150px] items-start md:items-center gap-3 md:gap-4 px-4 py-3.5 hover:bg-muted/25 transition-colors border-l-2 ${
                    item.poissonConfidence >= 80 ? 'border-l-emerald-500' : 'border-l-transparent'
                  }`}
                >
                  <div className="flex md:flex-col items-center md:items-start justify-between gap-2 font-mono tabular-nums">
                    <span className="text-xs font-extrabold text-primary">
                      #{String(item.rank).padStart(2, '0')}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{kickoffText}</span>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] text-muted-foreground truncate">
                      {item.league}
                    </div>
                    <Link
                      to={`/predict/${matchSlug}`}
                      aria-label={`View ${item.homeTeam} vs ${item.awayTeam} full match intelligence and xG stats`}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                        <TeamLogo team={item.homeTeam} logoUrl={item.prediction.home_logo} league={item.league} size="xs" />
                        <span>{item.homeTeam}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">vs</span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                        <TeamLogo team={item.awayTeam} logoUrl={item.prediction.away_logo} league={item.league} size="xs" />
                        <span>{item.awayTeam}</span>
                      </span>
                    </Link>
                  </div>

                  <div className="flex items-baseline md:flex-col justify-between gap-1.5 min-w-0">
                    <span className="text-xs font-bold text-foreground truncate" title={item.recommendedMarket}>
                      {item.recommendedMarket}
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-primary">
                      {item.poissonProbPct}% Poisson est.
                    </span>
                  </div>

                  <div className="w-full space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-muted-foreground font-sans">Model Score</span>
                      <span className="font-bold text-emerald-800 dark:text-emerald-300">
                        {item.poissonConfidence}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden" aria-hidden="true">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                        style={{ width: `${item.poissonConfidence}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-muted-foreground">
                      <span>Est. xG {item.homeXG.toFixed(2)}–{item.awayXG.toFixed(2)}</span>
                      <span>Top {item.topScoreline}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 w-full md:w-auto">
                    <Link
                      to={`/predict/${matchSlug}`}
                      className="flex-1 md:flex-initial min-h-[40px] md:min-h-[34px] inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-md border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      <span>Match Analysis</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setInspectedMatch(item.prediction)}
                      aria-label={`Inspect Bivariate Poisson analytics for ${item.homeTeam} vs ${item.awayTeam}`}
                      className="min-h-[40px] min-w-[40px] md:min-h-[34px] md:min-w-[34px] inline-flex items-center justify-center p-1.5 rounded-md border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {inspectedMatch && (
        <Suspense fallback={null}>
          <MatchAnalyticsModal
            prediction={inspectedMatch}
            open={Boolean(inspectedMatch)}
            onClose={() => setInspectedMatch(null)}
          />
        </Suspense>
      )}
    </section>
  );
};

export default DailyTopFiveBestBets;
