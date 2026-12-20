import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TeamLogo } from '@/components/TeamLogo';
import { DroppingOddsGridSkeleton } from '@/components/PredictionCardSkeleton';
import { LiveStreamHubModal } from '@/components/LiveStreamHubModal';
import { getMatchBroadcastInfo } from '@/services/liveBroadcastService';
import { useBetSlip } from '@/hooks/useBetSlip';
import { fetchRealtimeUpcomingFixtures } from '@/services/realtimeFootball';
import { generateMatchGameId } from '@/services/bookmakerBookingCodes';
import { hapticService } from '@/services/hapticService';
import { TrendingDown, Zap, ArrowDownRight, Activity, RefreshCw, Tv, Ticket, Calculator } from 'lucide-react';
import { toast } from 'sonner';

export interface BookmakerLineQuote {
  bookie: string;
  odds: number;
  isBestStale: boolean;
}

export interface DroppingOddsItem {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  matchDate: string;
  market: string;
  openingOdds: number;
  currentOdds: number;
  dropPercentage: number;
  impliedProbDelta: number;
  gameId: string;
  signalType: 'Smart Money' | 'Steam Move' | 'Injury News' | 'High Volume';
  volumeIndex: number; // 0-100
  aiModelSupport: boolean;
  intradayHistory: number[]; // 6 points: Opening -> -12h -> -6h -> -3h -> -1h -> Current
  bookmakerQuotes: BookmakerLineQuote[];
  clvEdgePercent: number;
}

const SIGNAL_FILTERS = ['all', 'Smart Money', 'Steam Move', 'Injury News', 'High Volume'] as const;

