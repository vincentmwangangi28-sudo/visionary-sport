import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PlayerPropComparator } from '@/components/PlayerPropComparator';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { getCountryFlagEmoji } from '@/services/imageAssets';
import {
  ELITE_PLAYER_DATABASE,
  type PlayerProfile,
  type PlayerRadarMetrics,
} from '@/data/elitePlayers';
export { ELITE_PLAYER_DATABASE, type PlayerProfile, type PlayerRadarMetrics };
import {
  useEngineCompetitions,
  useEngineFixtures,
  useEnginePlayers,
} from '@/hooks/useFootballEngine';
import {
  slugifyEntity,
  type CanonicalPlayerProfile,
} from '@/lib/footballEngineTypes';
import {
  Search,
  User,
  Star,
  ArrowLeftRight,
  X,
  Activity,
  Info,
  TrendingUp,
} from 'lucide-react';

const POPULAR = [
  'Erling Haaland',
  'Kylian Mbappé',
  'Mohamed Salah',
  'Bukayo Saka',
  'Harry Kane',
  'Jude Bellingham',
  'Lamine Yamal',
  'Rodri',
  'Victor Osimhen',
  'Austin Odhiambo',
];

interface DisplayPlayer {
  id: number;
  engineId?: string;
  slug: string;
  name: string;
  nationality: string;
  position: PlayerProfile['position'] | string;
  roleTag: string;
  age: number | null;
  team: string;
  league: string;
  photo?: string | null;
  jerseyNumber?: number;
  rating: number | null;
  goals: number | null;
  assists: number | null;
  appearances: number | null;
  minutes: number | null;
  yellowCards: number | null;
  xgPer90: number | null;
  xaPer90: number | null;
  shotConversionPct: number | null;
  progressiveCarriesPer90: number | null;
  last5Ratings: number[];
  radar: PlayerRadarMetrics | null;
  isCafStar?: boolean;
  isWomensStar?: boolean;
  telemetryVerified: boolean;
  sourceLabel: 'Indexed Scouting' | 'API-Football Live' | 'Matchday Events';
  limitations?: string[];
}

function toDisplayPlayer(p: PlayerProfile): DisplayPlayer {
  return {
    id: p.id,
    slug: slugifyEntity(p.name),
    name: p.name,
    nationality: p.nationality,
    position: p.position,
    roleTag: p.roleTag,
    age: p.age,
    team: p.team,
    league: p.league,
    photo: p.photo,
    jerseyNumber: p.jerseyNumber,
    rating: p.rating,
    goals: p.goals,
    assists: p.assists,
    appearances: null,
    minutes: null,
    yellowCards: null,
    xgPer90: p.xgPer90,
    xaPer90: p.xaPer90,
    shotConversionPct: p.shotConversionPct,
    progressiveCarriesPer90: p.progressiveCarriesPer90,
    last5Ratings: p.last5Ratings,
    radar: p.radar,
    isCafStar: p.isCafStar,
    isWomensStar: p.isWomensStar,
    telemetryVerified: true,
    sourceLabel: 'Indexed Scouting',
  };
}

function mapEnginePlayer(ep: CanonicalPlayerProfile, idxFallback: number): DisplayPlayer {
  const existing = ELITE_PLAYER_DATABASE.find(
    (p) => slugifyEntity(p.name) === slugifyEntity(ep.name)
  );
  if (existing) {
    const base = toDisplayPlayer(existing);
    return {
      ...base,
      photo: ep.photoUrl || base.photo,
      appearances: ep.stats.appearances ?? base.appearances,
      minutes: ep.stats.minutes ?? base.minutes,
      yellowCards: ep.stats.yellowCards ?? base.yellowCards,
      sourceLabel: ep.source === 'api_football' ? 'API-Football Live' : base.sourceLabel,
    };
  }

  const numericId = Number(ep.id);
  return {
    id: Number.isFinite(numericId) && numericId > 0 ? numericId : 900_000 + idxFallback,
    engineId: ep.id,
    slug: ep.slug || slugifyEntity(ep.name),
    name: ep.name,
    nationality: ep.nationality || 'Unavailable',
    position: ep.position || 'Unavailable',
    roleTag:
      ep.source === 'api_football'
        ? 'Verified API-Football Player'
        : 'Verified Matchday Event Player',
    age: ep.age,
    team: ep.team,
    league: ep.league,
    photo: ep.photoUrl,
    jerseyNumber: typeof ep.jerseyNumber === 'number' ? ep.jerseyNumber : undefined,
    rating: ep.stats.rating,
    goals: ep.stats.goals,
    assists: ep.stats.assists,
    appearances: ep.stats.appearances,
    minutes: ep.stats.minutes,
    yellowCards: ep.stats.yellowCards,
    xgPer90: null,
    xaPer90: null,
    shotConversionPct: null,
    progressiveCarriesPer90: null,
    last5Ratings: [],
    radar: null,
    isCafStar: /kenya|caf|africa|fkf|kpl|nigeria|egypt|morocco/i.test(ep.league),
    telemetryVerified: false,
    sourceLabel: ep.source === 'api_football' ? 'API-Football Live' : 'Matchday Events',
    limitations: ep.limitations,
  };
}

