import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { CompetitionBadge } from '@/components/CompetitionBadge';
import { FormIndicator } from '@/components/FormIndicator';
import { MetricDefinitionsGlossary } from '@/components/MetricDefinitionsGlossary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { toast } from 'sonner';
import {
  ARCHIVED_SEASON_STANDINGS,
  CURRENT_SEASON_STANDINGS,
  type StandingRow,
} from '@/data/standingsData';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import {
  useEngineCompetitions,
  useEngineFixtures,
  useEngineStandings,
} from '@/hooks/useFootballEngine';
import {
  slugifyEntity,
  type CanonicalCompetition,
  type CanonicalStandingRow,
} from '@/lib/footballEngineTypes';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  Flag,
  Globe,
  Radio,
  Search,
  Share2,
  Shield,
  Trophy,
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

type MetricSortKey = 'points' | 'gd' | 'gfPerMatch' | 'gaPerMatch' | 'ppg';
type DateWindowFilter = 'all' | 'today' | 'next7' | 'past7';

const QUICK_COMPETITIONS = [
  { id: 'ken.1', label: 'Kenyan Premier League (KPL)' },
  { id: 'eng.1', label: 'Premier League' },
  { id: 'uefa.champions', label: 'UEFA Champions League' },
  { id: 'esp.1', label: 'La Liga' },
  { id: 'ita.1', label: 'Serie A' },
  { id: 'ger.1', label: 'Bundesliga' },
  { id: 'fra.1', label: 'Ligue 1' },
  { id: 'caf.champions', label: 'CAF Champions League' },
  { id: 'rsa.1', label: 'South Africa PSL' },
];

function mapStaticStandingRows(rows: StandingRow[]): CanonicalStandingRow[] {
  return rows.map((r) => {
    const played = Math.max(0, r.played);
    return {
      position: r.position,
      teamId: slugifyEntity(r.team),
      team: r.team,
      logo: null,
      played,
      won: r.won,
      drawn: r.drawn,
      lost: r.lost,
      gf: r.gf,
      ga: r.ga,
      gd: r.gf - r.ga,
      points: r.points,
      pointsPerGame: played > 0 ? Number((r.points / played).toFixed(2)) : 0,
      goalsPerGame: played > 0 ? Number((r.gf / played).toFixed(2)) : 0,
      concededPerGame: played > 0 ? Number((r.ga / played).toFixed(2)) : 0,
      form: Array.isArray(r.form) ? r.form.join('') : String(r.form || ''),
    };
  });
}

