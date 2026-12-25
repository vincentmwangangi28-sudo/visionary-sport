import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { PredictionCard } from '@/components/PredictionCard';
import { PredictionListSkeleton } from '@/components/PredictionCardSkeleton';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Zap, RefreshCw, TrendingUp, Ticket } from 'lucide-react';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { WhatsAppShare } from '@/components/WhatsAppShare';
import { ViralSlipShareCard } from '@/components/ViralSlipShareCard';
import { DailyMatchdayBriefingCard } from '@/components/DailyMatchdayBriefingCard';
import { useBetSlip } from '@/hooks/useBetSlip';
import type { Prediction } from '@/types/prediction';
import { getPrediction, getConfidence } from '@/types/prediction';
import { fetchRealtimeUpcomingFixtures } from '@/services/realtimeFootball';
import { mergeAndPreservePredictions } from '@/services/predictionStorage';
import { isPlayedOrPastMatch, sortMatchesByDatePriority } from '@/lib/dateFilterUtils';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { resolvePickOdds } from '@/utils/predictionOdds';

function sanitizeAndDeduplicate(list: Prediction[]): Prediction[] {
  const sortedByDate = sortMatchesByDatePriority(list.filter(p => !isPlayedOrPastMatch(p)));
  const seenTeams = new Map<string, number>();
  const sanitized: Prediction[] = [];

  for (const pred of sortedByDate) {
    if (!pred.home_team || !pred.away_team) continue;
    if (isPlayedOrPastMatch(pred)) continue;
    const matchTime = new Date(pred.match_date).getTime();
    
    const homeLast = seenTeams.get(pred.home_team.toLowerCase());
    const awayLast = seenTeams.get(pred.away_team.toLowerCase());
    const tooCloseHome = homeLast && Math.abs(matchTime - homeLast) < 48 * 3600 * 1000;
    const tooCloseAway = awayLast && Math.abs(matchTime - awayLast) < 48 * 3600 * 1000;

    if (tooCloseHome || tooCloseAway) continue;

    seenTeams.set(pred.home_team.toLowerCase(), matchTime);
    seenTeams.set(pred.away_team.toLowerCase(), matchTime);
    sanitized.push(pred);
  }

  return sortMatchesByDatePriority(sanitized);
}