/**
 * 5-Axis SVG Tactical Percentile Radar
 */
const TacticalRadarSvg: React.FC<{
  primary: DisplayPlayer;
  secondary?: DisplayPlayer | null;
}> = ({ primary, secondary }) => {
  if (!primary.radar) {
    return (
      <div className="p-6 text-center text-xs text-[#A7B2BE]">
        Percentile radar unavailable for {primary.name} in current dataset.
      </div>
    );
  }

  const axes = [
    { key: 'finishingXg', label: 'Finishing (xG)' },
    { key: 'creativityXa', label: 'Creativity (xA)' },
    { key: 'progression', label: 'Progression' },
    { key: 'pressingDefense', label: 'Defensive Work' },
    { key: 'duelsAerial', label: 'Duels Won' },
  ] as const;

  const cx = 110;
  const cy = 105;
  const maxR = 68;

  const computePoints = (metrics: PlayerRadarMetrics) =>
    axes
      .map((axis, idx) => {
        const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
        const val = Math.max(20, Math.min(100, metrics[axis.key]));
        const r = (val / 100) * maxR;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <svg
      viewBox="0 0 220 210"
      className="w-full max-w-[230px] mx-auto overflow-visible"
      role="img"
      aria-label={`5-Axis Tactical Percentile Radar for ${primary.name}`}
    >
      {[0.33, 0.66, 1].map((scale, sIdx) => {
        const ringPoints = axes
          .map((_, idx) => {
            const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
            const r = maxR * scale;
            return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={sIdx}
            points={ringPoints}
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1"
            strokeDasharray={scale < 1 ? '2,2' : undefined}
          />
        );
      })}

      {axes.map((axis, idx) => {
        const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
        const x2 = cx + maxR * Math.cos(angle);
        const y2 = cy + maxR * Math.sin(angle);
        const lx = cx + (maxR + 22) * Math.cos(angle);
        const ly = cy + (maxR + 18) * Math.sin(angle);
        return (
          <g key={axis.key}>
            <line
              x1={cx}
              y1={cy}
              x2={x2}
              y2={y2}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#A7B2BE"
              fontSize="8"
              fontWeight="600"
            >
              {axis.label}
            </text>
          </g>
        );
      })}

      {secondary?.radar && (
        <polygon
          points={computePoints(secondary.radar)}
          fill="rgba(245, 185, 66, 0.22)"
          stroke="#F5B942"
          strokeWidth="2"
        />
      )}

      <polygon
        points={computePoints(primary.radar)}
        fill="rgba(22, 199, 132, 0.28)"
        stroke="#16C784"
        strokeWidth="2"
      />
    </svg>
  );
};

interface MatchdayScorerItem {
  name: string;
  slug: string;
  team: string;
  teamLogo: string | null;
  opponent: string;
  league: string;
  goalsCount: number;
  minutes: string[];
  scoreline: string;
  isLive: boolean;
}

export default function PlayerSearch() {
  const initialPlayers = useMemo(() => ELITE_PLAYER_DATABASE.map(toDisplayPlayer), []);
  const [queryInput, setQueryInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [competitionFilter, setCompetitionFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState<
    'all' | 'Attacker' | 'Midfielder' | 'caf' | 'womens' | 'matchday'
  >('all');
  const [compareIds, setCompareIds] = useState<number[]>([1100, 278]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);

  const { data: competitionsRes } = useEngineCompetitions();
  const { data: fixturesRes } = useEngineFixtures({ status: 'all' });
  const { data: enginePlayersRes, isLoading: isEnginePlayersLoading } = useEnginePlayers({
    league: competitionFilter === 'ALL' ? undefined : competitionFilter,
    query: submittedQuery || undefined,
  });

  const competitions = useMemo(() => competitionsRes?.data || [], [competitionsRes]);

  const matchdayScorers = useMemo(() => {
    const allMatches = fixturesRes?.data || [];
    const scorerMap = new Map<string, MatchdayScorerItem>();

    for (const m of allMatches) {
      if (m.status !== 'live' && m.status !== 'finished') continue;
      for (const ev of m.events) {
        if ((ev.type === 'goal' || ev.type === 'penalty') && ev.player && ev.player.trim().length > 2) {
          const cleanName = ev.player.trim();
          const slug = slugifyEntity(cleanName);
          const club = ev.team === 'home' ? m.homeTeam : m.awayTeam;
          const clubLogo = ev.team === 'home' ? m.homeLogo : m.awayLogo;
          const opp = ev.team === 'home' ? m.awayTeam : m.homeTeam;
          const key = `${slug}_${club}`;
          const existing = scorerMap.get(key);
          if (existing) {
            existing.goalsCount += 1;
            if (ev.minute && !existing.minutes.includes(ev.minute)) {
              existing.minutes.push(ev.minute);
            }
          } else {
            scorerMap.set(key, {
              name: cleanName,
              slug,
              team: club,
              teamLogo: clubLogo,
              opponent: opp,
              league: m.league || 'Official Match',
              goalsCount: 1,
              minutes: ev.minute ? [ev.minute] : ['Goal'],
              scoreline:
                m.homeScore !== null && m.awayScore !== null
                  ? `${m.homeScore}-${m.awayScore}`
                  : 'LIVE',
              isLive: m.status === 'live',
            });
          }
        }
      }
    }

    return Array.from(scorerMap.values())
      .sort((a, b) => (b.isLive ? 1 : 0) - (a.isLive ? 1 : 0) || b.goalsCount - a.goalsCount)
      .slice(0, 14);
  }, [fixturesRes]);

  const combinedPlayers = useMemo(() => {
    const engineMapped = (enginePlayersRes?.data || []).map((ep, idx) => mapEnginePlayer(ep, idx));
    const qLower = submittedQuery.trim().toLowerCase();

    const localFiltered = initialPlayers.filter((p) => {
      if (competitionFilter !== 'ALL') {
        const compObj = competitions.find((c) => c.id === competitionFilter);
        const compName = compObj?.name.toLowerCase() || competitionFilter.toLowerCase();
        if (
          !p.league.toLowerCase().includes(compName) &&
          !compName.includes(p.league.toLowerCase())
        ) {
          return false;
        }
      }
      if (!qLower) return true;
      return (
        p.name.toLowerCase().includes(qLower) ||
        p.team.toLowerCase().includes(qLower) ||
        p.league.toLowerCase().includes(qLower) ||
        p.nationality.toLowerCase().includes(qLower)
      );
    });

    const seenSlugs = new Set<string>();
    const merged: DisplayPlayer[] = [];

    for (const ep of engineMapped) {
      if (seenSlugs.has(ep.slug)) continue;
      seenSlugs.add(ep.slug);
      merged.push(ep);
    }
    for (const lp of localFiltered) {
      if (seenSlugs.has(lp.slug)) continue;
      seenSlugs.add(lp.slug);
      merged.push(lp);
    }

    return merged;
  }, [enginePlayersRes, initialPlayers, submittedQuery, competitionFilter, competitions]);

  const displayedPlayers = useMemo(() => {
    return combinedPlayers.filter((p) => {
      if (positionFilter === 'Attacker') return p.position === 'Attacker';
      if (positionFilter === 'Midfielder') return p.position === 'Midfielder';
      if (positionFilter === 'caf') return Boolean(p.isCafStar);
      if (positionFilter === 'womens') return Boolean(p.isWomensStar);
      if (positionFilter === 'matchday') return p.sourceLabel !== 'Indexed Scouting';
      return true;
    });
  }, [combinedPlayers, positionFilter]);

  const triggerSearch = (q: string) => {
    const clean = q.trim();
    setQueryInput(clean);
    setSubmittedQuery(clean);
  };

  const toggleComparePlayer = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
    setShowCompareDrawer(true);
  };

  const comparedPlayers = useMemo(() => {
    return compareIds
      .map((id) => combinedPlayers.find((p) => p.id === id) || initialPlayers.find((p) => p.id === id))
      .filter((p): p is DisplayPlayer => Boolean(p));
  }, [compareIds, combinedPlayers, initialPlayers]);

  const engineLimitations = enginePlayersRes?.limitations || [];

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title="Player Intelligence Centre — Portraits, xG & Scouting | PredictPro"
        description={`Explore ${ELITE_PLAYER_DATABASE.length}+ football player profiles with club crests, verified matchday events, xG/90, xA/90, and side-by-side radar comparison.`}
        canonical="/player-centre"
        keywords="football player intelligence, player xG per 90, expected assists football, player scouting radar, footballer analytics"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Player Intelligence Centre', item: '/player-centre' },
        ]}
        structuredData={{
          '@type': 'SearchResultsPage',
          name: 'PredictPro Football Player Intelligence Directory',
          url: 'https://www.predictpro.guru/player-centre',
        }}
      />
      <Navbar />
      <main id="main-content" className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 flex-1 space-y-5">
        {/* Clean Broadcast Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#A7B2BE] font-medium">
              <span className="text-[#16C784] font-semibold">Player Intelligence Centre</span>
              <span>·</span>
              <span className="font-mono">{combinedPlayers.length} Profiles Active</span>
              <span>·</span>
              <span className="font-mono">Verified Portraits &amp; Per-90 Metrics</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Player Performance Analytics &amp; Scouting Radar
            </h1>
            <p className="text-xs text-[#A7B2BE] max-w-2xl">
              Search indexed footballers and live Engine matchday players across Expected Goals (xG/90), Expected Assists (xA/90), club affiliations, and verified goal events. Unsupported provider fields are explicitly marked Unavailable.
            </p>
          </div>
          <Button
            variant={showCompareDrawer ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowCompareDrawer(!showCompareDrawer)}
            className={`gap-2 self-start md:self-auto font-bold whitespace-nowrap h-9 text-xs ${
              showCompareDrawer
                ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90'
                : 'border-white/15 bg-[#141E27] text-white hover:border-[#16C784]'
            }`}
            data-testid="toggle-player-compare-btn"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>H2H Radar Compare ({comparedPlayers.length}/2)</span>
          </Button>
        </div>

        {/* Engine Feed Coverage Notice */}
        {engineLimitations.length > 0 && (
          <div className="rounded-xl border border-[#F5B942]/30 bg-[#101820] px-4 py-2.5 text-xs text-[#A7B2BE] flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" />
            <span>{engineLimitations.join(' ')}</span>
          </div>
        )}

        {/* Live & Recent Matchday Goalscorers (Central Engine Verified Events) */}
        {matchdayScorers.length > 0 && (
          <div className="p-3.5 rounded-xl border border-[#16C784]/30 bg-[#101820] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#16C784] flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[#16C784]" />
                Live &amp; Recent Matchday Goalscorers (Verified Match Events)
              </span>
              <span className="text-[11px] text-[#A7B2BE] font-mono">
                Click any scorer to open their player intelligence profile
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {matchdayScorers.map((sc) => (
                <Link
                  key={`${sc.slug}-${sc.team}`}
                  to={`/players/${sc.slug}?team=${encodeURIComponent(sc.team)}&league=${encodeURIComponent(sc.league)}&goalsToday=${sc.goalsCount}&minutes=${encodeURIComponent(sc.minutes.join(','))}`}
                  className="px-3 py-2 rounded-xl border border-white/10 bg-[#141E27] hover:border-[#16C784]/60 transition-all flex items-center gap-2.5 shrink-0"
                >
                  <PlayerAvatar name={sc.name} team={sc.team} size="xs" showClubBadge />
                  <div className="text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white">{sc.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#16C784]/20 text-[#16C784] font-mono text-[10px] font-black">
                        {sc.goalsCount > 1 ? `${sc.goalsCount}G` : sc.minutes[0]}
                      </span>
                      {sc.isLive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                      )}
                    </div>
                    <div className="text-[10px] text-[#A7B2BE] font-mono flex items-center gap-1">
                      <TeamLogo team={sc.team} logoUrl={sc.teamLogo} league={sc.league} size="xs" />
                      <span>
                        {sc.team} ({sc.scoreline}) vs {sc.opponent}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Head-to-Head Player Comparison Matrix */}
        {showCompareDrawer && comparedPlayers.length > 0 && (
          <Card className="border-[#16C784]/40 bg-[#141E27] text-white" data-testid="player-comparison-drawer">
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-[#16C784]" />
                    <span>Head-to-Head Tactical Radar &amp; Per-90 Telemetry</span>
                  </h2>
                  <p className="text-xs text-[#A7B2BE]">
                    Click &ldquo;Compare&rdquo; on any indexed player card below to update the comparison overlay.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCompareDrawer(false)}
                  className="h-7 px-2 text-xs text-[#A7B2BE] hover:text-white"
                  aria-label="Close comparison drawer"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#101820] border border-white/10">
                  <TacticalRadarSvg
                    primary={comparedPlayers[0]}
                    secondary={comparedPlayers[1] || null}
                  />
                  <div className="flex items-center gap-4 text-xs font-bold mt-2">
                    <span className="flex items-center gap-2 text-[#16C784]">
                      <PlayerAvatar
                        playerId={comparedPlayers[0].id}
                        name={comparedPlayers[0].name}
                        team={comparedPlayers[0].team}
                        photoUrl={comparedPlayers[0].photo}
                        size="xs"
                        showClubBadge={false}
                      />
                      <span>{comparedPlayers[0].name}</span>
                    </span>
                    {comparedPlayers[1] && (
                      <span className="flex items-center gap-2 text-[#F5B942]">
                        <PlayerAvatar
                          playerId={comparedPlayers[1].id}
                          name={comparedPlayers[1].name}
                          team={comparedPlayers[1].team}
                          photoUrl={comparedPlayers[1].photo}
                          size="xs"
                          showClubBadge={false}
                        />
                        <span>{comparedPlayers[1].name}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-2 overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-[#A7B2BE]">
                        <th className="text-left py-2 font-semibold">Metric (Season / Per 90)</th>
                        <th className="text-right py-2 font-extrabold text-[#16C784]">
                          <div className="inline-flex items-center justify-end gap-2">
                            <PlayerAvatar
                              playerId={comparedPlayers[0].id}
                              name={comparedPlayers[0].name}
                              team={comparedPlayers[0].team}
                              photoUrl={comparedPlayers[0].photo}
                              size="sm"
                            />
                            <span>{comparedPlayers[0].name}</span>
                          </div>
                        </th>
                        {comparedPlayers[1] && (
                          <th className="text-right py-2 font-extrabold text-[#F5B942]">
                            <div className="inline-flex items-center justify-end gap-2">
                              <PlayerAvatar
                                playerId={comparedPlayers[1].id}
                                name={comparedPlayers[1].name}
                                team={comparedPlayers[1].team}
                                photoUrl={comparedPlayers[1].photo}
                                size="sm"
                              />
                              <span>{comparedPlayers[1].name}</span>
                            </div>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="font-mono tabular-nums divide-y divide-white/10">
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Season Index (10.0)</td>
                        <td className="py-2 text-right font-black text-[#16C784]">
                          {comparedPlayers[0].rating !== null ? comparedPlayers[0].rating.toFixed(1) : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-black text-[#F5B942]">
                            {comparedPlayers[1].rating !== null ? comparedPlayers[1].rating.toFixed(1) : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Goals + Assists (G+A)</td>
                        <td className="py-2 text-right font-bold">
                          {comparedPlayers[0].goals !== null && comparedPlayers[0].assists !== null
                            ? `${comparedPlayers[0].goals}G · ${comparedPlayers[0].assists}A`
                            : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-bold">
                            {comparedPlayers[1].goals !== null && comparedPlayers[1].assists !== null
                              ? `${comparedPlayers[1].goals}G · ${comparedPlayers[1].assists}A`
                              : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Expected Goals per 90 (xG/90)</td>
                        <td className="py-2 text-right font-bold">
                          {comparedPlayers[0].xgPer90 !== null ? comparedPlayers[0].xgPer90.toFixed(2) : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-bold">
                            {comparedPlayers[1].xgPer90 !== null ? comparedPlayers[1].xgPer90.toFixed(2) : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Expected Assists per 90 (xA/90)</td>
                        <td className="py-2 text-right font-bold">
                          {comparedPlayers[0].xaPer90 !== null ? comparedPlayers[0].xaPer90.toFixed(2) : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-bold">
                            {comparedPlayers[1].xaPer90 !== null ? comparedPlayers[1].xaPer90.toFixed(2) : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Shot Conversion Rate (%)</td>
                        <td className="py-2 text-right font-bold">
                          {comparedPlayers[0].shotConversionPct !== null
                            ? `${comparedPlayers[0].shotConversionPct}%`
                            : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-bold">
                            {comparedPlayers[1].shotConversionPct !== null
                              ? `${comparedPlayers[1].shotConversionPct}%`
                              : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Defensive Pressing Percentile</td>
                        <td className="py-2 text-right font-bold">
                          {comparedPlayers[0].radar ? `${comparedPlayers[0].radar.pressingDefense}th` : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-bold">
                            {comparedPlayers[1].radar ? `${comparedPlayers[1].radar.pressingDefense}th` : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-white">Passing Accuracy</td>
                        <td className="py-2 text-right text-[#A7B2BE] font-sans">Unavailable in feed</td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right text-[#A7B2BE] font-sans">Unavailable in feed</td>
                        )}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search Input + Competition & Position Filters */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex gap-2 flex-1">
            <Input
              id="player-search-input"
              placeholder="Search player name, club, or league (Haaland, Salah, Gor Mahia, Omala)..."
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && triggerSearch(queryInput)}
              className="text-sm bg-[#141E27] border-white/15 text-white placeholder:text-[#A7B2BE]"
              aria-label="Search football player by name"
            />
            <select
              aria-label="Filter players by competition"
              value={competitionFilter}
              onChange={(e) => setCompetitionFilter(e.target.value)}
              className="h-10 rounded-md border border-white/15 bg-[#141E27] text-white px-2.5 text-xs font-medium max-w-[175px]"
            >
              <option value="ALL">All Leagues</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button
              onClick={() => triggerSearch(queryInput)}
              disabled={isEnginePlayersLoading}
              className="px-5 font-bold bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90"
              aria-label="Search player database"
            >
              <Search className="h-4 w-4 mr-1.5" aria-hidden="true" />
              <span>Search</span>
            </Button>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-[#101820] rounded-lg border border-white/10 overflow-x-auto no-scrollbar"
            role="group"
            aria-label="Filter players by role"
          >
            {(
              [
                { id: 'all', label: `All (${combinedPlayers.length})` },
                { id: 'Attacker', label: 'Forwards' },
                { id: 'Midfielder', label: 'Midfielders' },
                { id: 'caf', label: 'Africa / KPL' },
                { id: 'womens', label: "Women's Elite" },
                { id: 'matchday', label: 'Live Engine' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPositionFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                  positionFilter === tab.id
                    ? 'bg-[#16C784] text-[#080D12]'
                    : 'text-[#A7B2BE] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <PlayerPropComparator
          initialPlayerIdA={comparedPlayers[0]?.id || 1100}
          initialPlayerIdB={comparedPlayers[1]?.id || 278}
        />

        {/* Quick Search Shortcuts */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[#A7B2BE] font-semibold flex items-center gap-1 mr-1">
            <Star className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
            Featured Players:
          </span>
          {POPULAR.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => triggerSearch(p)}
              aria-label={`Search player: ${p}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#141E27] hover:border-[#16C784]/50 text-white rounded-md text-xs font-medium border border-white/10 transition-colors"
            >
              <PlayerAvatar name={p} size="xs" showClubBadge={false} />
              <span>{p}</span>
            </button>
          ))}
          {(submittedQuery || competitionFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setQueryInput('');
                setSubmittedQuery('');
                setCompetitionFilter('ALL');
              }}
              className="px-2.5 py-1 text-xs font-bold text-[#16C784] hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* Loading State */}
        {isEnginePlayersLoading && displayedPlayers.length === 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="bg-[#141E27] border-white/10">
                <CardContent className="p-4 flex gap-3">
                  <Skeleton className="w-14 h-14 rounded-full flex-shrink-0 bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4 bg-white/10" />
                    <Skeleton className="h-3 w-1/2 bg-white/10" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isEnginePlayersLoading && displayedPlayers.length === 0 && (
          <div className="text-center py-14 border border-white/10 rounded-xl bg-[#141E27]">
            <User className="h-10 w-10 mx-auto text-[#A7B2BE] mb-3" />
            <p className="font-bold text-base">
              No players found{submittedQuery ? ` for "${submittedQuery}"` : ''}
            </p>
            <p className="text-xs text-[#A7B2BE] mt-1 mb-4">
              Try searching by surname, club name, or reset filters to view active player profiles.
            </p>
            <Button
              size="sm"
              className="bg-[#16C784] text-[#080D12] font-bold hover:bg-[#16C784]/90"
              onClick={() => {
                setQueryInput('');
                setSubmittedQuery('');
                setCompetitionFilter('ALL');
                setPositionFilter('all');
              }}
            >
              Show Active Players
            </Button>
          </div>
        )}

        {/* Player Cards Grid */}
        {displayedPlayers.length > 0 && (
          <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {displayedPlayers.map((p, idx) => {
              const isSelectedForCompare = compareIds.includes(p.id);
              const detailLink =
                p.telemetryVerified
                  ? `/players/${p.slug}`
                  : `/players/${p.slug}?team=${encodeURIComponent(p.team)}&league=${encodeURIComponent(p.league)}`;

              const trendDelta =
                p.last5Ratings.length >= 2
                  ? Number((p.last5Ratings[p.last5Ratings.length - 1] - p.last5Ratings[0]).toFixed(1))
                  : null;

              const flag = getCountryFlagEmoji(p.nationality);

              return (
                <React.Fragment key={`${p.slug}-${p.id}`}>
                <Card
                  className="border-white/10 bg-[#141E27] text-white hover:border-[#16C784]/50 transition-all"
                  data-testid={`player-card-${p.id}`}
                >
                  <CardContent className="p-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <PlayerAvatar
                          playerId={p.id}
                          name={p.name}
                          team={p.team}
                          photoUrl={p.photo}
                          jerseyNumber={p.jerseyNumber}
                          size="lg"
                          showClubBadge
                        />
                        <div className="min-w-0 space-y-0.5">
                          <Link
                            to={detailLink}
                            className="font-extrabold text-base text-white hover:text-[#16C784] transition-colors truncate block"
                          >
                            {p.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#A7B2BE]">
                            <TeamLogo team={p.team} league={p.league} size="xs" />
                            <span className="truncate font-medium text-white">{p.team}</span>
                            <span aria-hidden="true">·</span>
                            <CompetitionLogo league={p.league} size="xs" />
                            <span className="truncate">{p.league}</span>
                            {p.nationality !== 'Unavailable' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  {flag ? `${flag} ` : ''}
                                  {p.nationality}
                                </span>
                              </>
                            )}
                            {p.age !== null && <span>· Age {p.age}</span>}
                          </div>
                          <p className="text-[11px] font-semibold text-[#16C784] mt-0.5">
                            {p.position !== 'Unavailable' ? `${p.position} · ` : ''}
                            {p.roleTag}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0">
                        <div
                          className={`px-2.5 py-1 rounded-lg font-mono tabular-nums text-sm font-black ${
                            p.rating !== null
                              ? 'bg-[#16C784] text-[#080D12]'
                              : 'bg-[#101820] border border-white/10 text-[#A7B2BE]'
                          }`}
                          title="Season Performance Index (0.0-10.0)"
                        >
                          {p.rating !== null ? p.rating.toFixed(1) : 'N/A'}
                        </div>
                        <span className="text-[10px] text-[#A7B2BE] mt-0.5 font-mono">
                          {p.rating !== null ? '10.0 Index' : p.sourceLabel}
                        </span>
                      </div>
                    </div>

                    {p.telemetryVerified ? (
                      <>
                        {/* Key Per-90 Stats Strip */}
                        <div className="grid grid-cols-4 gap-2 py-2 px-3 rounded-lg bg-[#101820] border border-white/10 font-mono tabular-nums text-center">
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">G + A</p>
                            <p className="text-xs font-black text-white">
                              {p.goals}G / {p.assists}A
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">xG / 90</p>
                            <p className="text-xs font-black text-[#16C784]">
                              {p.xgPer90?.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">xA / 90</p>
                            <p className="text-xs font-black text-[#F5B942]">
                              {p.xaPer90?.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">Shot Conv</p>
                            <p className="text-xs font-black text-white">{p.shotConversionPct}%</p>
                          </div>
                        </div>

                        {/* Secondary Telemetry Coverage Strip */}
                        <div className="grid grid-cols-3 gap-2 text-[10px] text-[#A7B2BE] bg-[#101820]/70 border border-white/5 rounded-lg px-3 py-1.5">
                          <div>
                            <span className="block">Prog Carries / 90</span>
                            <strong className="text-white font-mono">{p.progressiveCarriesPer90}</strong>
                          </div>
                          <div>
                            <span className="block">Apps / Mins</span>
                            <strong className="text-[#A7B2BE] font-mono">
                              {p.appearances !== null
                                ? `${p.appearances} Apps${p.minutes !== null ? ` · ${p.minutes}'` : ''}`
                                : 'Unavailable in feed'}
                            </strong>
                          </div>
                          <div>
                            <span className="block">Defensive Pressing</span>
                            <strong className="text-white font-mono">
                              {p.radar?.pressingDefense ?? 'N/A'}th pct
                            </strong>
                          </div>
                        </div>

                        {/* Percentile Bars */}
                        {p.radar && (
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#A7B2BE] w-28 truncate">Finishing (xG)</span>
                              <div className="flex-1 h-1.5 bg-[#101820] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#16C784] rounded-full"
                                  style={{ width: `${p.radar.finishingXg}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums font-bold w-9 text-right">
                                {p.radar.finishingXg}%
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#A7B2BE] w-28 truncate">Creativity (xA)</span>
                              <div className="flex-1 h-1.5 bg-[#101820] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#F5B942] rounded-full"
                                  style={{ width: `${p.radar.creativityXa}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums font-bold w-9 text-right">
                                {p.radar.creativityXa}%
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#A7B2BE] w-28 truncate">Ball Progression</span>
                              <div className="flex-1 h-1.5 bg-[#101820] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-sky-400 rounded-full"
                                  style={{ width: `${p.radar.progression}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums font-bold w-9 text-right">
                                {p.radar.progression}%
                              </span>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-4 gap-2 py-2 px-3 rounded-lg bg-[#101820] border border-white/10 font-mono tabular-nums text-center">
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">Apps</p>
                            <p className="text-xs font-black text-white">
                              {p.appearances !== null ? p.appearances : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">Goals</p>
                            <p className="text-xs font-black text-[#16C784]">
                              {p.goals !== null ? p.goals : 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">Assists</p>
                            <p className="text-xs font-black text-[#F5B942]">
                              {p.assists !== null ? p.assists : 'Unavailable'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-[#A7B2BE]">xG / 90</p>
                            <p className="text-[11px] font-sans text-[#A7B2BE]">Unavailable</p>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg border border-white/10 bg-[#101820] text-[11px] text-[#A7B2BE] flex items-start gap-2">
                          <Info className="h-3.5 w-3.5 text-[#F5B942] shrink-0 mt-0.5" />
                          <span>
                            {(p.limitations && p.limitations[0]) ||
                              'Season xG/90, minutes, and scouting percentile bars are unavailable in current match-event feed.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Footer: Last 5 Trend + Profile & Compare Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                      <div className="flex items-center gap-1 font-mono tabular-nums">
                        <span className="text-[10px] font-sans text-[#A7B2BE] mr-1 flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-[#16C784]" />
                          Last 5:
                        </span>
                        {p.last5Ratings.length > 0 ? (
                          <>
                            {p.last5Ratings.map((r, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded bg-[#101820] text-[10px] font-bold text-white"
                              >
                                {r.toFixed(1)}
                              </span>
                            ))}
                            {trendDelta !== null && trendDelta !== 0 && (
                              <span
                                className={`ml-1 text-[10px] font-bold ${
                                  trendDelta > 0 ? 'text-[#16C784]' : 'text-[#F5B942]'
                                }`}
                              >
                                ({trendDelta > 0 ? '+' : ''}
                                {trendDelta.toFixed(1)})
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-[10px] font-sans text-[#A7B2BE]">Unavailable</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link
                          to={detailLink}
                          className="px-2.5 py-1 rounded-md text-xs font-bold border border-[#16C784]/40 bg-[#16C784]/15 text-[#16C784] hover:bg-[#16C784]/25 transition-colors"
                        >
                          Player Profile →
                        </Link>
                        {p.radar && (
                          <button
                            type="button"
                            onClick={() => toggleComparePlayer(p.id)}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-colors flex items-center gap-1 ${
                              isSelectedForCompare
                                ? 'bg-[#16C784] text-[#080D12] border-[#16C784]'
                                : 'bg-[#101820] hover:border-[#16C784]/50 text-white border-white/15'
                            }`}
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            <span>{isSelectedForCompare ? 'In Radar' : 'Compare'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
                {idx === 3 && displayedPlayers.length > 4 && (
                  <AdBannerInFeed
                    feedStyle="card"
                    className="md:col-span-2 bg-[#141E27] border-white/10 text-white"
                  />
                )}
                </React.Fragment>
              );
            })}
          </div>
          <AdBannerCardFooter className="bg-[#101820] border-white/10 text-white rounded-xl border" />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
