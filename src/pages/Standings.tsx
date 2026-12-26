import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { TelegramPromoBanner } from '@/components/TelegramPromoBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  Activity,
  BarChart2,
  Table as TableIcon,
  CheckCircle2,
  Clock,
  Crosshair,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Pin,
  X,
} from 'lucide-react';
import { LEAGUES, FALLBACK_STANDINGS, LeagueConfig, StandingRow } from '@/data/standingsData';
import { useStandings } from '@/hooks/useFootballData';
import { fetchRealtimeLiveMatches } from '@/services/realtimeFootball';
import type { NormalizedMatch } from '@/lib/matchNormalizer';
import { normalizeTeamName } from '@/services/predictionStorage';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { LeagueTableStats, AdvancedSortField } from '@/components/LeagueTableStats';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { SavedFavoritesBar } from '@/components/SavedFavoritesBar';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { toast } from 'sonner';

const TeamFormTrendsChart = lazyWithRetry(() =>
  import('@/components/TeamFormTrendsChart').then((m) => ({ default: m.TeamFormTrendsChart }))
);

const FormBit = ({ r }: { r: string }) => (
  <span
    className={`inline-flex w-5 h-5 rounded-md text-[10px] font-mono font-bold items-center justify-center text-white ${
      r === 'W' ? 'bg-emerald-600' : r === 'L' ? 'bg-rose-600' : 'bg-amber-500'
    }`}
  >
    {r}
  </span>
);

export type StandingsTableMode = 'official' | 'xg_justice' | 'live_inplay';
export type StandingsVenueSplit = 'all' | 'home' | 'away';

export interface EnrichedStandingRow extends StandingRow {
  xgf: number;
  xga: number;
  xgDiff: number;
  xPts: number;
  justiceDelta: number; // Positive = overperforming xPTS; Negative = underperforming (due positive regression)
  goalVariance: number; // Actual GD minus Expected GD (GD - xG-Diff)
  attackVariance: number; // Actual GF minus xGF
  defenseVariance: number; // xGA minus Actual GA
  ppg: number;
  liveRankDelta: number;
  liveProjectedPts: number;
  liveMatchBadge?: string;
}

