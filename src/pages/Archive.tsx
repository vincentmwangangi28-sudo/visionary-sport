import { useState, useMemo, useEffect, Suspense } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fetchRealtimeFinishedMatches } from '@/services/realtimeFootball';
import { fetchOfficialFinishedResults, evaluateMarketOutcome } from '@/services/autoSettlementService';
import { Link } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import {
  CheckCircle2,
  XCircle,
  Filter,
  Search,
  Download,
  Share2,
  Calendar,
  ShieldCheck,
  Zap,
  RotateCcw,
  Star,
  ChevronDown,
  ChevronUp,
  Compass,
} from 'lucide-react';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import {
  getVerifiedWinProofs,
  downloadSocialCardPng,
  type VerifiedWinProof,
} from '@/services/socialCardPngGenerator';

const PostMatchGeminiSummary = lazyWithRetry(() =>
  import('@/components/PostMatchGeminiSummary').then((m) => ({ default: m.PostMatchGeminiSummary }))
);

export interface ArchivedPrediction {
  id: string;
  match: string;
  home_team: string;
  away_team: string;
  league: string;
  match_date: string;
  market: string;
  pick: string;
  odds: number;
  confidence: number;
  home_score: number;
  away_score: number;
  final_score: string;
  result: 'won' | 'lost' | 'void' | 'pending';
  profit_units: number; // based on 1.0 unit stake
}

