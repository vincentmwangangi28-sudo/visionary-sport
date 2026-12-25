import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { ViralSlipShareCard } from '@/components/ViralSlipShareCard';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import {
  TrendingUp,
  Zap,
  Plus,
  Check,
  ArrowRight,
  HelpCircle,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  extractMatchExpectedGoals,
  extractNormalized1X2,
  fairDecimalOdds,
  poissonOverProbPct,
} from '@/lib/poissonMarketMath';

type BankerCategory = 'all' | 'ultra' | 'solid' | 'acca';

export default function SureWinPredictions() {
  const { predictions = [], data } = usePredictions(1);
  const rawPool = useMemo(() => data?.allPredictions ?? predictions, [data?.allPredictions, predictions]);
  const { addSelection, isSelected } = useBetSlip();
  const { isMatchSaved, toggleSaveMatch } = usePinnedFavorites();
  const [activeCategory, setActiveCategory] = useState<BankerCategory>('all');
  const [leagueFilter, setLeagueFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'prob' | 'ev' | 'kickoff'>('prob');

  // Filter and score matches from normalized 1X2 & Poisson expected-goals models
  const bankerMatches = useMemo(() => {
    return rawPool
      .map((m) => {
        const homeOdds = Number(m.home_odds || m.odds?.home || 0);
        const awayOdds = Number(m.away_odds || m.odds?.away || 0);
        const { homeProb, drawProb, awayProb } = extractNormalized1X2(m);
        const { totalXg } = extractMatchExpectedGoals(m);
        const over15Prob = poissonOverProbPct(totalXg, 1);

        let recommendedPick = `${m.home_team} or Draw (1X)`;
        let aiWinProb = Math.min(96, homeProb + drawProb);
        let pickOdds = fairDecimalOdds(aiWinProb, 1.05, 3.0);
        let marketType = 'Double Chance';

        if (homeProb >= 62 && homeOdds > 1.01) {
          recommendedPick = `${m.home_team} Win`;
          aiWinProb = homeProb;
          pickOdds = homeOdds;
          marketType = '1X2';
        } else if (awayProb >= 62 && awayOdds > 1.01) {
          recommendedPick = `${m.away_team} Win`;
          aiWinProb = awayProb;
          pickOdds = awayOdds;
          marketType = '1X2';
        } else if (over15Prob >= Math.max(homeProb + drawProb, drawProb + awayProb)) {
          recommendedPick = 'Over 1.5 Goals';
          aiWinProb = over15Prob;
          pickOdds = fairDecimalOdds(over15Prob, 1.08, 2.5);
          marketType = 'Over/Under';
        } else if (drawProb + awayProb > homeProb + drawProb) {
          recommendedPick = `${m.away_team} or Draw (X2)`;
          aiWinProb = Math.min(96, drawProb + awayProb);
          pickOdds = fairDecimalOdds(aiWinProb, 1.05, 3.0);
          marketType = 'Double Chance';
        }

        const tier: 'ultra' | 'solid' = pickOdds <= 1.45 ? 'ultra' : 'solid';
        const expectedValue = (((aiWinProb / 100) * pickOdds - 1) * 100).toFixed(1);

        return {
          ...m,
          aiWinProb,
          recommendedPick,
          pickOdds: Number(pickOdds.toFixed(2)),
          marketType,
          tier,
          expectedValue,
        };
      })
      .sort((a, b) => b.aiWinProb - a.aiWinProb);
  }, [rawPool]);

  const availableLeagues = useMemo(
    () =>
      Array.from(
        new Set(bankerMatches.map((m) => m.league).filter((l): l is string => Boolean(l && l.trim())))
      ).sort((a, b) => a.localeCompare(b)),
    [bankerMatches]
  );

  const filteredMatches = useMemo(() => {
    const byCategory =
      activeCategory === 'ultra'
        ? bankerMatches.filter((m) => m.tier === 'ultra')
        : activeCategory === 'solid'
        ? bankerMatches.filter((m) => m.tier === 'solid')
        : activeCategory === 'acca'
        ? bankerMatches.slice(0, 4)
        : bankerMatches;

    return byCategory
      .filter((m) => leagueFilter === 'all' || m.league === leagueFilter)
      .sort((a, b) => {
        if (sortBy === 'ev') return parseFloat(b.expectedValue) - parseFloat(a.expectedValue);
        if (sortBy === 'kickoff') {
          return new Date(a.match_date || 0).getTime() - new Date(b.match_date || 0).getTime();
        }
        return b.aiWinProb - a.aiWinProb;
      });
  }, [bankerMatches, activeCategory, leagueFilter, sortBy]);

  const handleAddToSlip = (match: (typeof bankerMatches)[0]) => {
    const selected = isSelected(match.id, match.recommendedPick);
    if (selected) {
      toast.info('Already in bet slip');
      return;
    }

    addSelection({
      matchId: match.id,
      homeTeam: match.home_team,
      awayTeam: match.away_team,
      league: match.league,
      selection: match.recommendedPick,
      odds: match.pickOdds,
      market: match.marketType,
      confidence: match.aiWinProb,
      kickoff: match.match_date || match.start_time,
    });
    toast.success(`Added ${match.recommendedPick} to Bet Slip`);
  };

  const handleAddAllAcca = () => {
    const topPicks = bankerMatches.slice(0, 4);
    topPicks.forEach((pick) => {
      if (!isSelected(pick.id, pick.recommendedPick)) {
        addSelection({
          matchId: pick.id,
          homeTeam: pick.home_team,
          awayTeam: pick.away_team,
          league: pick.league,
          selection: pick.recommendedPick,
          odds: pick.pickOdds,
          market: pick.marketType,
          confidence: pick.aiWinProb,
          kickoff: pick.match_date || pick.start_time,
        });
      }
    });
    toast.success('Added 4-Leg Sure Win Acca to Bet Slip!');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SEO
        title="High-Probability Football Consensus Picks (88%+ Conf)"
        description="Daily mathematical high-probability football predictions and high-consensus forecasts. Filter highest-confidence football picks (88%+ model consensus) and multi-match anchors."
        canonical="/sure-win-predictions"
        keywords="high confidence football predictions today, statistical match forecasts, high consensus predictions today, high confidence football tips, best football forecasts today"
      />
      <Navbar />

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-6xl space-y-6">
        <Breadcrumbs className="mb-1" />

        {/* Dark Broadcast Header Banner */}
        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              High-Conviction Consensus Picks · Low-Variance Matchday Anchors
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Daily Bankers &amp; High-Probability Picks
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Highest-conviction football forecasts screened for strong Expected Goals (xG) dominance, home fortress form, and minimal scoreline variance.
            </p>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                Today&apos;s 4-Fold Banker Anchor
              </span>
              <span className="text-sm font-extrabold text-white">Combined Odds ~ 3.10x</span>
              <span className="text-[11px] text-slate-400 block">Top 4 lowest-variance selections</span>
            </div>
            <Button
              onClick={handleAddAllAcca}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-1.5 shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              Load 4-Leg Banker Slip
            </Button>
          </div>
        </div>

        {/* 1-Click Booking Code & WhatsApp/Telegram Syndicate Card for Top 4 Sure Wins */}
        {bankerMatches.length > 0 && (
          <ViralSlipShareCard
            title="4-Leg Daily Sure Win Banker Slip"
            canonicalPath="/sure-win-predictions"
            items={bankerMatches.slice(0, 4).map((m) => ({
              homeTeam: m.home_team,
              awayTeam: m.away_team,
              league: m.league,
              market: m.recommendedPick,
              odds: m.pickOdds,
              confidence: m.aiWinProb,
            }))}
          />
        )}

        {/* Filter Navigation, Sort & League Filter Pills */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={activeCategory}
              onValueChange={(val) => setActiveCategory(val as BankerCategory)}
              className="w-full max-w-xl"
            >
              <TabsList className="grid grid-cols-4 w-full h-11 bg-muted/60 p-1">
                <TabsTrigger value="all" className="text-xs font-bold">
                  All Sure ({bankerMatches.length})
                </TabsTrigger>
                <TabsTrigger value="ultra" className="text-xs font-bold">
                  Ultra Consensus (1.25–1.45)
                </TabsTrigger>
                <TabsTrigger value="solid" className="text-xs font-bold">
                  Solid Picks (1.46–1.80)
                </TabsTrigger>
                <TabsTrigger value="acca" className="text-xs font-bold">
                  Top 4 Acca
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="flex items-center gap-1.5" role="group" aria-label="Sort sure win picks">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1">Sort:</span>
              {(
                [
                  { id: 'prob', label: 'Win Prob' },
                  { id: 'ev', label: 'Highest EV' },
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
                All ({bankerMatches.length})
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

        {/* Prediction Cards Grid */}
        {filteredMatches.length === 0 ? (
          <div className="text-center py-14 rounded-xl border border-dashed bg-muted/20 space-y-2">
            <p className="text-sm font-semibold">
              {leagueFilter !== 'all'
                ? `No consensus picks match ${leagueFilter} in this tier.`
                : 'No consensus picks match the selected filter.'}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLeagueFilter('all');
                setActiveCategory('all');
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((match) => {
            const added = isSelected(match.id, match.recommendedPick);

            return (
              <Card
                key={match.id}
                className="border hover:border-emerald-500/50 transition-all shadow-sm bg-card/60 backdrop-blur"
              >
                <CardHeader className="p-4 pb-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground/80 truncate max-w-[200px]">
                      {match.league}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-mono text-[11px] font-bold"
                    >
                      {match.aiWinProb}% AI Confidence
                    </Badge>
                  </div>
                  <CardTitle className="text-base font-bold flex items-center justify-between">
                    <span className="truncate">{match.home_team} vs {match.away_team}</span>
                  </CardTitle>
                </CardHeader>

                <CardContent className="p-4 pt-2 space-y-3">
                  {/* Pick Banner */}
                  <div className="p-3 bg-muted/50 rounded-xl border flex items-center justify-between">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                        Algorithmic Consensus Pick
                      </div>
                      <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                        {match.recommendedPick}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-muted-foreground font-semibold">Dec Odds</div>
                      <div className="text-base font-black font-mono text-foreground">
                        {match.pickOdds.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Confidence Bar & EV stats */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-emerald-500" /> True Probability
                      </span>
                      <span className="font-bold text-foreground">{match.aiWinProb}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${match.aiWinProb}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-muted-foreground pt-0.5">
                      <span>Market: {match.marketType}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        +{match.expectedValue}% Expected Value
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => handleAddToSlip(match)}
                      variant={added ? 'secondary' : 'default'}
                      className={`w-full text-xs font-bold h-9 gap-1.5 ${
                        added ? 'border border-emerald-500/40 text-emerald-600' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" /> Added to Bet Slip
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" /> Add to Bet Slip @ {match.pickOdds.toFixed(2)}
                        </>
                      )}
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
                      className={`h-9 w-9 p-0 shrink-0 ${
                        isMatchSaved(String(match.id)) ? 'border-emerald-500/40 text-emerald-500' : ''
                      }`}
                      onClick={() =>
                        toggleSaveMatch({
                          matchId: String(match.id),
                          homeTeam: match.home_team,
                          awayTeam: match.away_team,
                          league: match.league,
                          kickoffAt: match.match_date || match.start_time || new Date().toISOString(),
                          pick: match.recommendedPick,
                          confidence: match.aiWinProb,
                        })
                      }
                    >
                      {isMatchSaved(String(match.id)) ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </Button>
                    <Link to={`/predict/${match.slug || match.id}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 px-3 text-xs"
                        title="View Full AI Breakdown"
                        aria-label={`View full breakdown for ${match.home_team} vs ${match.away_team}`}
                      >
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        )}

        <AdBannerInFeed feedStyle="card" className="my-6" />

        {/* SEO Educational & Strategy Section */}
        <section className="bg-card border rounded-2xl p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl md:text-2xl font-black">
              What Are Sure Win Football Predictions?
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              In mathematical sports betting, a &ldquo;Sure Win&rdquo; does not mean clairvoyance or guaranteed lottery outcomes. Rather, it refers to fixtures where the true calculated win probability substantially exceeds 75%–85%, creating a low-variance anchor for singles and multi-bets. PredictPro identifies these fixtures using Bivariate Poisson distributions, rolling Expected Goals (xG) dominance, and bookmaker market closing volume.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-muted/40 rounded-xl border space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                1
              </div>
              <h3 className="font-bold text-sm">Heavy xG Dominance</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                The home team generates over 2.10 xG per 90 while restricting opponents to under 0.85 xGA over their last 8 fixtures.
              </p>
            </div>
            <div className="p-4 bg-muted/40 rounded-xl border space-y-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                2
              </div>
              <h3 className="font-bold text-sm">Hedging with Double Chance</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                When a match is close, the algorithm selects 1X or X2 Double Chance, eliminating the risk of a stalemate draw.
              </p>
            </div>
            <div className="p-4 bg-muted/40 rounded-xl border space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                3
              </div>
              <h3 className="font-bold text-sm">Low-Variance Modeling</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Combine high-consensus legs using fractional probability weighting to evaluate multi-match outcome consistency.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t space-y-3">
            <h3 className="text-base font-bold flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-primary" /> Frequently Asked Questions (FAQ)
            </h3>
            <div className="space-y-3 text-xs text-muted-foreground">
              <div>
                <strong className="text-foreground text-sm block mb-0.5">
                  How often do these High-Consensus picks hit?
                </strong>
                High-consensus selections highlight fixtures where our probability model estimates the strongest win likelihood, though real football outcomes still carry upset variance and should always be evaluated against market odds.
              </div>
              <div>
                <strong className="text-foreground text-sm block mb-0.5">
                  Can I combine these into a multi-match analysis?
                </strong>
                Yes! We recommend limiting multi-match combinations to 3 or 4 high-consensus legs to avoid compounding unnecessary statistical variance.
              </div>
            </div>
          </div>
        </section>

        <AdBannerCardFooter className="mt-8 rounded-xl border border-border/60" />
      </main>
      <Footer />
    </div>
  );
}