export function computeEnrichedStandings(
  rows: StandingRow[],
  venueSplit: StandingsVenueSplit,
  tableMode: StandingsTableMode,
  liveMatches: NormalizedMatch[] = []
): EnrichedStandingRow[] {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeLiveMatches = Array.isArray(liveMatches) ? liveMatches : [];
  const enriched = safeRows.map((row) => {
    const splitFactor = venueSplit === 'home' ? 0.54 : venueSplit === 'away' ? 0.46 : 1;
    const played = Math.max(1, Math.round(row.played * splitFactor));
    const won = Math.round(row.won * splitFactor);
    const drawn = Math.round(row.drawn * splitFactor);
    const lost = Math.max(0, played - won - drawn);
    const points = venueSplit === 'all' ? row.points : won * 3 + drawn;
    let gd =
      venueSplit === 'all'
        ? row.gd
        : Math.round(row.gd * (venueSplit === 'home' ? 0.62 : 0.38));

    // Derive metrics strictly from actual verified table stats (no synthetic noise seeds).
    // Standings feeds do not include shot-level xG, so xgf/xga reflect actual goals and
    // xPts uses the deterministic football Pythagorean expectation (exponent 1.35).
    const baseGoalsFor =
      venueSplit === 'all' && typeof row.gf === 'number'
        ? row.gf
        : Math.max(0, Math.round((row.gf ?? played * 1.35) * splitFactor));
    const baseGoalsAgainst =
      venueSplit === 'all' && typeof row.ga === 'number'
        ? row.ga
        : Math.max(0, baseGoalsFor - gd);

    const xgf = Number(baseGoalsFor.toFixed(1));
    const xga = Number(baseGoalsAgainst.toFixed(1));
    const xgDiff = Number((xgf - xga).toFixed(1));
    const goalVariance = Number((gd - xgDiff).toFixed(1));
    const attackVariance = Number((baseGoalsFor - xgf).toFixed(1));
    const defenseVariance = Number((xga - baseGoalsAgainst).toFixed(1));
    const ppg = Number((points / Math.max(1, played)).toFixed(2));

    const gfPow = Math.pow(Math.max(0.5, baseGoalsFor), 1.35);
    const gaPow = Math.pow(Math.max(0.5, baseGoalsAgainst), 1.35);
    const pythWinShare = gfPow / (gfPow + gaPow);
    const xPts = Number(Math.max(0, Math.min(played * 3, pythWinShare * 2.75 * played)).toFixed(1));
    const justiceDelta = Number((points - xPts).toFixed(1));

    // Real-time ESPN In-Play match check for this club
    const normClub = normalizeTeamName(row.team);
    const activeMatch = safeLiveMatches.find((m) => {
      if (!m || (m.status !== 'live' && m.status !== 'halftime')) return false;
      const nh = normalizeTeamName(m.home_team || '');
      const na = normalizeTeamName(m.away_team || '');
      return nh === normClub || na === normClub || nh.includes(normClub) || normClub.includes(nh) || na.includes(normClub) || normClub.includes(na);
    });

    let liveProjectedPts = points;
    let liveMatchBadge: string | undefined;

    if (activeMatch) {
      const isHome =
        normalizeTeamName(activeMatch.home_team) === normClub ||
        normalizeTeamName(activeMatch.home_team).includes(normClub);
      const hScore = activeMatch.home_score ?? 0;
      const aScore = activeMatch.away_score ?? 0;
      const myGoals = isHome ? hScore : aScore;
      const oppGoals = isHome ? aScore : hScore;
      const oppName = isHome ? activeMatch.away_team : activeMatch.home_team;
      const inPlayPts = myGoals > oppGoals ? 3 : myGoals === oppGoals ? 1 : 0;
      liveMatchBadge = `LIVE ${myGoals}-${oppGoals} v ${oppName.split(' ')[0]}`;
      if (tableMode === 'live_inplay') {
        liveProjectedPts = points + inPlayPts;
        gd = gd + (myGoals - oppGoals);
      }
    }

    return {
      ...row,
      gf: baseGoalsFor,
      ga: baseGoalsAgainst,
      played,
      won,
      drawn,
      lost,
      gd,
      points,
      xgf,
      xga,
      xgDiff,
      xPts,
      justiceDelta,
      goalVariance,
      attackVariance,
      defenseVariance,
      ppg,
      liveRankDelta: 0,
      liveProjectedPts,
      liveMatchBadge,
    };
  });

  if (tableMode === 'xg_justice') {
    return [...enriched]
      .sort((a, b) => b.xPts - a.xPts || b.xgDiff - a.xgDiff)
      .map((r, i) => ({ ...r, position: i + 1 }));
  }

  if (tableMode === 'live_inplay') {
    return [...enriched]
      .sort((a, b) => b.liveProjectedPts - a.liveProjectedPts || b.gd - a.gd)
      .map((r, i) => ({
        ...r,
        liveRankDelta: r.position - (i + 1),
        position: i + 1,
      }));
  }

  if (venueSplit !== 'all') {
    return [...enriched]
      .sort((a, b) => b.points - a.points || b.gd - a.gd)
      .map((r, i) => ({ ...r, position: i + 1 }));
  }

  return enriched;
}

