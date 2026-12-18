import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { FormIndicator } from '@/components/FormIndicator';
import { MetricDefinitionsGlossary } from '@/components/MetricDefinitionsGlossary';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useEngineCompetitions,
  useEngineFixtures,
  useEngineLiveMatches,
  useEngineMatchCentre,
} from '@/hooks/useFootballEngine';
import {
  type CanonicalMatch,
  slugifyEntity,
} from '@/lib/footballEngineTypes';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import { AdBannerCardFooter, AdBannerSidebar } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { toast } from 'sonner';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock,
  Info,
  MapPin,
  Newspaper,
  Search,
  Share2,
  Shield,
  Target,
  Users,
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

function formatDataQualityLabel(q: CanonicalMatch['dataQuality']): string {
  if (q === 'verified_live') return 'Verified Live Feed';
  if (q === 'verified_result') return 'Official Result';
  if (q === 'verified_schedule') return 'Verified Schedule';
  return 'Partial Coverage';
}

export default function MatchCentre() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'upcoming' | 'finished'>('all');
  const [leagueFilter, setLeagueFilter] = useState<string>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');

  const { data: competitionsResp } = useEngineCompetitions();
  const compCountryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of competitionsResp?.data ?? []) {
      map.set(c.id, c.country);
    }
    return map;
  }, [competitionsResp?.data]);

  const { data: fixturesResp, isLoading: fixturesLoading } = useEngineFixtures({ status: 'all' });
  const { data: liveResp, isLoading: liveLoading } = useEngineLiveMatches(undefined, 20_000);

  const allMatches = useMemo(() => {
    const map = new Map<string, CanonicalMatch>();
    for (const m of fixturesResp?.data ?? []) {
      map.set(m.id, m);
    }
    for (const m of liveResp?.data ?? []) {
      map.set(m.id, m);
    }

    const rank = (s: CanonicalMatch['status']) =>
      s === 'live' || s === 'halftime' ? 0 : s === 'upcoming' ? 1 : 2;

    return Array.from(map.values())
      .map((m) => ({
        ...m,
        country: m.country || compCountryMap.get(m.competitionId) || 'International',
      }))
      .sort((a, b) => rank(a.status) - rank(b.status));
  }, [fixturesResp?.data, liveResp?.data, compCountryMap]);

  const leagues = useMemo(
    () => Array.from(new Set(allMatches.map((m) => m.league).filter(Boolean))).sort(),
    [allMatches]
  );

  const countries = useMemo(
    () => Array.from(new Set(allMatches.map((m) => m.country || 'International'))).sort(),
    [allMatches]
  );

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allMatches.filter((m) => {
      const normalizedStatus = m.status === 'halftime' ? 'live' : m.status;
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;
      if (leagueFilter !== 'ALL' && m.league !== leagueFilter) return false;
      if (countryFilter !== 'ALL' && (m.country || 'International') !== countryFilter) return false;
      if (!q) return true;
      return (
        m.homeTeam.toLowerCase().includes(q) ||
        m.awayTeam.toLowerCase().includes(q) ||
        m.league.toLowerCase().includes(q) ||
        (m.country || '').toLowerCase().includes(q)
      );
    });
  }, [allMatches, statusFilter, leagueFilter, countryFilter, search]);

  const selectedId = searchParams.get('id');
  const selectedMatch = useMemo(() => {
    if (selectedId) {
      const found = allMatches.find(
        (m) =>
          m.id === selectedId ||
          m.externalId === selectedId ||
          formatMatchSlug(m.homeTeam, m.awayTeam, m.kickoffAt) === selectedId
      );
      if (found) return found;
    }
    return filteredMatches[0] || allMatches[0] || null;
  }, [filteredMatches, allMatches, selectedId]);

  const { data: matchCentreResp, isLoading: dossierLoading } = useEngineMatchCentre(
    selectedMatch?.id,
    selectedMatch?.competitionId
  );

  const dossier = matchCentreResp?.data ?? null;
  const activeMatch = dossier?.match ?? selectedMatch;

  const analysis = useMemo(() => {
    if (!activeMatch) return null;

    const hStanding = dossier?.homeStanding ?? null;
    const aStanding = dossier?.awayStanding ?? null;
    const stats = activeMatch.stats;
    const hasBoxscore = stats?.source === 'provider_boxscore';
    const probs = activeMatch.probabilities;

    const homeForm5 = activeMatch.homeForm || hStanding?.form || null;
    const awayForm5 = activeMatch.awayForm || aStanding?.form || null;

    const homeGfPerMatch = hStanding ? hStanding.goalsPerGame : null;
    const awayGfPerMatch = aStanding ? aStanding.goalsPerGame : null;
    const homeGaPerMatch = hStanding ? hStanding.concededPerGame : null;
    const awayGaPerMatch = aStanding ? aStanding.concededPerGame : null;
    const homePpg = hStanding ? hStanding.pointsPerGame : null;
    const awayPpg = aStanding ? aStanding.pointsPerGame : null;

    const chartData = [
      {
        metric: 'Goals / Match',
        [activeMatch.homeTeam]: homeGfPerMatch ?? 0,
        [activeMatch.awayTeam]: awayGfPerMatch ?? 0,
        available: homeGfPerMatch != null || awayGfPerMatch != null,
      },
      {
        metric: 'Conceded / Match',
        [activeMatch.homeTeam]: homeGaPerMatch ?? 0,
        [activeMatch.awayTeam]: awayGaPerMatch ?? 0,
        available: homeGaPerMatch != null || awayGaPerMatch != null,
      },
      {
        metric: 'Points / Match',
        [activeMatch.homeTeam]: homePpg ?? 0,
        [activeMatch.awayTeam]: awayPpg ?? 0,
        available: homePpg != null || awayPpg != null,
      },
      {
        metric: 'Model Lambda (xG)',
        [activeMatch.homeTeam]: probs.expectedHomeGoals,
        [activeMatch.awayTeam]: probs.expectedAwayGoals,
        available: true,
      },
    ].filter((d) => d.available);

    const observations: string[] = [];
    observations.push(
      `Bivariate Poisson modeling projects ${probs.expectedHomeGoals.toFixed(2)} expected goals for ${activeMatch.homeTeam} vs ${probs.expectedAwayGoals.toFixed(2)} for ${activeMatch.awayTeam} (${probs.homeWinPct}% Home / ${probs.drawPct}% Draw / ${probs.awayWinPct}% Away; Over 2.5 rate ${probs.over25GoalsPct}%, BTTS ${probs.bttsPct}%).`
    );

    if (hStanding && aStanding) {
      observations.push(
        `Current competition standings place ${activeMatch.homeTeam} at #${hStanding.position} (${hStanding.points} pts across ${hStanding.played} matches, ${hStanding.pointsPerGame.toFixed(2)} PPG) against #${aStanding.position} ${activeMatch.awayTeam} (${aStanding.points} pts across ${aStanding.played} matches, ${aStanding.pointsPerGame.toFixed(2)} PPG).`
      );
    }

    if (homeGaPerMatch != null && awayGaPerMatch != null) {
      const tighter = homeGaPerMatch <= awayGaPerMatch ? activeMatch.homeTeam : activeMatch.awayTeam;
      observations.push(
        `Defensively, ${tighter} concedes fewer goals per match (${Math.min(homeGaPerMatch, awayGaPerMatch).toFixed(2)} vs ${Math.max(homeGaPerMatch, awayGaPerMatch).toFixed(2)} GA/match).`
      );
    }

    if (hasBoxscore && stats) {
      if (stats.homePossession != null && stats.awayPossession != null) {
        observations.push(
          `Match boxscore telemetry records ${stats.homePossession}% vs ${stats.awayPossession}% possession and ${stats.homeShots ?? '—'} vs ${stats.awayShots ?? '—'} total shots (${stats.homeOnTarget ?? '—'} vs ${stats.awayOnTarget ?? '—'} on target).`
        );
      }
    }

    if (dossier?.headToHead && dossier.headToHead.length > 0) {
      const latestH2h = dossier.headToHead[0];
      observations.push(
        `Latest recorded head-to-head meeting (${latestH2h.date}) finished ${latestH2h.homeTeam} ${latestH2h.homeScore}–${latestH2h.awayScore} ${latestH2h.awayTeam} in ${latestH2h.competition}.`
      );
    }

    const timelineItems =
      activeMatch.events.length > 0
        ? activeMatch.events.map((ev) => ({
            minute: ev.minute,
            text: ev.text || ev.detailText,
            type: ev.type.replace('_', ' '),
            teamName: ev.teamName,
          }))
        : (dossier?.commentary ?? []).slice(0, 16).map((c) => ({
            minute: c.minute || 'Info',
            text: c.text,
            type: c.type || 'commentary',
            teamName: '',
          }));

    return {
      hStanding,
      aStanding,
      stats,
      hasBoxscore,
      probs,
      homeForm5,
      awayForm5,
      homeGfPerMatch,
      awayGfPerMatch,
      homeGaPerMatch,
      awayGaPerMatch,
      chartData,
      observations,
      timelineItems,
      limitations: dossier?.limitations ?? [],
    };
  }, [activeMatch, dossier]);

  const isLoading = fixturesLoading && liveLoading;

  const handleShareMatch = async () => {
    if (!activeMatch) return;
    const shareUrl = buildCanonicalShareUrl('/match-centre', { id: activeMatch.id });
    const title = `${activeMatch.homeTeam} vs ${activeMatch.awayTeam} — Match Analytics | PredictPro`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Inspect Poisson xG, form, and lineups for ${activeMatch.homeTeam} vs ${activeMatch.awayTeam}.`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Match analytics link copied to clipboard.');
    } catch {
      toast.info(shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title="Advanced Match Analytics Engine — xG, Lineups & Form | PredictPro"
        description="Inspect verified football match telemetry, starting XI lineups, play-by-play commentary, standings splits, bivariate Poisson probabilities, head-to-head history, and explicit data disclosures."
        canonical="/match-centre"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Match Intelligence Centre', item: '/match-centre' },
        ]}
        structuredData={{
          '@type': 'WebApplication',
          name: 'PredictPro Match Intelligence Centre',
          applicationCategory: 'SportsApplication',
          operatingSystem: 'Web',
          url: 'https://www.predictpro.guru/match-centre',
        }}
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-7xl px-4 sm:px-6 py-8 pb-20 space-y-6">
        <Breadcrumbs currentTitle="Match Intelligence Centre" />

        {/* Header + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Advanced Match Analytics Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Match Intelligence Workbench
            </h1>
            <p className="text-xs sm:text-sm text-[#A7B2BE] max-w-2xl">
              Live and pre-match telemetry powered by the Central Football Data Engine: standings splits, Poisson expected goals, verified lineups, commentary, and head-to-head records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-52">
              <Search className="h-4 w-4 text-[#A7B2BE] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search club or league..."
                aria-label="Filter matches by club or competition"
                className="pl-9 min-h-[44px] sm:h-9 text-xs bg-[#141E27] border-slate-800 text-white placeholder:text-[#A7B2BE]"
              />
            </div>

            <select
              aria-label="Filter by match status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'live' | 'upcoming' | 'finished')}
              className="w-full sm:w-auto min-h-[44px] sm:h-9 rounded-md border border-slate-800 bg-[#141E27] px-2.5 text-xs font-medium text-white"
            >
              <option value="all">All Statuses</option>
              <option value="live">Live Now</option>
              <option value="upcoming">Upcoming</option>
              <option value="finished">Completed</option>
            </select>

            <select
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full sm:w-auto min-h-[44px] sm:h-9 rounded-md border border-slate-800 bg-[#141E27] px-2.5 text-xs font-medium text-white sm:max-w-[150px]"
            >
              <option value="ALL">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by competition"
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value)}
              className="w-full sm:w-auto min-h-[44px] sm:h-9 rounded-md border border-slate-800 bg-[#141E27] px-2.5 text-xs font-medium text-white sm:max-w-[190px]"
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
          <div className="py-16 text-center text-sm text-[#A7B2BE]">
            Loading match intelligence datasets from Central Engine...
          </div>
        ) : filteredMatches.length === 0 || !activeMatch || !analysis ? (
          <div className="py-14 text-center rounded-xl border border-slate-800 bg-[#101820] p-6 space-y-3">
            <p className="font-bold text-base text-white">No fixtures match your current filters.</p>
            <p className="text-xs text-[#A7B2BE]">
              Reset your search, country, or status filters to inspect active and completed fixtures.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="bg-[#141E27] border-slate-700 text-white"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setLeagueFilter('ALL');
                setCountryFilter('ALL');
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sticky Sidebar: Fixture Directory + Ad Widget */}
            <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
              <aside className="space-y-2 max-h-[460px] overflow-y-auto pr-1" aria-label="Match selector list">
                <div aria-live="polite" className="flex items-center justify-between text-xs text-[#A7B2BE] px-1 pb-1">
                  <span className="font-semibold">Fixtures ({filteredMatches.length})</span>
                  <span className="font-mono">Select to inspect</span>
                </div>
              {filteredMatches.slice(0, 40).map((m) => {
                const isSelected = m.id === activeMatch.id;
                const isMatchLive = m.status === 'live' || m.status === 'halftime';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSearchParams({ id: m.id })}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-[#16C784] bg-[#16C784]/10'
                        : 'border-slate-800 bg-[#101820] hover:bg-[#141E27]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="flex items-center gap-1.5 text-[#A7B2BE] truncate">
                        <CompetitionLogo league={m.league} size="xs" />
                        <span className="truncate">{m.league}</span>
                      </span>
                      <span
                        className={`font-bold shrink-0 tabular-nums ${
                          isMatchLive
                            ? 'text-rose-400'
                            : m.status === 'finished'
                            ? 'text-[#16C784]'
                            : 'text-[#F5B942]'
                        }`}
                      >
                        {isMatchLive
                          ? `LIVE ${m.minute ? `${m.minute}'` : ''}`
                          : m.status === 'finished'
                          ? 'FT'
                          : new Date(m.kickoffAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="flex items-center gap-1.5 truncate min-w-0">
                        <TeamLogo team={m.homeTeam} logoUrl={m.homeLogo || undefined} league={m.league} size="xs" />
                        <span className="truncate text-white">{m.homeTeam}</span>
                      </span>
                      <span className="font-mono text-[#A7B2BE] tabular-nums shrink-0">
                        {m.homeScore != null && m.awayScore != null
                          ? `${m.homeScore}–${m.awayScore}`
                          : 'vs'}
                      </span>
                      <span className="flex items-center gap-1.5 truncate justify-end min-w-0">
                        <span className="truncate text-white">{m.awayTeam}</span>
                        <TeamLogo team={m.awayTeam} logoUrl={m.awayLogo || undefined} league={m.league} size="xs" />
                      </span>
                    </div>
                  </button>
                );
              })}
              </aside>
              <AdBannerSidebar
                eager
                className="hidden lg:block bg-[#101820] border-slate-800 text-white"
              />
            </div>

            {/* Right Main Panel: Complete Match Analytics */}
            <div className="lg:col-span-8 space-y-5">
              {/* Match Header Card */}
              <Card className="border-slate-800 bg-[#101820] text-white">
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#A7B2BE] flex-wrap">
                      <CompetitionLogo league={activeMatch.league} size="sm" />
                      <span className="font-semibold text-white">{activeMatch.league}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(activeMatch.kickoffAt).toLocaleString()}
                      </span>
                      {(dossier?.venue || activeMatch.venue) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#F5B942]" />
                            {dossier?.venue || activeMatch.venue}
                            {dossier?.city ? `, ${dossier.city}` : ''}
                          </span>
                        </>
                      )}
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        activeMatch.status === 'live' || activeMatch.status === 'halftime'
                          ? 'text-rose-400'
                          : activeMatch.status === 'finished'
                          ? 'text-[#16C784]'
                          : 'text-[#F5B942]'
                      }`}
                    >
                      {activeMatch.status === 'live' || activeMatch.status === 'halftime'
                        ? `LIVE ${activeMatch.minute || ''}`
                        : activeMatch.status === 'finished'
                        ? 'COMPLETED · FT'
                        : 'SCHEDULED'}{' '}
                      · {formatDataQualityLabel(activeMatch.dataQuality)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 items-center gap-3 py-2">
                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo
                        team={activeMatch.homeTeam}
                        logoUrl={activeMatch.homeLogo || undefined}
                        league={activeMatch.league}
                        size="md"
                      />
                      <div>
                        <Link
                          to={`/teams/${slugifyEntity(activeMatch.homeTeam)}`}
                          className="font-extrabold text-sm sm:text-base text-white hover:text-[#16C784]"
                        >
                          {activeMatch.homeTeam}
                        </Link>
                        <p className="text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                          {analysis.hStanding
                            ? `Table #${analysis.hStanding.position} · ${analysis.hStanding.points} pts`
                            : 'Standing unavailable'}
                        </p>
                      </div>
                    </div>

                    <div className="text-center space-y-1.5">
                      <div className="inline-block px-4 py-1.5 rounded-xl bg-[#141E27] border border-slate-800 font-mono text-xl sm:text-2xl font-black tabular-nums text-white">
                        {activeMatch.homeScore != null && activeMatch.awayScore != null
                          ? `${activeMatch.homeScore} – ${activeMatch.awayScore}`
                          : 'VS'}
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                        Model λ: {analysis.probs.expectedHomeGoals.toFixed(2)} –{' '}
                        {analysis.probs.expectedAwayGoals.toFixed(2)}
                      </p>
                      {(dossier?.referee || dossier?.attendance) && (
                        <p className="text-[10px] text-[#A7B2BE] font-mono">
                          {[
                            dossier?.referee ? `Ref: ${dossier.referee}` : null,
                            dossier?.attendance ? `Att: ${dossier.attendance.toLocaleString()}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo
                        team={activeMatch.awayTeam}
                        logoUrl={activeMatch.awayLogo || undefined}
                        league={activeMatch.league}
                        size="md"
                      />
                      <div>
                        <Link
                          to={`/teams/${slugifyEntity(activeMatch.awayTeam)}`}
                          className="font-extrabold text-sm sm:text-base text-white hover:text-[#16C784]"
                        >
                          {activeMatch.awayTeam}
                        </Link>
                        <p className="text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                          {analysis.aStanding
                            ? `Table #${analysis.aStanding.position} · ${analysis.aStanding.points} pts`
                            : 'Standing unavailable'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bivariate Poisson Outcome Probabilities */}
                  <div className="pt-3 border-t border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-white">
                        Statistical Outcome Distribution ({analysis.probs.modelVersion})
                      </span>
                      <span className="font-mono tabular-nums text-[#A7B2BE]">
                        Over 2.5: <strong className="text-white">{analysis.probs.over25GoalsPct}%</strong> · BTTS:{' '}
                        <strong className="text-white">{analysis.probs.bttsPct}%</strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                      <div className="p-2.5 rounded-lg bg-[#141E27] border border-slate-800 flex items-center justify-between">
                        <span className="text-[#A7B2BE]">Home (1)</span>
                        <span className="font-black text-[#16C784]">{analysis.probs.homeWinPct}%</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#141E27] border border-slate-800 flex items-center justify-between">
                        <span className="text-[#A7B2BE]">Draw (X)</span>
                        <span className="font-black text-[#F5B942]">{analysis.probs.drawPct}%</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[#141E27] border border-slate-800 flex items-center justify-between">
                        <span className="text-[#A7B2BE]">Away (2)</span>
                        <span className="font-black text-sky-400">{analysis.probs.awayWinPct}%</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A7B2BE]">
                      <span>{analysis.probs.uncertaintyNote}</span>
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to="/h2h"
                          className="inline-flex items-center gap-1 font-semibold text-slate-200 hover:text-[#16C784] whitespace-nowrap"
                        >
                          <span>H2H Matrix</span>
                        </Link>
                        <Link
                          to="/poisson-calculator"
                          className="inline-flex items-center gap-1 font-semibold text-slate-200 hover:text-[#16C784] whitespace-nowrap"
                        >
                          <span>Poisson Lab</span>
                        </Link>
                        <button
                          type="button"
                          onClick={handleShareMatch}
                          className="inline-flex items-center gap-1 font-semibold text-slate-200 hover:text-[#16C784] whitespace-nowrap cursor-pointer"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Share Match</span>
                        </button>
                        <Link
                          to="/live-centre"
                          className="inline-flex items-center gap-1 font-semibold text-[#16C784] hover:underline whitespace-nowrap"
                        >
                          <span>Open Live Centre</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Understanding This Match & Honest Data Limitations */}
              <Card className="border-[#16C784]/35 bg-[#101820] text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-extrabold flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                    <span>Understanding This Match</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {analysis.observations.map((obs, i) => (
                    <p key={i}>{obs}</p>
                  ))}

                  {analysis.limitations.length > 0 && (
                    <div
                      data-testid="match-limitations-panel"
                      className="mt-2 p-3 rounded-lg bg-[#141E27] border border-slate-800 space-y-1 text-xs text-[#A7B2BE]"
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[#F5B942]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Provider Telemetry Disclosures</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {analysis.limitations.map((lim, idx) => (
                          <li key={idx}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-[11px] text-[#A7B2BE] flex items-center gap-1.5 pt-1 border-t border-slate-800">
                    <Info className="h-3.5 w-3.5 text-[#F5B942] shrink-0" aria-hidden="true" />
                    <span>
                      All observations above are calculated strictly from verified competition tables, engine results, and provider boxscores. Missing fields are never fabricated.
                    </span>
                  </p>
                </CardContent>
              </Card>

              {/* Form & Boxscore Telemetry Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-slate-800 bg-[#101820] text-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                      <span>Form &amp; Season Standing Comparison</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {[
                      {
                        team: activeMatch.homeTeam,
                        logo: activeMatch.homeLogo,
                        venueRole: 'Home Side',
                        form5: analysis.homeForm5,
                        standing: analysis.hStanding,
                      },
                      {
                        team: activeMatch.awayTeam,
                        logo: activeMatch.awayLogo,
                        venueRole: 'Away Side',
                        form5: analysis.awayForm5,
                        standing: analysis.aStanding,
                      },
                    ].map((side) => (
                      <div key={side.team} className="rounded-lg bg-[#141E27] border border-slate-800 p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="flex items-center gap-1.5 min-w-0">
                            <TeamLogo
                              team={side.team}
                              logoUrl={side.logo || undefined}
                              league={activeMatch.league}
                              size="xs"
                            />
                            <span className="truncate">
                              {side.team} ({side.venueRole})
                            </span>
                          </span>
                          <FormIndicator form={side.form5} size="xs" emptyLabel="Form Unavailable" />
                        </div>
                        <p className="text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                          {side.standing
                            ? `Rank #${side.standing.position} · ${side.standing.played}P (${side.standing.won}W-${side.standing.drawn}D-${side.standing.lost}L) · GF ${side.standing.gf} / GA ${side.standing.ga} · ${side.standing.pointsPerGame.toFixed(2)} PPG`
                            : 'Season table record unavailable for this competition feed'}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card className="border-slate-800 bg-[#101820] text-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Target className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                      <span>Match Boxscore Telemetry</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-xs font-mono tabular-nums">
                    {[
                      {
                        label: 'Possession %',
                        home:
                          analysis.hasBoxscore && analysis.stats?.homePossession != null
                            ? `${analysis.stats.homePossession}%`
                            : 'Unavailable',
                        away:
                          analysis.hasBoxscore && analysis.stats?.awayPossession != null
                            ? `${analysis.stats.awayPossession}%`
                            : 'Unavailable',
                      },
                      {
                        label: 'Shots (On Target)',
                        home:
                          analysis.hasBoxscore && analysis.stats?.homeShots != null
                            ? `${analysis.stats.homeShots} (${analysis.stats.homeOnTarget ?? '—'})`
                            : 'Unavailable',
                        away:
                          analysis.hasBoxscore && analysis.stats?.awayShots != null
                            ? `${analysis.stats.awayShots} (${analysis.stats.awayOnTarget ?? '—'})`
                            : 'Unavailable',
                      },
                      {
                        label: 'Corner Kicks',
                        home:
                          analysis.hasBoxscore && analysis.stats?.homeCorners != null
                            ? String(analysis.stats.homeCorners)
                            : 'Unavailable',
                        away:
                          analysis.hasBoxscore && analysis.stats?.awayCorners != null
                            ? String(analysis.stats.awayCorners)
                            : 'Unavailable',
                      },
                      {
                        label: 'Fouls Committed',
                        home:
                          analysis.hasBoxscore && analysis.stats?.homeFouls != null
                            ? String(analysis.stats.homeFouls)
                            : 'Unavailable',
                        away:
                          analysis.hasBoxscore && analysis.stats?.awayFouls != null
                            ? String(analysis.stats.awayFouls)
                            : 'Unavailable',
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between py-1.5 border-b border-slate-800 last:border-0"
                      >
                        <span className="text-white font-semibold">{row.home}</span>
                        <span className="font-sans text-[11px] text-[#A7B2BE]">{row.label}</span>
                        <span className="text-white font-semibold">{row.away}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Statistical Comparison Chart */}
              <Card className="border-slate-800 bg-[#101820] text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                    <span>Per-Match Scoring, Concession &amp; Model Rate Comparison</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    role="region"
                    aria-label={`Per-match statistical rate comparison between ${activeMatch.homeTeam} and ${activeMatch.awayTeam}`}
                    className="space-y-2.5"
                  >
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analysis.chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                          <YAxis tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#141E27',
                              borderColor: '#334155',
                              color: '#FFFFFF',
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px', color: '#FFFFFF' }} />
                          <Bar dataKey={activeMatch.homeTeam} fill="#16C784" radius={[4, 4, 0, 0]} />
                          <Bar dataKey={activeMatch.awayTeam} fill="#F5B942" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[11px] font-mono text-[#A7B2BE] leading-relaxed">
                      Model expected goals: {activeMatch.homeTeam} {analysis.probs.expectedHomeGoals.toFixed(2)} vs{' '}
                      {activeMatch.awayTeam} {analysis.probs.expectedAwayGoals.toFixed(2)}
                      {analysis.homeGfPerMatch != null && analysis.awayGfPerMatch != null
                        ? ` · Season goals/match: ${analysis.homeGfPerMatch.toFixed(2)} vs ${analysis.awayGfPerMatch.toFixed(2)}`
                        : ''}
                    </p>
                  </div>
                </CardContent>
                <AdBannerCardFooter className="bg-[#141E27]/70 border-slate-800 text-white" />
              </Card>

              {/* Starting XI Lineups & Formations */}
              <Card className="border-slate-800 bg-[#101820] text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                      <span>Starting XI Lineups &amp; Substitutes</span>
                    </span>
                    {dossierLoading && (
                      <span className="text-[11px] font-mono text-[#A7B2BE]">Syncing dossiers...</span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {dossier?.homeRoster || dossier?.awayRoster ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { side: 'Home', club: activeMatch.homeTeam, roster: dossier.homeRoster, accent: 'text-[#16C784]' },
                        { side: 'Away', club: activeMatch.awayTeam, roster: dossier.awayRoster, accent: 'text-[#F5B942]' },
                      ].map((teamBlock) => (
                        <div key={teamBlock.side} className="rounded-xl border border-slate-800 bg-[#141E27] p-3 space-y-2.5">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <span className={`font-bold text-xs ${teamBlock.accent}`}>{teamBlock.club}</span>
                            <span className="font-mono text-[11px] text-[#A7B2BE]">
                              {teamBlock.roster?.formation || 'Formation Pending'}
                            </span>
                          </div>
                          {teamBlock.roster?.starters?.length ? (
                            <div className="space-y-1.5">
                              {teamBlock.roster.starters.map((p) => (
                                <div key={p.id} className="flex items-center justify-between text-xs py-0.5">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <PlayerAvatar
                                      name={p.name}
                                      team={teamBlock.club}
                                      photoUrl={p.photoUrl || undefined}
                                      jerseyNumber={Number(p.jersey) || undefined}
                                      size="xs"
                                      showClubBadge={false}
                                    />
                                    <span className="font-mono text-[11px] text-[#A7B2BE] w-6 shrink-0">
                                      #{p.jersey || '—'}
                                    </span>
                                    <span className="font-medium text-white truncate">{p.name}</span>
                                  </div>
                                  <span className="font-mono text-[10px] text-[#A7B2BE] shrink-0">
                                    {p.position}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#A7B2BE]">Starters unavailable.</p>
                          )}

                          {teamBlock.roster?.substitutes && teamBlock.roster.substitutes.length > 0 && (
                            <div className="pt-2 border-t border-slate-800">
                              <p className="text-[10px] font-mono uppercase text-[#A7B2BE] mb-1">
                                Substitutes ({teamBlock.roster.substitutes.length})
                              </p>
                              <div className="flex flex-wrap gap-1.5 text-[11px]">
                                {teamBlock.roster.substitutes.slice(0, 8).map((sub) => (
                                  <span
                                    key={sub.id}
                                    className="px-2 py-0.5 rounded bg-[#080D12] border border-slate-800 text-slate-200 font-mono text-[10px]"
                                  >
                                    #{sub.jersey || '—'} {sub.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#A7B2BE] py-3">
                      Official starting XI rosters have not been published by the match feed for this fixture yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Head-to-Head History & Play-by-Play Timeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-slate-800 bg-[#101820] text-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold">Head-to-Head Historical Records</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-2">
                    {dossier?.headToHead && dossier.headToHead.length > 0 ? (
                      dossier.headToHead.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0 font-mono tabular-nums"
                        >
                          <div className="min-w-0 pr-2 font-sans">
                            <p className="font-semibold text-white truncate">
                              {h.homeTeam} vs {h.awayTeam}
                            </p>
                            <p className="text-[10px] text-[#A7B2BE]">
                              {h.date} · {h.competition}
                            </p>
                          </div>
                          <span className="font-bold text-[#16C784] shrink-0">
                            {h.homeScore}–{h.awayScore}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[#A7B2BE] py-3">
                        No recent head-to-head meetings returned by the active match history feed.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-slate-800 bg-[#101820] text-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                      <span>Official Commentary &amp; Event Timeline</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs space-y-2 max-h-72 overflow-y-auto">
                    {analysis.timelineItems.length > 0 ? (
                      analysis.timelineItems.map((ev, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 py-1.5 border-b border-slate-800 last:border-0"
                        >
                          <span className="font-mono font-bold text-[#16C784] shrink-0 w-11">
                            {ev.minute}
                          </span>
                          <span className="flex-1 text-slate-200 leading-snug">{ev.text}</span>
                          <span className="text-[10px] font-mono uppercase text-[#A7B2BE] shrink-0">
                            {ev.type}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[#A7B2BE] py-3">
                        {activeMatch.status === 'upcoming'
                          ? 'Match timeline and play-by-play commentary appear once kickoff occurs.'
                          : 'Verified event timeline unavailable for this fixture.'}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Verified News Context */}
              {dossier?.newsContext && dossier.newsContext.length > 0 && (
                <Card className="border-slate-800 bg-[#101820] text-white">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Newspaper className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                      <span>Competition &amp; Matchday Context</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {dossier.newsContext.slice(0, 4).map((news) => (
                      <div key={news.id} className="p-3 rounded-xl border border-slate-800 bg-[#141E27] space-y-1">
                        <p className="font-bold text-white leading-snug">{news.headline}</p>
                        {news.description && (
                          <p className="text-[#A7B2BE] line-clamp-2 leading-relaxed">{news.description}</p>
                        )}
                        <p className="text-[10px] font-mono text-[#A7B2BE] pt-1">
                          {news.category} · {news.published}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        <MetricDefinitionsGlossary compact />
      </main>

      <Footer />
    </div>
  );
}
