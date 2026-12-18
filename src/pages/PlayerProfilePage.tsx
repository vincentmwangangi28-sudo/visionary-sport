import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PlayerProfileHeader } from '@/components/PlayerProfileHeader';
import { ELITE_PLAYER_DATABASE, PlayerProfile } from '@/pages/PlayerSearch';
import { PlayerPropComparator } from '@/components/PlayerPropComparator';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { toast } from 'sonner';
import {
  useEngineFixtures,
  useEnginePlayerProfile,
} from '@/hooks/useFootballEngine';
import { slugifyEntity } from '@/lib/footballEngineTypes';
import {
  Activity,
  Sliders,
  ChevronLeft,
  ArrowUpRight,
  Radio,
  AlertCircle,
  Share2,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export function formatPlayerSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface ResolvedPlayerProfile {
  profile: PlayerProfile | null;
  displayName: string;
  team: string;
  league: string;
  isIndexedTelemetry: boolean;
}

function findPlayerBySlug(
  slug?: string,
  customTeam?: string | null,
  customLeague?: string | null
): ResolvedPlayerProfile {
  if (!slug) {
    const first = ELITE_PLAYER_DATABASE[0];
    return {
      profile: first,
      displayName: first.name,
      team: first.team,
      league: first.league,
      isIndexedTelemetry: true,
    };
  }

  const normalized = slug.toLowerCase().trim();
  const exact = ELITE_PLAYER_DATABASE.find(
    (p) => formatPlayerSlug(p.name) === normalized || String(p.id) === normalized
  );
  if (exact) {
    return {
      profile: customTeam
        ? { ...exact, team: customTeam, league: customLeague || exact.league }
        : exact,
      displayName: exact.name,
      team: customTeam || exact.team,
      league: customLeague || exact.league,
      isIndexedTelemetry: true,
    };
  }

  const partial = ELITE_PLAYER_DATABASE.find(
    (p) =>
      formatPlayerSlug(p.name).includes(normalized) ||
      normalized.includes(formatPlayerSlug(p.name))
  );
  if (partial) {
    return {
      profile: customTeam
        ? { ...partial, team: customTeam, league: customLeague || partial.league }
        : partial,
      displayName: partial.name,
      team: customTeam || partial.team,
      league: customLeague || partial.league,
      isIndexedTelemetry: true,
    };
  }

  const displayName = slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    profile: null,
    displayName: displayName || 'Player Profile',
    team: customTeam || 'Club Unavailable',
    league: customLeague || 'Competition Unavailable',
    isIndexedTelemetry: false,
  };
}

function poissonProbAtLeast(lambda: number, k: number): number {
  if (lambda <= 0) return 0;
  let sum = 0;
  for (let i = 0; i < k; i++) {
    let fact = 1;
    for (let j = 2; j <= i; j++) fact *= j;
    sum += (Math.pow(lambda, i) * Math.exp(-lambda)) / fact;
  }
  return Math.max(0.01, Math.min(0.98, 1 - sum));
}