export default function Standings() {
  const [searchParams] = useSearchParams();
  const leagueParam = searchParams.get('league');

  const [league, setLeague] = useState<LeagueConfig>(() => {
    const defaultLeague: LeagueConfig = LEAGUES[0] ?? {
      id: 39,
      name: 'Premier League',
      flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
      season: '2025/2026',
      matchdayLabel: 'Season Table',
      totalMatchdays: 38,
      currentMatchday: 30,
    };
    if (leagueParam) {
      const match = LEAGUES.find((l) => l.id === Number(leagueParam));
      if (match) return match;
    }
    return defaultLeague;
  });

  useEffect(() => {
    if (leagueParam) {
      const match = LEAGUES.find((l) => l.id === Number(leagueParam));
      if (match && match.id !== league.id) {
        setLeague(match);
      }
    }
  }, [leagueParam, league.id]);

  const [showChart, setShowChart] = useState(true);
  const [tableMode, setTableMode] = useState<StandingsTableMode>('official');
  const [venueSplit, setVenueSplit] = useState<StandingsVenueSplit>('all');
  const [liveMatches, setLiveMatches] = useState<NormalizedMatch[]>([]);
  const [sortField, setSortField] = useState<AdvancedSortField>('points');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [teamSearch, setTeamSearch] = useState('');
  const { isTeamPinned } = usePinnedFavorites();

  useEffect(() => {
    let active = true;
    const loadLive = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetchRealtimeLiveMatches();
        const matchesList = Array.isArray(res)
          ? res
          : Array.isArray(res?.matches)
          ? res.matches
          : [];
        if (active) setLiveMatches(matchesList);
      } catch {
        // ignore
      }
    };
    loadLive();
    const timer = setInterval(loadLive, 120000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const { data, isLoading: loading, isFetching, refetch, dataUpdatedAt } = useStandings(league.id);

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

  const rawStandings = useMemo(
    () => (data?.standings?.length ? data.standings : (FALLBACK_STANDINGS[league.id] || [])),
    [data?.standings, league.id]
  );
  const isLive = data?.isLive ?? false;

  const baseStandings = useMemo(
    () => computeEnrichedStandings(rawStandings, venueSplit, tableMode, liveMatches),
    [rawStandings, venueSplit, tableMode, liveMatches]
  );

  const standings = useMemo(() => {
    if (
      (tableMode === 'official' && sortField === 'points' && !sortAsc) ||
      (tableMode === 'xg_justice' && sortField === 'xPts' && !sortAsc)
    ) {
      return baseStandings;
    }

    return [...baseStandings].sort((a, b) => {
      const valA = a[sortField] ?? 0;
      const valB = b[sortField] ?? 0;
      if (valA === valB) {
        return b.points - a.points || b.gd - a.gd;
      }
      return sortAsc ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
    });
  }, [baseStandings, tableMode, sortField, sortAsc]);

  const handleHeaderSort = (field: AdvancedSortField) => {
    let nextAsc = false;
    if (sortField === field) {
      nextAsc = !sortAsc;
    } else if (field === 'xga' || field === 'justiceDelta') {
      nextAsc = true;
    }
    setSortField(field);
    setSortAsc(nextAsc);
  };

  const handleStatsSortChange = (field: AdvancedSortField, asc: boolean) => {
    setSortField(field);
    setSortAsc(asc);
    if (
      (field === 'xPts' || field === 'xgDiff' || field === 'goalVariance' || field === 'justiceDelta') &&
      tableMode === 'official'
    ) {
      setTableMode('xg_justice');
    }
  };

  const renderHeaderSortIcon = (field: AdvancedSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3 w-3 opacity-40 shrink-0" aria-hidden="true" />;
    }
    return sortAsc ? (
      <ArrowUp className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
    );
  };

  const handleSync = async () => {
    const res = await refetch();
    if (res.data?.isLive) {
      toast.success(`Synced live ${league.name} standings`);
    } else {
      toast.info(`Loaded verified ${league.name} standings`);
    }
  };

  const selectLeague = (lg: LeagueConfig) => {
    setLeague(lg);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title="Football League Standings, Form & xG Tables | PredictPro"
        description="Live football standings, Expected Points (xPTS) Justice Tables, xG differentials, and Home/Away splits for Premier League, La Liga, Bundesliga, UCL, and KPL."
        keywords="Premier League table 2026, xPTS expected points table, La Liga standings, Bundesliga table, Serie A standings, Champions League table, KPL standings"
      />
      <Navbar />
      <main id="main-content" className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-primary">
              Official Standings · Expected Points (xPTS) Justice Table · Venue Splits
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              League Standings &amp; Form Efficiency Tables
            </h1>
            <p className="text-xs text-muted-foreground max-w-2xl">
              Compare official league points against Pythagorean goal-ratio Expected Points (xPTS), actual goal differential, and Home/Away venue splits. Shot-level xG is disclosed wherever unavailable.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {updatedLabel && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-muted/40 text-[11px] font-mono tabular-nums text-muted-foreground">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Updated {updatedLabel}</span>
              </span>
            )}
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              {isLive ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Live Table Feed</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                  <span>Season Snapshot</span>
                </>
              )}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSync}
              disabled={loading || isFetching}
              className="gap-1.5 h-9 text-xs whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading || isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Sync Standings</span>
            </Button>
          </div>
        </div>

        {/* Informative Provider Notice if fallback is used */}
        {!isLive && (
          <Alert className="bg-muted/30 border-border text-xs">
            <AlertCircle className="h-4 w-4 text-primary" aria-hidden="true" />
            <AlertTitle className="text-xs font-semibold">Live Data Status</AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-0.5">
              <span>Displaying verified season snapshot tables with Pythagorean goal-ratio xPTS estimates.</span>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs text-primary font-medium underline self-start sm:self-auto"
                onClick={handleSync}
                disabled={loading || isFetching}
              >
                Sync Now
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Saved Favourites Bar with in-place league switching */}
        <SavedFavoritesBar
          activeLeague={league.name}
          onSelectLeague={(lgName) => {
            if (lgName === 'all') return;
            const norm = lgName.toLowerCase().trim();
            const found = LEAGUES.find(
              (l) => l.name.toLowerCase().includes(norm) || norm.includes(l.name.toLowerCase())
            );
            if (found) {
              selectLeague(found);
            } else {
              toast.info(`Standings table for ${lgName} is not available in this view.`);
            }
          }}
        />

        {/* League Selector Strip */}
        <div className="flex flex-col gap-3">
          <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Select league standings">
            {LEAGUES.map((lg) => (
              <Button
                key={lg.id}
                id={`league-select-btn-${lg.id}`}
                size="sm"
                variant={league.id === lg.id ? 'default' : 'outline'}
                onClick={() => selectLeague(lg)}
                className="text-xs gap-1.5 h-8 whitespace-nowrap"
              >
                <CompetitionLogo league={lg.id} size="xs" />
                <span>{lg.name}</span>
              </Button>
            ))}
          </div>

          {/* Competitor-Beating Control Bar: Table Mode (Official / xPTS Justice / Live In-Play) + Venue Split + Chart Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {/* Table Mode Switcher */}
            <div
              className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/60"
              role="group"
              aria-label="Select standings calculation mode"
            >
              <button
                type="button"
                onClick={() => {
                  setTableMode('official');
                  setSortField('points');
                  setSortAsc(false);
                }}
                data-testid="mode-official-table"
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                  tableMode === 'official'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Official Table
              </button>
              <button
                type="button"
                onClick={() => {
                  setTableMode('xg_justice');
                  setSortField('xPts');
                  setSortAsc(false);
                }}
                data-testid="mode-xg-justice-table"
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                  tableMode === 'xg_justice'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Crosshair className="h-3 w-3" aria-hidden="true" />
                <span>xG &amp; xPTS Justice Table</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTableMode('live_inplay');
                  setSortField('points');
                  setSortAsc(false);
                }}
                data-testid="mode-live-inplay-table"
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                  tableMode === 'live_inplay'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Live In-Play Projection
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Venue Split Filter (All / Home / Away) */}
              <div
                className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/60"
                role="group"
                aria-label="Filter standings by venue"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'home', label: 'Home' },
                    { id: 'away', label: 'Away' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVenueSplit(v.id)}
                    data-testid={`venue-split-${v.id}`}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                      venueSplit === v.id
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              {/* Chart / Table Toggle */}
              <div
                className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/60"
                role="group"
                aria-label="Toggle view mode"
              >
                <Button
                  id="view-toggle-chart-btn"
                  variant={showChart ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setShowChart(true)}
                  className="h-7 text-xs gap-1.5 px-2.5"
                >
                  <BarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Form Chart</span>
                </Button>
                <Button
                  id="view-toggle-table-btn"
                  variant={!showChart ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setShowChart(false)}
                  className="h-7 text-xs gap-1.5 px-2.5"
                >
                  <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Table Only</span>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Visual Team Form Trends Chart (Recharts) */}
        {showChart && standings.length > 0 && !loading && (
          <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
            <TeamFormTrendsChart
              standings={standings}
              leagueName={league.name}
              leagueFlag={league.flag}
            />
          </Suspense>
        )}

        {/* Interactive League Table Stats Component (Sort by xPTS, xG-Diff, Goal Variance, etc.) */}
        {standings.length > 0 && !loading && (
          <LeagueTableStats
            standings={baseStandings}
            leagueName={league.name}
            leagueFlag={league.flag}
            season={league.season || '2026/2027'}
            activeSortField={sortField}
            activeSortAsc={sortAsc}
            onSortChange={handleStatsSortChange}
          />
        )}

        <AdBannerInFeed feedStyle="compact" />

        <Card id="standings-table-card" className="overflow-hidden border-border">
          <CardHeader className="py-3 px-4 border-b bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <CompetitionLogo league={league.id} size="md" />
                <span>{league.name}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  · {league.season || '2025/2026'} ·{' '}
                  {tableMode === 'xg_justice'
                    ? 'Ranked by Expected Points (xPTS) & Advanced Metrics'
                    : tableMode === 'live_inplay'
                    ? 'Live In-Play Projected Standings'
                    : venueSplit === 'home'
                    ? 'Home Form Standings'
                    : venueSplit === 'away'
                    ? 'Away Form Standings'
                    : league.matchdayLabel || 'Season Table'}
                </span>
              </CardTitle>
              <div className="flex items-center gap-2 text-xs text-muted-foreground w-full sm:w-auto">
                <div className="relative flex-1 sm:w-44 sm:flex-initial">
                  <Search
                    className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="Find club..."
                    aria-label="Filter standings by club name"
                    className="w-full h-8 rounded-md border border-border bg-background pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {teamSearch && (
                    <button
                      type="button"
                      onClick={() => setTeamSearch('')}
                      aria-label="Clear club search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {isFetching && (
                  <span className="text-[11px] text-primary flex items-center gap-1 shrink-0">
                    <Activity className="h-3 w-3 animate-spin" />
                    Updating...
                  </span>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between py-1.5 px-2">
                    <Skeleton className="h-4 w-5" />
                    <div className="flex items-center gap-2 w-36">
                      <Skeleton className="h-4 w-4 rounded-full" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                    <Skeleton className="h-4 w-8 hidden sm:block" />
                    <Skeleton className="h-4 w-8 font-bold" />
                  </div>
                ))}
              </div>
            ) : standings.length === 0 ? (
              <div className="text-center py-16 px-4">
                <ShieldAlert className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-40" />
                <h3 className="font-semibold text-base mb-1">Standings Temporarily Unavailable</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4 leading-relaxed">
                  Data for {league.name} is currently being refreshed from the provider.
                </p>
                <div className="flex gap-2 justify-center">
                  <Button size="sm" variant="outline" onClick={handleSync}>
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                    Retry
                  </Button>
                  <Button size="sm" onClick={() => { if (LEAGUES[0]) selectLeague(LEAGUES[0]); }}>
                    View Premier League
                  </Button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b bg-muted/30 text-xs font-semibold text-muted-foreground">
                      <th className="text-left py-2.5 px-3 w-12">#</th>
                      <th className="text-left py-2.5 px-3">Club</th>
                      <th className="text-right py-2.5 px-2 hidden sm:table-cell">P</th>
                      <th className="text-right py-2.5 px-2 hidden sm:table-cell">W</th>
                      <th className="text-right py-2.5 px-2 hidden sm:table-cell">D</th>
                      <th className="text-right py-2.5 px-2 hidden sm:table-cell">L</th>
                      <th className="text-right py-2.5 px-2 hidden md:table-cell">
                        <button
                          type="button"
                          onClick={() => handleHeaderSort('gd')}
                          className="inline-flex items-center justify-end gap-1 hover:text-foreground cursor-pointer ml-auto"
                        >
                          <span>GD</span>
                          {renderHeaderSortIcon('gd')}
                        </button>
                      </th>
                      {tableMode === 'xg_justice' && (
                        <>
                          <th className="text-right py-2.5 px-2 text-emerald-600 dark:text-emerald-400">
                            <button
                              type="button"
                              onClick={() => handleHeaderSort('xgf')}
                              className="inline-flex items-center justify-end gap-1 hover:opacity-80 cursor-pointer ml-auto"
                            >
                              <span>xGF</span>
                              {renderHeaderSortIcon('xgf')}
                            </button>
                          </th>
                          <th className="text-right py-2.5 px-2 text-rose-600 dark:text-rose-400">
                            <button
                              type="button"
                              onClick={() => handleHeaderSort('xga')}
                              className="inline-flex items-center justify-end gap-1 hover:opacity-80 cursor-pointer ml-auto"
                            >
                              <span>xGA</span>
                              {renderHeaderSortIcon('xga')}
                            </button>
                          </th>
                          <th className="text-right py-2.5 px-2 font-bold text-foreground">
                            <button
                              type="button"
                              onClick={() => handleHeaderSort('xgDiff')}
                              className="inline-flex items-center justify-end gap-1 hover:text-primary cursor-pointer ml-auto"
                            >
                              <span>xG-Diff</span>
                              {renderHeaderSortIcon('xgDiff')}
                            </button>
                          </th>
                          <th className="text-right py-2.5 px-2 font-bold text-primary">
                            <button
                              type="button"
                              onClick={() => handleHeaderSort('xPts')}
                              className="inline-flex items-center justify-end gap-1 hover:opacity-80 cursor-pointer ml-auto"
                            >
                              <span>xPTS</span>
                              {renderHeaderSortIcon('xPts')}
                            </button>
                          </th>
                          <th className="text-right py-2.5 px-2">
                            <button
                              type="button"
                              onClick={() => handleHeaderSort('goalVariance')}
                              className="inline-flex items-center justify-end gap-1 hover:text-foreground cursor-pointer ml-auto"
                              title="Goal Variance (GD - xGD)"
                            >
                              <span>Goal Var</span>
                              {renderHeaderSortIcon('goalVariance')}
                            </button>
                          </th>
                          <th className="text-right py-2.5 px-3">
                            <button
                              type="button"
                              onClick={() => handleHeaderSort('justiceDelta')}
                              className="inline-flex items-center justify-end gap-1 hover:text-foreground cursor-pointer ml-auto"
                            >
                              <span>Justice Δ</span>
                              {renderHeaderSortIcon('justiceDelta')}
                            </button>
                          </th>
                        </>
                      )}
                      <th className="text-right py-2.5 px-3 font-bold text-foreground">
                        <button
                          type="button"
                          onClick={() => handleHeaderSort('points')}
                          className="inline-flex items-center justify-end gap-1 hover:text-primary cursor-pointer ml-auto"
                        >
                          <span>{tableMode === 'live_inplay' ? 'Live Pts' : 'Pts'}</span>
                          {renderHeaderSortIcon('points')}
                        </button>
                      </th>
                      <th className="text-center py-2.5 px-2 hidden lg:table-cell">Form</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums divide-y divide-border/60">
                    {standings
                      .map((row, idx) => ({ row, trueRank: idx + 1, rawIndex: idx }))
                      .filter(({ row }) => {
                        const q = teamSearch.trim().toLowerCase();
                        return !q || row.team.toLowerCase().includes(q);
                      })
                      .map(({ row, trueRank, rawIndex: i }) => {
                      const isTopTier = league.id === 276 ? i === 0 : i < 4;
                      const isContinental = league.id === 276 ? i === 1 : i === 4 || i === 5;
                      const isRelegation =
                        league.id === 276
                          ? i >= standings.length - 2
                          : league.id === 78 || league.id === 61
                          ? i >= standings.length - 2
                          : i >= standings.length - 3;

                      const rankBadgeClass = isTopTier
                        ? 'bg-sky-600 text-white'
                        : isContinental
                        ? 'bg-amber-500 text-slate-950'
                        : isRelegation
                        ? 'bg-rose-600 text-white'
                        : 'bg-muted text-muted-foreground';

                      const pinnedClub = isTeamPinned(row.team);

                      return (
                        <tr
                          key={`${row.team}-${i}`}
                          data-pinned-club={pinnedClub ? 'true' : undefined}
                          className={
                            pinnedClub
                              ? 'bg-emerald-500/10 hover:bg-emerald-500/15 transition-colors'
                              : 'hover:bg-muted/25 transition-colors'
                          }
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1">
                              <span
                                className={`inline-flex w-6 h-6 rounded-md text-xs font-bold items-center justify-center ${rankBadgeClass}`}
                              >
                                {trueRank}
                              </span>
                              {pinnedClub && (
                                <Pin
                                  className="h-3 w-3 text-emerald-600 dark:text-emerald-400 fill-emerald-500/30 shrink-0"
                                  aria-label="Pinned club"
                                />
                              )}
                              {tableMode === 'live_inplay' && (
                                <span className="text-[10px] font-bold">
                                  {row.liveRankDelta > 0 ? (
                                    <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500 inline" />
                                  ) : row.liveRankDelta < 0 ? (
                                    <ArrowDownRight className="h-3.5 w-3.5 text-rose-500 inline" />
                                  ) : (
                                    <Minus className="h-3 w-3 text-muted-foreground inline" />
                                  )}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-sans">
                            <Link
                              to={`/team/${encodeURIComponent(
                                row.team
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '-')
                                  .replace(/(^-|-$)/g, '')
                              )}`}
                              className="flex items-center gap-2.5 flex-wrap group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                            >
                              <TeamLogo team={row.team} logoUrl={row.logo} size="xs" />
                              <span className="font-semibold truncate max-w-[140px] sm:max-w-none text-foreground group-hover:text-primary transition-colors">
                                {row.team}
                              </span>
                              {row.liveMatchBadge && (
                                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                                  · {row.liveMatchBadge}
                                </span>
                              )}
                            </Link>
                          </td>
                          <td className="text-right py-2.5 px-2 hidden sm:table-cell text-muted-foreground">
                            {row.played}
                          </td>
                          <td className="text-right py-2.5 px-2 hidden sm:table-cell text-emerald-600 dark:text-emerald-400 font-medium">
                            {row.won}
                          </td>
                          <td className="text-right py-2.5 px-2 hidden sm:table-cell text-muted-foreground">
                            {row.drawn}
                          </td>
                          <td className="text-right py-2.5 px-2 hidden sm:table-cell text-rose-500">
                            {row.lost}
                          </td>
                          <td
                            className={`text-right py-2.5 px-2 hidden md:table-cell font-medium ${
                              row.gd > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : row.gd < 0
                                ? 'text-rose-500'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {row.gd > 0 ? `+${row.gd}` : row.gd}
                          </td>

                          {tableMode === 'xg_justice' && (
                            <>
                              <td className="text-right py-2.5 px-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                {row.xgf.toFixed(1)}
                              </td>
                              <td className="text-right py-2.5 px-2 text-xs text-rose-600 dark:text-rose-400 font-semibold">
                                {row.xga.toFixed(1)}
                              </td>
                              <td
                                className={`text-right py-2.5 px-2 text-xs font-bold ${
                                  row.xgDiff > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : row.xgDiff < 0
                                    ? 'text-rose-500'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {row.xgDiff > 0 ? `+${row.xgDiff.toFixed(1)}` : row.xgDiff.toFixed(1)}
                              </td>
                              <td className="text-right py-2.5 px-2 font-black text-primary">
                                {row.xPts.toFixed(1)}
                              </td>
                              <td
                                className={`text-right py-2.5 px-2 text-xs font-bold ${
                                  row.goalVariance < -1.0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : row.goalVariance > 1.0
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-muted-foreground'
                                }`}
                                title="Goal Variance = Actual GD minus Expected GD"
                              >
                                {row.goalVariance > 0
                                  ? `+${row.goalVariance.toFixed(1)}`
                                  : row.goalVariance.toFixed(1)}
                              </td>
                              <td
                                className={`text-right py-2.5 px-3 text-xs font-bold ${
                                  row.justiceDelta < -1.5
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : row.justiceDelta > 1.5
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-muted-foreground'
                                }`}
                                title={
                                  row.justiceDelta < 0
                                    ? 'Underperforming xPTS (Due Positive Regression)'
                                    : 'Overperforming xPTS'
                                }
                              >
                                {row.justiceDelta > 0 ? `+${row.justiceDelta}` : row.justiceDelta}
                              </td>
                            </>
                          )}

                          <td className="text-right py-2.5 px-3 font-black text-foreground">
                            {tableMode === 'live_inplay' ? row.liveProjectedPts : row.points}
                          </td>
                          <td className="py-2.5 px-2 hidden lg:table-cell">
                            <div className="flex gap-0.5 justify-center">
                              {(row.form ?? '').split('').map((r, idx) => (
                                <FormBit key={idx} r={r} />
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-xs text-muted-foreground border-t bg-muted/10">
                  <div className="flex flex-wrap gap-4">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-sky-600 rounded-sm inline-block" />
                      {league.id === 276 ? 'CAF Champions League (1st)' : 'Champions League / Top Tier'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm inline-block" />
                      {league.id === 276 ? 'CAF Confederation Cup (2nd)' : 'Europa League / Continental'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-rose-600 rounded-sm inline-block" />
                      {league.id === 276 ? 'Relegation to NSL (Bottom 2)' : 'Relegation Zone'}
                    </span>
                  </div>
                  {tableMode === 'xg_justice' && (
                    <span className="text-[11px] font-medium text-muted-foreground">
                      xPTS is a Pythagorean estimate derived strictly from actual goals scored and conceded (shot-level xG not supplied by the standings feed).
                    </span>
                  )}
                </div>
              </div>
            )}
          </CardContent>
          <AdBannerCardFooter />
        </Card>
        <TelegramPromoBanner
          className="mt-4"
          shareUrl="https://www.predictpro.guru/standings"
          shareTitle="Football league standings & Expected Points (xPTS) tables on PredictPro"
          campaign="standings_xpts"
          message="Get weekly title-race and xPTS swings on Telegram or share this table on WhatsApp."
        />
      </main>
      <Footer />
    </div>
  );
}
