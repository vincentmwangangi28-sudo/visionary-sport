import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { callEdgeFn } from '@/lib/callEdgeFunction';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PlayerPropComparator } from '@/components/PlayerPropComparator';
import { getCountryFlagEmoji } from '@/services/imageAssets';
import {
  ELITE_PLAYER_DATABASE,
  type PlayerProfile,
  type PlayerRadarMetrics,
} from '@/data/elitePlayers';
export { ELITE_PLAYER_DATABASE, type PlayerProfile, type PlayerRadarMetrics };
import { Prediction } from '@/types/prediction';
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
  name: string;
  nationality: string;
  position: PlayerProfile['position'] | string;
  roleTag: string;
  age: number | null;
  team: string;
  league: string;
  photo?: string;
  jerseyNumber?: number;
  rating: number | null;
  goals: number | null;
  assists: number | null;
  xgPer90: number | null;
  xaPer90: number | null;
  shotConversionPct: number | null;
  progressiveCarriesPer90: number | null;
  last5Ratings: number[];
  radar: PlayerRadarMetrics | null;
  isCafStar?: boolean;
  isWomensStar?: boolean;
  telemetryVerified: boolean;
}

function toDisplayPlayer(p: PlayerProfile): DisplayPlayer {
  return {
    ...p,
    telemetryVerified: true,
  };
}

