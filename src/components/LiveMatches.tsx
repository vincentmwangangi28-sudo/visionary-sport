import { useState, useEffect, useMemo } from 'react';
import { useFootballData, ApiFootballLiveFixture } from '@/hooks/useFootballData';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { LiveMatchGridSkeleton } from '@/components/PredictionCardSkeleton';
import {
  RefreshCw,
  Radio,
  ShieldAlert,
  Crosshair,
  Tv,
  Clock,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TeamLogo, TeamJerseyBadge } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { resolveTeamIdentity } from '@/services/teamLogos';
import { LivePitchVisualizer } from '@/components/LivePitchVisualizer';
import { MatchDeepSummaryPanel } from '@/components/MatchDeepSummaryPanel';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import { hapticService } from '@/services/hapticService';
import { toast } from 'sonner';

type LiveSectionTab = 'all' | 'in_play' | 'upcoming' | 'finished';
type LiveDateScope = 'all' | 'today' | 'yesterday' | 'upcoming';

const TOP_LEAGUE_REGEX =
  /premier league|la liga|serie a|bundesliga|ligue 1|champions league|europa league|conference league|nations league|caf|afcon|mls|saudi pro|eredivisie|primeira liga|kenyan|kpl/i;

export const LiveMatches = () => {
  const [activeFilter, setActiveFilter] = useState<LiveSectionTab>('all');
  const [competitionFilter, setCompetitionFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<LiveDateScope>('all');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(() => new Date());
  const [inspectedMatch, setInspectedMatch] = useState<ApiFootballLiveFixture | null>(null);

  const { formatKickoff } = useUserPreferences();

  const {
    liveFixtures: matches,
    isLiveLoading: loading,
    isLiveFetching,
    refetchLive: refresh,
    isServiceUnavailable,
    serviceUnavailableMessage,
    liveCachedAt,
    isLiveStale,
    isLiveUnavailable,
  } = useFootballData({
    livePollInterval: 30_000,
  });

  useEffect(() => {
    if (matches.length > 0) {
      setLastSyncedAt(liveCachedAt ? new Date(liveCachedAt) : new Date());
    }
  }, [matches, liveCachedAt]);

  const { inPlayMatches, upcomingMatches, finishedMatches, availableCompetitions, totalUniqueCount } = useMemo(() => {
    const seenIds = new Set<string>();
    const uniqueMatches = matches.filter((m) => {
      if (!m?.id || seenIds.has(m.id)) return false;
      seenIds.add(m.id);
      return true;
    });

    const sortByTopLeagueAndStatus = (list: ApiFootballLiveFixture[]) =>
      [...list].sort((a, b) => {
        const rankStatus = (s?: string) => (s === 'live' || s === 'halftime' ? 0 : s === 'upcoming' ? 1 : 2);
        const sDiff = rankStatus(a.status) - rankStatus(b.status);
        if (sDiff !== 0) return sDiff;
        const aTop = TOP_LEAGUE_REGEX.test(a.league) ? 0 : 1;
        const bTop = TOP_LEAGUE_REGEX.test(b.league) ? 0 : 1;
        return aTop - bTop;
      });

    const inPlay = sortByTopLeagueAndStatus(
      uniqueMatches.filter((m) => m.status === 'live' || m.status === 'halftime')
    );
    const upcoming = sortByTopLeagueAndStatus(
      uniqueMatches.filter((m) => m.status === 'upcoming')
    );
    const finished = sortByTopLeagueAndStatus(
      uniqueMatches.filter((m) => m.status === 'finished')
    );
    const comps = Array.from(new Set(uniqueMatches.map((m) => m.league).filter(Boolean))).sort();

    return {
      inPlayMatches: inPlay,
      upcomingMatches: upcoming,
      finishedMatches: finished,
      availableCompetitions: comps,
      totalUniqueCount: uniqueMatches.length,
    };
  }, [matches]);

  const displayedMatches = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);

    let pool: ApiFootballLiveFixture[] = [];
    if (activeFilter === 'in_play') {
      pool = inPlayMatches;
    } else if (activeFilter === 'upcoming') {
      pool = upcomingMatches;
    } else if (activeFilter === 'finished') {
      pool = finishedMatches;
    } else {
      pool = [...inPlayMatches, ...upcomingMatches, ...finishedMatches];
    }

    if (competitionFilter !== 'ALL') {
      pool = pool.filter((m) => m.league === competitionFilter);
    }

    if (dateFilter !== 'all') {
      pool = pool.filter((m) => {
        const dKey = String(m.match_date || '').slice(0, 10);
        if (dateFilter === 'today') return dKey === todayKey;
        if (dateFilter === 'yesterday') return dKey === yesterday;
        if (dateFilter === 'upcoming') return dKey > todayKey || m.status === 'upcoming';
        return true;
      });
    }

    return pool;
  }, [activeFilter, competitionFilter, dateFilter, inPlayMatches, upcomingMatches, finishedMatches]);

  if (loading && matches.length === 0) {
    return (
      <section className="py-8 bg-muted/20 border-y border-border/40" aria-label="Loading live football scoreboard">
        <div className="container mx-auto px-4 max-w-7xl space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-800 dark:text-[#16C784] animate-pulse" aria-hidden="true" />
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground">
                Live Football Centre
              </h2>
              <span className="text-xs text-muted-foreground">Synchronizing scoreboard telemetry…</span>
            </div>
            <Skeleton className="h-7 w-36" />
          </div>
          <LiveMatchGridSkeleton count={3} />
        </div>
      </section>
    );
  }

  if ((isServiceUnavailable || isLiveUnavailable) && matches.length === 0) {
    return (
      <section className="py-6 bg-amber-500/5 border-y border-amber-500/20" aria-label="Live football feed status">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-bold text-sm">Live Scoreboard Data Temporarily Unavailable</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {serviceUnavailableMessage || 'Live match feeds are currently refreshing. Historical standings, team profiles, and statistical guides remain available.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => refresh()}
                disabled={isLiveFetching}
                className="text-xs min-h-[36px] px-3 gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLiveFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                Retry Connection
              </Button>
              <Button asChild size="sm" variant="secondary" className="text-xs min-h-[36px] px-3">
                <Link to="/standings">League Tables</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (matches.length === 0) {
    return (
      <section className="py-5 bg-muted/15 border-y border-border/50" aria-label="Live football scoreboard status">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <Radio className="h-4 w-4 text-emerald-800 dark:text-[#16C784] shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-foreground">Live Football Centre</h2>
                <p className="text-xs text-muted-foreground">
                  No active matches are currently in play. Explore upcoming schedules, completed results, or league standings.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refresh()}
                disabled={isLiveFetching}
                className="gap-1.5 text-xs h-8 px-2.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLiveFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                Refresh Feed
              </Button>
              <Button asChild size="sm" className="text-xs h-8 px-3 gap-1.5 font-bold bg-[#16C784] text-[#0B0E11] hover:bg-[#16C784]/90">
                <Link to="/live">
                  <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Full Live Centre</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const formattedCachedTime = liveCachedAt
    ? new Date(liveCachedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <section className="py-8 bg-muted/15 border-y border-border/50" aria-label="Live, Upcoming and Completed Matches">
      <div className="container mx-auto px-4 max-w-7xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="relative flex h-2.5 w-2.5">
                {!isLiveStale && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16C784] opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isLiveStale ? 'bg-amber-500' : 'bg-[#16C784]'}`}></span>
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <Radio className="h-5 w-5 text-emerald-800 dark:text-[#16C784]" aria-hidden="true" />
                <span>Live Football Centre</span>
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-600/30 dark:border-[#16C784]/30 text-[10px] font-mono font-bold text-emerald-800 dark:text-[#16C784]">
                {inPlayMatches.length} LIVE · {upcomingMatches.length} SCHEDULED · {finishedMatches.length} COMPLETED · 30s SYNC
              </span>
              {isLiveStale && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono font-semibold text-amber-800 dark:text-amber-300"
                  title="Showing last verified snapshot while live provider reconnects"
                >
                  CACHED{formattedCachedTime ? ` · ${formattedCachedTime}` : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Real-time scoreboard clearly partitioned into live matches, scheduled fixtures, and historical results · Synced{' '}
              <span className="font-mono tabular-nums text-foreground font-semibold">
                {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Match Status Filter */}
            <div className="inline-flex rounded-lg border border-border bg-card p-0.5 overflow-x-auto no-scrollbar max-w-full" role="group" aria-label="Filter by match status">
              {(
                [
                  { id: 'all', label: `All (${totalUniqueCount})` },
                  { id: 'in_play', label: `Live (${inPlayMatches.length})` },
                  { id: 'upcoming', label: `Upcoming (${upcomingMatches.length})` },
                  { id: 'finished', label: `Completed (${finishedMatches.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    hapticService.selection();
                    setActiveFilter(tab.id);
                  }}
                  aria-pressed={activeFilter === tab.id}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    activeFilter === tab.id
                      ? 'bg-[#16C784] text-[#0B0E11]'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Date Scope Filter */}
            <select
              aria-label="Filter matches by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as LiveDateScope)}
              className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="upcoming">Upcoming</option>
            </select>

            {/* Competition Filter */}
            <select
              aria-label="Filter matches by competition"
              value={competitionFilter}
              onChange={(e) => setCompetitionFilter(e.target.value)}
              className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground max-w-[190px]"
            >
              <option value="ALL">All Competitions ({availableCompetitions.length})</option>
              {availableCompetitions.map((comp) => (
                <option key={comp} value={comp}>
                  {comp}
                </option>
              ))}
            </select>

            <Button
              variant="outline"
              size="sm"
              aria-label="Refresh live scoreboard"
              title="Refresh live scoreboard"
              onClick={async () => {
                hapticService.selection();
                const res = await refresh();
                if (!res.isError) {
                  setLastSyncedAt(new Date());
                  toast.success('Synchronized match scoreboard');
                }
              }}
              disabled={isLiveFetching}
              className="gap-1.5 text-xs h-8 px-2.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLiveFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button asChild size="sm" className="text-xs h-8 px-3 gap-1.5 font-bold bg-[#16C784] text-[#0B0E11] hover:bg-[#16C784]/90">
              <Link to="/live">
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Full Live Centre</span>
              </Link>
            </Button>
          </div>
        </div>

        {displayedMatches.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              No matches match the selected competition, date, or status filter.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setActiveFilter('all');
                setCompetitionFilter('ALL');
                setDateFilter('all');
              }}
            >
              Reset Scoreboard Filters
            </Button>
          </div>
        ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {displayedMatches.slice(0, 6).map((m) => {
            const isLiveOrHt = m.status === 'live' || m.status === 'halftime';
            const isFinished = m.status === 'finished';
            const isUpcoming = m.status === 'upcoming';

            const hScore = m.home_score ?? null;
            const aScore = m.away_score ?? null;
            const parsedMin = m.minute ? parseInt(String(m.minute).replace(/\D/g, ''), 10) : null;
            const isHalftime = m.status === 'halftime' || String(m.minute).toUpperCase() === 'HT';
            const clockStr = isHalftime
              ? 'HT'
              : isFinished
              ? 'FT'
              : isUpcoming
              ? formatKickoff(m.match_date)
              : parsedMin
              ? `${parsedMin}'`
              : 'LIVE';

            const hasStats = Boolean(m.match_stats);
            const hPoss = m.match_stats?.homePossession ?? null;
            const aPoss = m.match_stats?.awayPossession ?? (hPoss != null ? 100 - hPoss : null);
            const hShots = m.match_stats?.homeShots ?? null;
            const aShots = m.match_stats?.awayShots ?? null;
            const hOnTarget = m.match_stats?.homeOnTarget ?? null;
            const aOnTarget = m.match_stats?.awayOnTarget ?? null;
            const hCorners = m.match_stats?.homeCorners ?? null;
            const aCorners = m.match_stats?.awayCorners ?? null;

            const homeIdentity = resolveTeamIdentity(m.home_team, m.league, m.home_logo);
            const awayIdentity = resolveTeamIdentity(m.away_team, m.league, m.away_logo);

            const matchSlug = formatMatchSlug(m.home_team, m.away_team, m.match_date);

            const latestEvent =
              Array.isArray(m.match_events) && m.match_events.length > 0
                ? m.match_events[m.match_events.length - 1]
                : null;
            const homeRed = (m.match_events || []).filter((e) => e.team === 'home' && e.type === 'red_card').length;
            const awayRed = (m.match_events || []).filter((e) => e.team === 'away' && e.type === 'red_card').length;

            const goalEvents = (m.match_events || []).filter((e) => e.type === 'goal' || e.type === 'penalty');
            const lastGoalEvent = goalEvents.length > 0 ? goalEvents[goalEvents.length - 1] : null;
            const spotlightPlayerName = lastGoalEvent?.player || homeIdentity.starPlayer.name;
            const spotlightPlayerTeam =
              lastGoalEvent?.team === 'away' ? m.away_team : m.home_team;
            const spotlightPlayerJersey =
              lastGoalEvent?.team === 'away'
                ? awayIdentity.starPlayer.jerseyNumber
                : homeIdentity.starPlayer.jerseyNumber;

            return (
              <Card
                key={m.id}
                className={`bg-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md h-full ${
                  isLiveOrHt
                    ? 'border-rose-500/35 hover:border-rose-500/70'
                    : isFinished
                    ? 'border-emerald-500/30 hover:border-emerald-500/60'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <CardContent className="p-3.5 flex flex-col justify-between h-full space-y-2.5">
                  {/* Top Row: League + Status Clock */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CompetitionLogo league={m.league} size="xs" />
                      <Badge variant="outline" className="text-[10px] font-semibold truncate max-w-[165px]">
                        {m.league}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isLiveOrHt ? (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded font-mono font-black tabular-nums">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                          LIVE · {clockStr}
                        </span>
                      ) : isFinished ? (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-[#16C784] text-[#0B0E11] px-2 py-0.5 rounded font-mono font-black tabular-nums">
                          <CheckCircle2 className="h-3 w-3" />
                          COMPLETED · FT
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/15 text-amber-900 dark:text-[#F5B942] border border-amber-600/35 dark:border-[#F5B942]/35 px-2 py-0.5 rounded font-mono font-bold tabular-nums">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          SCHEDULED · {clockStr}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Teams, Crests & Score */}
                  <div className="bg-muted/35 p-2.5 rounded-xl border border-border/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className="flex items-center gap-1 shrink-0">
                          <TeamLogo team={m.home_team} logoUrl={m.home_logo} league={m.league} size="sm" />
                          <TeamJerseyBadge team={m.home_team} league={m.league} size="xs" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="font-extrabold text-xs sm:text-sm truncate">{m.home_team}</span>
                            {homeRed > 0 && (
                              <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-mono font-black">
                                {homeRed}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-emerald-800 dark:text-[#16C784] block">
                            {hShots != null ? `${hShots} shots` : m.home_record || 'Home'}
                            {!isUpcoming && hPoss != null ? ` · ${hPoss}%` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="px-2.5 py-1 bg-background rounded-lg border border-border text-center shrink-0">
                        {isUpcoming || hScore === null || aScore === null ? (
                          <span className="text-xs font-mono font-black uppercase text-muted-foreground">
                            VS
                          </span>
                        ) : (
                          <span className="text-base sm:text-lg font-mono font-black tabular-nums text-foreground">
                            {hScore} – {aScore}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 flex-1 min-w-0 text-right">
                        <div className="min-w-0">
                          <div className="flex items-center justify-end gap-1">
                            {awayRed > 0 && (
                              <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-mono font-black">
                                {awayRed}
                              </span>
                            )}
                            <span className="font-extrabold text-xs sm:text-sm truncate">{m.away_team}</span>
                          </div>
                          <span className="text-[10px] font-mono text-amber-900 dark:text-[#F5B942] block">
                            {aShots != null ? `${aShots} shots` : m.away_record || 'Away'}
                            {!isUpcoming && aPoss != null ? ` · ${aPoss}%` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <TeamJerseyBadge team={m.away_team} league={m.league} size="xs" />
                          <TeamLogo team={m.away_team} logoUrl={m.away_logo} league={m.league} size="sm" />
                        </div>
                      </div>
                    </div>

                    {/* Real ESPN Telemetry Strip (only when match_stats is actually provided) */}
                    <div className="space-y-1.5 pt-1 border-t border-border/50">
                      {hPoss != null && aPoss != null && (
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden flex">
                          <div style={{ width: `${hPoss}%` }} className="bg-emerald-500" />
                          <div style={{ width: `${aPoss}%` }} className="bg-sky-500" />
                        </div>
                      )}

                      {!isUpcoming && (
                        hasStats ? (
                          <div className="grid grid-cols-3 gap-1 text-[10px] font-mono text-muted-foreground text-center">
                            <span className="bg-background/60 rounded px-1 py-0.5">
                              Shots: <strong className="text-foreground">{hShots ?? '—'}-{aShots ?? '—'}</strong>
                            </span>
                            <span className="bg-background/60 rounded px-1 py-0.5">
                              On Target: <strong className="text-foreground">{hOnTarget ?? '—'}-{aOnTarget ?? '—'}</strong>
                            </span>
                            <span className="bg-background/60 rounded px-1 py-0.5">
                              Corners: <strong className="text-foreground">{hCorners ?? '—'}-{aCorners ?? '—'}</strong>
                            </span>
                          </div>
                        ) : (
                          <p className="text-[10px] font-mono text-muted-foreground text-center">
                            Live shot &amp; possession telemetry unavailable for this feed
                          </p>
                        )
                      )}

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <PlayerAvatar
                            name={spotlightPlayerName}
                            team={spotlightPlayerTeam}
                            jerseyNumber={spotlightPlayerJersey}
                            size="xs"
                            showClubBadge={false}
                          />
                          <div className="min-w-0 text-[10px] text-muted-foreground truncate">
                            {latestEvent ? (
                              <span>
                                <strong className="font-mono text-foreground">{latestEvent.minute}</strong>{' '}
                                {latestEvent.text}
                              </span>
                            ) : (
                              <span>
                                Watchlist: <strong className="text-foreground">{homeIdentity.starPlayer.name}</strong> vs{' '}
                                <strong className="text-foreground">{awayIdentity.starPlayer.name}</strong>
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            hapticService.selection();
                            setInspectedMatch(m);
                          }}
                          className="text-[10px] text-emerald-800 dark:text-emerald-400 font-bold shrink-0 inline-flex items-center gap-0.5 hover:underline cursor-pointer"
                        >
                          <Tv className="h-2.5 w-2.5" aria-hidden="true" /> Match Inspector
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Analytical Footer */}
                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    <span className="text-muted-foreground truncate">
                      {m.venue || 'Official Fixture Feed'}
                    </span>
                    <Link
                      to={`/predict/${matchSlug}`}
                      className="text-[10px] font-bold text-primary hover:underline inline-flex items-center gap-0.5 shrink-0"
                    >
                      Match Intelligence <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        )}
      </div>

      {/* Real-Time Match 2D Pitch & Deep ESPN Lineups/Events Inspector Modal */}
      <Dialog open={!!inspectedMatch} onOpenChange={(open) => !open && setInspectedMatch(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
          {inspectedMatch && (
            <div className="p-5 space-y-4">
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <CompetitionLogo league={inspectedMatch.league} size="xs" />
                    <Badge variant="outline" className="text-xs font-bold">
                      {inspectedMatch.league}
                    </Badge>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">
                    {inspectedMatch.venue || 'Official Matchday Stadium'}
                  </span>
                </div>
                <DialogTitle className="text-lg sm:text-xl font-extrabold flex items-center justify-between gap-3 pt-1">
                  <span className="flex items-center gap-2">
                    <TeamLogo team={inspectedMatch.home_team} logoUrl={inspectedMatch.home_logo} size="sm" />
                    <TeamJerseyBadge team={inspectedMatch.home_team} league={inspectedMatch.league} size="xs" />
                    <span>{inspectedMatch.home_team}</span>
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-900 text-emerald-400 font-mono tabular-nums text-base">
                    {inspectedMatch.status === 'upcoming'
                      ? 'VS'
                      : `${inspectedMatch.home_score ?? 0} - ${inspectedMatch.away_score ?? 0}`}
                  </span>
                  <span className="flex items-center gap-2">
                    <span>{inspectedMatch.away_team}</span>
                    <TeamJerseyBadge team={inspectedMatch.away_team} league={inspectedMatch.league} size="xs" />
                    <TeamLogo team={inspectedMatch.away_team} logoUrl={inspectedMatch.away_logo} size="sm" />
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs flex items-center justify-between pt-1">
                  <span>
                    Real-time 2D pitch tracker, official ESPN lineups, referee assignment &amp; live commentary
                  </span>
                  <Link
                    to={`/match/${formatMatchSlug(inspectedMatch.home_team, inspectedMatch.away_team, inspectedMatch.match_date)}`}
                    className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                  >
                    Full Match Analytics Page <ExternalLink className="h-3 w-3" />
                  </Link>
                </DialogDescription>
              </DialogHeader>

              <LivePitchVisualizer
                matchId={inspectedMatch.id}
                homeTeam={inspectedMatch.home_team}
                awayTeam={inspectedMatch.away_team}
                homeScore={inspectedMatch.home_score ?? 0}
                awayScore={inspectedMatch.away_score ?? 0}
                homeXG={
                  inspectedMatch.match_stats?.homeShots != null && inspectedMatch.match_stats?.homeOnTarget != null
                    ? Number((inspectedMatch.match_stats.homeShots * 0.08 + inspectedMatch.match_stats.homeOnTarget * 0.14).toFixed(2))
                    : 1.25
                }
                awayXG={
                  inspectedMatch.match_stats?.awayShots != null && inspectedMatch.match_stats?.awayOnTarget != null
                    ? Number((inspectedMatch.match_stats.awayShots * 0.08 + inspectedMatch.match_stats.awayOnTarget * 0.14).toFixed(2))
                    : 1.05
                }
                homePossession={inspectedMatch.match_stats?.homePossession ?? 50}
                awayPossession={inspectedMatch.match_stats?.awayPossession ?? 50}
                status={inspectedMatch.status}
              />

              <MatchDeepSummaryPanel
                eventId={inspectedMatch.id}
                homeTeam={inspectedMatch.home_team}
                awayTeam={inspectedMatch.away_team}
                league={inspectedMatch.league}
                venue={inspectedMatch.venue}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

