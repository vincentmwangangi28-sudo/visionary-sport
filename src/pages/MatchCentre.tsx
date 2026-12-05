import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { FormIndicator } from '@/components/FormIndicator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePredictions } from '@/hooks/usePredictions';
import { useFootballData } from '@/hooks/useFootballData';
import { fetchOfficialFinishedResults, type OfficialFinishedMatch } from '@/services/autoSettlementService';
import { CURRENT_SEASON_STANDINGS, type StandingRow } from '@/data/standingsData';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Info,
  Search,
  Shield,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function normName(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/\b(fc|cf|sc|ac|afc|club)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function findStanding(teamName: string): { leagueId: number; row: StandingRow } | null {
  const target = normName(teamName);
  if (!target) return null;
  for (const [idStr, rows] of Object.entries(CURRENT_SEASON_STANDINGS)) {
    const found = rows.find((r) => {
      const n = normName(r.team);
      return n === target || n.includes(target) || target.includes(n);
    });
    if (found) return { leagueId: Number(idStr), row: found };
  }
  return null;
}

function findClubProfile(teamName: string) {
  const target = normName(teamName);
  if (!target) return null;
  return (
    FEATURED_CLUB_PROFILES.find((c) => {
      const n = normName(c.name);
      return n === target || n.includes(target) || target.includes(n);
    }) ?? null
  );
}

interface UnifiedMatchItem {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  league: string;
  matchDate: string;
  status: 'live' | 'upcoming' | 'finished';
  minute?: string;
  homeScore?: number | null;
  awayScore?: number | null;
  homeXg?: number | null;
  awayXg?: number | null;
  homeProb?: number | null;
  drawProb?: number | null;
  awayProb?: number | null;
  matchStats?: {
    homePossession?: number;
    awayPossession?: number;
    homeShots?: number;
    awayShots?: number;
    homeOnTarget?: number;
    awayOnTarget?: number;
    homeCorners?: number;
    awayCorners?: number;
  };
  matchEvents?: Array<{
    minute: string;
    type: string;
    team: 'home' | 'away';
    text: string;
    player?: string;
  }>;
  venue?: string;
}

export default function MatchCentre() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, isLoading } = usePredictions(7);
  const { liveFixtures } = useFootballData({ livePollInterval: 30_000 });
  const [finishedResults, setFinishedResults] = useState<OfficialFinishedMatch[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'finished'>('all');
  const [leagueFilter, setLeagueFilter] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    fetchOfficialFinishedResults()
      .then((res) => {
        if (active && Array.isArray(res)) setFinishedResults(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const allMatches = useMemo<UnifiedMatchItem[]>(() => {
    const map = new Map<string, UnifiedMatchItem>();

    for (const lf of liveFixtures) {
      const key = `${normName(lf.home_team)}-${normName(lf.away_team)}`;
      map.set(key, {
        id: lf.id,
        homeTeam: lf.home_team,
        awayTeam: lf.away_team,
        homeLogo: lf.home_logo,
        awayLogo: lf.away_logo,
        league: lf.league,
        matchDate: lf.match_date,
        status: lf.status === 'halftime' ? 'live' : lf.status,
        minute: lf.minute,
        homeScore: lf.home_score ?? null,
        awayScore: lf.away_score ?? null,
        homeXg: null,
        awayXg: null,
        homeProb: null,
        drawProb: null,
        awayProb: null,
        matchStats: lf.match_stats,
        matchEvents: lf.match_events,
        venue: lf.venue,
      });
    }

    const preds = data?.allPredictions ?? data?.predictions ?? [];
    for (const p of preds) {
      const key = `${normName(p.home_team)}-${normName(p.away_team)}`;
      const existing = map.get(key);
      const isFin = p.status === 'finished' || p.status === 'FT';
      const isLive = p.status === 'live' || p.status === 'LIVE' || p.status === 'HT';
      map.set(key, {
        id: existing?.id || p.id,
        homeTeam: p.home_team,
        awayTeam: p.away_team,
        homeLogo: existing?.homeLogo || p.home_logo,
        awayLogo: existing?.awayLogo || p.away_logo,
        league: p.league,
        matchDate: p.match_date,
        status: existing?.status || (isLive ? 'live' : isFin ? 'finished' : 'upcoming'),
        minute: existing?.minute,
        homeScore: existing?.homeScore ?? p.home_score ?? null,
        awayScore: existing?.awayScore ?? p.away_score ?? null,
        homeXg: p.expected_home_goals ?? null,
        awayXg: p.expected_away_goals ?? null,
        homeProb: p.home_win_probability ?? null,
        drawProb: p.draw_probability ?? null,
        awayProb: p.away_win_probability ?? null,
        matchStats: existing?.matchStats || p.match_stats,
        matchEvents: existing?.matchEvents || p.match_events,
        venue: existing?.venue || p.venue,
      });
    }

    for (const f of finishedResults) {
      const key = `${normName(f.home_team)}-${normName(f.away_team)}`;
      if (!map.has(key)) {
        map.set(key, {
          id: `ft-${key}-${f.match_date}`,
          homeTeam: f.home_team,
          awayTeam: f.away_team,
          league: f.league,
          matchDate: f.match_date,
          status: 'finished',
          homeScore: f.home_score,
          awayScore: f.away_score,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      const rank = (s: UnifiedMatchItem['status']) => (s === 'live' ? 0 : s === 'upcoming' ? 1 : 2);
      return rank(a.status) - rank(b.status);
    });
  }, [liveFixtures, data?.allPredictions, data?.predictions, finishedResults]);

  const leagues = useMemo(
    () => Array.from(new Set(allMatches.map((m) => m.league).filter(Boolean))).sort(),
    [allMatches]
  );

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allMatches.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (leagueFilter !== 'ALL' && m.league !== leagueFilter) return false;
      if (!q) return true;
      return (
        m.homeTeam.toLowerCase().includes(q) ||
        m.awayTeam.toLowerCase().includes(q) ||
        m.league.toLowerCase().includes(q)
      );
    });
  }, [allMatches, statusFilter, leagueFilter, search]);

  const selectedId = searchParams.get('id');
  const selectedMatch = useMemo(() => {
    if (filteredMatches.length === 0) return null;
    if (selectedId) {
      const found = allMatches.find((m) => m.id === selectedId || formatMatchSlug(m.homeTeam, m.awayTeam, m.matchDate) === selectedId);
      if (found) return found;
    }
    return filteredMatches[0];
  }, [filteredMatches, allMatches, selectedId]);

  const analysis = useMemo(() => {
    if (!selectedMatch) return null;
    const hStanding = findStanding(selectedMatch.homeTeam);
    const aStanding = findStanding(selectedMatch.awayTeam);
    const hClub = findClubProfile(selectedMatch.homeTeam);
    const aClub = findClubProfile(selectedMatch.awayTeam);

    const hNorm = normName(selectedMatch.homeTeam);
    const aNorm = normName(selectedMatch.awayTeam);

    // Recent finished matches from verified feed (last 5 / last 10)
    const teamResults = (targetNorm: string) =>
      finishedResults
        .filter((r) => normName(r.home_team) === targetNorm || normName(r.away_team) === targetNorm)
        .slice(0, 10)
        .map((r) => {
          const isH = normName(r.home_team) === targetNorm;
          const gf = isH ? r.home_score : r.away_score;
          const ga = isH ? r.away_score : r.home_score;
          return {
            res: (gf > ga ? 'W' : gf < ga ? 'L' : 'D') as 'W' | 'D' | 'L',
            venue: isH ? 'H' : 'A',
            gf,
            ga,
            opp: isH ? r.away_team : r.home_team,
            score: `${gf}-${ga}`,
          };
        });

    const homeRecent10 = teamResults(hNorm);
    const awayRecent10 = teamResults(aNorm);

    const homeForm5 =
      homeRecent10.length > 0
        ? homeRecent10.slice(0, 5).map((r) => r.res).join('')
        : hStanding?.row.form || null;
    const awayForm5 =
      awayRecent10.length > 0
        ? awayRecent10.slice(0, 5).map((r) => r.res).join('')
        : aStanding?.row.form || null;

    const h2hHistory = finishedResults.filter((r) => {
      const rh = normName(r.home_team);
      const ra = normName(r.away_team);
      return (rh === hNorm && ra === aNorm) || (rh === aNorm && ra === hNorm);
    });

    const homeXg = selectedMatch.homeXg ?? hClub?.xgFor90 ?? null;
    const awayXg = selectedMatch.awayXg ?? aClub?.xgFor90 ?? null;
    const homeXga = hClub?.xgAgainst90 ?? null;
    const awayXga = aClub?.xgAgainst90 ?? null;

    const homeGfPerMatch =
      hStanding && hStanding.row.played > 0
        ? Number((hStanding.row.gf / hStanding.row.played).toFixed(2))
        : null;
    const awayGfPerMatch =
      aStanding && aStanding.row.played > 0
        ? Number((aStanding.row.gf / aStanding.row.played).toFixed(2))
        : null;
    const homeGaPerMatch =
      hStanding && hStanding.row.played > 0
        ? Number((hStanding.row.ga / hStanding.row.played).toFixed(2))
        : null;
    const awayGaPerMatch =
      aStanding && aStanding.row.played > 0
        ? Number((aStanding.row.ga / aStanding.row.played).toFixed(2))
        : null;

    const chartData = [
      {
        metric: 'Goals / Match',
        [selectedMatch.homeTeam]: homeGfPerMatch ?? 0,
        [selectedMatch.awayTeam]: awayGfPerMatch ?? 0,
        available: homeGfPerMatch != null || awayGfPerMatch != null,
      },
      {
        metric: 'Conceded / Match',
        [selectedMatch.homeTeam]: homeGaPerMatch ?? 0,
        [selectedMatch.awayTeam]: awayGaPerMatch ?? 0,
        available: homeGaPerMatch != null || awayGaPerMatch != null,
      },
      {
        metric: 'Expected Goals (xG)',
        [selectedMatch.homeTeam]: homeXg ?? 0,
        [selectedMatch.awayTeam]: awayXg ?? 0,
        available: homeXg != null || awayXg != null,
      },
      {
        metric: 'xG Conceded (xGA)',
        [selectedMatch.homeTeam]: homeXga ?? 0,
        [selectedMatch.awayTeam]: awayXga ?? 0,
        available: homeXga != null || awayXga != null,
      },
    ].filter((d) => d.available);

    // Honest plain-language Understanding This Match synthesis strictly grounded in real numbers
    const observations: string[] = [];
    if (homeXg != null && awayXg != null) {
      const diff = Number((homeXg - awayXg).toFixed(2));
      observations.push(
        `${selectedMatch.homeTeam} enters with ${homeXg.toFixed(2)} xG vs ${awayXg.toFixed(2)} xG for ${selectedMatch.awayTeam} (${diff >= 0 ? '+' : ''}${diff.toFixed(2)} expected goal differential).`
      );
    } else {
      observations.push(
        'Direct team Expected Goals (xG) telemetry is not fully available for both sides in this competition feed.'
      );
    }

    if (hStanding && aStanding) {
      observations.push(
        `League table standing places ${selectedMatch.homeTeam} at #${hStanding.row.position} (${hStanding.row.points} pts in ${hStanding.row.played} matches) against #${aStanding.row.position} ${selectedMatch.awayTeam} (${aStanding.row.points} pts in ${aStanding.row.played} matches).`
      );
    }
    if (homeGaPerMatch != null && awayGaPerMatch != null) {
      const tighter = homeGaPerMatch <= awayGaPerMatch ? selectedMatch.homeTeam : selectedMatch.awayTeam;
      observations.push(
        `Defensively, ${tighter} holds the lower concession rate (${Math.min(homeGaPerMatch, awayGaPerMatch).toFixed(2)} vs ${Math.max(homeGaPerMatch, awayGaPerMatch).toFixed(2)} goals conceded per match).`
      );
    }
    if (selectedMatch.homeProb != null && selectedMatch.drawProb != null && selectedMatch.awayProb != null) {
      observations.push(
        `Model outcome distribution estimates ${selectedMatch.homeProb}% Home / ${selectedMatch.drawProb}% Draw / ${selectedMatch.awayProb}% Away based on historical strength and matchday inputs.`
      );
    }

    return {
      hStanding,
      aStanding,
      hClub,
      aClub,
      homeRecent10,
      awayRecent10,
      homeForm5,
      awayForm5,
      h2hHistory,
      homeXg,
      awayXg,
      homeXga,
      awayXga,
      homeGfPerMatch,
      awayGfPerMatch,
      homeGaPerMatch,
      awayGaPerMatch,
      chartData,
      observations,
    };
  }, [selectedMatch, finishedResults]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Match Intelligence Centre — xG & Form | PredictPro"
        description="Explore verified football match statistics, team form, Expected Goals (xG), shots, head-to-head trends, and plain-language match explanations."
        canonical="/match-centre"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
        <Breadcrumbs currentTitle="Match Intelligence Centre" />

        {/* Header + Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Match Intelligence Centre</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Complete Match Statistical Workbench
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
              Inspect team form, goals scored and conceded, Expected Goals (xG / xGA), shots, possession, head-to-head records, match timelines, and plain-language tactical explanations. Missing telemetry is explicitly labeled.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" aria-hidden="true" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search club or league..."
                aria-label="Filter matches by club or competition"
                className="pl-9 h-9 text-xs"
              />
            </div>

            <select
              aria-label="Filter by match status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'live' | 'upcoming' | 'finished')}
              className="h-9 rounded-md border border-border bg-card px-2.5 text-xs font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="live">Live Only</option>
              <option value="upcoming">Upcoming</option>
              <option value="finished">Completed</option>
            </select>

            <select
              aria-label="Filter by competition"
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-card px-2.5 text-xs font-medium max-w-[190px]"
            >
              <option value="ALL">All Competitions ({leagues.length})</option>
              {leagues.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            Loading match intelligence datasets...
          </div>
        ) : filteredMatches.length === 0 || !selectedMatch || !analysis ? (
          <div className="py-14 text-center rounded-xl border border-border bg-card p-6 space-y-3">
            <p className="font-bold text-base">No fixtures match your current filters.</p>
            <p className="text-xs text-muted-foreground">
              Reset your search or status filter to inspect active and recently completed matches.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setLeagueFilter('ALL');
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Fixture Directory */}
            <aside className="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto pr-1" aria-label="Match selector list">
              <div className="flex items-center justify-between text-xs text-muted-foreground px-1 pb-1">
                <span className="font-semibold">Fixtures ({filteredMatches.length})</span>
                <span className="font-mono">Click to inspect</span>
              </div>
              {filteredMatches.slice(0, 30).map((m) => {
                const isSelected = m.id === selectedMatch.id;
                return (
                  <button
                    key={`${m.id}-${m.homeTeam}-${m.awayTeam}`}
                    type="button"
                    onClick={() => setSearchParams({ id: m.id })}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-[#16C784] bg-[#16C784]/10'
                        : 'border-border bg-card hover:border-border/80 hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="flex items-center gap-1.5 text-muted-foreground truncate">
                        <CompetitionLogo league={m.league} size="xs" />
                        <span className="truncate">{m.league}</span>
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          m.status === 'live'
                            ? 'text-rose-400'
                            : m.status === 'finished'
                            ? 'text-[#16C784]'
                            : 'text-[#F5B942]'
                        }`}
                      >
                        {m.status === 'live'
                          ? `LIVE ${m.minute || ''}`
                          : m.status === 'finished'
                          ? 'COMPLETED'
                          : new Date(m.matchDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="flex items-center gap-1.5 truncate">
                        <TeamLogo team={m.homeTeam} logoUrl={m.homeLogo} league={m.league} size="xs" />
                        <span className="truncate">{m.homeTeam}</span>
                      </span>
                      <span className="font-mono text-muted-foreground shrink-0">
                        {m.homeScore != null && m.awayScore != null
                          ? `${m.homeScore}–${m.awayScore}`
                          : 'vs'}
                      </span>
                      <span className="flex items-center gap-1.5 truncate justify-end">
                        <span className="truncate">{m.awayTeam}</span>
                        <TeamLogo team={m.awayTeam} logoUrl={m.awayLogo} league={m.league} size="xs" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right Main Panel: 15-Point Deep Match Analysis */}
            <div className="lg:col-span-8 space-y-5">
              {/* Match Header Card */}
              <Card className="border-border bg-card">
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CompetitionLogo league={selectedMatch.league} size="sm" />
                      <span className="font-semibold text-foreground">{selectedMatch.league}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(selectedMatch.matchDate).toLocaleString()}</span>
                      {selectedMatch.venue && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedMatch.venue}</span>
                        </>
                      )}
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        selectedMatch.status === 'live'
                          ? 'border-rose-500/40 text-rose-400'
                          : selectedMatch.status === 'finished'
                          ? 'border-[#16C784]/40 text-[#16C784]'
                          : 'border-[#F5B942]/40 text-[#F5B942]'
                      }
                    >
                      {selectedMatch.status === 'live'
                        ? `LIVE ${selectedMatch.minute || ''}`
                        : selectedMatch.status === 'finished'
                        ? 'COMPLETED · FT'
                        : 'SCHEDULED'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-3 py-2">
                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo
                        team={selectedMatch.homeTeam}
                        logoUrl={selectedMatch.homeLogo}
                        league={selectedMatch.league}
                        size="md"
                      />
                      <div>
                        <p className="font-extrabold text-sm sm:text-base">{selectedMatch.homeTeam}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          {analysis.hStanding
                            ? `Table #${analysis.hStanding.row.position} · ${analysis.hStanding.row.points} pts`
                            : 'Standing unavailable'}
                        </p>
                      </div>
                    </div>

                    <div className="text-center space-y-1">
                      <div className="inline-block px-4 py-1.5 rounded-xl bg-muted/60 border border-border font-mono text-xl sm:text-2xl font-black tabular-nums">
                        {selectedMatch.homeScore != null && selectedMatch.awayScore != null
                          ? `${selectedMatch.homeScore} – ${selectedMatch.awayScore}`
                          : 'VS'}
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        xG: {analysis.homeXg != null ? analysis.homeXg.toFixed(2) : 'Unavailable'} —{' '}
                        {analysis.awayXg != null ? analysis.awayXg.toFixed(2) : 'Unavailable'}
                      </p>
                    </div>

                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo
                        team={selectedMatch.awayTeam}
                        logoUrl={selectedMatch.awayLogo}
                        league={selectedMatch.league}
                        size="md"
                      />
                      <div>
                        <p className="font-extrabold text-sm sm:text-base">{selectedMatch.awayTeam}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          {analysis.aStanding
                            ? `Table #${analysis.aStanding.row.position} · ${analysis.aStanding.row.points} pts`
                            : 'Standing unavailable'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border text-xs">
                    <div className="font-mono text-muted-foreground">
                      Model Probability Split:{' '}
                      <span className="text-foreground font-semibold">
                        {selectedMatch.homeProb != null && selectedMatch.drawProb != null && selectedMatch.awayProb != null
                          ? `${selectedMatch.homeProb}% H / ${selectedMatch.drawProb}% D / ${selectedMatch.awayProb}% A`
                          : 'Pre-match probability model unavailable for this fixture'}
                      </span>
                    </div>
                    <Link
                      to={`/predict/${formatMatchSlug(selectedMatch.homeTeam, selectedMatch.awayTeam, selectedMatch.matchDate)}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#16C784] hover:underline"
                    >
                      <span>Open Dedicated Match Page</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Understanding This Match (Plain-Language Explanation) */}
              <Card className="border-[#16C784]/35 bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-extrabold flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                    <span>Understanding This Match</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {analysis.observations.map((obs, i) => (
                    <p key={i} className="text-foreground/90">
                      {obs}
                    </p>
                  ))}
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-1 border-t border-border/60">
                    <Info className="h-3.5 w-3.5 text-[#F5B942] shrink-0" aria-hidden="true" />
                    <span>
                      All observations above are generated strictly from loaded league standings, finished results, and model outputs. Missing fields are never fabricated.
                    </span>
                  </p>
                </CardContent>
              </Card>

              {/* Telemetry Grid: Form L5/L10, Home/Away, GF/GA, xG/xGA, Shots, Possession */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-border bg-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                      <span>Form (L5 &amp; L10) &amp; Home/Away Record</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {[
                      {
                        team: selectedMatch.homeTeam,
                        venueRole: 'Home Side',
                        form5: analysis.homeForm5,
                        recent10: analysis.homeRecent10,
                        standing: analysis.hStanding?.row,
                      },
                      {
                        team: selectedMatch.awayTeam,
                        venueRole: 'Away Side',
                        form5: analysis.awayForm5,
                        recent10: analysis.awayRecent10,
                        standing: analysis.aStanding?.row,
                      },
                    ].map((side) => (
                      <div key={side.team} className="rounded-lg bg-muted/35 border border-border/60 p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="flex items-center gap-1.5 min-w-0">
                            <TeamLogo team={side.team} league={selectedMatch.league} size="xs" />
                            <span className="truncate">
                              {side.team} ({side.venueRole})
                            </span>
                          </span>
                          <FormIndicator form={side.form5} size="xs" emptyLabel="L5: Unavailable" />
                        </div>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          L10 Verified Feed:{' '}
                          {side.recent10.length > 0
                            ? side.recent10.map((r) => r.res).join('')
                            : '10-match sequence unavailable in current feed'}
                        </p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          Season Record:{' '}
                          {side.standing
                            ? `${side.standing.played}P · ${side.standing.won}W-${side.standing.drawn}D-${side.standing.lost}L · GF ${side.standing.gf} / GA ${side.standing.ga}`
                            : 'League record unavailable'}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-border bg-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Target className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                      <span>Match Telemetry: xG, Shots &amp; Possession</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs font-mono">
                    {[
                      {
                        label: 'Expected Goals (xG)',
                        home: analysis.homeXg != null ? analysis.homeXg.toFixed(2) : 'Unavailable',
                        away: analysis.awayXg != null ? analysis.awayXg.toFixed(2) : 'Unavailable',
                      },
                      {
                        label: 'Expected Goals Against (xGA)',
                        home: analysis.homeXga != null ? analysis.homeXga.toFixed(2) : 'Unavailable',
                        away: analysis.awayXga != null ? analysis.awayXga.toFixed(2) : 'Unavailable',
                      },
                      {
                        label: 'Shots (On Target)',
                        home:
                          selectedMatch.matchStats?.homeShots != null
                            ? `${selectedMatch.matchStats.homeShots} (${selectedMatch.matchStats.homeOnTarget ?? '—'})`
                            : 'Unavailable',
                        away:
                          selectedMatch.matchStats?.awayShots != null
                            ? `${selectedMatch.matchStats.awayShots} (${selectedMatch.matchStats.awayOnTarget ?? '—'})`
                            : 'Unavailable',
                      },
                      {
                        label: 'Possession %',
                        home:
                          selectedMatch.matchStats?.homePossession != null
                            ? `${selectedMatch.matchStats.homePossession}%`
                            : 'Unavailable',
                        away:
                          selectedMatch.matchStats?.awayPossession != null
                            ? `${selectedMatch.matchStats.awayPossession}%`
                            : 'Unavailable',
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between py-1.5 border-b border-border/60 last:border-0"
                      >
                        <span className="text-foreground font-semibold">{row.home}</span>
                        <span className="font-sans text-[11px] text-muted-foreground">{row.label}</span>
                        <span className="text-foreground font-semibold">{row.away}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Statistical Comparison Chart */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                    <span>Scoring &amp; Defensive Comparison Chart</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {analysis.chartData.length > 0 ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analysis.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="metric" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              borderColor: 'hsl(var(--border))',
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Bar dataKey={selectedMatch.homeTeam} fill="#16C784" radius={[4, 4, 0, 0]} />
                          <Bar dataKey={selectedMatch.awayTeam} fill="#F5B942" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground py-6 text-center">
                      Per-match scoring &amp; xG chart unavailable for clubs not yet indexed in the current competition table.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Head-to-Head History & Match Timeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-border bg-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold">Head-to-Head Historical Records</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-2">
                    {analysis.h2hHistory.length > 0 ? (
                      analysis.h2hHistory.map((h, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between py-1.5 border-b border-border/60 last:border-0 font-mono"
                        >
                          <span className="truncate pr-2">
                            {h.home_team} vs {h.away_team}
                          </span>
                          <span className="font-bold text-[#16C784] shrink-0">
                            {h.home_score}–{h.away_score}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground py-3">
                        No recent verified head-to-head meetings returned by the active match history feed.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-border bg-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                      <span>Match Timeline</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-2">
                    {selectedMatch.matchEvents && selectedMatch.matchEvents.length > 0 ? (
                      selectedMatch.matchEvents.map((ev, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 py-1.5 border-b border-border/60 last:border-0"
                        >
                          <span className="font-mono font-bold text-[#16C784] shrink-0">{ev.minute}</span>
                          <span className="flex-1 truncate text-foreground">{ev.text}</span>
                          <span className="text-[10px] font-mono uppercase text-muted-foreground shrink-0">
                            {ev.type.replace('_', ' ')}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground py-3">
                        {selectedMatch.status === 'upcoming'
                          ? 'Match timeline will appear after kickoff when live event telemetry is supported.'
                          : 'Verified event timeline unavailable for this fixture feed.'}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
