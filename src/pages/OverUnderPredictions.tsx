import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { ViralSlipShareCard } from '@/components/ViralSlipShareCard';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { TelegramPromoBanner } from '@/components/TelegramPromoBanner';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import {
  Zap,
  Calendar,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  extractMatchExpectedGoals,
  poissonOverProbPct,
} from '@/lib/poissonMarketMath';

type GoalMarket = 'over25' | 'under25' | 'over15' | 'over35';

const MARKET_TITLES: Record<GoalMarket, { label: string; tag: string; avgOdds: number }> = {
  over25: { label: 'Over 2.5 Goals', tag: 'High-Tempo Matches (>2.5 Goals Expected)', avgOdds: 1.85 },
  under25: { label: 'Under 2.5 Goals', tag: 'Defensive Grinds (<2.5 Goals Projected)', avgOdds: 1.95 },
  over15: { label: 'Over 1.5 Goals', tag: 'High-Probability Multi-Bet Bankers', avgOdds: 1.32 },
  over35: { label: 'Over 3.5 Goals', tag: 'End-to-End Shootouts (>3.5 Goals)', avgOdds: 3.10 },
};

export default function OverUnderPredictions() {
  const { predictions = [], data } = usePredictions(1);
  const rawPool = useMemo(() => data?.allPredictions ?? predictions, [data?.allPredictions, predictions]);
  const { addSelection } = useBetSlip();
  const { isMatchSaved, toggleSaveMatch } = usePinnedFavorites();
  const [activeMarket, setActiveMarket] = useState<GoalMarket>('over25');
  const [leagueFilter, setLeagueFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'prob' | 'kickoff' | 'xg'>('prob');

  // Exact Poisson goal probabilities derived from match expected goals (xG)
  const processedMatches = useMemo(() => {
    return rawPool.map((m) => {
      const { homeXg, awayXg, totalXg } = extractMatchExpectedGoals(m);
      const over15Prob = poissonOverProbPct(totalXg, 1);
      const over25Prob = poissonOverProbPct(totalXg, 2);
      const under25Prob = 100 - over25Prob;
      const over35Prob = poissonOverProbPct(totalXg, 3);

      return {
        ...m,
        over25Prob,
        under25Prob,
        over15Prob,
        over35Prob,
        xGHome: homeXg.toFixed(2),
        xGAway: awayXg.toFixed(2),
        totalXG: totalXg.toFixed(2),
      };
    });
  }, [rawPool]);

  const availableLeagues = useMemo(
    () =>
      Array.from(
        new Set(processedMatches.map((m) => m.league).filter((l): l is string => Boolean(l && l.trim())))
      ).sort((a, b) => a.localeCompare(b)),
    [processedMatches]
  );

  const filteredMatches = useMemo(() => {
    const getProb = (m: (typeof processedMatches)[0]) => {
      if (activeMarket === 'over25') return m.over25Prob;
      if (activeMarket === 'under25') return m.under25Prob;
      if (activeMarket === 'over15') return m.over15Prob;
      return m.over35Prob;
    };
    return processedMatches
      .filter((m) => leagueFilter === 'all' || m.league === leagueFilter)
      .sort((a, b) => {
        if (sortBy === 'kickoff') {
          return new Date(a.match_date || 0).getTime() - new Date(b.match_date || 0).getTime();
        }
        if (sortBy === 'xg') {
          return parseFloat(b.totalXG) - parseFloat(a.totalXG);
        }
        return getProb(b) - getProb(a);
      });
  }, [processedMatches, activeMarket, leagueFilter, sortBy]);

  const topGoalAccaItems = useMemo(() => {
    const label = MARKET_TITLES[activeMarket].label;
    const odds = MARKET_TITLES[activeMarket].avgOdds;
    return filteredMatches.slice(0, 4).map((m) => {
      const prob =
        activeMarket === 'over25'
          ? m.over25Prob
          : activeMarket === 'under25'
            ? m.under25Prob
            : activeMarket === 'over15'
              ? m.over15Prob
              : m.over35Prob;
      return {
        homeTeam: m.home_team,
        awayTeam: m.away_team,
        league: m.league,
        market: label,
        odds,
        confidence: prob,
      };
    });
  }, [filteredMatches, activeMarket]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SEO
        title="Over 2.5 Goals & O/U 2.5 AI Predictions | PredictPro"
        description="Daily Over 2.5, Under 2.5, and Under 3.5 goals football predictions powered by Bivariate Poisson goal expectancy and combined xG across 115+ leagues."
        canonical="/over-under-predictions"
        keywords="over 2.5 goals predictions today, under 2.5 tips, over 1.5 predictions, under 3.5 goals predictions, multigoals 2-4 tips, poisson over under tips"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'How does PredictPro calculate Over and Under 2.5 goals probabilities?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'PredictPro derives home and away Expected Goals (xG) for each fixture and runs a Bivariate Poisson distribution to calculate exact probabilities for Over 1.5, Over 2.5, Under 2.5, and Over 3.5 total goals.',
              },
            },
            {
              '@type': 'Question',
              name: 'Which leagues are included in daily Over/Under goal analytics?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Coverage spans 115+ global leagues including the Premier League, UEFA Champions League, La Liga, Serie A, Bundesliga, FKF Kenyan Premier League, and MLS.',
              },
            },
            {
              '@type': 'Question',
              name: 'Are Over/Under goal forecasts free to browse?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. All daily Over/Under goal probability tables, league filters, and xG projections are free to explore for educational and statistical research.',
              },
            },
          ],
        }}
      />
      <Navbar />

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-6xl space-y-6">
        <Breadcrumbs className="mb-1" />

        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Total Goals Expectancy · Bivariate Poisson Goal Line
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-[11px] font-mono text-slate-400">Over/Under 1.5, 2.5 &amp; 3.5</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Over / Under 2.5 Goals Predictions
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
                Scan high-scoring fixtures and tight defensive low-blocks ranked by true Bivariate Poisson goal expectancy (xG) across 115+ leagues worldwide.
              </p>
            </div>
          </div>

          {/* Market Filter Bar */}
          <div className="pt-2 border-t border-slate-800">
            <Tabs
              value={activeMarket}
              onValueChange={(val) => setActiveMarket(val as GoalMarket)}
              className="w-full max-w-2xl"
            >
              <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-10 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <TabsTrigger value="over25" className="text-xs font-bold data-[state=active]:bg-emerald-500 data-[state=active]:text-slate-950 text-slate-300">
                  Over 2.5
                </TabsTrigger>
                <TabsTrigger value="under25" className="text-xs font-bold data-[state=active]:bg-emerald-500 data-[state=active]:text-slate-950 text-slate-300">
                  Under 2.5
                </TabsTrigger>
                <TabsTrigger value="over15" className="text-xs font-bold data-[state=active]:bg-emerald-500 data-[state=active]:text-slate-950 text-slate-300">
                  Over 1.5 (Banker)
                </TabsTrigger>
                <TabsTrigger value="over35" className="text-xs font-bold data-[state=active]:bg-emerald-500 data-[state=active]:text-slate-950 text-slate-300">
                  Over 3.5 (High Odds)
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Active Market Subheader, Sort & League Filter Pills */}
        <div className="space-y-3">
          <div className="p-4 rounded-xl border bg-muted/30 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-foreground block">{MARKET_TITLES[activeMarket].tag}</span>
              <span className="text-muted-foreground">
                Showing {Math.min(18, filteredMatches.length)} of {filteredMatches.length} fixtures
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1" role="group" aria-label="Sort goal line fixtures">
                {(
                  [
                    { id: 'prob', label: 'Highest Prob' },
                    { id: 'xg', label: 'Total xG' },
                    { id: 'kickoff', label: 'Kickoff' },
                  ] as const
                ).map((opt) => (
                  <Button
                    key={opt.id}
                    type="button"
                    size="sm"
                    variant={sortBy === opt.id ? 'default' : 'outline'}
                    aria-pressed={sortBy === opt.id}
                    onClick={() => setSortBy(opt.id)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
              <Badge variant="outline" className="font-mono font-bold">
                Avg Market Odds: ~{MARKET_TITLES[activeMarket].avgOdds.toFixed(2)}
              </Badge>
            </div>
          </div>

          {availableLeagues.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by league">
              <Button
                type="button"
                size="sm"
                variant={leagueFilter === 'all' ? 'secondary' : 'outline'}
                aria-pressed={leagueFilter === 'all'}
                onClick={() => setLeagueFilter('all')}
                className="h-7 px-2.5 text-xs"
              >
                All ({processedMatches.length})
              </Button>
              {availableLeagues.map((league) => (
                <Button
                  key={league}
                  type="button"
                  size="sm"
                  variant={leagueFilter === league ? 'secondary' : 'outline'}
                  aria-pressed={leagueFilter === league}
                  onClick={() => setLeagueFilter(league)}
                  className="h-7 px-2.5 text-xs"
                >
                  {league}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Viral 4-Fold Goal Line Booking Code & Auto-Load Slip Card */}
        {topGoalAccaItems.length > 0 && (
          <ViralSlipShareCard
            title={`4-Leg ${MARKET_TITLES[activeMarket].label} Accumulator Slip`}
            items={topGoalAccaItems}
            canonicalPath="/over-under-predictions"
          />
        )}

        {/* Fixtures List */}
        <div className="space-y-4">
          {filteredMatches.length === 0 ? (
            <div className="text-center py-14 rounded-xl border border-dashed bg-muted/20 space-y-2">
              <p className="text-sm font-semibold">No fixtures match {leagueFilter}.</p>
              <Button variant="outline" size="sm" onClick={() => setLeagueFilter('all')}>
                Reset League Filter
              </Button>
            </div>
          ) : null}
          {filteredMatches.slice(0, 18).map((match, i) => {
            const prob =
              activeMarket === 'over25'
                ? match.over25Prob
                : activeMarket === 'under25'
                  ? match.under25Prob
                  : activeMarket === 'over15'
                    ? match.over15Prob
                    : match.over35Prob;

            const selectionLabel = MARKET_TITLES[activeMarket].label;
            const odds = MARKET_TITLES[activeMarket].avgOdds;
            const matchSlug = formatMatchSlug(match.home_team, match.away_team, match.match_date);

            return (
              <React.Fragment key={match.id || i}>
              <Card className="border bg-card hover:border-primary/40 transition-all">
                <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">{match.league}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(match.match_date || Date.now()).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <Link
                      to={`/predict/${matchSlug}`}
                      className="block text-base sm:text-lg font-black text-foreground hover:text-primary transition-colors truncate"
                    >
                      {match.home_team} vs {match.away_team}
                    </Link>
                    <div className="text-xs text-muted-foreground flex items-center gap-3">
                      <span>Combined xG: <strong>{match.totalXG}</strong></span>
                      <span>Home xG: <strong>{match.xGHome}</strong></span>
                      <span>Away xG: <strong>{match.xGAway}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {/* Probability Bar */}
                    <div className="text-right">
                      <div className="text-xl font-black text-emerald-500 font-mono">
                        {prob}%
                      </div>
                      <div className="w-24 h-2 bg-muted rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${prob}%` }}
                        />
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="gap-1.5 font-bold text-xs"
                      onClick={() => {
                        addSelection({
                          match: `${match.home_team} vs ${match.away_team}`,
                          homeTeam: match.home_team,
                          awayTeam: match.away_team,
                          league: match.league,
                          market: selectionLabel,
                          odds,
                          confidence: prob,
                        });
                        toast.success(`Added ${selectionLabel} to slip!`);
                      }}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {selectionLabel} ({odds})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-pressed={isMatchSaved(String(match.id))}
                      aria-label={
                        isMatchSaved(String(match.id))
                          ? `Remove ${match.home_team} vs ${match.away_team} from Watchlist`
                          : `Save ${match.home_team} vs ${match.away_team} to Watchlist`
                      }
                      className={`h-8 w-8 p-0 shrink-0 ${
                        isMatchSaved(String(match.id)) ? 'border-emerald-500/40 text-emerald-500' : ''
                      }`}
                      onClick={() =>
                        toggleSaveMatch({
                          matchId: String(match.id),
                          homeTeam: match.home_team,
                          awayTeam: match.away_team,
                          league: match.league,
                          kickoffAt: match.match_date || new Date().toISOString(),
                          pick: selectionLabel,
                          confidence: prob,
                        })
                      }
                    >
                      {isMatchSaved(String(match.id)) ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
              {(i === 2 || i === 8) && i < filteredMatches.length - 1 && (
                <AdBannerInFeed feedStyle="card" />
              )}
              </React.Fragment>
            );
          })}
        </div>

        <TelegramPromoBanner
          shareUrl="https://www.predictpro.guru/over-under-predictions"
          shareTitle="Daily Over/Under 2.5 Goals xG probabilities on PredictPro"
          campaign="over_under"
          message="Get daily high-xG goals alerts on Telegram or share this slate on WhatsApp."
        />
        <AdBannerCardFooter className="rounded-xl border border-border" />
      </main>

      <Footer />
    </div>
  );
}