export default function PlayerProfilePage() {
  const { playerSlug } = useParams<{ playerSlug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const customTeam = searchParams.get('team');
  const customLeague = searchParams.get('league');
  const goalsTodayParam = Number(searchParams.get('goalsToday') || '0');
  const minutesParam = searchParams.get('minutes') || '';

  const { data: enginePlayerRes } = useEnginePlayerProfile(playerSlug);
  const { data: engineFixturesRes } = useEngineFixtures({ status: 'all' });

  const enginePlayer = enginePlayerRes?.data || null;

  const livePlayerEvents = useMemo(() => {
    const foundEvents: Array<{
      minute: string;
      type: string;
      matchLabel: string;
      team: string;
      league: string;
      date: string;
    }> = [];

    if (enginePlayer?.recentMatchEvents?.length) {
      for (const ev of enginePlayer.recentMatchEvents) {
        foundEvents.push({
          minute: ev.minute,
          type: ev.eventType,
          matchLabel: ev.matchLabel,
          team: enginePlayer.team,
          league: ev.competition,
          date: ev.date,
        });
      }
    }

    const targetSlug = slugifyEntity(playerSlug || enginePlayer?.name || '');
    if (targetSlug && foundEvents.length === 0) {
      for (const m of engineFixturesRes?.data || []) {
        for (const ev of m.events) {
          if (!ev.player) continue;
          const evSlug = slugifyEntity(ev.player);
          if (evSlug === targetSlug || evSlug.includes(targetSlug) || targetSlug.includes(evSlug)) {
            foundEvents.push({
              minute: ev.minute,
              type: ev.type,
              matchLabel: `${m.homeTeam} ${m.homeScore ?? 0}-${m.awayScore ?? 0} ${m.awayTeam}`,
              team: ev.team === 'home' ? m.homeTeam : m.awayTeam,
              league: m.league,
              date: m.kickoffAt.slice(0, 10),
            });
          }
        }
      }
    }

    return foundEvents;
  }, [enginePlayer, engineFixturesRes, playerSlug]);

  const effectiveTeam = customTeam || enginePlayer?.team || livePlayerEvents[0]?.team || null;
  const effectiveLeague = customLeague || enginePlayer?.league || livePlayerEvents[0]?.league || null;
  const effectiveGoalsToday =
    goalsTodayParam ||
    livePlayerEvents.filter((e) => e.type === 'goal' || e.type === 'penalty').length;

  const resolved = useMemo(
    () => findPlayerBySlug(playerSlug, effectiveTeam, effectiveLeague),
    [playerSlug, effectiveTeam, effectiveLeague]
  );

  const player = resolved.profile;
  const displayName = enginePlayer?.name && !player ? enginePlayer.name : resolved.displayName;
  const displayTeam = resolved.team;
  const displayLeague = resolved.league;
  const displayPhoto = enginePlayer?.photoUrl || player?.photo || null;
  const displayPosition = player?.position || enginePlayer?.position || 'Matchday Record';
  const displayNationality = player?.nationality || enginePlayer?.nationality || null;
  const displayAge = player?.age ?? enginePlayer?.age ?? null;
  const displayJersey =
    player?.jerseyNumber ??
    (typeof enginePlayer?.jerseyNumber === 'number' ? enginePlayer.jerseyNumber : undefined);
  const displayRating = player?.rating ?? enginePlayer?.stats.rating ?? null;

  const [expectedMinutes, setExpectedMinutes] = useState<number>(85);
  const [opponentDefenseFactor, setOpponentDefenseFactor] = useState<number>(1.0);
  const [onPenalties, setOnPenalties] = useState<boolean>(false);

  useEffect(() => {
    if (player) {
      setOnPenalties(player.xgPer90 >= 0.55 || player.goals >= 15);
    }
  }, [player]);

  const tacticalSim = useMemo(() => {
    if (!player) return null;
    const minutesRatio = expectedMinutes / 90;
    const penBoost = onPenalties ? 0.14 : 0;
    const adjXg = Math.max(0.05, (player.xgPer90 * minutesRatio + penBoost) * opponentDefenseFactor);
    const adjXa = Math.max(0.03, player.xaPer90 * minutesRatio * opponentDefenseFactor);

    return {
      adjXg: adjXg.toFixed(2),
      adjXa: adjXa.toFixed(2),
      distributions: [
        {
          id: 'goal',
          label: 'Probability of Scoring 1+ Goal',
          sublabel: `Derived from adjusted ${adjXg.toFixed(2)} xG in ${expectedMinutes}'`,
          probability: Math.round(poissonProbAtLeast(adjXg, 1) * 100),
        },
        {
          id: 'gi',
          label: 'Probability of Goal or Assist Involvement',
          sublabel: `Combined ${(adjXg + adjXa).toFixed(2)} expected goal involvement`,
          probability: Math.round(poissonProbAtLeast(adjXg + adjXa * 0.9, 1) * 100),
        },
        {
          id: 'assist',
          label: 'Probability of 1+ Assist',
          sublabel: `Derived from adjusted ${adjXa.toFixed(2)} xA & chance creation`,
          probability: Math.round(poissonProbAtLeast(adjXa, 1) * 100),
        },
        {
          id: 'brace',
          label: 'Probability of 2+ Goals',
          sublabel: 'Poisson upper-tail scenario',
          probability: Math.round(poissonProbAtLeast(adjXg, 2) * 100),
        },
      ],
    };
  }, [player, expectedMinutes, opponentDefenseFactor, onPenalties]);

  const formChartData = useMemo(() => {
    if (!player) return [];
    return player.last5Ratings.map((val, i) => ({
      match: `M-${player.last5Ratings.length - i}`,
      rating: val,
    }));
  }, [player]);

  const slug = formatPlayerSlug(displayName);
  const pageTitle = `${displayName} Intelligence Profile & Stats | PredictPro`;
  const pageDesc = player
    ? `${player.name} (${player.team}) season intelligence profile: ${player.rating.toFixed(1)} index, ${player.xgPer90} xG/90, ${player.xaPer90} xA/90, tactical percentiles, and Poisson statistical simulation.`
    : `${displayName} (${displayTeam}) football player record, verified matchday events, and telemetry availability on PredictPro Intelligence.`;

  const mergedAppearances = enginePlayer?.stats.appearances ?? null;
  const mergedMinutes = enginePlayer?.stats.minutes ?? null;
  const mergedGoals = player?.goals ?? enginePlayer?.stats.goals ?? null;
  const mergedAssists = player?.assists ?? enginePlayer?.stats.assists ?? null;
  const mergedYellows = enginePlayer?.stats.yellowCards ?? null;

  const handleSharePlayer = async () => {
    const sharePath = playerSlug ? `/players/${slug}` : '/players';
    const shareUrl = buildCanonicalShareUrl(sharePath);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: pageTitle,
          text: `Explore ${displayName} (${displayTeam}) xG/90, xA/90, and tactical stats on PredictPro.`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success(`${displayName} profile link copied!`);
    } catch {
      toast.info(shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title={pageTitle}
        description={pageDesc}
        canonical={playerSlug ? `/players/${slug}` : '/players'}
        keywords={`${displayName} player analytics, ${displayName} stats, ${displayTeam} player profile`}
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Players', item: '/player-centre' },
          { name: displayName, item: playerSlug ? `/players/${slug}` : '/players' },
        ]}
        structuredData={{
          '@type': 'Person',
          name: displayName,
          jobTitle: displayPosition,
          affiliation: { '@type': 'SportsTeam', name: displayTeam },
          url: `https://www.predictpro.guru${playerSlug ? `/players/${slug}` : '/players'}`,
        }}
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-6 max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Players', href: '/players' },
              { label: `${displayName} Intelligence Profile` },
            ]}
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSharePlayer}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#141E27] text-white hover:border-[#16C784] transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share Profile</span>
            </button>
            <Link
              to="/players"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A7B2BE] hover:text-[#16C784] transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              All Player Intelligence &amp; Comparison
            </Link>
          </div>
        </div>

        {/* Quick Indexed Player Switcher */}
        <div className="p-2.5 rounded-2xl border border-white/10 bg-[#141E27] overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            <span className="text-[11px] font-bold text-[#A7B2BE] px-2">
              Indexed Players:
            </span>
            {ELITE_PLAYER_DATABASE.slice(0, 20).map((p) => {
              const pSlug = formatPlayerSlug(p.name);
              const isSelected = player?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/players/${pSlug}`)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#16C784] text-[#080D12]'
                      : 'bg-[#101820] hover:border-[#16C784]/50 text-white border border-white/10'
                  }`}
                >
                  <PlayerAvatar
                    playerId={p.id}
                    name={p.name}
                    team={p.team}
                    photoUrl={p.photo}
                    size="xs"
                    showClubBadge={false}
                  />
                  <span>{p.name}</span>
                  <span className="font-mono text-[10px] opacity-80">{p.rating.toFixed(1)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Broadcast Player Profile Header */}
        <PlayerProfileHeader
          playerId={player?.id}
          name={displayName}
          team={displayTeam}
          league={displayLeague}
          photoUrl={displayPhoto}
          position={displayPosition}
          roleTag={
            player
              ? player.roleTag
              : enginePlayer
              ? enginePlayer.source === 'api_football'
                ? 'Verified API-Football Record'
                : 'Verified Matchday Event Record'
              : 'Limited Feed Telemetry'
          }
          nationality={displayNationality}
          age={displayAge}
          jerseyNumber={displayJersey}
          rating={displayRating}
          showRatingBadge={typeof displayRating === 'number'}
          statsSlot={
            player ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:border-l md:border-white/10 md:pl-6">
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">Season Index</p>
                  <p className="text-xl font-black font-mono text-[#16C784] mt-0.5">
                    {player.rating.toFixed(1)}
                  </p>
                  <p className="text-[10px] text-[#A7B2BE]">0.0–10.0 Scale</p>
                </div>
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">Goals / Assists</p>
                  <p className="text-xl font-black font-mono text-white mt-0.5">
                    {player.goals}G / {player.assists}A
                  </p>
                  <p className="text-[10px] text-[#A7B2BE]">{player.shotConversionPct}% Shot Conv</p>
                </div>
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">xG / 90 Mins</p>
                  <p className="text-xl font-black font-mono text-[#F5B942] mt-0.5">
                    {player.xgPer90.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-[#A7B2BE]">+{player.xaPer90.toFixed(2)} xA/90</p>
                </div>
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">Last 5 Form</p>
                  <div className="flex items-center justify-center gap-1 mt-1.5">
                    {player.last5Ratings.map((r, i) => (
                      <span
                        key={i}
                        className={`px-1 py-0.5 rounded text-[10px] font-mono font-bold ${
                          r >= 8.5
                            ? 'bg-[#16C784]/20 text-[#16C784] border border-[#16C784]/35'
                            : 'bg-white/10 text-white'
                        }`}
                      >
                        {r.toFixed(1)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : enginePlayer ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:border-l md:border-white/10 md:pl-6">
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">Apps</p>
                  <p className="text-xl font-black font-mono text-white mt-0.5">
                    {mergedAppearances !== null ? mergedAppearances : 'N/A'}
                  </p>
                  <p className="text-[10px] text-[#A7B2BE]">
                    {mergedMinutes !== null ? `${mergedMinutes} mins` : 'Minutes N/A'}
                  </p>
                </div>
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">Goals</p>
                  <p className="text-xl font-black font-mono text-[#16C784] mt-0.5">
                    {mergedGoals !== null ? mergedGoals : 'N/A'}
                  </p>
                  <p className="text-[10px] text-[#A7B2BE]">Verified Feed</p>
                </div>
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">Assists</p>
                  <p className="text-xl font-black font-mono text-[#F5B942] mt-0.5">
                    {mergedAssists !== null ? mergedAssists : 'N/A'}
                  </p>
                  <p className="text-[10px] text-[#A7B2BE]">
                    {mergedYellows !== null ? `${mergedYellows} YC` : 'Provider Feed'}
                  </p>
                </div>
                <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-[#A7B2BE]">xG / 90</p>
                  <p className="text-xs font-semibold text-[#A7B2BE] mt-2">Unavailable</p>
                </div>
              </div>
            ) : (
              <div className="bg-[#141E27]/90 border border-white/10 rounded-xl p-4 text-xs text-[#A7B2BE] max-w-xs">
                <p className="font-bold text-[#F5B942] mb-1">Season Telemetry Unavailable</p>
                <p>
                  Detailed season xG, xA, appearances, minutes played, and percentile breakdowns are not indexed for this player slug yet.
                </p>
              </div>
            )
          }
        />

        {/* Verified Matchday Events Banner */}
        {(effectiveGoalsToday > 0 || livePlayerEvents.length > 0) && (
          <div className="p-3.5 rounded-xl border border-[#16C784]/35 bg-[#101820] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-[#16C784] animate-pulse" />
              <span className="font-bold text-white">
                Verified Matchday Event Telemetry: {displayName} ({displayTeam})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono">
              {livePlayerEvents.length > 0 ? (
                livePlayerEvents.map((ev, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-[#141E27] border border-white/10 text-[#16C784] font-bold text-[11px]"
                  >
                    {ev.minute} · {ev.type.toUpperCase()} · {ev.matchLabel}
                  </span>
                ))
              ) : (
                <span className="px-2 py-0.5 rounded bg-[#141E27] border border-white/10 text-[#16C784] font-bold text-[11px]">
                  {effectiveGoalsToday} Goal{effectiveGoalsToday > 1 ? 's' : ''} Recorded ({minutesParam || 'Matchday'})
                </span>
              )}
            </div>
          </div>
        )}

        {player && tacticalSim ? (
          <>
            {/* Complete Player Intelligence Telemetry Coverage Matrix */}
            <Card className="border-white/10 bg-[#141E27] text-white">
              <CardContent className="p-5 space-y-4">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#16C784]" />
                  <span>Full Statistical Telemetry Coverage &amp; Feed Transparency</span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[#A7B2BE] block">Goals / Assists</span>
                    <strong className="font-mono text-sm text-white">
                      {player.goals}G / {player.assists}A
                    </strong>
                  </div>
                  <div className="p-3 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[#A7B2BE] block">xG / 90 &amp; xA / 90</span>
                    <strong className="font-mono text-sm text-[#16C784]">
                      {player.xgPer90.toFixed(2)} / {player.xaPer90.toFixed(2)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[#A7B2BE] block">Progressive Carries / 90</span>
                    <strong className="font-mono text-sm text-white">
                      {player.progressiveCarriesPer90}
                    </strong>
                  </div>
                  <div className="p-3 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[#A7B2BE] block">Appearances / Minutes</span>
                    <span className="text-[#A7B2BE] font-mono font-semibold">
                      {mergedAppearances !== null
                        ? `${mergedAppearances} Apps${mergedMinutes !== null ? ` · ${mergedMinutes}'` : ''}`
                        : 'Unavailable in feed'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[#A7B2BE] block">Pass Acc% / Key Passes</span>
                    <span className="text-[#A7B2BE] font-medium">Unavailable in feed</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* LEFT 7 COLS: Educational Poisson Involvement Model */}
              <div className="lg:col-span-7 space-y-4">
                <Card className="border-white/10 bg-[#141E27] text-white">
                  <CardContent className="p-5 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-[#16C784] font-semibold">
                          <Sliders className="h-3.5 w-3.5" />
                          <span>Interactive Poisson Statistical Model</span>
                        </div>
                        <h2 className="text-lg font-bold text-white">
                          {player.name} Expected Goal &amp; Involvement Sensitivity
                        </h2>
                      </div>
                      <span className="text-xs font-mono text-[#A7B2BE]">
                        Proj xG: <strong className="text-[#16C784]">{tacticalSim.adjXg}</strong> · Proj xA:{' '}
                        <strong className="text-[#F5B942]">{tacticalSim.adjXa}</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#101820] border border-white/10">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="sim-minutes" className="font-semibold text-white">
                            Expected Minutes
                          </label>
                          <span className="font-mono font-bold text-[#16C784]">{expectedMinutes} mins</span>
                        </div>
                        <input
                          id="sim-minutes"
                          type="range"
                          min={30}
                          max={90}
                          step={5}
                          value={expectedMinutes}
                          onChange={(e) => setExpectedMinutes(Number(e.target.value))}
                          className="w-full accent-[#16C784] cursor-pointer"
                        />
                        <p className="text-[10px] text-[#A7B2BE]">
                          Adjust for rotation or substitution timing
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="sim-def" className="font-semibold text-white">
                            Opponent xGA Factor
                          </label>
                          <span className="font-mono font-bold text-[#F5B942]">
                            {opponentDefenseFactor.toFixed(2)}×
                          </span>
                        </div>
                        <input
                          id="sim-def"
                          type="range"
                          min={0.7}
                          max={1.4}
                          step={0.05}
                          value={opponentDefenseFactor}
                          onChange={(e) => setOpponentDefenseFactor(Number(e.target.value))}
                          className="w-full accent-[#F5B942] cursor-pointer"
                        />
                        <p className="text-[10px] text-[#A7B2BE]">
                          &lt;1.0 Low-block Defense · &gt;1.0 Open Defensive Line
                        </p>
                      </div>

                      <div className="flex flex-col justify-between">
                        <span className="text-xs font-semibold text-white">Set-Piece / Penalty Role</span>
                        <button
                          type="button"
                          onClick={() => setOnPenalties(!onPenalties)}
                          aria-pressed={onPenalties}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            onPenalties
                              ? 'bg-[#16C784]/15 border-[#16C784]/40 text-[#16C784]'
                              : 'bg-[#141E27] border-white/15 text-[#A7B2BE]'
                          }`}
                        >
                          {onPenalties ? 'Primary Penalty Taker (+0.14 xG)' : 'Open-Play Contribution Only'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {tacticalSim.distributions.map((m) => (
                        <div
                          key={m.id}
                          className="p-3.5 rounded-xl border border-white/10 bg-[#101820] flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{m.label}</span>
                              <span className="text-xs font-mono font-black text-[#16C784]">
                                {m.probability}%
                              </span>
                            </div>
                            <p className="text-[11px] text-[#A7B2BE]">{m.sublabel}</p>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#141E27] overflow-hidden">
                            <div
                              style={{ width: `${m.probability}%` }}
                              className="h-full bg-[#16C784] rounded-full transition-all"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* RIGHT 5 COLS: Recent Match Rating Trend & 5-Axis Percentiles */}
              <div className="lg:col-span-5 space-y-4">
                <Card className="border-white/10 bg-[#141E27] text-white">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <TrendingUp className="h-4 w-4 text-[#16C784]" />
                        Last 5 Match Rating Trend
                      </h3>
                      <span className="text-[11px] font-mono text-[#A7B2BE]">0.0–10.0 Index</span>
                    </div>
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={formChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                          <XAxis dataKey="match" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                          <YAxis domain={[5, 10]} tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#101820',
                              borderColor: 'rgba(255,255,255,0.15)',
                              color: '#FFFFFF',
                              fontSize: '11px',
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="rating"
                            stroke="#16C784"
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: '#16C784' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[11px] text-[#A7B2BE]">
                      Spatial event coordinates (x/y shot maps) are omitted where granular optical tracking coordinates are not supplied in the feed.
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-white/10 bg-[#141E27] text-white">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <Activity className="h-4 w-4 text-[#16C784]" />
                        5-Axis Scouting Percentiles
                      </h3>
                      <span className="text-xs font-mono text-[#A7B2BE]">0–99 Scale</span>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      {[
                        { label: 'Non-Penalty Finishing & xG', val: player.radar.finishingXg },
                        { label: 'Chance Creation & Expected Assists (xA)', val: player.radar.creativityXa },
                        { label: 'Progressive Carries & Box Entries', val: player.radar.progression },
                        { label: 'High Pressing & Defensive Contributions', val: player.radar.pressingDefense },
                        { label: 'Aerial & Physical Duels Won', val: player.radar.duelsAerial },
                      ].map((item) => (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#A7B2BE] font-medium">{item.label}</span>
                            <span className="font-mono font-bold text-white">{item.val}th pct</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#101820] overflow-hidden">
                            <div
                              style={{ width: `${item.val}%` }}
                              className={`h-full rounded-full ${
                                item.val >= 90
                                  ? 'bg-[#16C784]'
                                  : item.val >= 75
                                  ? 'bg-sky-400'
                                  : 'bg-[#F5B942]'
                              }`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                      <Link
                        to="/players"
                        className="text-xs font-semibold text-[#16C784] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Compare in Player Intelligence</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        to="/model-transparency"
                        className="text-xs font-semibold text-[#A7B2BE] hover:text-white inline-flex items-center gap-1"
                      >
                        <span>Model Methodology</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        ) : (
          <Card className="border-[#F5B942]/30 bg-[#141E27] text-white">
            <CardContent className="p-6 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-[#F5B942] shrink-0 mt-0.5" />
              <div className="space-y-2 text-sm">
                <h2 className="font-bold text-white">
                  Extended Season Telemetry Unavailable for {displayName}
                </h2>
                <p className="text-xs text-[#A7B2BE] leading-relaxed">
                  Only verified matchday event counts or API-Football metrics from live feeds are displayed above. PredictPro Intelligence does not generate synthetic xG/90, passing accuracy, or percentiles for players outside its verified seasonal dataset.
                </p>
                <Link
                  to="/players"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#16C784] hover:underline"
                >
                  Browse {ELITE_PLAYER_DATABASE.length} Verified Player Profiles →
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        <AdBannerCardFooter className="rounded-xl border border-white/10 bg-[#101820] text-white" />

        <PlayerPropComparator
          initialPlayerIdA={player?.id || 1100}
          initialPlayerIdB={player?.id === 1100 ? 278 : 1100}
          title={`Compare ${displayName} Against Indexed Players`}
        />
      </main>

      <Footer />
    </div>
  );
}
