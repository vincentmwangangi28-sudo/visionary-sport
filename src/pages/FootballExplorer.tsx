import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { CompetitionBadge } from '@/components/CompetitionBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  ARCHIVED_SEASON_STANDINGS,
  CURRENT_SEASON_STANDINGS,
  LEAGUES,
  type StandingRow,
} from '@/data/standingsData';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { ArrowRight, BarChart3, Globe, Search, Shield, Trophy } from 'lucide-react';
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

const LEAGUE_COUNTRY_MAP: Record<number, string> = {
  39: 'England',
  40: 'England',
  44: 'England',
  140: 'Spain',
  142: 'Spain',
  135: 'Italy',
  78: 'Germany',
  82: 'Germany',
  61: 'France',
  88: 'Netherlands',
  89: 'Netherlands',
  94: 'Portugal',
  95: 'Portugal',
  203: 'Turkey',
  204: 'Turkey',
  179: 'Scotland',
  180: 'Scotland',
  144: 'Belgium',
  145: 'Belgium',
  253: 'United States',
  254: 'United States',
  71: 'Brazil',
  128: 'Argentina',
  262: 'Mexico',
  307: 'Saudi Arabia',
  288: 'South Africa',
  276: 'Kenya',
  12: 'Africa (CAF)',
  20: 'Africa (CAF)',
  29: 'Africa (CAF)',
  2: 'Europe (UEFA)',
  3: 'Europe (UEFA)',
  32: 'Europe (UEFA)',
  1: 'International',
};

type MetricSortKey = 'points' | 'gd' | 'gfPerMatch' | 'gaPerMatch';

