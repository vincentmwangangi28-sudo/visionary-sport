import React, { Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip, encodeSlipToParam } from '@/hooks/useBetSlip';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { TeamLogo } from '@/components/TeamLogo';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { hapticService } from '@/services/hapticService';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';

const MatchAnalyticsModal = lazyWithRetry(() =>
  import('@/components/MatchAnalyticsModal').then((m) => ({ default: m.MatchAnalyticsModal }))
);
import {
  selectDailyTop5BestBets,
  type BestBetMarketScope,
  type DailyBestBetItem,
} from '@/services/dailyTopFiveSelector';
import type { Prediction } from '@/types/prediction';
import { Check, Plus, Eye, Layers, RotateCcw, Share2 } from 'lucide-react';

export const DailyTopFiveBestBets: React.FC = () => {
  const { data, isLoading } = usePredictions(1);
  const { addSelection, isInSlip, setIsOpen } = useBetSlip();
  const { formatOdds, formatKickoff } = useUserPreferences();

  const [marketScope, setMarketScope] = useState<BestBetMarketScope>('all');
  const [minConfidence, setMinConfidence] = useState<number>(65);
  const [inspectedMatch, setInspectedMatch] = useState<Prediction | null>(null);
  const [copiedTopFive, setCopiedTopFive] = useState(false);

  const sourcePool = useMemo(
    () => data?.allPredictions ?? data?.predictions ?? [],
    [data?.allPredictions, data?.predictions]
  );

  const topFiveBets = useMemo(
    () =>
      selectDailyTop5BestBets(sourcePool, {
        marketScope,
        minConfidence,
      }),
    [sourcePool, marketScope, minConfidence]
  );

  const handleAddSinglePick = (item: DailyBestBetItem) => {
    hapticService.selection();
    addSelection({
      matchId: item.prediction.id,
      match: `${item.homeTeam} vs ${item.awayTeam}`,
      homeTeam: item.homeTeam,
      awayTeam: item.awayTeam,
      league: item.league,
      matchDate: item.matchDate,
      market: item.recommendedMarket,
      odds: item.marketOdds,
      confidence: item.poissonConfidence,
    });
    import('sonner')
      .then(({ toast }) =>
        toast.success(
          `Added ${item.homeTeam} vs ${item.awayTeam} (${item.recommendedMarket} @${item.marketOdds.toFixed(2)})`
        )
      )
      .catch(() => {});
  };

  const handleLoadAllFive = () => {
    if (topFiveBets.length === 0) return;
    hapticService.success();
    topFiveBets.forEach((item) => {
      addSelection({
        matchId: item.prediction.id,
        match: `${item.homeTeam} vs ${item.awayTeam}`,
        homeTeam: item.homeTeam,
        awayTeam: item.awayTeam,
        league: item.league,
        matchDate: item.matchDate,
        market: item.recommendedMarket,
        odds: item.marketOdds,
        confidence: item.poissonConfidence,
      });
    });
    setIsOpen(true);
    import('sonner')
      .then(({ toast }) =>
        toast.success(`Loaded Daily Top ${topFiveBets.length} Best Bets into your Bet Slip`)
      )
      .catch(() => {});
  };

  const combinedAccaOdds = useMemo(
    () => topFiveBets.reduce((acc, item) => acc * item.marketOdds, 1),
    [topFiveBets]
  );

  const topFiveSharePayload = useMemo(() => {
    if (topFiveBets.length === 0) return { url: 'https://www.predictpro.guru/', whatsappHref: '#', text: '' };
    const encoded = encodeSlipToParam(
      topFiveBets.map((item) => ({
        homeTeam: item.homeTeam,
        awayTeam: item.awayTeam,
        league: item.league,
        market: item.recommendedMarket,
        odds: item.marketOdds,
        confidence: item.poissonConfidence,
      }))
    );
    const shareUrl = buildCanonicalShareUrl('/', { slip: encoded || undefined });
    const lines = topFiveBets
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.homeTeam} vs ${item.awayTeam} — ${item.recommendedMarket} @${item.marketOdds.toFixed(2)} (${item.poissonConfidence}% AI)`
      )
      .join('\n');
    const text = `⚽ PredictPro Daily Top ${topFiveBets.length} Best Bets (${combinedAccaOdds.toFixed(2)}x Combined Odds)\n\n${lines}\n\n👇 Tap to auto-load this slip:\n${shareUrl}`;
    return {
      url: shareUrl,
      text,
      whatsappHref: `https://wa.me/?text=${encodeURIComponent(text)}`,
    };
  }, [topFiveBets, combinedAccaOdds]);

  const handleShareTopFive = async () => {
    if (!topFiveSharePayload.text) return;
    hapticService.selection();
    try {
      await navigator.clipboard.writeText(topFiveSharePayload.text);
      setCopiedTopFive(true);
      setTimeout(() => setCopiedTopFive(false), 2000);
      import('sonner')
        .then(({ toast }) => toast.success('Copied Top 5 Best Bets slip & referral link!'))
        .catch(() => {});
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="section-daily-top-5"
      aria-label="Daily Top 5 Best Bets"
      className="container mx-auto max-w-7xl px-4 sm:px-6 pt-5"
    >
      <div className="space-y-4">
        {/* Header & Interactive Filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-3.5 border-b border-border">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-primary">Dixon-Coles Bivariate Poisson</span>
              <span aria-hidden="true">·</span>
              <span>6×6 Score Matrix</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Top 5 Ranked by Confidence</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
              Daily Top 5 Best Bets
            </h2>
            <p className="text-xs text-muted-foreground">
              Click any card to inspect full xG telemetry or tap Add Pick to build your slip.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Market Scope Filter */}
            <div
              className="flex items-center gap-1 p-1 bg-muted/60 rounded-lg"
              role="group"
              aria-label="Filter Daily Top 5 market scope"
            >
              {(
                [
                  { id: 'all', label: 'All Markets' },
                  { id: '1x2', label: '1X2 Result' },
                  { id: 'goals', label: 'Goals & BTTS' },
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

            {/* Minimum Confidence Threshold */}
            <div
              className="flex items-center gap-1 p-1 bg-muted/60 rounded-lg"
              role="group"
              aria-label="Minimum Bivariate Poisson confidence"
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

            {topFiveBets.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleLoadAllFive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Load Top {topFiveBets.length} ({combinedAccaOdds.toFixed(2)}x)
                  </span>
                </button>
                <a
                  href={topFiveSharePayload.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share Daily Top 5 Best Bets on WhatsApp"
                  title="Share Top 5 on WhatsApp"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 transition-colors shrink-0"
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
                  </svg>
                </a>
                <button
                  type="button"
                  onClick={handleShareTopFive}
                  aria-label="Copy Daily Top 5 Best Bets slip link"
                  title="Copy Top 5 slip link"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                >
                  {copiedTopFive ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading && topFiveBets.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" aria-busy="true">
            {[0, 1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className="h-[222px] rounded-lg border border-border bg-muted/30 animate-pulse p-3"
              />
            ))}
          </div>
        ) : topFiveBets.length === 0 ? (
          <div className="py-8 px-4 text-center space-y-2 rounded-lg border border-border bg-muted/20">
            <p className="text-sm font-semibold text-foreground">
              No active fixtures meet the {minConfidence}%+ Bivariate Poisson confidence threshold.
            </p>
            <p className="text-xs text-muted-foreground">
              Lower the confidence threshold or switch back to All Markets to inspect today&apos;s top ranked picks.
            </p>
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
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topFiveBets.map((item) => {
              const matchTitle = `${item.homeTeam} vs ${item.awayTeam}`;
              const alreadyAdded = isInSlip(matchTitle, item.recommendedMarket);

              return (
                <article
                  key={item.prediction.id || `${item.rank}-${item.homeTeam}`}
                  className="min-h-[222px] rounded-xl border border-border bg-card p-3.5 flex flex-col justify-between gap-3 hover:border-primary/45 hover:shadow-xs transition-all"
                >
                  <div className="space-y-2.5">
                    {/* Rank · Competition · Kickoff (Unboxed Metadata) */}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="truncate">
                        <strong className="font-mono text-foreground">#{String(item.rank).padStart(2, '0')}</strong>
                        <span aria-hidden="true"> · </span>
                        <span>{item.league}</span>
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatKickoff(item.matchDate, { includeWeekday: false, includeDate: false, includeTimezone: false })}
                      </span>
                    </div>

                    {/* Teams (Direct SEO link to full match analysis) */}
                    <Link
                      to={`/predict/${formatMatchSlug(item.homeTeam, item.awayTeam, item.matchDate)}`}
                      aria-label={`View ${item.homeTeam} vs ${item.awayTeam} full prediction and xG stats`}
                      className="block space-y-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                        <TeamLogo team={item.homeTeam} logoUrl={item.prediction.home_logo} league={item.league} size="xs" />
                        <span className="truncate">{item.homeTeam}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                        <TeamLogo team={item.awayTeam} logoUrl={item.prediction.away_logo} league={item.league} size="xs" />
                        <span className="truncate">{item.awayTeam}</span>
                      </div>
                    </Link>

                    {/* Selection & Odds */}
                    <div className="pt-2 border-t border-border flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-foreground truncate" title={item.recommendedMarket}>
                        {item.recommendedMarket}
                      </span>
                      <span className="font-mono tabular-nums text-sm font-bold text-primary shrink-0">
                        {formatOdds(item.marketOdds)}
                      </span>
                    </div>

                    {/* Bivariate Poisson Confidence Rating & xG Telemetry */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-muted-foreground">Poisson Conf.</span>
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
                        <span>xG {item.homeXG.toFixed(2)}–{item.awayXG.toFixed(2)}</span>
                        <span>Score {item.topScoreline}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddSinglePick(item)}
                      className={`flex-1 min-h-[32px] inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md border text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        alreadyAdded
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card hover:bg-muted border-border text-foreground'
                      }`}
                    >
                      {alreadyAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>In Slip</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Pick</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectedMatch(item.prediction)}
                      aria-label={`Inspect Bivariate Poisson analytics for ${item.homeTeam} vs ${item.awayTeam}`}
                      className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center p-1.5 rounded-md border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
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