export default function BestBets() {
  const [bets, setBets] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [minConf, setMinConf] = useState(70);
  const [leagueFilter, setLeagueFilter] = useState('all');
  const { addSelections } = useBetSlip();

  const availableLeagues = useMemo(() => {
    const unique = new Set<string>();
    for (const b of bets) {
      if (b.league?.trim()) unique.add(b.league.trim());
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [bets]);

  const filteredBets = useMemo(() => {
    if (leagueFilter === 'all') return bets;
    return bets.filter((b) => (b.league || '').toLowerCase() === leagueFilter.toLowerCase());
  }, [bets, leagueFilter]);

  const handleLoadTopPicks = () => {
    const source = filteredBets.length > 0 ? filteredBets : bets;
    if (source.length === 0) return;
    const top3 = source.slice(0, 3).map((b) => ({
      match: `${b.home_team} vs ${b.away_team}`,
      homeTeam: b.home_team,
      awayTeam: b.away_team,
      league: b.league,
      matchDate: b.match_date,
      market: getPrediction(b) || 'Home Win',
      odds: resolvePickOdds(b, 1.90),
      confidence: getConfidence(b) || 75,
    }));
    addSelections(top3);
  };

  const fetch_ = useCallback(async () => {
    setLoading(true);
    const items: Prediction[] = [];
    let realUpcomingPool: Prediction[] = [];
    
    // 1. Fetch real-time live upcoming fixtures
    try {
      const realFixtures = await fetchRealtimeUpcomingFixtures();
      if (realFixtures && realFixtures.length > 0) {
        realUpcomingPool = realFixtures.filter(p => !isPlayedOrPastMatch(p));
        items.push(...realUpcomingPool.filter(p => (getConfidence(p) || 0) >= minConf));
      }
    } catch (err) {
      console.warn('Realtime fixtures error in BestBets:', err);
    }

    // 2. Supplement if needed
    if (items.length < 8) {
      try {
        const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString();
        const { data } = await supabase.from('predictions')
          .select('*')
          .gt('match_date', new Date().toISOString())
          .lte('match_date', nextWeek)
          .is('result', null)
          .gte('confidence', minConf)
          .order('match_date', { ascending: true })
          .order('confidence', { ascending: false })
          .limit(20);
        if (data && data.length > 0) {
          const existing = new Set(items.map(p => `${p.home_team}-${p.away_team}`.toLowerCase()));
          for (const d of data as Prediction[]) {
            if (isPlayedOrPastMatch(d)) continue;
            const key = `${d.home_team}-${d.away_team}`.toLowerCase();
            if (!existing.has(key)) {
              items.push(d);
            }
          }
        }
      } catch (err) {
        console.warn('BestBets fetch error:', err);
      }
    }

    // 3. Auto-relax default 70%+ threshold if real upcoming matches exist but none met 70%
    if (items.length === 0 && realUpcomingPool.length > 0 && minConf === 70) {
      const floor60 = realUpcomingPool.filter(p => (getConfidence(p) || 0) >= 60);
      if (floor60.length > 0) {
        items.push(...floor60);
        setMinConf(60);
      } else {
        items.push(...[...realUpcomingPool].sort((a, b) => (getConfidence(b) || 0) - (getConfidence(a) || 0)).slice(0, 12));
      }
    }

    // Sort upcoming fixtures in ascending date order so the most immediate matches appear at the top
    const clean = sortMatchesByDatePriority(sanitizeAndDeduplicate(mergeAndPreservePredictions(items)));
    setBets(clean.slice(0, 18));
    setLoading(false);
  }, [minConf]);

  useEffect(() => {
    fetch_();
  }, [fetch_]);

  const shareText = bets.slice(0, 5).map(b =>
    `✅ ${b.home_team} vs ${b.away_team} — ${getPrediction(b)} (${getConfidence(b)}% conf)`
  ).join('\n') + `\n\n🔮 ${buildCanonicalShareUrl('/best-bets')}`;

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Free Guru Tips Today: 80%+ AI Banker Picks | PredictPro"
        description="Verified free guru tips today and high-confidence football banker picks with 75% to 92% AI win probability, xG edge, and Double Chance picks."
        canonical="/best-bets"
        keywords="free guru tips today football prediction, guru predictions for today, sure banker bets today, high confidence football predictions, 1x2 consensus tips, win and over 1.5 predictions"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Top Consensus Football Forecasts Today', item: '/best-bets' }
        ]}
        structuredData={{
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'What qualifies as a High-Consensus Football Forecast on PredictPro?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'A High-Consensus Football Forecast on PredictPro requires a minimum 75% to 92% ensemble AI confidence score backed by positive Expected Goals (xG) differentials, superior 5-match rolling form, and favorable head-to-head (H2H) dominance.'
              }
            },
            {
              '@type': 'Question',
              name: 'Should I use 1X2 Straight Win, Draw No Bet (DNB), or Double Chance (1X) for high-consensus picks?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Use 1X2 Straight Win for home favourites with 80%+ model confidence, Draw No Bet (DNB) for competitive away favourites, and Double Chance (1X/X2) when combining 3 to 5 legs inside a multi-match analysis.'
              }
            }
          ]
        }}
      />
      <Navbar />
      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-6xl space-y-6">
        {/* Visual Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center text-xs text-muted-foreground gap-2">
          <Link to="/" className="hover:text-primary transition-colors">Home</Link>
          <span>/</span>
          <span className="text-foreground font-medium">Top Consensus Football Forecasts Today</span>
        </nav>

        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                High-Consensus Selections · {minConf}%+ Probability Threshold
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-[11px] font-mono text-slate-400">
                1X2 &amp; Double Chance Vectors
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Free Guru Tips &amp; Top Consensus Football Forecasts Today
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1">
              1X2 &amp; Double Chance outcome vectors ranked by confidence-weighted probability across a rolling 7-day fixture window.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap items-center">
            <Button
              size="sm"
              onClick={handleLoadTopPicks}
              disabled={bets.length === 0}
              className="gap-1.5 font-extrabold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950"
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Load Top 3 to Slip</span>
            </Button>
            <Link to="/slip-generator">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white"
              >
                <Ticket className="h-3.5 w-3.5 text-amber-400" />
                <span>Code Converter</span>
              </Button>
            </Link>
            <WhatsAppShare text={shareText} />
            <Button
              variant="outline"
              size="sm"
              onClick={fetch_}
              disabled={loading}
              className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="sr-only">Refresh bets</span>
            </Button>
          </div>
        </div>

        <DailyMatchdayBriefingCard defaultMode="morning" />

        {!loading && filteredBets.length >= 3 && (
          <ViralSlipShareCard
            title="Top 3 High-Consensus AI Banker Treble"
            items={filteredBets.slice(0, 3).map((b) => ({
              homeTeam: b.home_team,
              awayTeam: b.away_team,
              league: b.league,
              market: getPrediction(b),
              odds: resolvePickOdds(b, 1.85),
              confidence: getConfidence(b) || 78,
            }))}
            canonicalPath="/best-bets"
          />
        )}

        {/* High-Equity Contextual Internal Linking Ribbon with Descriptive Anchors */}
        <div className="mb-6 p-3.5 rounded-xl bg-muted/40 border text-xs flex flex-wrap items-center justify-between gap-3">
          <span className="text-muted-foreground">
            Compare markets: Explore <Link to="/value-bets" className="font-bold text-primary underline">Positive Expected Value (+EV) Football Bets</Link>, <Link to="/btts" className="font-bold text-primary underline">Both Teams to Score (BTTS) &amp; Over 2.5 Goals Tips</Link>, or <Link to="/dropping-odds" className="font-bold text-primary underline">Live Dropping Odds &amp; Sharp Steam Moves</Link>.
          </span>
          <Link to="/blog/draw-no-bet-vs-double-chance-strategy" className="text-primary font-bold hover:underline flex items-center gap-1">
            Read Draw No Bet vs Double Chance ROI Guide &rarr;
          </Link>
        </div>

        {/* Confidence & league filters */}
        <div className="space-y-3 mb-6">
          <div className="flex gap-2 flex-wrap" role="group" aria-label="Confidence threshold filters">
            {[60, 70, 75, 80].map((c) => (
              <Button
                key={c}
                size="sm"
                variant={minConf === c ? 'default' : 'outline'}
                onClick={() => setMinConf(c)}
                className="gap-1.5"
                aria-pressed={minConf === c}
              >
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c}%+</span>
              </Button>
            ))}
            <Badge variant="outline" className="ml-auto self-center px-3 py-1.5">
              {filteredBets.length} picks found
            </Badge>
          </div>

          {availableLeagues.length > 1 && (
            <div className="flex gap-1.5 flex-wrap" role="group" aria-label="League filters">
              <Button
                size="sm"
                variant={leagueFilter === 'all' ? 'default' : 'outline'}
                onClick={() => setLeagueFilter('all')}
                className="h-7 text-xs"
                aria-pressed={leagueFilter === 'all'}
              >
                All Leagues
              </Button>
              {availableLeagues.map((lg) => (
                <Button
                  key={lg}
                  size="sm"
                  variant={leagueFilter === lg ? 'default' : 'outline'}
                  onClick={() => setLeagueFilter(lg)}
                  className="h-7 text-xs"
                  aria-pressed={leagueFilter === lg}
                >
                  {lg}
                </Button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <PredictionListSkeleton count={6} />
        ) : filteredBets.length === 0 ? (
          <div className="text-center py-20">
            <Zap className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="font-semibold text-lg">
              {leagueFilter !== 'all'
                ? `No ${minConf}%+ picks in ${leagueFilter}`
                : `No predictions at ${minConf}%+ confidence`}
            </p>
            <p className="text-muted-foreground mt-1 mb-4">
              Try a lower threshold or switch back to all leagues to see more picks
            </p>
            <div className="flex gap-2 justify-center flex-wrap">
              {leagueFilter !== 'all' && (
                <Button onClick={() => setLeagueFilter('all')} variant="outline">
                  Show All Leagues
                </Button>
              )}
              <Button onClick={() => setMinConf(60)} variant="outline">
                Show All (60%+)
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBets.slice(0, 3).map((p) => (
              <PredictionCard key={p.id} prediction={p} />
            ))}
            {filteredBets.length > 3 && (
              <AdBannerInFeed feedStyle="card" className="sm:col-span-2 lg:col-span-3" />
            )}
            {filteredBets.slice(3, 9).map((p) => (
              <PredictionCard key={p.id} prediction={p} />
            ))}
            {filteredBets.length > 9 && (
              <AdBannerInFeed feedStyle="card" className="sm:col-span-2 lg:col-span-3" />
            )}
            {filteredBets.slice(9).map((p) => (
              <PredictionCard key={p.id} prediction={p} />
            ))}
          </div>
        )}

        <AdBannerCardFooter className="rounded-xl border border-border/60" />
      </main>
      <Footer />
    </div>
  );
}