export default function FootballExplorer() {
  // Only expose competitions backed by verified standings tables in CURRENT_SEASON_STANDINGS
  const supportedLeagues = useMemo(
    () =>
      LEAGUES.filter(
        (l) => Array.isArray(CURRENT_SEASON_STANDINGS[l.id]) && CURRENT_SEASON_STANDINGS[l.id].length > 0
      ),
    []
  );

  const countries = useMemo(() => {
    const set = new Set<string>();
    for (const l of supportedLeagues) {
      set.add(LEAGUE_COUNTRY_MAP[l.id] || 'International');
    }
    return Array.from(set).sort();
  }, [supportedLeagues]);

  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [leagueId, setLeagueId] = useState<number>(supportedLeagues[0]?.id ?? 39);
  const [seasonFilter, setSeasonFilter] = useState<'2026/2027' | '2025/2026'>('2026/2027');
  const [teamQuery, setTeamQuery] = useState('');
  const [sortBy, setSortBy] = useState<MetricSortKey>('points');

  const leaguesInCountry = useMemo(() => {
    if (countryFilter === 'ALL') return supportedLeagues;
    return supportedLeagues.filter(
      (l) => (LEAGUE_COUNTRY_MAP[l.id] || 'International') === countryFilter
    );
  }, [supportedLeagues, countryFilter]);

  const activeLeague = useMemo(
    () =>
      leaguesInCountry.find((l) => l.id === leagueId) ||
      leaguesInCountry[0] ||
      supportedLeagues[0],
    [leaguesInCountry, leagueId, supportedLeagues]
  );

  const activeRows = useMemo<StandingRow[]>(() => {
    if (!activeLeague) return [];
    const sourceMap =
      seasonFilter === '2025/2026' && ARCHIVED_SEASON_STANDINGS[activeLeague.id]
        ? ARCHIVED_SEASON_STANDINGS
        : CURRENT_SEASON_STANDINGS;
    return sourceMap[activeLeague.id] || [];
  }, [activeLeague, seasonFilter]);

  const hasArchivedComparison = Boolean(
    activeLeague && ARCHIVED_SEASON_STANDINGS[activeLeague.id]?.length
  );

  const filteredAndSortedRows = useMemo(() => {
    const q = teamQuery.trim().toLowerCase();
    const rows = q
      ? activeRows.filter((r) => r.team.toLowerCase().includes(q))
      : [...activeRows];

    return rows.sort((a, b) => {
      if (sortBy === 'gd') return b.gd - a.gd;
      if (sortBy === 'gfPerMatch') {
        return b.gf / Math.max(1, b.played) - a.gf / Math.max(1, a.played);
      }
      if (sortBy === 'gaPerMatch') {
        return a.ga / Math.max(1, a.played) - b.ga / Math.max(1, b.played);
      }
      return b.points - a.points || b.gd - a.gd;
    });
  }, [activeRows, teamQuery, sortBy]);

  const competitionMetrics = useMemo(() => {
    if (activeRows.length === 0) {
      return {
        avgGoalsPerTeamMatch: null,
        avgLeagueMatchGoals: null,
        avgXgPerClub: null,
        xgIndexedCount: 0,
      };
    }
    const totalPlayed = activeRows.reduce((acc, r) => acc + r.played, 0);
    const totalGoals = activeRows.reduce((acc, r) => acc + r.gf, 0);
    const avgGoalsPerTeamMatch = totalPlayed > 0 ? totalGoals / totalPlayed : 0;
    const avgLeagueMatchGoals = avgGoalsPerTeamMatch * 2;

    const clubXgValues: number[] = [];
    for (const row of activeRows) {
      const match = FEATURED_CLUB_PROFILES.find(
        (c) =>
          c.name.toLowerCase() === row.team.toLowerCase() ||
          row.team.toLowerCase().includes(c.name.toLowerCase())
      );
      if (match) clubXgValues.push(match.xgFor90);
    }

    const avgXgPerClub =
      clubXgValues.length > 0
        ? clubXgValues.reduce((a, b) => a + b, 0) / clubXgValues.length
        : null;

    return {
      avgGoalsPerTeamMatch: Number(avgGoalsPerTeamMatch.toFixed(2)),
      avgLeagueMatchGoals: Number(avgLeagueMatchGoals.toFixed(2)),
      avgXgPerClub: avgXgPerClub != null ? Number(avgXgPerClub.toFixed(2)) : null,
      xgIndexedCount: clubXgValues.length,
    };
  }, [activeRows]);

  const seasonComparisonChart = useMemo(() => {
    if (!activeLeague || !hasArchivedComparison) return [];
    const cur = CURRENT_SEASON_STANDINGS[activeLeague.id] || [];
    const prev = ARCHIVED_SEASON_STANDINGS[activeLeague.id] || [];
    return cur.slice(0, 8).map((row) => {
      const prevRow = prev.find((p) => p.team.toLowerCase() === row.team.toLowerCase());
      return {
        team: row.team.length > 14 ? `${row.team.slice(0, 12)}…` : row.team,
        currentGfPerGm: Number((row.gf / Math.max(1, row.played)).toFixed(2)),
        archivedGfPerGm: prevRow
          ? Number((prevRow.gf / Math.max(1, prevRow.played)).toFixed(2))
          : 0,
        currentGaPerGm: Number((row.ga / Math.max(1, row.played)).toFixed(2)),
      };
    });
  }, [activeLeague, hasArchivedComparison]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Global Football Data Explorer | PredictPro"
        description="Explore supported international leagues, African competitions, and the Kenyan Premier League by team rankings, scoring trends, Expected Goals, and season comparisons."
        canonical="/football-explorer"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
        <Breadcrumbs currentTitle="Global Football Data Explorer" />

        <div className="border-b border-border pb-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>Global Football Data Explorer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Supported Competitions, African Football &amp; Statistical Rankings
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-3xl">
            Inspect verified international leagues, African competitions (CAF Champions League, South Africa PSL), and the Kenyan Premier League (FKF Premier League). Only competitions backed by loaded datasets are displayed.
          </p>
        </div>

        {/* Quick Regional Jump Strip (International, Africa, Kenyan Premier League) */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Premier League', id: 39 },
            { label: 'Kenyan Premier League (KPL)', id: 276 },
            { label: 'CAF Champions League', id: 12 },
            { label: 'South Africa PSL', id: 288 },
            { label: 'La Liga', id: 140 },
            { label: 'Serie A', id: 135 },
            { label: 'Bundesliga', id: 78 },
            { label: 'World Cup Qualifiers', id: 1 },
          ]
            .filter((item) => supportedLeagues.some((l) => l.id === item.id))
            .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCountryFilter('ALL');
                  setLeagueId(item.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  activeLeague?.id === item.id
                    ? 'bg-[#16C784] text-[#0B0E11] border-[#16C784]'
                    : 'bg-card border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <CompetitionLogo league={item.id} size="xs" />
                <span>{item.label}</span>
              </button>
            ))}
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-card border border-border rounded-xl p-4">
          <div className="space-y-1">
            <label htmlFor="explorer-country" className="text-[11px] font-mono text-muted-foreground">
              Country / Region
            </label>
            <select
              id="explorer-country"
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
              }}
              className="w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs font-medium"
            >
              <option value="ALL">All Supported Countries ({countries.length})</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-competition" className="text-[11px] font-mono text-muted-foreground">
              Competition
            </label>
            <select
              id="explorer-competition"
              value={activeLeague?.id || ''}
              onChange={(e) => setLeagueId(Number(e.target.value))}
              className="w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs font-medium"
            >
              {leaguesInCountry.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-season" className="text-[11px] font-mono text-muted-foreground">
              Season
            </label>
            <select
              id="explorer-season"
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value as '2026/2027' | '2025/2026')}
              className="w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs font-medium"
            >
              <option value="2026/2027">2026/2027 (Active)</option>
              <option value="2025/2026" disabled={!hasArchivedComparison}>
                2025/2026 {hasArchivedComparison ? '(Archived)' : '(Unavailable)'}
              </option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-metric-sort" className="text-[11px] font-mono text-muted-foreground">
              Rank Metric
            </label>
            <select
              id="explorer-metric-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as MetricSortKey)}
              className="w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs font-medium"
            >
              <option value="points">League Points</option>
              <option value="gd">Goal Difference</option>
              <option value="gfPerMatch">Scoring Rate (GF/gm)</option>
              <option value="gaPerMatch">Tightest Defense (GA/gm)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-team-search" className="text-[11px] font-mono text-muted-foreground">
              Team Search
            </label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" aria-hidden="true" />
              <Input
                id="explorer-team-search"
                value={teamQuery}
                onChange={(e) => setTeamQuery(e.target.value)}
                placeholder="Filter club..."
                className="pl-8 h-9 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Competition Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border bg-card">
            <CardContent className="p-4 flex items-center gap-3">
              <CompetitionLogo league={activeLeague?.id || activeLeague?.name} size="lg" />
              <div className="min-w-0 space-y-0.5">
                <span className="text-[11px] font-mono text-muted-foreground">Competition</span>
                <p className="text-sm sm:text-base font-extrabold text-foreground truncate">
                  {activeLeague?.name || 'Competition'}
                </p>
                <p className="text-[11px] text-[#16C784] truncate">{activeLeague?.matchdayLabel}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="p-4 space-y-1">
              <span className="text-[11px] font-mono text-muted-foreground">Avg Goals / Match</span>
              <p className="text-xl font-black font-mono text-foreground">
                {competitionMetrics.avgLeagueMatchGoals != null
                  ? competitionMetrics.avgLeagueMatchGoals.toFixed(2)
                  : '—'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {competitionMetrics.avgGoalsPerTeamMatch?.toFixed(2) ?? '—'} per team
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="p-4 space-y-1">
              <span className="text-[11px] font-mono text-muted-foreground">Indexed Club Avg xG/90</span>
              <p className="text-xl font-black font-mono text-[#F5B942]">
                {competitionMetrics.avgXgPerClub != null
                  ? competitionMetrics.avgXgPerClub.toFixed(2)
                  : 'Unavailable'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {competitionMetrics.xgIndexedCount > 0
                  ? `${competitionMetrics.xgIndexedCount} clubs with xG telemetry`
                  : 'Goals-only table feed'}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="p-4 space-y-1">
              <span className="text-[11px] font-mono text-muted-foreground">Clubs Indexed</span>
              <p className="text-xl font-black font-mono text-[#16C784]">{activeRows.length}</p>
              <p className="text-[11px] text-muted-foreground">Season {seasonFilter}</p>
            </CardContent>
          </Card>
        </div>

        {/* Team Statistical Rankings Table */}
        <Card className="border-border bg-card overflow-hidden">
          <CardHeader className="pb-2 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <CompetitionLogo league={activeLeague?.id || activeLeague?.name} size="sm" />
              <span>
                {activeLeague?.name} — Team Statistical Rankings ({seasonFilter})
              </span>
              <CompetitionBadge
                league={activeLeague?.name || 'Competition'}
                season={seasonFilter}
                className="hidden sm:inline-flex ml-1"
              />
            </CardTitle>
            <Link
              to="/teams"
              className="text-xs font-semibold text-[#16C784] hover:underline inline-flex items-center gap-1"
            >
              <span>Compare Clubs</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-muted/35 border-b border-border text-muted-foreground">
                  <th className="text-left py-2.5 px-4 font-semibold">#</th>
                  <th className="text-left py-2.5 px-3 font-semibold">Team</th>
                  <th className="text-right py-2.5 px-3 font-semibold">P</th>
                  <th className="text-right py-2.5 px-3 font-semibold">W-D-L</th>
                  <th className="text-right py-2.5 px-3 font-semibold">GF / GA</th>
                  <th className="text-right py-2.5 px-3 font-semibold">GF/gm</th>
                  <th className="text-right py-2.5 px-3 font-semibold">GA/gm</th>
                  <th className="text-right py-2.5 px-3 font-semibold">GD</th>
                  <th className="text-right py-2.5 px-4 font-semibold">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 font-mono tabular-nums">
                {filteredAndSortedRows.map((row, idx) => (
                  <tr key={row.team} className="hover:bg-muted/25">
                    <td className="py-2.5 px-4 text-muted-foreground font-bold">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-sans font-bold text-foreground">
                      <Link
                        to={`/teams/${row.team.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`}
                        className="inline-flex items-center gap-2 hover:text-[#16C784] transition-colors"
                      >
                        <TeamLogo team={row.team} logoUrl={row.logo} league={activeLeague?.name} size="xs" />
                        <span>{row.team}</span>
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-right">{row.played}</td>
                    <td className="py-2.5 px-3 text-right text-muted-foreground">
                      {row.won}-{row.drawn}-{row.lost}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {row.gf} / {row.ga}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#16C784] font-semibold">
                      {(row.gf / Math.max(1, row.played)).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#F5B942] font-semibold">
                      {(row.ga / Math.max(1, row.played)).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right">{row.gd >= 0 ? `+${row.gd}` : row.gd}</td>
                    <td className="py-2.5 px-4 text-right font-black text-foreground">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Historical Season Comparison Chart */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
              <span>Season-by-Season Scoring &amp; Defensive Comparison</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {seasonComparisonChart.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={seasonComparisonChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="team" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar name="2026/27 GF/gm" dataKey="currentGfPerGm" fill="#16C784" radius={[4, 4, 0, 0]} />
                    <Bar name="2025/26 GF/gm" dataKey="archivedGfPerGm" fill="#F5B942" radius={[4, 4, 0, 0]} />
                    <Bar name="2026/27 GA/gm" dataKey="currentGaPerGm" fill="#64748B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                <Shield className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>
                  Historical 2025/2026 season archive comparison is currently available for Premier League, La Liga, and Kenyan Premier League.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