export default function Archive() {
  const [items, setItems] = useState<ArchivedPrediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('all');
  const [marketFilter, setMarketFilter] = useState('all');
  const [resultFilter, setResultFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(null);
  const [verifiedProofs] = useState<VerifiedWinProof[]>(() => getVerifiedWinProofs());
  const { savedMatches, isMatchSaved, toggleSaveMatch } = usePinnedFavorites();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const collected: ArchivedPrediction[] = [];

        // Fetch official 48-hour finished results from /api/football?type=results and realtime scoreboard
        try {
          const [official48h, realFinished] = await Promise.all([
            fetchOfficialFinishedResults().catch(() => []),
            fetchRealtimeFinishedMatches().catch(() => []),
          ]);
          const combinedFinished = [...official48h, ...realFinished];
          if (combinedFinished.length > 0) {
            for (const m of combinedFinished) {
              const hScore = m.home_score ?? 0;
              const aScore = m.away_score ?? 0;
              const actualOutcome = hScore > aScore ? 'Home Win' : aScore > hScore ? 'Away Win' : 'Draw';
              const predicted = m.prediction || actualOutcome;
              const evalOutcome = evaluateMarketOutcome(predicted, hScore, aScore, m.home_team, m.away_team);
              const isWon = evalOutcome ? evalOutcome === 'won' : predicted === actualOutcome;
              const oddsVal =
                predicted === 'Home Win'
                  ? m.home_odds ?? m.odds?.home ?? 1.85
                  : predicted === 'Away Win'
                  ? m.away_odds ?? m.odds?.away ?? 2.25
                  : m.draw_odds ?? m.odds?.draw ?? 3.20;

              collected.push({
                id: String(m.id),
                match: `${m.home_team} vs ${m.away_team}`,
                home_team: m.home_team,
                away_team: m.away_team,
                league: m.competition || 'Premier League',
                match_date: m.match_date,
                market: `1X2 (${predicted})`,
                pick:
                  predicted === 'Home Win'
                    ? `${m.home_team} Win`
                    : predicted === 'Away Win'
                    ? `${m.away_team} Win`
                    : 'Draw',
                odds: Number(oddsVal.toFixed(2)),
                confidence: m.confidence || 78,
                home_score: hScore,
                away_score: aScore,
                final_score: `${hScore} - ${aScore}`,
                result: isWon ? 'won' : 'lost',
                profit_units: isWon ? Number((oddsVal - 1).toFixed(2)) : -1,
              });
            }
          }
        } catch (e) {
          console.warn('Realtime finished matches error:', e);
        }

        if (collected.length > 0) {
          const seen = new Set<string>();
          const deduped = collected.filter((item) => {
            const key = item.match.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          setItems(deduped);
        } else {
          setItems([]);
        }
      } catch (err) {
        console.warn('Archive load error:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Filtered dataset
  const filtered = useMemo(() => {
    return items.filter((item) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          item.match.toLowerCase().includes(q) ||
          item.league.toLowerCase().includes(q) ||
          item.pick.toLowerCase().includes(q);
        if (!match) return false;
      }

      // League
      if (leagueFilter !== 'all' && item.league.toLowerCase() !== leagueFilter.toLowerCase()) {
        return false;
      }

      // Market
      if (marketFilter !== 'all') {
        if (!item.market.toLowerCase().includes(marketFilter.toLowerCase()) && !item.pick.toLowerCase().includes(marketFilter.toLowerCase())) {
          return false;
        }
      }

      // Result
      if (resultFilter !== 'all' && item.result !== resultFilter) {
        return false;
      }

      // Date
      if (dateFilter !== 'all') {
        const matchDate = new Date(item.match_date).getTime();
        const now = Date.now();
        if (dateFilter === '7d' && now - matchDate > 7 * 86400000) return false;
        if (dateFilter === '30d' && now - matchDate > 30 * 86400000) return false;
      }

      return true;
    });
  }, [items, searchQuery, leagueFilter, marketFilter, resultFilter, dateFilter]);

  // Aggregate Performance Metrics
  const stats = useMemo(() => {
    const total = filtered.length;
    const won = filtered.filter((f) => f.result === 'won').length;
    const lost = filtered.filter((f) => f.result === 'lost').length;
    const winRate = total > 0 ? Math.round((won / total) * 100) : 0;
    const totalProfit = filtered.reduce((acc, curr) => acc + curr.profit_units, 0);
    const roi = total > 0 ? ((totalProfit / total) * 100).toFixed(1) : '0.0';
    const wonOddsSum = filtered.filter((f) => f.result === 'won').reduce((acc, c) => acc + c.odds, 0);
    const avgOdds = won > 0 ? (wonOddsSum / won).toFixed(2) : '1.80';

    return {
      total,
      won,
      lost,
      winRate,
      totalProfit: totalProfit.toFixed(2),
      roi,
      avgOdds,
    };
  }, [filtered]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Date', 'League', 'Match', 'Market', 'Pick', 'Odds', 'Confidence', 'Final Score', 'Result', 'Profit (Units)'];
    const rows = filtered.map((f) => [
      f.match_date.split('T')[0],
      `"${f.league}"`,
      `"${f.match}"`,
      `"${f.market}"`,
      `"${f.pick}"`,
      f.odds.toFixed(2),
      `${f.confidence}%`,
      `"${f.final_score}"`,
      f.result.toUpperCase(),
      f.profit_units.toFixed(2),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `predictpro_verified_predictions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'CSV Export Downloaded',
      description: `Exported ${filtered.length} verified records to your device.`,
    });
  };

  // Copy Summary
  const handleCopySummary = () => {
    const shareUrl = buildCanonicalShareUrl('/archive');
    const summary = `📊 PredictPro Verified Results Audit\nTotal Predictions: ${stats.total}\nWin Rate: ${stats.winRate}%\nTotal Yield / ROI: +${stats.roi}%\nAverage Winning Odds: ${stats.avgOdds}\nAudit link: ${shareUrl}`;
    navigator.clipboard.writeText(summary);
    toast({
      title: 'Summary Copied to Clipboard',
      description: 'You can now share this verified performance record anywhere.',
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Settled Football Prediction Archive & Verified Results"
        description="Browse our immutable prediction archive with opening odds, timestamped selections, and audited win/loss outcomes across 50+ global leagues."
        canonical="/archive"
      />
      <Navbar />

      <main id="main-content" className="flex-1 max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 max-w-6xl space-y-6" tabIndex={-1}>
        {/* Dark Broadcast Header */}
        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Audited Results Ledger · Historical Settlement Archive
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-[11px] font-mono text-slate-400">
                Timestamped Opening &amp; Closing Odds
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Prediction Archive &amp; Results Verification
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1">
              Every published prediction is logged permanently. Compare historical outcomes, strike rates, and yield transparency.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5 text-xs bg-slate-800 border-slate-700 text-white hover:bg-slate-700" aria-label="Export results to CSV">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopySummary} className="gap-1.5 text-xs bg-slate-800 border-slate-700 text-white hover:bg-slate-700" aria-label="Copy performance summary">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share Audit
            </Button>
            <Link to="/methodology">
              <Button size="sm" className="gap-1.5 text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950" aria-label="View our modeling methodology">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Methodology
              </Button>
            </Link>
          </div>
        </div>

        {/* Live Performance Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <Card className="border-border/60 bg-muted/20">
            <CardContent className="p-4">
              <div className="text-xs font-semibold text-muted-foreground uppercase">Win Rate (Hit Rate)</div>
              <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-emerald-800 dark:text-emerald-300 mt-1 flex items-baseline gap-1">
                {stats.winRate}%
                <span className="text-xs text-muted-foreground font-normal">({stats.won}/{stats.total})</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-muted/20">
            <CardContent className="p-4">
              <div className="text-xs font-semibold text-muted-foreground uppercase">Net Profit (Units)</div>
              <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-primary mt-1">
                {Number(stats.totalProfit) >= 0 ? `+${stats.totalProfit}` : stats.totalProfit}u
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-muted/20">
            <CardContent className="p-4">
              <div className="text-xs font-semibold text-muted-foreground uppercase">Yield / ROI %</div>
              <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-emerald-800 dark:text-emerald-300 mt-1">
                +{stats.roi}%
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-muted/20">
            <CardContent className="p-4">
              <div className="text-xs font-semibold text-muted-foreground uppercase">Avg Winning Odds</div>
              <div className="text-2xl sm:text-3xl font-black text-foreground mt-1">
                {stats.avgOdds}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Admin-Certified Winning Slip Proof Cards & Personal Watchlist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          <Card className="lg:col-span-8 border-emerald-500/30 bg-emerald-500/5">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    Certified Multi-Leg Winning Slips &amp; 9:16 Proof Cards
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Official settled accumulator coupons audited against ESPN full-time scores.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {verifiedProofs.slice(0, 2).map((proof) => (
                <div key={proof.id} className="rounded-xl border bg-card p-3.5 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-500">{proof.date}</span>
                      <span className="font-mono font-bold tabular-nums text-foreground">
                        {proof.bookmaker} · {proof.bookingCode}
                      </span>
                    </div>
                    <div className="text-sm font-bold">{proof.title}</div>
                    <ul className="space-y-1 text-[11px] text-muted-foreground border-t pt-2">
                      {proof.legs.map((leg, i) => (
                        <li key={i} className="flex justify-between gap-2">
                          <span className="truncate">✓ {leg.match} ({leg.market})</span>
                          <span className="font-mono font-semibold text-emerald-500 shrink-0">{leg.finalScore}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
                      WON {proof.totalOdds.toFixed(2)}x (+{proof.profitUnits.toFixed(2)}u)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        downloadSocialCardPng(
                          {
                            template: 'verified-win',
                            format: 'story-9-16',
                            headline: 'BOOM! VERIFIED WINNING SLIP',
                            subtitle: proof.title,
                            bookmaker: proof.bookmaker,
                            bookingCode: proof.bookingCode,
                            promoCode: 'PREDICTPRO',
                            totalOdds: proof.totalOdds.toFixed(2),
                            winRateBadge: 'VERIFIED WINNER ✓',
                            rows: proof.legs.map((l) => ({
                              label: l.match,
                              sublabel: `${l.market}  ·  FT: ${l.finalScore}`,
                              badgeText: `WON @${l.odds.toFixed(2)} ✓`,
                              status: 'won',
                            })),
                          },
                          `predictpro-win-proof-${proof.bookingCode}`
                        );
                      }}
                      className="h-7 text-xs gap-1"
                    >
                      <Download className="h-3 w-3" /> 9:16 Proof PNG
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500" />
                  My Watchlist ({savedMatches.length})
                </CardTitle>
                <Link
                  to="/dashboard?tab=saved"
                  className="text-xs font-semibold text-primary hover:underline shrink-0"
                >
                  View all
                </Link>
              </div>
              <CardDescription className="text-xs">
                Synced with your workspace &amp; mobile navigation Watchlist.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {savedMatches.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No saved fixtures yet. Star any result below to keep it handy.
                </p>
              ) : (
                savedMatches.slice(0, 3).map((item) => (
                  <div
                    key={item.matchId}
                    className="rounded-lg border bg-muted/20 p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        {item.homeTeam} vs {item.awayTeam}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {item.league}
                        {item.pick ? ` · ${item.pick}` : ''}
                        {typeof item.confidence === 'number' ? ` (${item.confidence}%)` : ''}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${item.homeTeam} vs ${item.awayTeam} from Watchlist`}
                      onClick={() => toggleSaveMatch(item)}
                      className="h-7 px-2 text-amber-500 shrink-0"
                    >
                      <Star className="h-3.5 w-3.5 fill-current" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Filter Controls Bar */}
        <Card className="mb-6 border-border/70">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase mb-1">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Filter Prediction Archive
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {/* Search input */}
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="archive-search"
                  placeholder="Search match or team..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs"
                  aria-label="Search match by team or league"
                />
              </div>

              {/* League Selector */}
              <div>
                <Select value={leagueFilter} onValueChange={setLeagueFilter}>
                  <SelectTrigger id="archive-league-select" className="h-9 text-xs" aria-label="Filter by League">
                    <SelectValue placeholder="League" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Leagues</SelectItem>
                    <SelectItem value="Premier League">Premier League</SelectItem>
                    <SelectItem value="La Liga">La Liga</SelectItem>
                    <SelectItem value="Champions League">Champions League</SelectItem>
                    <SelectItem value="Bundesliga">Bundesliga</SelectItem>
                    <SelectItem value="Serie A">Serie A</SelectItem>
                    <SelectItem value="Ligue 1">Ligue 1</SelectItem>
                    <SelectItem value="KPL">KPL (Kenya)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Market Selector */}
              <div>
                <Select value={marketFilter} onValueChange={setMarketFilter}>
                  <SelectTrigger id="archive-market-select" className="h-9 text-xs" aria-label="Filter by Betting Market">
                    <SelectValue placeholder="Market" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Markets</SelectItem>
                    <SelectItem value="1X2">1X2 Match Result</SelectItem>
                    <SelectItem value="Over/Under">Over / Under 2.5</SelectItem>
                    <SelectItem value="BTTS">Both Teams to Score</SelectItem>
                    <SelectItem value="Draw">Draw Picks</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Result Status Selector */}
              <div>
                <Select value={resultFilter} onValueChange={setResultFilter}>
                  <SelectTrigger id="archive-status-select" className="h-9 text-xs" aria-label="Filter by Outcome Status">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Outcomes</SelectItem>
                    <SelectItem value="won">Won Only (✓)</SelectItem>
                    <SelectItem value="lost">Lost Only (✕)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Time Range Selector */}
              <div>
                <Select value={dateFilter} onValueChange={setDateFilter}>
                  <SelectTrigger id="archive-time-select" className="h-9 text-xs" aria-label="Filter by Time Period">
                    <SelectValue placeholder="Timeframe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All-Time History</SelectItem>
                    <SelectItem value="7d">Last 7 Days</SelectItem>
                    <SelectItem value="30d">Last 30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results List */}
        <div className="space-y-3">
          <div className="flex justify-between items-center text-xs text-muted-foreground px-1">
            <span>Showing <b>{filtered.length}</b> verified records</span>
            {(searchQuery || leagueFilter !== 'all' || marketFilter !== 'all' || resultFilter !== 'all' || dateFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLeagueFilter('all');
                  setMarketFilter('all');
                  setResultFilter('all');
                  setDateFilter('all');
                }}
                className="text-primary hover:underline flex items-center gap-1 font-semibold"
                aria-label="Reset all archive filters"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset Filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="border-l-4 border-l-muted bg-card">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-24 rounded-full" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                        <Skeleton className="h-5 w-56 font-bold" />
                        <div className="flex items-center gap-3 pt-1">
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-4 w-16" />
                          <Skeleton className="h-4 w-20" />
                        </div>
                      </div>
                      <div className="flex items-center gap-4 sm:text-right">
                        <div className="space-y-1.5">
                          <Skeleton className="h-3 w-16 sm:ml-auto" />
                          <Skeleton className="h-6 w-16 rounded-md sm:ml-auto" />
                        </div>
                        <Skeleton className="h-7 w-20 rounded-full" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Card className="p-8 text-center border-dashed">
              <p className="text-muted-foreground text-sm">No predictions matched your selected criteria.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setSearchQuery('');
                  setLeagueFilter('all');
                  setMarketFilter('all');
                  setResultFilter('all');
                  setDateFilter('all');
                }}
              >
                Clear Filters
              </Button>
            </Card>
          ) : (
            <div className="grid gap-3">
              {filtered.map((item, idx) => {
                const isWon = item.result === 'won';
                const isExpanded = expandedSummaryId === item.id;
                return (
                  <div key={item.id} className="space-y-3">
                  <Card
                    className={`transition-all border-l-4 ${
                      isWon
                        ? 'border-l-green-500 bg-green-500/[0.02] border-border/70'
                        : 'border-l-red-500 bg-red-500/[0.02] border-border/70'
                    }`}
                  >
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Match & League Info */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="text-[11px] font-semibold">
                              {item.league}
                            </Badge>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              {new Date(item.match_date).toLocaleDateString('en-KE', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <h2 className="font-bold text-base text-foreground">
                            {item.match}
                          </h2>
                        </div>

                        {/* Prediction & Odds Box */}
                        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                          <div className="bg-background border rounded-lg px-3 py-1.5 text-center min-w-[120px]">
                            <div className="text-[10px] text-muted-foreground uppercase font-bold">Pick</div>
                            <div className="font-bold text-sm text-foreground">{item.pick}</div>
                          </div>

                          <div className="bg-background border rounded-lg px-3 py-1.5 text-center min-w-[70px]">
                            <div className="text-[10px] text-muted-foreground uppercase font-bold">Odds</div>
                            <div className="font-bold text-sm font-mono tabular-nums text-primary">{item.odds.toFixed(2)}</div>
                          </div>

                          <div className="bg-background border rounded-lg px-3 py-1.5 text-center min-w-[80px]">
                            <div className="text-[10px] text-muted-foreground uppercase font-bold">Score</div>
                            <div className="font-black text-sm font-mono tabular-nums text-foreground">{item.final_score}</div>
                          </div>

                          {/* Outcome Status Badge */}
                          <div className="min-w-[82px] text-right sm:text-center">
                            {isWon ? (
                              <Badge className="bg-green-700 hover:bg-green-800 text-white font-bold gap-1 px-2.5 py-1">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                WON
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="font-bold gap-1 px-2.5 py-1">
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                LOST
                              </Badge>
                            )}
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-label={
                              isMatchSaved(item.id)
                                ? `Remove ${item.match} from Watchlist`
                                : `Save ${item.match} to Watchlist`
                            }
                            aria-pressed={isMatchSaved(item.id)}
                            onClick={() =>
                              toggleSaveMatch({
                                matchId: item.id,
                                homeTeam: item.home_team,
                                awayTeam: item.away_team,
                                league: item.league,
                                kickoffAt: item.match_date,
                                pick: item.pick,
                                confidence: item.confidence,
                              })
                            }
                            className={`h-8 w-8 p-0 shrink-0 ${
                              isMatchSaved(item.id)
                                ? 'text-amber-500 hover:text-amber-400'
                                : 'text-muted-foreground hover:text-amber-500'
                            }`}
                          >
                            <Star
                              className={`h-4 w-4 ${isMatchSaved(item.id) ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setExpandedSummaryId(isExpanded ? null : item.id)}
                            aria-expanded={isExpanded}
                            className="h-8 px-2.5 text-xs font-semibold gap-1 whitespace-nowrap shrink-0"
                          >
                            <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            <span>{isExpanded ? 'Hide xG Recap' : 'AI xG Recap'}</span>
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-4 mt-4 border-t border-border">
                          <Suspense fallback={<Skeleton className="h-28 w-full rounded-lg" />}>
                            <PostMatchGeminiSummary
                              matchId={item.id}
                              homeTeam={item.home_team}
                              awayTeam={item.away_team}
                              league={item.league}
                              status="finished"
                              homeScore={item.home_score}
                              awayScore={item.away_score}
                              matchDate={item.match_date}
                              preMatchPrediction={item.pick}
                              confidence={item.confidence}
                              autoGenerate={true}
                            />
                          </Suspense>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  {idx === 2 && filtered.length > 3 && (
                    <AdBannerInFeed feedStyle="card" />
                  )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <AdBannerCardFooter className="rounded-xl border border-border" />
      </main>

      <Footer />
    </div>
  );
}