export default function FootballExplorer() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLeagueParam = searchParams.get('league') || 'eng.1';
  const initialCountryParam = searchParams.get('country') || searchParams.get('region') || 'ALL';

  const [countryFilter, setCountryFilter] = useState<string>(initialCountryParam);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string>(initialLeagueParam);
  const [seasonFilter, setSeasonFilter] = useState<'2026/2027' | '2025/2026'>('2026/2027');
  const [dateWindowFilter, setDateWindowFilter] = useState<DateWindowFilter>('all');
  const [teamQuery, setTeamQuery] = useState('');
  const [sortBy, setSortBy] = useState<MetricSortKey>('points');

  React.useEffect(() => {
    const paramLeague = searchParams.get('league');
    if (paramLeague && paramLeague !== selectedCompetitionId) {
      setSelectedCompetitionId(paramLeague);
    }
  }, [searchParams, selectedCompetitionId]);

  const { data: competitionsRes, isLoading: competitionsLoading } = useEngineCompetitions();
  const supportedCompetitions = useMemo<CanonicalCompetition[]>(
    () => competitionsRes?.data || [],
    [competitionsRes]
  );

  const countries = useMemo(() => {
    const set = new Set<string>();
    for (const c of supportedCompetitions) {
      if (c.country) set.add(c.country);
    }
    return Array.from(set).sort();
  }, [supportedCompetitions]);

  const competitionsInCountry = useMemo(() => {
    if (countryFilter === 'ALL') return supportedCompetitions;
    return supportedCompetitions.filter(
      (c) =>
        c.country.toLowerCase() === countryFilter.toLowerCase() ||
        c.region.toLowerCase() === countryFilter.toLowerCase()
    );
  }, [supportedCompetitions, countryFilter]);

  const activeCompetition = useMemo<CanonicalCompetition | null>(() => {
    if (supportedCompetitions.length === 0) return null;
    const inFiltered = competitionsInCountry.find(
      (c) =>
        c.id.toLowerCase() === selectedCompetitionId.toLowerCase() ||
        String(c.apiFootballId) === selectedCompetitionId
    );
    if (inFiltered) return inFiltered;
    if (countryFilter !== 'ALL') {
      return competitionsInCountry[0] || supportedCompetitions[0];
    }
    const anywhere = supportedCompetitions.find(
      (c) =>
        c.id.toLowerCase() === selectedCompetitionId.toLowerCase() ||
        String(c.apiFootballId) === selectedCompetitionId
    );
    return anywhere || competitionsInCountry[0] || supportedCompetitions[0];
  }, [supportedCompetitions, competitionsInCountry, selectedCompetitionId, countryFilter]);

  const activeCompCode = activeCompetition?.espnCode || selectedCompetitionId || 'eng.1';

  const { data: standingsRes, isLoading: standingsLoading } = useEngineStandings(activeCompCode);
  const { data: compFixturesRes, isLoading: fixturesLoading } = useEngineFixtures({
    league: activeCompCode,
    status: 'all',
    limit: 36,
  });

  // Dedicated Kenyan Premier League (ken.1) Engine feeds for East Africa Analytics Showcase
  const { data: kplStandingsRes } = useEngineStandings('ken.1');
  const { data: kplFixturesRes } = useEngineFixtures({
    league: 'ken.1',
    status: 'all',
    limit: 16,
  });

  const handleSelectCompetition = (compId: string, resetCountry = false) => {
    if (resetCountry) setCountryFilter('ALL');
    setSelectedCompetitionId(compId);
    const next = new URLSearchParams(searchParams);
    next.set('league', compId);
    setSearchParams(next, { replace: true });
  };

  const apiFootballId = activeCompetition?.apiFootballId ?? 0;
  const hasArchivedComparison = Boolean(
    apiFootballId && ARCHIVED_SEASON_STANDINGS[apiFootballId]?.length
  );

  const activeRows = useMemo<CanonicalStandingRow[]>(() => {
    if (seasonFilter === '2025/2026' && apiFootballId && ARCHIVED_SEASON_STANDINGS[apiFootballId]) {
      return mapStaticStandingRows(ARCHIVED_SEASON_STANDINGS[apiFootballId]);
    }
    const liveRows = standingsRes?.data?.rows || [];
    if (liveRows.length > 0) return liveRows;
    if (apiFootballId && CURRENT_SEASON_STANDINGS[apiFootballId]) {
      return mapStaticStandingRows(CURRENT_SEASON_STANDINGS[apiFootballId]);
    }
    return [];
  }, [seasonFilter, apiFootballId, standingsRes]);

  const standingsDataOrigin = useMemo(() => {
    if (seasonFilter === '2025/2026' && hasArchivedComparison) return 'Archived 2025/26 Table';
    const src = standingsRes?.data?.source;
    if (src === 'live_espn' && (standingsRes?.data?.rows?.length || 0) > 0) return 'Live Engine (ESPN)';
    if (src === 'live_api_football' && (standingsRes?.data?.rows?.length || 0) > 0) return 'Live Engine (API-Football)';
    if (activeRows.length > 0) return 'Reference Season Table';
    return 'Unavailable in Live Feed';
  }, [seasonFilter, hasArchivedComparison, standingsRes, activeRows.length]);

  const filteredAndSortedRows = useMemo(() => {
    const q = teamQuery.trim().toLowerCase();
    const rows = q
      ? activeRows.filter((r) => r.team.toLowerCase().includes(q))
      : [...activeRows];

    return rows.sort((a, b) => {
      if (sortBy === 'gd') return b.gd - a.gd;
      if (sortBy === 'gfPerMatch') return b.goalsPerGame - a.goalsPerGame;
      if (sortBy === 'gaPerMatch') return a.concededPerGame - b.concededPerGame;
      if (sortBy === 'ppg') return b.pointsPerGame - a.pointsPerGame;
      return a.position - b.position || b.points - a.points || b.gd - a.gd;
    });
  }, [activeRows, teamQuery, sortBy]);

  const competitionMetrics = useMemo(() => {
    if (activeRows.length === 0) {
      return {
        avgGoalsPerTeamMatch: null,
        avgLeagueMatchGoals: null,
        avgXgPerClub: null,
        xgIndexedCount: 0,
        totalMatchesPlayed: standingsRes?.data?.totalMatchesPlayed ?? 0,
        totalGoalsScored: standingsRes?.data?.totalGoalsScored ?? 0,
      };
    }
    const totalPlayed = activeRows.reduce((acc, r) => acc + r.played, 0);
    const totalGoals = activeRows.reduce((acc, r) => acc + r.gf, 0);
    const avgGoalsPerTeamMatch = totalPlayed > 0 ? totalGoals / totalPlayed : 0;
    const avgLeagueMatchGoals =
      standingsRes?.data?.avgGoalsPerMatch != null
        ? standingsRes.data.avgGoalsPerMatch
        : Number((avgGoalsPerTeamMatch * 2).toFixed(2));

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
      totalMatchesPlayed: standingsRes?.data?.totalMatchesPlayed ?? Math.round(totalPlayed / 2),
      totalGoalsScored: standingsRes?.data?.totalGoalsScored ?? totalGoals,
    };
  }, [activeRows, standingsRes]);

  const rawCompFixtures = useMemo(() => compFixturesRes?.data || [], [compFixturesRes]);
  const compFixtures = useMemo(() => {
    if (dateWindowFilter === 'all') return rawCompFixtures;
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const todayIso = new Date(now).toISOString().slice(0, 10);

    return rawCompFixtures.filter((m) => {
      const ts = new Date(m.kickoffAt).getTime();
      if (dateWindowFilter === 'today') return m.kickoffAt.slice(0, 10) === todayIso;
      if (dateWindowFilter === 'next7') return ts >= now - dayMs && ts <= now + 7 * dayMs;
      if (dateWindowFilter === 'past7') return ts <= now && ts >= now - 7 * dayMs;
      return true;
    });
  }, [rawCompFixtures, dateWindowFilter]);

  const liveCompMatches = useMemo(
    () => compFixtures.filter((m) => m.status === 'live' || m.status === 'halftime'),
    [compFixtures]
  );
  const upcomingCompMatches = useMemo(
    () => compFixtures.filter((m) => m.status === 'upcoming').slice(0, 6),
    [compFixtures]
  );
  const finishedCompMatches = useMemo(
    () => compFixtures.filter((m) => m.status === 'finished').slice(0, 6),
    [compFixtures]
  );

  // Scoring & Defensive Chart (uses live Engine rows vs archived season if available)
  const scoringComparisonChart = useMemo(() => {
    if (activeRows.length === 0) return [];
    const prev = apiFootballId ? ARCHIVED_SEASON_STANDINGS[apiFootballId] || [] : [];
    return activeRows.slice(0, 8).map((row) => {
      const prevRow = prev.find((p) => p.team.toLowerCase() === row.team.toLowerCase());
      return {
        team: row.team.length > 14 ? `${row.team.slice(0, 12)}…` : row.team,
        currentGfPerGm: row.goalsPerGame,
        currentGaPerGm: row.concededPerGame,
        archivedGfPerGm: prevRow
          ? Number((prevRow.gf / Math.max(1, prevRow.played)).toFixed(2))
          : undefined,
      };
    });
  }, [activeRows, apiFootballId]);

  const kplRows = useMemo(() => {
    const live = kplStandingsRes?.data?.rows || [];
    if (live.length > 0) return live;
    return mapStaticStandingRows(CURRENT_SEASON_STANDINGS[276] || []);
  }, [kplStandingsRes]);

  const kplMatches = useMemo(() => kplFixturesRes?.data || [], [kplFixturesRes]);

  const handleShareExplorer = async () => {
    const shareUrl = buildCanonicalShareUrl('/football-explorer', { league: activeCompCode });
    const title = `${activeCompetition?.name || 'Global Football'} Standings & Stats | PredictPro`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Explore live standings, scoring rates, and fixture analytics for ${activeCompetition?.name || 'global football'}.`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Competition explorer link copied to clipboard.');
    } catch {
      toast.info(shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title="Football Data Explorer & Kenyan Premier League Hub | PredictPro"
        description="Explore verified international competitions, African leagues, and the Kenyan Premier League (ken.1) with live standings, match fixtures, scoring trends, and team profiles."
        canonical="/football-explorer"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Football Data Explorer', item: '/football-explorer' },
        ]}
        structuredData={{
          '@type': 'CollectionPage',
          name: 'PredictPro Global Football Data Explorer',
          url: 'https://www.predictpro.guru/football-explorer',
        }}
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-7xl px-4 sm:px-6 py-7 pb-20 space-y-6">
        <Breadcrumbs currentTitle="Football Data Explorer" />

        {/* Header */}
        <div className="border-b border-white/10 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>Central Football Data Explorer</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Competitions, League Tables &amp; Kenyan Premier League Intelligence
            </h1>
            <p className="text-xs sm:text-sm text-[#A7B2BE] max-w-3xl">
              Browse supported competitions powered directly by PredictPro&apos;s Central Football Data Engine — including top European leagues, UEFA &amp; CAF continental tournaments, and a dedicated Kenyan Premier League (<span className="font-mono text-white">ken.1</span>) tracker.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to={`/standings?league=${encodeURIComponent(activeCompCode)}`}>
              <Button size="sm" variant="outline" className="bg-[#141E27] border-white/15 text-white hover:border-[#16C784] text-xs">
                Full Standings
              </Button>
            </Link>
            <Link to="/xpts-standings">
              <Button size="sm" variant="outline" className="bg-[#141E27] border-white/15 text-white hover:border-[#16C784] text-xs">
                xPTS Table
              </Button>
            </Link>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleShareExplorer}
              className="bg-[#141E27] border-white/15 text-white hover:border-[#16C784] text-xs gap-1.5"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share</span>
            </Button>
          </div>
        </div>

        {/* Quick Competition Jump Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_COMPETITIONS.filter((item) =>
            supportedCompetitions.some((c) => c.id === item.id)
          ).map((item) => {
            const isActive = activeCompetition?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`explorer-quick-${item.id}`}
                onClick={() => handleSelectCompetition(item.id, true)}
                className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#16C784] text-[#080D12] border-[#16C784]'
                    : 'bg-[#141E27] border-white/10 text-[#A7B2BE] hover:text-white hover:border-[#16C784]/50'
                }`}
              >
                <CompetitionLogo league={item.id} size="xs" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-[#141E27] border border-white/10 rounded-xl p-4">
          <div className="space-y-1">
            <label htmlFor="explorer-country" className="text-[11px] font-mono text-[#A7B2BE]">
              Country / Region
            </label>
            <select
              id="explorer-country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              <option value="ALL">All Countries ({countries.length})</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-competition" className="text-[11px] font-mono text-[#A7B2BE]">
              Competition ({competitionsInCountry.length})
            </label>
            <select
              id="explorer-competition"
              value={activeCompetition?.id || ''}
              onChange={(e) => handleSelectCompetition(e.target.value)}
              className="w-full h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              {competitionsInCountry.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.country})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-season" className="text-[11px] font-mono text-[#A7B2BE]">
              Season
            </label>
            <select
              id="explorer-season"
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value as '2026/2027' | '2025/2026')}
              className="w-full h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              <option value="2026/2027">2026/2027 (Live Engine)</option>
              <option value="2025/2026" disabled={!hasArchivedComparison}>
                2025/2026 {hasArchivedComparison ? '(Archived)' : '(Unavailable)'}
              </option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-date-range" className="text-[11px] font-mono text-[#A7B2BE]">
              Date Window
            </label>
            <select
              id="explorer-date-range"
              value={dateWindowFilter}
              onChange={(e) => setDateWindowFilter(e.target.value as DateWindowFilter)}
              className="w-full h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              <option value="all">Full Active Window</option>
              <option value="today">Today (UTC)</option>
              <option value="next7">Next 7 Days</option>
              <option value="past7">Last 7 Days</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-metric-sort" className="text-[11px] font-mono text-[#A7B2BE]">
              Rank Metric
            </label>
            <select
              id="explorer-metric-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as MetricSortKey)}
              className="w-full h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              <option value="points">League Position / Points</option>
              <option value="ppg">Points Per Game (PPG)</option>
              <option value="gd">Goal Difference</option>
              <option value="gfPerMatch">Scoring Rate (GF/gm)</option>
              <option value="gaPerMatch">Tightest Defense (GA/gm)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="explorer-team-search" className="text-[11px] font-mono text-[#A7B2BE]">
              Team Search
            </label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#A7B2BE] absolute left-2.5 top-2.5" aria-hidden="true" />
              <Input
                id="explorer-team-search"
                value={teamQuery}
                onChange={(e) => setTeamQuery(e.target.value)}
                placeholder="Filter club..."
                className="pl-8 h-9 text-xs bg-[#101820] border-white/15 text-white placeholder:text-[#A7B2BE]"
              />
            </div>
          </div>
        </div>

        {/* Competition Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-4 flex items-center gap-3">
              <CompetitionLogo
                league={activeCompetition?.id || activeCompetition?.name}
                logoUrl={activeCompetition?.logoUrl}
                size="lg"
              />
              <div className="min-w-0 space-y-0.5">
                <span className="text-[11px] font-mono text-[#A7B2BE]">Competition</span>
                <p className="text-sm sm:text-base font-extrabold text-white truncate">
                  {activeCompetition?.name || (competitionsLoading ? 'Loading...' : 'Select League')}
                </p>
                <p className="text-[11px] text-[#16C784] truncate">
                  {activeCompetition?.country} · {activeCompetition?.season}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-4 space-y-1">
              <span className="text-[11px] font-mono text-[#A7B2BE]">Avg Goals / Match</span>
              <p className="text-xl font-black font-mono tabular-nums text-white">
                {competitionMetrics.avgLeagueMatchGoals != null
                  ? competitionMetrics.avgLeagueMatchGoals.toFixed(2)
                  : 'Unavailable'}
              </p>
              <p className="text-[11px] text-[#A7B2BE]">
                {competitionMetrics.avgXgPerClub != null
                  ? `Club xG/90 avg: ${competitionMetrics.avgXgPerClub.toFixed(2)} (${competitionMetrics.xgIndexedCount} indexed)`
                  : competitionMetrics.avgGoalsPerTeamMatch != null
                  ? `${competitionMetrics.avgGoalsPerTeamMatch.toFixed(2)} per team · xG unavailable in feed`
                  : 'Goals & xG unavailable in feed'}
              </p>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-4 space-y-1">
              <span className="text-[11px] font-mono text-[#A7B2BE]">Active Engine Fixtures</span>
              <p className="text-xl font-black font-mono tabular-nums text-[#F5B942]">
                {compFixtures.length}
              </p>
              <p className="text-[11px] text-[#A7B2BE]">
                {liveCompMatches.length} live · {upcomingCompMatches.length} upcoming · {finishedCompMatches.length} recent
              </p>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-4 space-y-1">
              <span className="text-[11px] font-mono text-[#A7B2BE]">Standings Coverage</span>
              <p className="text-xl font-black font-mono tabular-nums text-[#16C784]">
                {activeRows.length} Clubs
              </p>
              <p className="text-[11px] text-[#A7B2BE] truncate">
                {standingsDataOrigin}
                {competitionMetrics.totalMatchesPlayed > 0
                  ? ` · ${competitionMetrics.totalMatchesPlayed} matches`
                  : ''}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Dedicated Kenyan Premier League (ken.1) Spotlight */}
        <section
          aria-label="Kenyan Premier League Dedicated Analytics View"
          data-testid="kenyan-premier-league-section"
          className="rounded-2xl border border-[#16C784]/35 bg-gradient-to-br from-[#101820] to-[#141E27] p-5 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-3">
              <CompetitionLogo league="ken.1" size="md" />
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>East Africa Spotlight · Kenya (ken.1)</span>
                </div>
                <h2 className="text-lg font-extrabold text-white">
                  Kenyan Premier League (FKF Premier League) Live Hub
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectCompetition('ken.1', true)}
                className="px-3 py-1.5 rounded-lg bg-[#16C784] text-[#080D12] text-xs font-bold hover:bg-[#16C784]/90 transition-colors cursor-pointer"
              >
                Inspect Full KPL Table
              </button>
              <Link
                to="/kpl-predictions"
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#101820] text-white text-xs font-semibold hover:border-[#16C784]"
              >
                Full KPL Dossier →
              </Link>
              <Link
                to="/teams/gor-mahia"
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#101820] text-white text-xs font-semibold hover:border-[#16C784]"
              >
                Gor Mahia Analytics →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Top 5 KPL Clubs */}
            <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#080D12]/60 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-[#F5B942]" />
                  KPL Standings Leaders
                </span>
                <span className="text-[10px] font-mono text-[#A7B2BE]">
                  {kplStandingsRes?.data?.source === 'live_espn' ? 'Live ESPN ken.1' : 'KPL Table'}
                </span>
              </div>
              {kplRows.length === 0 ? (
                <p className="p-4 text-xs text-[#A7B2BE]">KPL standings unavailable in active feed.</p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[#A7B2BE]">
                      <th className="py-1.5 px-3 text-left">#</th>
                      <th className="py-1.5 px-2 text-left">Club</th>
                      <th className="py-1.5 px-2 text-right">MP</th>
                      <th className="py-1.5 px-2 text-right">GD</th>
                      <th className="py-1.5 px-2 text-center hidden sm:table-cell">Form</th>
                      <th className="py-1.5 px-3 text-right">Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                    {kplRows.slice(0, 5).map((r) => (
                      <tr key={r.teamId} className="hover:bg-white/5">
                        <td className="py-2 px-3 font-bold text-[#16C784]">{r.position}</td>
                        <td className="py-2 px-2 font-sans font-semibold">
                          <Link
                            to={`/teams/${r.teamId}`}
                            className="inline-flex items-center gap-2 hover:text-[#16C784]"
                          >
                            <TeamLogo team={r.team} logoUrl={r.logo} league="Kenyan Premier League" size="xs" />
                            <span className="truncate">{r.team}</span>
                          </Link>
                        </td>
                        <td className="py-2 px-2 text-right text-[#A7B2BE]">{r.played}</td>
                        <td className="py-2 px-2 text-right">{r.gd >= 0 ? `+${r.gd}` : r.gd}</td>
                        <td className="py-2 px-2 text-center hidden sm:table-cell">
                          <div className="flex justify-center">
                            <FormIndicator form={r.form} size="xs" emptyLabel="—" />
                          </div>
                        </td>
                        <td className="py-2 px-3 text-right font-black text-[#F5B942]">{r.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* KPL Live / Upcoming / Recent Matches */}
            <div className="lg:col-span-6 rounded-xl border border-white/10 bg-[#080D12]/60 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#16C784]" />
                  Recent &amp; Upcoming KPL Fixtures
                </span>
                <Link to="/live-centre" className="text-[11px] font-semibold text-[#16C784] hover:underline">
                  Live Centre →
                </Link>
              </div>
              {kplMatches.length === 0 ? (
                <p className="text-xs text-[#A7B2BE] py-4">
                  No scheduled or live KPL fixtures reported in the active matchday window.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {kplMatches.slice(0, 5).map((m) => (
                    <Link
                      key={m.id}
                      to={`/match-centre?id=${encodeURIComponent(m.id)}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#141E27] border border-white/5 hover:border-[#16C784]/50 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamLogo team={m.homeTeam} logoUrl={m.homeLogo} league={m.league} size="xs" />
                        <span className="font-semibold truncate">{m.homeTeam}</span>
                        <span className="font-mono font-bold text-[#16C784] px-1 shrink-0">
                          {m.homeScore !== null && m.awayScore !== null
                            ? `${m.homeScore}-${m.awayScore}`
                            : 'vs'}
                        </span>
                        <span className="font-semibold truncate">{m.awayTeam}</span>
                        <TeamLogo team={m.awayTeam} logoUrl={m.awayLogo} league={m.league} size="xs" />
                      </div>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-mono border-white/15 text-[#A7B2BE] shrink-0"
                      >
                        {m.status === 'live'
                          ? `LIVE ${m.minute || ''}'`
                          : m.status === 'finished'
                          ? 'FT'
                          : m.kickoffAt.slice(0, 10)}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Active Competition Fixtures & Results Strip */}
        <Card className="border-white/10 bg-[#141E27] text-white">
          <CardHeader className="p-4 pb-2 border-b border-white/10 flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-extrabold flex items-center gap-2">
              <Radio className="h-4 w-4 text-[#16C784]" />
              <span>
                {activeCompetition?.name || 'Competition'} — Live, Upcoming &amp; Recent Fixtures
              </span>
            </CardTitle>
            <Link
              to="/match-centre"
              className="text-xs font-semibold text-[#16C784] hover:underline inline-flex items-center gap-1"
            >
              <span>Open Match Centre</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-4">
            {fixturesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-20 bg-white/10 rounded-xl" />
                ))}
              </div>
            ) : compFixtures.length === 0 ? (
              <div className="py-5 text-center text-xs text-[#A7B2BE] border border-dashed border-white/15 rounded-xl bg-[#101820]">
                No live, upcoming, or recent fixtures reported by the provider for {activeCompetition?.name} in the active date window.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {compFixtures.slice(0, 6).map((m) => (
                  <Link
                    key={m.id}
                    to={`/match-centre?id=${encodeURIComponent(m.id)}`}
                    className="p-3 rounded-xl border border-white/10 bg-[#101820] hover:border-[#16C784]/50 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#A7B2BE]">
                      <span>{m.kickoffAt.slice(0, 10)}</span>
                      <span className={m.status === 'live' ? 'text-rose-400 font-bold' : 'text-[#16C784]'}>
                        {m.status === 'live'
                          ? `LIVE ${m.minute || ''}'`
                          : m.status === 'finished'
                          ? 'FINAL'
                          : 'SCHEDULED'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <TeamLogo team={m.homeTeam} logoUrl={m.homeLogo} league={m.league} size="xs" />
                        <span className="truncate">{m.homeTeam}</span>
                      </div>
                      <span className="font-mono text-[#F5B942] shrink-0">
                        {m.homeScore !== null && m.awayScore !== null ? `${m.homeScore}-${m.awayScore}` : 'vs'}
                      </span>
                      <div className="flex items-center justify-end gap-1.5 min-w-0">
                        <span className="truncate">{m.awayTeam}</span>
                        <TeamLogo team={m.awayTeam} logoUrl={m.awayLogo} league={m.league} size="xs" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#A7B2BE] pt-1 border-t border-white/5">
                      <span>
                        Poisson: {m.probabilities.homeWinPct}% / {m.probabilities.drawPct}% / {m.probabilities.awayWinPct}%
                      </span>
                      <span className="text-[#16C784]">Analyze →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Team Statistical Rankings Table */}
        <Card className="border-white/10 bg-[#141E27] text-white overflow-hidden">
          <CardHeader className="pb-3 border-b border-white/10 flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <CompetitionLogo
                league={activeCompetition?.id || activeCompetition?.name}
                logoUrl={activeCompetition?.logoUrl}
                size="sm"
              />
              <span>
                {activeCompetition?.name || 'League'} — Team Statistical Rankings ({seasonFilter})
              </span>
              <CompetitionBadge
                league={activeCompetition?.name || 'Competition'}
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
            {standingsLoading && activeRows.length === 0 ? (
              <div className="p-4 space-y-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-9 bg-white/10" />
                ))}
              </div>
            ) : filteredAndSortedRows.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#A7B2BE] flex flex-col items-center gap-2">
                <AlertCircle className="h-5 w-5 text-[#F5B942]" />
                <span>
                  Standings rows are unavailable for {activeCompetition?.name} in the active provider feed (cup/qualifier rounds may use bracket formats).
                </span>
              </div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#101820] border-b border-white/10 text-[#A7B2BE]">
                    <th className="text-left py-2.5 px-4 font-semibold">#</th>
                    <th className="text-left py-2.5 px-3 font-semibold">Team</th>
                    <th className="text-right py-2.5 px-3 font-semibold">P</th>
                    <th className="text-right py-2.5 px-3 font-semibold">W-D-L</th>
                    <th className="text-right py-2.5 px-3 font-semibold">GF / GA</th>
                    <th className="text-right py-2.5 px-3 font-semibold">GF/gm</th>
                    <th className="text-right py-2.5 px-3 font-semibold">GA/gm</th>
                    <th className="text-right py-2.5 px-3 font-semibold">GD</th>
                    <th className="text-right py-2.5 px-3 font-semibold">PPG</th>
                    <th className="text-center py-2.5 px-3 font-semibold hidden md:table-cell">Form</th>
                    <th className="text-right py-2.5 px-4 font-semibold">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {filteredAndSortedRows.map((row) => (
                    <tr key={row.team} className="hover:bg-white/5">
                      <td className="py-2.5 px-4 text-[#A7B2BE] font-bold">{row.position}</td>
                      <td className="py-2.5 px-3 font-sans font-bold text-white">
                        <Link
                          to={`/teams/${row.teamId}`}
                          className="inline-flex items-center gap-2 hover:text-[#16C784] transition-colors"
                        >
                          <TeamLogo
                            team={row.team}
                            logoUrl={row.logo}
                            league={activeCompetition?.name}
                            size="xs"
                          />
                          <span>{row.team}</span>
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-right">{row.played}</td>
                      <td className="py-2.5 px-3 text-right text-[#A7B2BE]">
                        {row.won}-{row.drawn}-{row.lost}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {row.gf} / {row.ga}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#16C784] font-semibold">
                        {row.goalsPerGame.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#F5B942] font-semibold">
                        {row.concededPerGame.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {row.gd >= 0 ? `+${row.gd}` : row.gd}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#A7B2BE]">
                        {row.pointsPerGame.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-center hidden md:table-cell">
                        <div className="flex justify-center">
                          <FormIndicator form={row.form} size="xs" emptyLabel="—" />
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-black text-white">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
          <AdBannerCardFooter className="bg-[#101820] border-white/10 text-white" />
        </Card>

        {/* Scoring & Defensive Comparison Chart */}
        <Card className="border-white/10 bg-[#141E27] text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
              <span>
                {activeCompetition?.name || 'League'} — Top Clubs Attack vs Defense Per Match
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scoringComparisonChart.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoringComparisonChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="team" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101820',
                        borderColor: 'rgba(255,255,255,0.15)',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar name="2026/27 GF/gm" dataKey="currentGfPerGm" fill="#16C784" radius={[4, 4, 0, 0]} />
                    <Bar name="2026/27 GA/gm" dataKey="currentGaPerGm" fill="#64748B" radius={[4, 4, 0, 0]} />
                    {hasArchivedComparison && (
                      <Bar name="2025/26 GF/gm" dataKey="archivedGfPerGm" fill="#F5B942" radius={[4, 4, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-[#A7B2BE] flex items-center justify-center gap-2">
                <Shield className="h-4 w-4 text-[#A7B2BE]" aria-hidden="true" />
                <span>
                  Per-match scoring chart unavailable because table totals are not present for this tournament.
                </span>
              </div>
            )}
          </CardContent>
          <AdBannerCardFooter className="bg-[#101820] border-white/10 text-white" />
        </Card>

        <MetricDefinitionsGlossary compact />
      </main>

      <Footer />
    </div>
  );
}