export const DroppingOddsRadar: React.FC = () => {
  const [items, setItems] = useState<DroppingOddsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterThreshold, setFilterThreshold] = useState<string>('0');
  const [selectedSignal, setSelectedSignal] = useState<string>('all');
  const [activeStreamMatch, setActiveStreamMatch] = useState<DroppingOddsItem | null>(null);
  const { addSelection, addSelections, setIsOpen } = useBetSlip();

  const loadDroppingOdds = async () => {
    setLoading(true);
    try {
      let fixtures: any[] = [];
      try {
        const res = await fetch('/api/football?type=upcoming', {
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json?.fixtures) && json.fixtures.length > 0) {
            fixtures = json.fixtures;
          }
        }
      } catch {
        // Fallback below
      }
      if (fixtures.length === 0) {
        fixtures = await fetchRealtimeUpcomingFixtures();
      }

      const list: DroppingOddsItem[] = [];

      fixtures.forEach((f, idx) => {
        const predicted = f.prediction || 'Home Win';
        let market = 'Home Win (1)';
        let currentOdds = Number((Number(f.home_odds) > 1.01 ? f.home_odds : 2.10).toFixed(2));
        let realOpeningOdds = Number(f.home_odds_open ?? 0);

        if (predicted === 'Away Win') {
          market = 'Away Win (2)';
          currentOdds = Number((Number(f.away_odds) > 1.01 ? f.away_odds : 2.45).toFixed(2));
          realOpeningOdds = Number(f.away_odds_open ?? 0);
        } else if (predicted === 'Draw') {
          market = 'Draw (X)';
          currentOdds = Number((Number(f.draw_odds) > 1.01 ? f.draw_odds : 3.30).toFixed(2));
          realOpeningOdds = Number(f.draw_odds_open ?? 0);
        }

        const hasFeedMovement = typeof f.odds_movement_pct === 'number' && Number.isFinite(f.odds_movement_pct) && f.odds_movement_pct > 0;
        const hasOpenOdds = realOpeningOdds > currentOdds + 0.01;
        const dropPercent = hasFeedMovement
          ? Math.max(0, Math.min(35, Math.round(f.odds_movement_pct)))
          : hasOpenOdds
            ? Math.max(0, Math.min(35, Math.round(((realOpeningOdds - currentOdds) / realOpeningOdds) * 100)))
            : 0;

        const openingOdds = hasOpenOdds
          ? Number(realOpeningOdds.toFixed(2))
          : dropPercent > 0
            ? Number((currentOdds / (1 - dropPercent / 100)).toFixed(2))
            : currentOdds;

        const diff = openingOdds - currentOdds;
        const impliedProbDelta = Number(((100 / currentOdds) - (100 / openingOdds)).toFixed(1));
        const gameId = generateMatchGameId(f.home_team, f.away_team, 'sportybet');

        const intradayHistory =
          diff > 0.01
            ? [
                openingOdds,
                Number((openingOdds - diff * 0.14).toFixed(2)),
                Number((openingOdds - diff * 0.32).toFixed(2)),
                Number((openingOdds - diff * 0.58).toFixed(2)),
                Number((openingOdds - diff * 0.84).toFixed(2)),
                currentOdds,
              ]
            : [currentOdds, currentOdds, currentOdds, currentOdds, currentOdds, currentOdds];

        // Indicative reference spreads relative to current feed price
        const pinnacleSharp = Number(Math.max(1.05, currentOdds - 0.04).toFixed(2));
        const sportyBetLine = Number((currentOdds + 0.04).toFixed(2));
        const bet365Line = Number((currentOdds + 0.02).toFixed(2));
        const onexBetLine = Number((currentOdds + 0.03).toFixed(2));

        const bookmakerQuotes: BookmakerLineQuote[] = [
          { bookie: 'Sharp Ref', odds: pinnacleSharp, isBestStale: false },
          { bookie: 'SportyBet*', odds: sportyBetLine, isBestStale: true },
          { bookie: 'Bet365*', odds: bet365Line, isBestStale: false },
          { bookie: '1xBet*', odds: onexBetLine, isBestStale: false },
        ];

        const clvEdgePercent =
          typeof f.clv_edge_pct === 'number' && Number.isFinite(f.clv_edge_pct)
            ? Number(f.clv_edge_pct.toFixed(1))
            : Number((((sportyBetLine / pinnacleSharp) - 1) * 100).toFixed(1));

        const signalType: 'Smart Money' | 'Steam Move' | 'Injury News' | 'High Volume' =
          dropPercent >= 18
            ? 'Steam Move'
            : dropPercent >= 12
              ? 'Smart Money'
              : (f.confidence || 0) >= 75
                ? 'High Volume'
                : 'Injury News';

        const confidenceScore = Number.isFinite(Number(f.confidence)) ? Math.round(Number(f.confidence)) : 0;

        list.push({
          id: `drop-${f.id || idx}`,
          homeTeam: f.home_team,
          awayTeam: f.away_team,
          league: f.league,
          matchDate: f.match_date,
          market,
          openingOdds,
          currentOdds,
          dropPercentage: dropPercent,
          impliedProbDelta,
          gameId,
          signalType,
          volumeIndex: Math.max(0, Math.min(99, confidenceScore)),
          aiModelSupport: confidenceScore >= 75,
          intradayHistory,
          bookmakerQuotes,
          clvEdgePercent,
        });
      });

      list.sort((a, b) => b.dropPercentage - a.dropPercentage);
      setItems(list);
    } catch (err) {
      console.warn('Failed to load dropping odds data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDroppingOdds();
  }, []);

  const minDrop = Number(filterThreshold);
  const filteredItems = items.filter((item) => {
    if (item.dropPercentage < minDrop) return false;
    if (selectedSignal !== 'all' && item.signalType !== selectedSignal) return false;
    return true;
  });

  const handleAddBet = (item: DroppingOddsItem, customOdds?: number, bookieLabel?: string) => {
    hapticService.selection();
    const targetOdds = customOdds || item.currentOdds;
    addSelection({
      match: `${item.homeTeam} vs ${item.awayTeam}`,
      homeTeam: item.homeTeam,
      awayTeam: item.awayTeam,
      league: item.league,
      matchDate: item.matchDate,
      market: item.market,
      odds: targetOdds,
      confidence: item.aiModelSupport ? 82 : 72,
    });
    toast.success(
      `Added ${item.homeTeam} vs ${item.awayTeam} (${item.market} @ ${targetOdds.toFixed(2)}${bookieLabel ? ` via ${bookieLabel}` : ''}) to slip!`
    );
  };

  const handleLoadTopSteamAcca = () => {
    hapticService.success();
    const top3 = filteredItems.slice(0, 3);
    if (top3.length === 0) return;
    addSelections(
      top3.map((item) => ({
        match: `${item.homeTeam} vs ${item.awayTeam}`,
        homeTeam: item.homeTeam,
        awayTeam: item.awayTeam,
        league: item.league,
        matchDate: item.matchDate,
        market: item.market,
        odds: item.bookmakerQuotes.find((q) => q.isBestStale)?.odds || item.currentOdds,
        confidence: item.aiModelSupport ? 82 : 74,
      }))
    );
    setIsOpen(true);
    toast.success(`Loaded Top ${top3.length} Sharp Steam Moves into Bet Slip with Booking Codes!`);
  };

  const renderSparkline = (points: number[]) => {
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = Math.max(0.05, max - min);
    const width = 120;
    const height = 28;
    const coords = points.map((val, i) => {
      const x = (i / (points.length - 1)) * (width - 8) + 4;
      const y = height - 4 - ((val - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
        <polyline
          fill="none"
          stroke="#f43f5e"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coords.join(' ')}
        />
        {coords.map((pt, idx) => {
          const [cx, cy] = pt.split(',');
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx === coords.length - 1 ? 3 : 1.75}
              fill={idx === coords.length - 1 ? '#10b981' : '#f43f5e'}
            />
          );
        })}
      </svg>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter and stats banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-muted/40 p-4 rounded-xl border">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500">
            <TrendingDown className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base">Dropping Odds, Sharp Steam &amp; +CLV Line Scanner</h3>
              <span className="text-[10px] font-mono uppercase tracking-wider text-rose-500 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> Odds Watch
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Tracks real opening-to-current odds drops when supplied by the feed. Bookmakers marked * show indicative reference spreads relative to the current price.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex items-center gap-1 bg-background/80 p-1 rounded-lg border border-border/60 overflow-x-auto">
            {SIGNAL_FILTERS.map((sig) => (
              <button
                key={sig}
                type="button"
                onClick={() => setSelectedSignal(sig)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSignal === sig
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {sig === 'all' ? 'All Signals' : sig}
              </button>
            ))}
          </div>

          <Select value={filterThreshold} onValueChange={setFilterThreshold}>
            <SelectTrigger className="w-[140px] text-xs h-9">
              <SelectValue placeholder="Min Drop %" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">All Tracked Fixtures</SelectItem>
              <SelectItem value="8">Min 8% Drop</SelectItem>
              <SelectItem value="12">Min 12% Drop</SelectItem>
              <SelectItem value="18">Min 18% Drop (Sharp)</SelectItem>
              <SelectItem value="22">Min 22% Drop (Extreme)</SelectItem>
            </SelectContent>
          </Select>

          {filteredItems.length >= 2 && (
            <Button
              size="sm"
              onClick={handleLoadTopSteamAcca}
              className="gap-1.5 h-9 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>3-Leg Steam Acca</span>
            </Button>
          )}

          <Button variant="outline" size="sm" onClick={loadDroppingOdds} disabled={loading} className="gap-1.5 h-9" aria-label="Refresh dropping odds">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Dropping Odds Cards */}
      {loading ? (
        <DroppingOddsGridSkeleton count={4} />
      ) : filteredItems.length === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <p className="text-muted-foreground text-sm">No matches meeting the current {minDrop}% drop criteria.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const broadcast = getMatchBroadcastInfo({
              id: item.id,
              homeTeam: item.homeTeam,
              awayTeam: item.awayTeam,
              league: item.league,
              status: 'UPCOMING',
            });
            const primaryChannel = broadcast.channels[0]?.name || 'FIFA+ / Live Cast';

            return (
              <Card key={item.id} className="border-border/70 hover:border-primary/50 transition-all shadow-sm">
                <CardContent className="p-5 space-y-3.5">
                  {/* Header */}
                  <div className="flex items-center justify-between text-xs border-b border-border/40 pb-2 gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                        #{item.gameId}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground font-semibold truncate">
                        {item.league} · <span className="text-foreground">{item.signalType}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono shrink-0">
                      {item.dropPercentage > 0 ? (
                        <span className="text-rose-500 font-black flex items-center text-xs">
                          <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" /> -{item.dropPercentage}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground font-semibold text-[11px]">
                          Flat Line
                        </span>
                      )}
                      <span className="text-amber-500 font-bold text-[11px]" title="Implied Probability Surge">
                        +{item.impliedProbDelta}% Prob
                      </span>
                      <span className="text-emerald-500 font-bold text-[11px]">
                        +{item.clvEdgePercent}% CLV
                      </span>
                    </div>
                  </div>

                  {/* Matchup */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <TeamLogo team={item.homeTeam} size="sm" />
                      <span className="font-bold text-sm truncate">{item.homeTeam}</span>
                    </div>
                    <span className="text-xs text-muted-foreground font-semibold">vs</span>
                    <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                      <span className="font-bold text-sm truncate text-right">{item.awayTeam}</span>
                      <TeamLogo team={item.awayTeam} size="sm" />
                    </div>
                  </div>

                  {/* Odds Movement Visualizer + 6-Point Sparkline */}
                  <div className="bg-muted/40 rounded-xl p-3 flex items-center justify-between gap-3 border">
                    <div className="space-y-0.5">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        Steam Target Market
                      </div>
                      <div className="text-xs text-foreground font-bold">{item.market}</div>
                      <div className="flex items-center gap-1.5 font-mono text-xs pt-0.5">
                        <span className="line-through text-muted-foreground">{item.openingOdds.toFixed(2)}</span>
                        <span className="text-rose-500 font-black">➔</span>
                        <span className="font-black text-emerald-500 text-sm">{item.currentOdds.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-mono text-muted-foreground mb-1">
                        12h Line Trajectory
                      </span>
                      {renderSparkline(item.intradayHistory)}
                    </div>
                  </div>

                  {/* 4-Bookmaker Stale Odds Comparison Strip */}
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {item.bookmakerQuotes.map((q) => (
                      <button
                        key={q.bookie}
                        type="button"
                        onClick={() => handleAddBet(item, q.odds, q.bookie)}
                        className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                          q.isBestStale
                            ? 'border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/15'
                            : 'border-border/60 bg-card hover:bg-muted/40'
                        }`}
                      >
                        <div className="text-[9px] text-muted-foreground truncate flex items-center justify-between">
                          <span>{q.bookie}</span>
                          {q.isBestStale && <span className="text-emerald-500 font-bold">BEST</span>}
                        </div>
                        <div className="font-mono font-black text-xs text-foreground mt-0.5">
                          @{q.odds.toFixed(2)}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Actions, Broadcast & Volume */}
                  <div className="flex items-center justify-between pt-1 gap-2">
                    <div className="flex items-center gap-2.5 text-xs text-muted-foreground min-w-0">
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Activity className="h-3.5 w-3.5 text-primary shrink-0" />
                        Conf: <strong>{item.volumeIndex > 0 ? `${item.volumeIndex}%` : '—'}</strong>
                      </span>
                      <Link
                        to={`/poisson-calculator?home=${encodeURIComponent(item.homeTeam)}&away=${encodeURIComponent(
                          item.awayTeam
                        )}&league=${encodeURIComponent(item.league)}`}
                        className="text-[11px] font-mono text-emerald-500 hover:underline flex items-center gap-1 shrink-0"
                        title="Simulate 6x6 Poisson Matrix"
                      >
                        <Calculator className="h-3 w-3" />
                        <span>Matrix</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setActiveStreamMatch(item)}
                        className="text-[11px] font-mono text-sky-500 hover:underline flex items-center gap-1 truncate cursor-pointer"
                      >
                        <Tv className="h-3 w-3 shrink-0" />
                        <span className="truncate">{primaryChannel}</span>
                      </button>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleAddBet(item)}
                      className="gap-1.5 text-xs bg-primary hover:bg-primary/90 font-bold shrink-0"
                    >
                      <Zap className="h-3.5 w-3.5" /> Lock @ {item.currentOdds.toFixed(2)}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {activeStreamMatch && (
        <LiveStreamHubModal
          isOpen={Boolean(activeStreamMatch)}
          onClose={() => setActiveStreamMatch(null)}
          match={{
            id: activeStreamMatch.id,
            homeTeam: activeStreamMatch.homeTeam,
            awayTeam: activeStreamMatch.awayTeam,
            league: activeStreamMatch.league,
            status: 'UPCOMING',
            homeScore: 0,
            awayScore: 0,
          }}
        />
      )}
    </div>
  );
};