function mapExternalPlayer(raw: {
  id: number;
  name: string;
  nationality?: string;
  position?: string;
  age?: number;
  team?: string;
  league?: string;
  photo?: string;
  rating?: number;
}): DisplayPlayer {
  const existing = ELITE_PLAYER_DATABASE.find(
    (p) => p.id === raw.id || p.name.toLowerCase() === raw.name.toLowerCase()
  );
  if (existing) return toDisplayPlayer(existing);

  return {
    id: raw.id,
    name: raw.name,
    nationality: raw.nationality || 'Unavailable',
    position: raw.position || 'Unavailable',
    roleTag: 'Directory Search Result',
    age: typeof raw.age === 'number' ? raw.age : null,
    team: raw.team || 'Club Unavailable',
    league: raw.league || 'Competition Unavailable',
    photo: raw.photo,
    rating: typeof raw.rating === 'number' ? raw.rating : null,
    goals: null,
    assists: null,
    xgPer90: null,
    xaPer90: null,
    shotConversionPct: null,
    progressiveCarriesPer90: null,
    last5Ratings: [],
    radar: null,
    telemetryVerified: false,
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
      <div className="p-6 text-center text-xs text-muted-foreground">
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
            stroke="currentColor"
            className="text-border"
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
              stroke="currentColor"
              className="text-border"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-muted-foreground text-[8px] font-semibold"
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
  opponent: string;
  league: string;
  goalsCount: number;
  minutes: string[];
  scoreline: string;
  isLive: boolean;
}

export default function PlayerSearch() {
  const initialPlayers = useMemo(() => ELITE_PLAYER_DATABASE.map(toDisplayPlayer), []);
  const [query, setQuery] = useState('');
  const [players, setPlayers] = useState<DisplayPlayer[]>(initialPlayers);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [positionFilter, setPositionFilter] = useState<
    'all' | 'Attacker' | 'Midfielder' | 'caf' | 'womens'
  >('all');
  const [compareIds, setCompareIds] = useState<number[]>([1100, 278]);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [matchdayScorers, setMatchdayScorers] = useState<MatchdayScorerItem[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [liveRes, resultsRes] = await Promise.all([
          fetch('/api/football?type=live').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('/api/football?type=results').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        if (!mounted) return;
        const allMatches: Prediction[] = [
          ...(Array.isArray(liveRes?.predictions) ? liveRes.predictions : []),
          ...(Array.isArray(resultsRes?.predictions) ? resultsRes.predictions : []),
        ];

        const scorerMap = new Map<string, MatchdayScorerItem>();
        for (const m of allMatches) {
          if (!Array.isArray(m.match_events)) continue;
          for (const ev of m.match_events) {
            if (
              (ev.type === 'goal' || ev.type === 'penalty') &&
              ev.player &&
              ev.player.trim().length > 2
            ) {
              const cleanName = ev.player.trim();
              const slug = cleanName
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
              const club = ev.team === 'home' ? m.home_team : m.away_team;
              const opp = ev.team === 'home' ? m.away_team : m.home_team;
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
                  opponent: opp,
                  league: m.league || 'Official Match',
                  goalsCount: 1,
                  minutes: ev.minute ? [ev.minute] : ['Goal'],
                  scoreline:
                    typeof m.home_score === 'number' && typeof m.away_score === 'number'
                      ? `${m.home_score}-${m.away_score}`
                      : 'LIVE',
                  isLive: m.status === 'live',
                });
              }
            }
          }
        }

        const extracted = Array.from(scorerMap.values())
          .sort((a, b) => (b.isLive ? 1 : 0) - (a.isLive ? 1 : 0) || b.goalsCount - a.goalsCount)
          .slice(0, 14);

        if (extracted.length > 0) {
          setMatchdayScorers(extracted);
        }
      } catch {
        // ignore network hiccup
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const search = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setPlayers(initialPlayers);
      setSearched(false);
      return;
    }
    setQuery(trimmed);
    setLoading(true);
    setSearched(true);
    try {
      const data = await callEdgeFn('search-players', { query: trimmed });
      const rawList = data?.players ?? data?.data?.players ?? [];
      if (Array.isArray(rawList) && rawList.length > 0) {
        setPlayers(rawList.map(mapExternalPlayer));
      } else {
        const lower = trimmed.toLowerCase();
        const local = initialPlayers.filter(
          (p) =>
            p.name.toLowerCase().includes(lower) ||
            p.team.toLowerCase().includes(lower) ||
            p.league.toLowerCase().includes(lower) ||
            p.nationality.toLowerCase().includes(lower)
        );
        setPlayers(local);
      }
    } catch {
      const lower = trimmed.toLowerCase();
      const local = initialPlayers.filter(
        (p) =>
          p.name.toLowerCase().includes(lower) ||
          p.team.toLowerCase().includes(lower) ||
          p.league.toLowerCase().includes(lower) ||
          p.nationality.toLowerCase().includes(lower)
      );
      setPlayers(local);
    } finally {
      setLoading(false);
    }
  };

  const displayedPlayers = useMemo(() => {
    return players.filter((p) => {
      if (positionFilter === 'Attacker') return p.position === 'Attacker';
      if (positionFilter === 'Midfielder') return p.position === 'Midfielder';
      if (positionFilter === 'caf') return Boolean(p.isCafStar);
      if (positionFilter === 'womens') return Boolean(p.isWomensStar);
      return true;
    });
  }, [players, positionFilter]);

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
      .map((id) => players.find((p) => p.id === id) || initialPlayers.find((p) => p.id === id))
      .filter((p): p is DisplayPlayer => Boolean(p));
  }, [compareIds, players, initialPlayers]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Player Intelligence Centre — xG, Assists & Scouting Analytics | PredictPro"
        description={`Explore ${ELITE_PLAYER_DATABASE.length} indexed football player profiles with verified xG/90, xA/90, shot conversion, defensive pressing percentiles, and side-by-side comparison.`}
        keywords="football player intelligence, player xG per 90, expected assists football, player scouting radar, footballer analytics"
      />
      <Navbar />
      <main className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 flex-1 space-y-5">
        {/* Clean Page Header & Action Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              <span className="text-primary font-semibold">Player Intelligence Centre</span>
              <span>·</span>
              <span>{ELITE_PLAYER_DATABASE.length} Indexed Profiles</span>
              <span>·</span>
              <span className="font-mono">xG / xA &amp; Percentile Comparison</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              Player Intelligence, Per-90 Metrics &amp; Radar Comparison
            </h1>
            <p className="text-xs text-muted-foreground max-w-2xl">
              Search indexed footballers and directory records across Expected Goals (xG/90), Expected Assists (xA/90), progression, defensive pressing, and recent performance trends. Missing fields from external feeds are explicitly marked as Unavailable.
            </p>
          </div>
          <Button
            variant={showCompareDrawer ? 'default' : 'outline'}
            size="sm"
            onClick={() => setShowCompareDrawer(!showCompareDrawer)}
            className="gap-2 self-start md:self-auto font-bold whitespace-nowrap h-9 text-xs"
            data-testid="toggle-player-compare-btn"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>H2H Radar Compare ({comparedPlayers.length}/2)</span>
          </Button>
        </div>

        {/* Live & Recent Matchday Goalscorers (Verified Feed) */}
        {matchdayScorers.length > 0 && (
          <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                Live &amp; Recent Matchday Goalscorers (Verified Match Events)
              </span>
              <span className="text-[11px] text-muted-foreground font-mono">
                Click any scorer to inspect their player intelligence profile
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {matchdayScorers.map((sc) => (
                <Link
                  key={`${sc.slug}-${sc.team}`}
                  to={`/players/${sc.slug}?team=${encodeURIComponent(sc.team)}&league=${encodeURIComponent(sc.league)}&goalsToday=${sc.goalsCount}&minutes=${encodeURIComponent(sc.minutes.join(','))}`}
                  className="px-3 py-2 rounded-xl border border-border/80 bg-card hover:border-emerald-500/50 transition-all flex items-center gap-2.5 shrink-0"
                >
                  <PlayerAvatar name={sc.name} team={sc.team} size="xs" showClubBadge />
                  <div className="text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-foreground">{sc.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-black">
                        {sc.goalsCount > 1 ? `${sc.goalsCount}G` : sc.minutes[0]}
                      </span>
                      {sc.isLive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      {sc.team} ({sc.scoreline}) vs {sc.opponent}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Head-to-Head Player Comparison Matrix */}
        {showCompareDrawer && comparedPlayers.length > 0 && (
          <Card className="border-primary/30 bg-card/95" data-testid="player-comparison-drawer">
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <h2 className="text-sm font-extrabold flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-primary" />
                    <span>Head-to-Head Tactical Radar &amp; Per-90 Telemetry</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Click &ldquo;Compare&rdquo; on any indexed player card below to update the comparison overlay.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCompareDrawer(false)}
                  className="h-7 px-2 text-xs"
                  aria-label="Close comparison drawer"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-muted/20 border border-border/60">
                  <TacticalRadarSvg
                    primary={comparedPlayers[0]}
                    secondary={comparedPlayers[1] || null}
                  />
                  <div className="flex items-center gap-4 text-xs font-bold mt-2">
                    <span className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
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
                      <span className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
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
                      <tr className="border-b border-border/70 text-muted-foreground">
                        <th className="text-left py-2 font-semibold">Metric (Season / Per 90)</th>
                        <th className="text-right py-2 font-extrabold text-emerald-600 dark:text-emerald-400">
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
                          <th className="text-right py-2 font-extrabold text-amber-600 dark:text-amber-400">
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
                    <tbody className="font-mono tabular-nums divide-y divide-border/50">
                      <tr>
                        <td className="py-2 font-sans font-medium text-foreground">Season Index (10.0)</td>
                        <td className="py-2 text-right font-black text-emerald-600 dark:text-emerald-400">
                          {comparedPlayers[0].rating !== null ? comparedPlayers[0].rating.toFixed(1) : 'Unavailable'}
                        </td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right font-black text-amber-600 dark:text-amber-400">
                            {comparedPlayers[1].rating !== null ? comparedPlayers[1].rating.toFixed(1) : 'Unavailable'}
                          </td>
                        )}
                      </tr>
                      <tr>
                        <td className="py-2 font-sans font-medium text-foreground">Goals + Assists (G+A)</td>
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
                        <td className="py-2 font-sans font-medium text-foreground">Expected Goals per 90 (xG/90)</td>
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
                        <td className="py-2 font-sans font-medium text-foreground">Expected Assists per 90 (xA/90)</td>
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
                        <td className="py-2 font-sans font-medium text-foreground">Shot Conversion Rate (%)</td>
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
                        <td className="py-2 font-sans font-medium text-foreground">Defensive Pressing Percentile</td>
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
                        <td className="py-2 font-sans font-medium text-foreground">Minutes / Passing Accuracy</td>
                        <td className="py-2 text-right text-muted-foreground font-sans">Unavailable in feed</td>
                        {comparedPlayers[1] && (
                          <td className="py-2 text-right text-muted-foreground font-sans">Unavailable in feed</td>
                        )}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search Input + Position / Region Filter Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex gap-2 flex-1">
            <Input
              id="player-search-input"
              placeholder="Search player name, club, or competition (e.g., Haaland, Salah, Saka, Gor Mahia)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && search(query)}
              className="text-sm"
              aria-label="Search football player by name"
            />
            <Button
              onClick={() => search(query)}
              disabled={loading}
              className="px-5 font-bold"
              aria-label="Search player database"
            >
              <Search className="h-4 w-4 mr-1.5" aria-hidden="true" />
              <span>Search</span>
            </Button>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-muted/50 rounded-lg border border-border/60 overflow-x-auto no-scrollbar"
            role="group"
            aria-label="Filter players by role"
          >
            {(
              [
                { id: 'all', label: `All Indexed (${ELITE_PLAYER_DATABASE.length})` },
                { id: 'Attacker', label: 'Forwards' },
                { id: 'Midfielder', label: 'Midfielders' },
                { id: 'caf', label: 'Africa / KPL' },
                { id: 'womens', label: "Women's Elite" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPositionFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                  positionFilter === tab.id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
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
          <span className="text-muted-foreground font-semibold flex items-center gap-1 mr-1">
            <Star className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Featured Players:
          </span>
          {POPULAR.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => search(p)}
              aria-label={`Search player: ${p}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted/60 hover:bg-muted rounded-md text-xs font-medium border border-border/60 transition-colors"
            >
              <PlayerAvatar name={p} size="xs" showClubBadge={false} />
              <span>{p}</span>
            </button>
          ))}
          {searched && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPlayers(initialPlayers);
                setSearched(false);
              }}
              className="px-2.5 py-1 text-xs font-bold text-primary hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4 flex gap-3">
                  <Skeleton className="w-14 h-14 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {searched && !loading && displayedPlayers.length === 0 && (
          <div className="text-center py-14 border rounded-xl bg-card">
            <User className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
            <p className="font-bold text-base">No players found for &ldquo;{query}&rdquo;</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Try searching by surname, club name, or reset to view the indexed player profiles.
            </p>
            <Button
              size="sm"
              onClick={() => {
                setQuery('');
                setPlayers(initialPlayers);
                setSearched(false);
              }}
            >
              Show Indexed Players
            </Button>
          </div>
        )}

        {/* Player Cards Grid */}
        {!loading && displayedPlayers.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {displayedPlayers.map((p) => {
              const isSelectedForCompare = compareIds.includes(p.id);
              const playerSlug = p.name
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');

              const trendDelta =
                p.last5Ratings.length >= 2
                  ? Number((p.last5Ratings[p.last5Ratings.length - 1] - p.last5Ratings[0]).toFixed(1))
                  : null;

              return (
                <Card
                  key={p.id}
                  className="border-border/80 hover:border-primary/40 transition-all"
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
                            to={`/players/${playerSlug}`}
                            className="font-extrabold text-base text-foreground hover:text-primary transition-colors truncate block"
                          >
                            {p.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <TeamLogo team={p.team} league={p.league} size="xs" />
                            <span className="truncate font-medium text-foreground/90">{p.team}</span>
                            <span aria-hidden="true">·</span>
                            <CompetitionLogo league={p.league} size="xs" />
                            <span className="truncate">{p.league}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {getCountryFlagEmoji(p.nationality)
                                ? `${getCountryFlagEmoji(p.nationality)} `
                                : ''}
                              {p.nationality}
                            </span>
                            {p.age !== null ? <span>· Age {p.age}</span> : null}
                          </div>
                          <p className="text-[11px] font-semibold text-primary mt-0.5">{p.roleTag}</p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0">
                        <div
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-mono tabular-nums text-sm font-black"
                          title="Season Performance Index (0.0-10.0)"
                        >
                          {p.rating !== null ? p.rating.toFixed(1) : 'N/A'}
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                          {p.rating !== null ? '10.0 Index' : 'No Rating'}
                        </span>
                      </div>
                    </div>

                    {p.telemetryVerified ? (
                      <>
                        {/* Key Per-90 Stats Strip */}
                        <div className="grid grid-cols-4 gap-2 py-2 px-3 rounded-lg bg-muted/30 border border-border/50 font-mono tabular-nums text-center">
                          <div>
                            <p className="text-[10px] font-sans text-muted-foreground">G + A</p>
                            <p className="text-xs font-black text-foreground">
                              {p.goals}G / {p.assists}A
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-muted-foreground">xG / 90</p>
                            <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                              {p.xgPer90?.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-muted-foreground">xA / 90</p>
                            <p className="text-xs font-black text-amber-600 dark:text-amber-400">
                              {p.xaPer90?.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-sans text-muted-foreground">Shot Conv</p>
                            <p className="text-xs font-black text-foreground">{p.shotConversionPct}%</p>
                          </div>
                        </div>

                        {/* Secondary Telemetry Coverage Strip */}
                        <div className="grid grid-cols-3 gap-2 text-[10px] text-muted-foreground bg-background/60 border border-border/40 rounded-lg px-3 py-1.5">
                          <div>
                            <span className="block">Prog Carries / 90</span>
                            <strong className="text-foreground font-mono">{p.progressiveCarriesPer90}</strong>
                          </div>
                          <div>
                            <span className="block">Apps / Mins / Pass%</span>
                            <strong className="text-muted-foreground font-normal">Unavailable in feed</strong>
                          </div>
                          <div>
                            <span className="block">Defensive Pressing</span>
                            <strong className="text-foreground font-mono">
                              {p.radar?.pressingDefense ?? 'N/A'}th pct
                            </strong>
                          </div>
                        </div>

                        {/* Percentile Bars */}
                        {p.radar && (
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-muted-foreground w-28 truncate">Finishing (xG)</span>
                              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full"
                                  style={{ width: `${p.radar.finishingXg}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums font-bold w-9 text-right">
                                {p.radar.finishingXg}%
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-muted-foreground w-28 truncate">Creativity (xA)</span>
                              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-amber-500 rounded-full"
                                  style={{ width: `${p.radar.creativityXa}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums font-bold w-9 text-right">
                                {p.radar.creativityXa}%
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-muted-foreground w-28 truncate">Ball Progression</span>
                              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-sky-500 rounded-full"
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
                      <div className="p-3 rounded-lg border border-border/60 bg-muted/20 text-xs text-muted-foreground flex items-start gap-2">
                        <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                        <span>
                          Detailed season xG, xA, appearances, minutes played, passing accuracy, and scouting radar percentiles are unavailable for this external directory record.
                        </span>
                      </div>
                    )}

                    {/* Footer: Last 5 Trend + Profile & Compare Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs">
                      <div className="flex items-center gap-1 font-mono tabular-nums">
                        <span className="text-[10px] font-sans text-muted-foreground mr-1 flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-emerald-500" />
                          Last 5:
                        </span>
                        {p.last5Ratings.length > 0 ? (
                          <>
                            {p.last5Ratings.map((r, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-bold text-foreground"
                              >
                                {r.toFixed(1)}
                              </span>
                            ))}
                            {trendDelta !== null && trendDelta !== 0 && (
                              <span
                                className={`ml-1 text-[10px] font-bold ${
                                  trendDelta > 0 ? 'text-emerald-500' : 'text-amber-500'
                                }`}
                              >
                                ({trendDelta > 0 ? '+' : ''}
                                {trendDelta.toFixed(1)})
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-[10px] font-sans text-muted-foreground">Unavailable</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/players/${playerSlug}`}
                          className="px-2.5 py-1 rounded-md text-xs font-bold border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                        >
                          Player Profile →
                        </Link>
                        {p.radar && (
                          <button
                            type="button"
                            onClick={() => toggleComparePlayer(p.id)}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-colors flex items-center gap-1 ${
                              isSelectedForCompare
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background hover:bg-muted text-foreground border-border/80'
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
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
