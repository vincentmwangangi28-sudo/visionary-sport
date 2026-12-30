import React, { Suspense, useState, useEffect, useMemo } from 'react';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { TelegramPromoBanner } from '@/components/TelegramPromoBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  ChevronDown,
  Clock,
  Columns,
  Crosshair,
  Flame,
  LayoutGrid,
  Play,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ApiFootballLiveFixture } from '@/hooks/useFootballData';
import {
  useEngineCompetitions,
  useEngineFixtures,
  useEngineLiveMatches,
} from '@/hooks/useFootballEngine';
import type { CanonicalMatch } from '@/lib/footballEngineTypes';
import { useGeoRegion } from '@/hooks/useGeoRegion';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import type { WatchableMatchInput } from '@/components/LiveStreamHubModal';
import { AdBannerCardFooter, AdBannerSidebar } from '@/components/AdBanner';
import type { ComputedLiveStats } from '@/components/LiveMatchCenterInspector';

const LiveStreamHubModal = lazyWithRetry(() =>
  import('@/components/LiveStreamHubModal').then((m) => ({ default: m.LiveStreamHubModal }))
);
const LiveMomentumRadar = lazyWithRetry(() =>
  import('@/components/LiveMomentumRadar').then((m) => ({ default: m.LiveMomentumRadar }))
);
const InPlayXgMomentumEngine = lazyWithRetry(() =>
  import('@/components/InPlayXgMomentumEngine').then((m) => ({ default: m.InPlayXgMomentumEngine }))
);
const LiveMatchCenterInspector = lazyWithRetry(() =>
  import('@/components/LiveMatchCenterInspector').then((m) => ({ default: m.LiveMatchCenterInspector }))
);
import { playLiveEventChime } from '@/services/autoSettlementService';
import { getMatchBroadcastInfo } from '@/services/liveBroadcastService';
import { supabase } from '@/integrations/supabase/client';
import { Link, useSearchParams } from 'react-router-dom';
import { SavedFavoritesBar } from '@/components/SavedFavoritesBar';
import { useAccuracyStats } from '@/hooks/useAccuracyStats';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { evaluateLiveMomentumWithGemini, GeminiLiveMomentumResult } from '@/services/geminiTasksService';
import { useTelegramAlerts } from '@/hooks/useTelegramAlerts';
import {
  speakMatchCommentary,
  stopSpeechCommentary,
  requestGoalPushPermission,
  getGoalPushPermissionState,
  dispatchGoalOrSettlementPush,
} from '@/services/liveCommentaryPushService';

const PINNED_STORAGE_KEY = 'predictpro_pinned_live_matches';
const TOP_5_LEAGUE_IDS = new Set(['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1']);
const TOP_5_LEAGUE_NAMES = ['premier league', 'la liga', 'laliga', 'serie a', 'bundesliga', 'ligue 1'];

function isTop5League(leagueName?: string | null, competitionId?: string | null): boolean {
  if (competitionId && TOP_5_LEAGUE_IDS.has(competitionId.toLowerCase())) return true;
  const lower = String(leagueName ?? '').toLowerCase();
  if (!lower || lower.includes('2') || lower.includes('segunda') || lower.includes('women')) return false;
  return TOP_5_LEAGUE_NAMES.some((p) => lower.includes(p));
}

interface EnrichedEngineFixture extends ApiFootballLiveFixture {
  country: string;
  competitionId: string;
  probabilities: CanonicalMatch['probabilities'];
  hasBoxscoreTelemetry: boolean;
  foulsHome: number | null;
  foulsAway: number | null;
}

interface DateRibbonOption {
  offset: number;
  shortDay: string;
  dateLabel: string;
  isToday: boolean;
}

function buildDateRibbonOptions(): DateRibbonOption[] {
  const now = new Date();
  const offsets = [-2, -1, 0, 1, 2];
  return offsets.map((offset) => {
    const d = new Date(now.getTime() + offset * 86_400_000);
    const shortDay =
      offset === 0
        ? 'TODAY'
        : offset === -1
        ? 'YESTERDAY'
        : offset === 1
        ? 'TOMORROW'
        : d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
    const dateLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      offset,
      shortDay,
      dateLabel,
      isToday: offset === 0,
    };
  });
}

function mapCanonicalMatchToLiveFixture(
  m: CanonicalMatch,
  compCountryMap: Map<string, string>
): EnrichedEngineFixture {
  const statusNormalized: ApiFootballLiveFixture['status'] =
    m.status === 'halftime'
      ? 'halftime'
      : m.status === 'live'
      ? 'live'
      : m.status === 'finished'
      ? 'finished'
      : 'upcoming';

  const hasBox = m.stats?.source === 'provider_boxscore';

  return {
    id: m.id,
    home_team: m.homeTeam,
    away_team: m.awayTeam,
    home_logo: m.homeLogo || undefined,
    away_logo: m.awayLogo || undefined,
    league: m.league,
    league_id: m.competitionId,
    competitionId: m.competitionId,
    country: m.country || compCountryMap.get(m.competitionId) || 'International',
    match_date: m.kickoffAt,
    status: statusNormalized,
    minute: m.minute !== null && m.minute !== undefined ? String(m.minute) : undefined,
    home_score: m.homeScore ?? undefined,
    away_score: m.awayScore ?? undefined,
    prediction: m.probabilities.projectedOutcome,
    confidence: Math.max(
      m.probabilities.homeWinPct,
      m.probabilities.drawPct,
      m.probabilities.awayWinPct
    ),
    venue: m.venue || undefined,
    probabilities: m.probabilities,
    hasBoxscoreTelemetry: hasBox,
    foulsHome: m.stats?.homeFouls ?? null,
    foulsAway: m.stats?.awayFouls ?? null,
    match_stats: hasBox && m.stats
      ? {
          homePossession: m.stats.homePossession ?? undefined,
          awayPossession: m.stats.awayPossession ?? undefined,
          homeShots: m.stats.homeShots ?? undefined,
          awayShots: m.stats.awayShots ?? undefined,
          homeOnTarget: m.stats.homeOnTarget ?? undefined,
          awayOnTarget: m.stats.awayOnTarget ?? undefined,
          homeCorners: m.stats.homeCorners ?? undefined,
          awayCorners: m.stats.awayCorners ?? undefined,
          homeFouls: m.stats.homeFouls ?? undefined,
          awayFouls: m.stats.awayFouls ?? undefined,
          homeShotAssists: m.stats.homeShotAssists ?? undefined,
          awayShotAssists: m.stats.awayShotAssists ?? undefined,
          homeXg: m.stats.homeXg ?? undefined,
          awayXg: m.stats.awayXg ?? undefined,
        }
      : undefined,
    match_events: m.events.map((ev) => ({
      minute: ev.minute,
      type: ev.type,
      team: ev.team,
      text: ev.text || ev.detailText,
      player: ev.player,
      detailText: ev.detailText,
    })),
  };
}

export default function LiveScores() {
  const [searchParams] = useSearchParams();
  const urlLeague = searchParams.get('league');
  const urlQuery = searchParams.get('q');
  const [selectedLeague, setSelectedLeague] = useState<string>(() => urlLeague || 'all');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [statusTab, setStatusTab] = useState<'all' | 'live' | 'watchable' | 'pinned' | 'upcoming' | 'finished'>('all');
  const [dateOffset, setDateOffset] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'split' | 'multiplex'>('split');
  const [searchQuery, setSearchQuery] = useState<string>(() => urlQuery || '');

  useEffect(() => {
    if (urlLeague !== null) {
      setSelectedLeague(urlLeague || 'all');
    }
    if (urlQuery !== null) {
      setSearchQuery(urlQuery);
    }
  }, [urlLeague, urlQuery]);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [collapsedLeagues, setCollapsedLeagues] = useState<Record<string, boolean>>({});
  const [freeStreamOnly, setFreeStreamOnly] = useState<boolean>(false);
  const [watchModalMatch, setWatchModalMatch] = useState<WatchableMatchInput | null>(null);
  const [liveTickSeconds, setLiveTickSeconds] = useState<number>(18);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(PINNED_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentGoalIds, setRecentGoalIds] = useState<Record<string, number>>({});
  const [recentGoalSides, setRecentGoalSides] = useState<Record<string, 'home' | 'away' | 'both'>>({});
  const [goalScoreOverrides, setGoalScoreOverrides] = useState<
    Record<string, { home_score?: number; away_score?: number; minute?: string }>
  >({});
  const [audioChimeEnabled, setAudioChimeEnabled] = useState<boolean>(true);
  const [voiceCommentaryEnabled, setVoiceCommentaryEnabled] = useState<boolean>(false);
  const [pushAlertsEnabled, setPushAlertsEnabled] = useState<boolean>(() => {
    return getGoalPushPermissionState() === 'granted';
  });

  const dateRibbonOptions = useMemo(() => buildDateRibbonOptions(), []);
  const { regionId, prioritizedLeagues, sortLiveFixtures, getLeagueBadge } = useGeoRegion();
  const { formatKickoff } = useUserPreferences();
  const { stats: accuracyStats } = useAccuracyStats();

  const { data: competitionsResp } = useEngineCompetitions();
  const compCountryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of competitionsResp?.data ?? []) {
      map.set(c.id, c.country);
    }
    return map;
  }, [competitionsResp?.data]);

  const {
    data: liveEngineResp,
    isLoading: liveLoading,
    isFetching: liveFetching,
    refetch: refetchEngineLive,
    isError: liveError,
  } = useEngineLiveMatches(undefined, 60_000);

  const {
    data: allFixturesResp,
    isLoading: fixturesLoading,
    isFetching: fixturesFetching,
    refetch: refetchEngineFixtures,
  } = useEngineFixtures({
    league: undefined,
    status: 'all',
  });

  const loading = liveLoading && fixturesLoading;
  const isLiveFetching = liveFetching || fixturesFetching;

  const refresh = async () => {
    await Promise.all([refetchEngineLive(), refetchEngineFixtures()]);
  };

  const rawMatches = useMemo<EnrichedEngineFixture[]>(() => {
    const byId = new Map<string, CanonicalMatch>();
    for (const m of allFixturesResp?.data ?? []) {
      byId.set(m.id, m);
    }
    for (const m of liveEngineResp?.data ?? []) {
      byId.set(m.id, m);
    }
    return Array.from(byId.values()).map((m) => mapCanonicalMatchToLiveFixture(m, compCountryMap));
  }, [allFixturesResp?.data, liveEngineResp?.data, compCountryMap]);

  const matches = useMemo<EnrichedEngineFixture[]>(() => {
    if (Object.keys(goalScoreOverrides).length === 0) return rawMatches;
    return rawMatches.map((m) => {
      const ov = goalScoreOverrides[m.id];
      if (!ov) return m;
      return {
        ...m,
        home_score: ov.home_score ?? m.home_score,
        away_score: ov.away_score ?? m.away_score,
        minute: ov.minute ?? m.minute,
      };
    });
  }, [rawMatches, goalScoreOverrides]);

  const countries = useMemo(() => {
    const set = new Set<string>();
    for (const m of matches) {
      if (m.country) set.add(m.country);
    }
    return Array.from(set).sort();
  }, [matches]);

  // Real-time 1-second match clock ticker for active live matches (paused when tab is hidden)
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setLiveTickSeconds((prev) => (prev + 1) % 60);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  const [inplayMatch, setInplayMatch] = useState<EnrichedEngineFixture | null>(null);
  const [inplayResult, setInplayResult] = useState<GeminiLiveMomentumResult | null>(null);
  const [loadingInplay, setLoadingInplay] = useState(false);

  const {
    autoAlertsEnabled,
    setAutoAlertsEnabled,
    isSending: sendingTelegramAlert,
    sendLiveScoreAlert,
    autoDispatchLiveScoreChanges,
    chatId: telegramChatId,
  } = useTelegramAlerts({ autoCheckOnMount: true });

  const togglePinMatch = (matchId: string, label?: string) => {
    setPinnedIds((prev) => {
      const exists = prev.includes(matchId);
      const next = exists ? prev.filter((id) => id !== matchId) : [...prev, matchId];
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      if (label) {
        toast.success(exists ? `Removed ${label} from Pinned Watchlist` : `Pinned ${label} to Watchlist`);
      }
      return next;
    });
  };

  const handleSendInPlayTelegramAlert = async () => {
    if (!inplayMatch) return;
    const scoreStr =
      inplayMatch.home_score != null && inplayMatch.away_score != null
        ? `${inplayMatch.home_score} - ${inplayMatch.away_score}`
        : '0 - 0';
    const res = await sendLiveScoreAlert({
      id: String(inplayMatch.id),
      homeTeam: inplayMatch.home_team,
      awayTeam: inplayMatch.away_team,
      league: inplayMatch.league,
      homeScore: inplayMatch.home_score ?? 0,
      awayScore: inplayMatch.away_score ?? 0,
      score: scoreStr,
      minute: inplayMatch.minute || inplayMatch.status || 'LIVE',
      eventType: 'LIVE SCORE UPDATE',
      tip: inplayResult ? `${inplayResult.inplay_tip} (${inplayResult.confidence}% Index)` : inplayMatch.prediction,
      tacticalPulse: inplayResult?.tactical_pulse,
    });
    if (res.success) {
      toast.success(
        res.simulated
          ? `Match update formatted for ${telegramChatId} (preview mode)`
          : `Match update sent to ${telegramChatId}!`
      );
    } else {
      toast.error(res.error || 'Failed to send Telegram alert');
    }
  };

  const handleOpenInPlayPulse = async (match: EnrichedEngineFixture) => {
    setInplayMatch(match);
    setInplayResult(null);
    setLoadingInplay(true);

    try {
      const scoreStr =
        match.home_score != null && match.away_score != null
          ? `${match.home_score} - ${match.away_score}`
          : '0 - 0';
      const result = await evaluateLiveMomentumWithGemini({
        match: `${match.home_team} vs ${match.away_team}`,
        minute:
          match.minute ||
          (match.status === 'halftime' ? 'HT' : match.status === 'live' ? 'Live' : 'Upcoming'),
        score: scoreStr,
        league: match.league,
      });
      setInplayResult(result);
    } catch {
      toast.error('Failed to evaluate match tempo');
    } finally {
      setLoadingInplay(false);
    }
  };

  const autoDispatchRef = React.useRef(autoDispatchLiveScoreChanges);
  autoDispatchRef.current = autoDispatchLiveScoreChanges;

  useEffect(() => {
    if (liveEngineResp?.meta?.timestamp || allFixturesResp?.meta?.timestamp) {
      setLastSyncTime(new Date());
    }
  }, [liveEngineResp?.meta?.timestamp, allFixturesResp?.meta?.timestamp]);

  useEffect(() => {
    if (matches.length > 0) {
      autoDispatchRef.current(
        matches
          .filter((m) => m.status === 'live' || m.status === 'halftime' || m.status === 'finished')
          .map((m) => ({
            id: String(m.id),
            homeTeam: m.home_team,
            awayTeam: m.away_team,
            league: m.league,
            homeScore: m.home_score ?? 0,
            awayScore: m.away_score ?? 0,
            minute: m.minute ?? (m.status === 'halftime' ? 'HT' : m.status === 'finished' ? 'FT' : 'LIVE'),
            status: m.status === 'finished' ? 'FT' : m.status === 'halftime' ? 'HT' : 'LIVE',
          }))
      );
    }
  }, [matches]);

  // Honest stats mapper: zero charCodeAt fabrication!
  const getMatchStats = React.useCallback(
    (m: EnrichedEngineFixture): ComputedLiveStats => {
      const realStats = m.match_stats;
      const hasBoxscoreTelemetry = Boolean(m.hasBoxscoreTelemetry && realStats);

      const homePossession =
        hasBoxscoreTelemetry && realStats?.homePossession != null ? Math.round(realStats.homePossession) : null;
      const awayPossession =
        hasBoxscoreTelemetry && realStats?.awayPossession != null
          ? Math.round(realStats.awayPossession)
          : homePossession !== null
          ? 100 - homePossession
          : null;

      const homeShots = hasBoxscoreTelemetry && realStats?.homeShots != null ? realStats.homeShots : null;
      const awayShots = hasBoxscoreTelemetry && realStats?.awayShots != null ? realStats.awayShots : null;
      const homeOnTarget = hasBoxscoreTelemetry && realStats?.homeOnTarget != null ? realStats.homeOnTarget : null;
      const awayOnTarget = hasBoxscoreTelemetry && realStats?.awayOnTarget != null ? realStats.awayOnTarget : null;
      const homeCorners = hasBoxscoreTelemetry && realStats?.homeCorners != null ? realStats.homeCorners : null;
      const awayCorners = hasBoxscoreTelemetry && realStats?.awayCorners != null ? realStats.awayCorners : null;
      const homeFouls = hasBoxscoreTelemetry ? m.foulsHome : null;
      const awayFouls = hasBoxscoreTelemetry ? m.foulsAway : null;
      const homeXG =
        hasBoxscoreTelemetry && (realStats as { homeXg?: number } | undefined)?.homeXg != null
          ? Number((realStats as { homeXg?: number }).homeXg)
          : null;
      const awayXG =
        hasBoxscoreTelemetry && (realStats as { awayXg?: number } | undefined)?.awayXg != null
          ? Number((realStats as { awayXg?: number }).awayXg)
          : null;

      const homeProb = m.probabilities.homeWinPct;
      const drawProb = m.probabilities.drawPct;
      const awayProb = m.probabilities.awayWinPct;

      const homeMomentum = homePossession;
      const awayMomentum = awayPossession;

      let momentumLabel = 'Provider boxscore unavailable';
      if (homePossession !== null && awayPossession !== null) {
        if (homePossession >= 58) {
          momentumLabel = `${m.home_team} territorial control (${homePossession}%)`;
        } else if (awayPossession >= 58) {
          momentumLabel = `${m.away_team} territorial control (${awayPossession}%)`;
        } else {
          momentumLabel = `Balanced share (${homePossession}% / ${awayPossession}%)`;
        }
      } else if (m.status === 'upcoming') {
        momentumLabel = `${m.probabilities.projectedOutcome} statistical baseline`;
      }

      const events: ComputedLiveStats['events'] =
        Array.isArray(m.match_events) && m.match_events.length > 0
          ? m.match_events.map((ev) => ({
              minute: ev.minute,
              type: ev.type,
              team: ev.team,
              text: ev.text,
              player: ev.player,
              detailText: ev.detailText,
            }))
          : [];

      return {
        homePossession,
        awayPossession,
        homeShots,
        awayShots,
        homeOnTarget,
        awayOnTarget,
        homeCorners,
        awayCorners,
        homeFouls,
        awayFouls,
        homeXG,
        awayXG,
        hasBoxscoreTelemetry,
        homeProb,
        drawProb,
        awayProb,
        projectedOutcome: m.probabilities.projectedOutcome,
        homeMomentum,
        awayMomentum,
        momentumLabel,
        goalThreatIndex: null,
        isHighGoalThreat: false,
        events,
      };
    },
    []
  );

  // Real-Time Goal & Red Card Audio/Toast Alert Engine
  const GOAL_PULSE_TTL_MS = 12_000;
  const prevScoresMapRef = React.useRef<Record<string, number>>({});
  const prevTeamScoresRef = React.useRef<Record<string, { home: number; away: number }>>({});
  const prevRedCardsMapRef = React.useRef<Record<string, number>>({});
  const recentGoalDispatchGuardRef = React.useRef<Record<string, number>>({});
  const matchesRef = React.useRef(matches);
  matchesRef.current = matches;
  const refreshRef = React.useRef(refresh);
  refreshRef.current = refresh;
  const alertPrefsRef = React.useRef({
    audioChimeEnabled,
    voiceCommentaryEnabled,
    pushAlertsEnabled,
  });
  alertPrefsRef.current = { audioChimeEnabled, voiceCommentaryEnabled, pushAlertsEnabled };

  const dispatchGoalVisualAndFeedback = React.useCallback(
    (matchId: string, side: 'home' | 'away' | 'both', scoredMatchLabel: string) => {
      const now = Date.now();
      setRecentGoalIds((prev) => ({ ...prev, [matchId]: now }));
      setRecentGoalSides((prev) => ({ ...prev, [matchId]: side }));

      const guardKey = `${matchId}:${scoredMatchLabel}`;
      const lastSent = recentGoalDispatchGuardRef.current[guardKey] || 0;
      if (now - lastSent < 4000) return;
      recentGoalDispatchGuardRef.current[guardKey] = now;

      const prefs = alertPrefsRef.current;
      if (prefs.audioChimeEnabled) {
        playLiveEventChime('goal');
      }
      if (prefs.voiceCommentaryEnabled) {
        speakMatchCommentary({
          matchLabel: scoredMatchLabel,
          minute: 'LIVE',
          category: 'goal',
          text: `Goal Alert! ${scoredMatchLabel}`,
        });
      }
      if (prefs.pushAlertsEnabled) {
        dispatchGoalOrSettlementPush({
          title: 'PredictPro Live Goal Alert',
          body: scoredMatchLabel,
        });
      }
      toast.success(`GOAL ALERT: ${scoredMatchLabel}`);
    },
    []
  );

  useEffect(() => {
    const activeIds = Object.keys(recentGoalIds);
    if (activeIds.length === 0) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const cutoff = Date.now() - GOAL_PULSE_TTL_MS;
      setRecentGoalIds((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [id, ts] of Object.entries(prev)) {
          if (ts > cutoff) {
            next[id] = ts;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [recentGoalIds]);

  useEffect(() => {
    const channel = supabase.channel('live-scores-goal-alerts');
    channel
      .on('broadcast', { event: 'goal_alert' }, (msg: any) => {
        const payload = msg?.payload ?? msg ?? {};
        const currentMatches = matchesRef.current || [];
        const matched = currentMatches.find((m) => {
          if (payload.matchId && String(m.id) === String(payload.matchId)) return true;
          if (payload.homeTeam && payload.awayTeam) {
            return (
              m.home_team.toLowerCase() === String(payload.homeTeam).toLowerCase() &&
              m.away_team.toLowerCase() === String(payload.awayTeam).toLowerCase()
            );
          }
          return false;
        });

        const targetId = matched ? String(matched.id) : payload.matchId ? String(payload.matchId) : '';
        if (!targetId) return;

        const nextHome =
          typeof payload.homeScore === 'number' ? payload.homeScore : matched?.home_score ?? 0;
        const nextAway =
          typeof payload.awayScore === 'number' ? payload.awayScore : matched?.away_score ?? 0;

        let side: 'home' | 'away' | 'both' =
          payload.scoringSide === 'home' || payload.scoringSide === 'away'
            ? payload.scoringSide
            : 'both';
        if (side === 'both' && matched) {
          const prevHome = matched.home_score ?? 0;
          const prevAway = matched.away_score ?? 0;
          if (nextHome > prevHome && nextAway === prevAway) side = 'home';
          else if (nextAway > prevAway && nextHome === prevHome) side = 'away';
        }

        if (typeof payload.homeScore === 'number' || typeof payload.awayScore === 'number') {
          setGoalScoreOverrides((prev) => ({
            ...prev,
            [targetId]: {
              home_score: nextHome,
              away_score: nextAway,
              minute: payload.minute ? String(payload.minute) : prev[targetId]?.minute,
            },
          }));
          prevScoresMapRef.current[targetId] = nextHome + nextAway;
          prevTeamScoresRef.current[targetId] = { home: nextHome, away: nextAway };
        }

        const homeName = matched?.home_team || payload.homeTeam || 'Home';
        const awayName = matched?.away_team || payload.awayTeam || 'Away';
        const scorerMeta =
          payload.minute || payload.scorer
            ? ` (${[payload.minute, payload.scorer].filter(Boolean).join(' ')})`
            : '';
        dispatchGoalVisualAndFeedback(
          targetId,
          side,
          `${homeName} ${nextHome} - ${nextAway} ${awayName}${scorerMeta}`
        );
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dispatchGoalVisualAndFeedback]);

  useEffect(() => {
    if (matches.length > 0) {
      let redCardLabel = '';
      for (const m of matches) {
        const h = m.home_score || 0;
        const a = m.away_score || 0;
        const sum = h + a;
        const prev = prevScoresMapRef.current[m.id];
        const prevTeam = prevTeamScoresRef.current[m.id];
        if (prev !== undefined && sum > prev) {
          const side: 'home' | 'away' | 'both' =
            prevTeam && h > prevTeam.home && a === prevTeam.away
              ? 'home'
              : prevTeam && a > prevTeam.away && h === prevTeam.home
              ? 'away'
              : 'both';
          const latestGoalEv = (m.match_events || [])
            .filter((e) => e.type === 'goal' || e.type === 'penalty' || e.type === 'own_goal')
            .slice(-1)[0];
          const scoredMatchLabel = latestGoalEv
            ? `${m.home_team} ${m.home_score ?? 0} - ${m.away_score ?? 0} ${m.away_team} (${latestGoalEv.minute} ${latestGoalEv.player || ''})`
            : `${m.home_team} ${m.home_score ?? 0} - ${m.away_score ?? 0} ${m.away_team}`;
          dispatchGoalVisualAndFeedback(String(m.id), side, scoredMatchLabel);
        }
        prevScoresMapRef.current[m.id] = sum;
        prevTeamScoresRef.current[m.id] = { home: h, away: a };

        const redCount = (m.match_events || []).filter((e) => e.type === 'red_card').length;
        const prevRed = prevRedCardsMapRef.current[m.id];
        if (prevRed !== undefined && redCount > prevRed) {
          const latestRedEv = (m.match_events || []).filter((e) => e.type === 'red_card').slice(-1)[0];
          redCardLabel = `${m.home_team} vs ${m.away_team} (${latestRedEv?.minute || ''} ${latestRedEv?.player || 'Red Card'})`;
        }
        prevRedCardsMapRef.current[m.id] = redCount;
      }

      if (redCardLabel) {
        if (audioChimeEnabled) playLiveEventChime('red_card');
        if (voiceCommentaryEnabled) {
          speakMatchCommentary({
            matchLabel: redCardLabel,
            minute: 'LIVE',
            category: 'red_card',
            text: `Red Card Alert! ${redCardLabel}`,
          });
        }
        toast.error(`RED CARD ALERT: ${redCardLabel}`);
      }
    }
  }, [matches, audioChimeEnabled, voiceCommentaryEnabled, dispatchGoalVisualAndFeedback]);

  // Filter matches based on date, country, competition, status tab, free stream, and search
  const filteredMatches = useMemo(() => {
    let result = matches;

    const targetDateIso = new Date(Date.now() + dateOffset * 86_400_000).toISOString().slice(0, 10);
    if (dateOffset < 0) {
      const exactDayMatches = result.filter((m) => String(m.match_date || '').slice(0, 10) === targetDateIso);
      if (exactDayMatches.length > 0) {
        result = exactDayMatches;
      } else {
        const finishedOnly = result.filter((m) => m.status === 'finished');
        if (finishedOnly.length > 0) result = finishedOnly;
      }
    } else if (dateOffset > 0) {
      const exactDayMatches = result.filter((m) => String(m.match_date || '').slice(0, 10) === targetDateIso);
      if (exactDayMatches.length > 0) {
        result = exactDayMatches;
      } else {
        const upcomingOnly = result.filter((m) => m.status === 'upcoming');
        if (upcomingOnly.length > 0) result = upcomingOnly;
      }
    }

    if (selectedCountry !== 'ALL') {
      result = result.filter((m) => m.country.toLowerCase() === selectedCountry.toLowerCase());
    }

    if (selectedLeague === 'top5') {
      result = result.filter((m) => isTop5League(m.league, m.competitionId));
    } else if (selectedLeague !== 'all') {
      const selLower = selectedLeague.toLowerCase();
      result = result.filter(
        (m) =>
          String(m.league ?? '').toLowerCase().includes(selLower) ||
          String(m.competitionId ?? '').toLowerCase() === selLower
      );
    }

    if (statusTab === 'live') {
      result = result.filter((m) => m.status === 'live' || m.status === 'halftime');
    } else if (statusTab === 'watchable') {
      result = result.filter((m) => {
        const b = getMatchBroadcastInfo({
          matchId: String(m.id ?? ''),
          homeTeam: m.home_team,
          awayTeam: m.away_team,
          league: m.league,
          regionId,
        });
        return b.isAvailableToWatch && (m.status === 'live' || m.status === 'halftime' || m.status === 'upcoming');
      });
    } else if (statusTab === 'pinned') {
      result = result.filter((m) => pinnedIds.includes(m.id));
    } else if (statusTab === 'upcoming') {
      result = result.filter((m) => m.status === 'upcoming');
    } else if (statusTab === 'finished') {
      result = result.filter((m) => m.status === 'finished');
    }

    if (freeStreamOnly) {
      result = result.filter((m) => {
        const b = getMatchBroadcastInfo({
          matchId: String(m.id ?? ''),
          homeTeam: m.home_team,
          awayTeam: m.away_team,
          league: m.league,
          regionId,
        });
        return b.hasFreeStream;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (m) =>
          String(m.home_team ?? '').toLowerCase().includes(q) ||
          String(m.away_team ?? '').toLowerCase().includes(q) ||
          String(m.league ?? '').toLowerCase().includes(q) ||
          String(m.country ?? '').toLowerCase().includes(q)
      );
    }

    return sortLiveFixtures(result) as EnrichedEngineFixture[];
  }, [
    matches,
    dateOffset,
    selectedCountry,
    selectedLeague,
    statusTab,
    pinnedIds,
    freeStreamOnly,
    searchQuery,
    regionId,
    sortLiveFixtures,
  ]);

  const activeInspectedMatch = useMemo(() => {
    if (selectedMatchId) {
      const found =
        filteredMatches.find((m) => String(m.id) === selectedMatchId) ||
        matches.find((m) => String(m.id) === selectedMatchId);
      if (found) return found;
    }
    return (
      filteredMatches.find((m) => m.status === 'live' || m.status === 'halftime') ||
      filteredMatches[0] ||
      matches[0] ||
      null
    );
  }, [selectedMatchId, filteredMatches, matches]);

  const liveCount = useMemo(
    () => matches.filter((m) => m.status === 'live' || m.status === 'halftime').length,
    [matches]
  );
  const watchableCount = useMemo(
    () => matches.filter((m) => m.status === 'live' || m.status === 'halftime' || m.status === 'upcoming').length,
    [matches]
  );
  const freeStreamCount = useMemo(
    () =>
      matches.filter((m) => {
        const b = getMatchBroadcastInfo({
          matchId: String(m.id),
          homeTeam: m.home_team,
          awayTeam: m.away_team,
          league: m.league,
          regionId,
        });
        return b.hasFreeStream;
      }).length,
    [matches, regionId]
  );
  const pinnedMatchesList = useMemo(
    () => matches.filter((m) => pinnedIds.includes(m.id)),
    [matches, pinnedIds]
  );
  const upcomingCount = useMemo(() => matches.filter((m) => m.status === 'upcoming').length, [matches]);
  const finishedCount = useMemo(() => matches.filter((m) => m.status === 'finished').length, [matches]);
  const top5Count = useMemo(
    () => matches.filter((m) => isTop5League(m.league, m.competitionId)).length,
    [matches]
  );
  const leagueMatchCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lg of prioritizedLeagues) {
      const idLower = lg.id.toLowerCase();
      const nameLower = lg.name.toLowerCase();
      let count = 0;
      for (const m of matches) {
        const mLeague = String(m.league ?? '').toLowerCase();
        const mId = String(m.competitionId ?? '').toLowerCase();
        if (mId === idLower || mLeague.includes(nameLower) || mLeague.includes(idLower)) {
          count += 1;
        }
      }
      counts.set(lg.id, count);
    }
    return counts;
  }, [matches, prioritizedLeagues]);
  const hasActiveFilters =
    selectedLeague !== 'all' || selectedCountry !== 'ALL' || searchQuery.trim() !== '';

  const groupedMatches = useMemo(() => {
    const groups: Record<string, EnrichedEngineFixture[]> = {};
    for (const match of filteredMatches) {
      const leagueKey = match.league || 'Other Competitions';
      if (!groups[leagueKey]) {
        groups[leagueKey] = [];
      }
      groups[leagueKey].push(match);
    }
    return groups;
  }, [filteredMatches]);

  const handleOpenWatchModal = (m: EnrichedEngineFixture) => {
    const s = getMatchStats(m);
    setWatchModalMatch({
      id: String(m.id),
      homeTeam: m.home_team,
      awayTeam: m.away_team,
      league: m.league,
      homeScore: m.home_score ?? 0,
      awayScore: m.away_score ?? 0,
      minute: m.minute ? `${m.minute}'` : m.status === 'halftime' ? 'HT' : m.status === 'finished' ? 'FT' : 'LIVE',
      status: m.status,
      homeXG: s.homeXG ?? 0,
      awayXG: s.awayXG ?? 0,
      homePossession: s.homePossession ?? 50,
      awayPossession: s.awayPossession ?? 50,
    });
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title="Live Football Centre — Real-Time Scores & Match Telemetry | PredictPro"
        description="Live football scores, match clocks, verified boxscore stats, lineups, and Poisson insights across global leagues including the Kenyan Premier League."
        canonical="/live-centre"
        keywords="live football centre, live football scores today, kenyan premier league live scores, expected goals live telemetry, match centre analytics"
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 sm:px-6 py-6 pb-20 max-w-7xl space-y-5" id="main-content">
        {/* Top Header & Sync Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#A7B2BE] font-medium flex-wrap">
              <span className="text-[#16C784] font-semibold">Live Football Centre</span>
              <span aria-hidden="true">·</span>
              <span>Central Football Data Engine</span>
              <span aria-hidden="true">·</span>
              {liveCount > 0 ? (
                <span aria-live="polite" className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-rose-400">
                  <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
                  {liveCount} Live Now
                </span>
              ) : (
                <span aria-live="polite" className="font-mono tabular-nums text-[#A7B2BE]">
                  0 Live Now · {upcomingCount} Upcoming · {finishedCount} Completed
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Live Football Centre &amp; Matchday Telemetry
            </h1>
            <div aria-live="polite" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A7B2BE] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#A7B2BE]">
                <Clock className="h-3 w-3 text-[#16C784] shrink-0" aria-hidden="true" />
                <span>
                  {isLiveFetching
                    ? 'Refreshing feed…'
                    : `Updated ${formatKickoff(lastSyncTime, { includeTimezone: true })}`}
                </span>
              </span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline text-[11px] text-[#A7B2BE]">60s refresh</span>
              {accuracyStats && accuracyStats.totalPredictions > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    data-testid="live-scores-accuracy-badge"
                    className="inline-flex items-center gap-1 text-[#16C784] font-semibold"
                  >
                    <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      {accuracyStats.overall.toFixed(1)}% ({accuracyStats.totalPredictions} audited)
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none flex-nowrap sm:flex-wrap pb-1 sm:pb-0">
            <div className="inline-flex shrink-0 rounded-lg border border-slate-800 bg-[#101820] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'split'
                    ? 'bg-[#16C784] text-[#080D12]'
                    : 'text-[#A7B2BE] hover:text-white'
                }`}
              >
                <Columns className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Split Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('multiplex')}
                className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'multiplex'
                    ? 'bg-[#16C784] text-[#080D12]'
                    : 'text-[#A7B2BE] hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Multiplex Grid</span>
              </button>
            </div>

            <Button
              variant={freeStreamOnly ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFreeStreamOnly((prev) => !prev)}
              className={`text-xs min-h-[44px] sm:min-h-0 sm:h-9 gap-1.5 font-semibold whitespace-nowrap ${
                freeStreamOnly
                  ? 'bg-[#16C784] hover:bg-[#16C784]/90 text-[#080D12] border-[#16C784]'
                  : 'bg-[#141E27] border-slate-800 text-slate-200 hover:bg-slate-800'
              }`}
              data-testid="free-stream-filter-toggle"
            >
              <Tv className={`h-3.5 w-3.5 ${freeStreamOnly ? 'text-[#080D12]' : 'text-[#16C784]'}`} aria-hidden="true" />
              <span>FTA Broadcast ({freeStreamCount})</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const next = !audioChimeEnabled;
                setAudioChimeEnabled(next);
                if (next) playLiveEventChime('goal');
              }}
              aria-label={audioChimeEnabled ? 'Mute goal chime' : 'Enable goal chime'}
              className="text-xs min-h-[44px] sm:min-h-0 sm:h-9 gap-1.5 font-semibold bg-[#141E27] border-slate-800 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              {audioChimeEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#A7B2BE]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{audioChimeEnabled ? 'Goal Chime' : 'Muted'}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const next = !voiceCommentaryEnabled;
                setVoiceCommentaryEnabled(next);
                if (next) {
                  const target = activeInspectedMatch || matches[0];
                  const intro = target
                    ? `Live Radio Commentary active. Tracking ${target.home_team} vs ${target.away_team} in ${target.league}.`
                    : 'PredictPro Live Radio Commentary is active.';
                  speakMatchCommentary(
                    {
                      matchLabel: target ? `${target.home_team} vs ${target.away_team}` : 'Live Slate',
                      minute: 'LIVE',
                      category: 'summary',
                      text: intro,
                    },
                    { forceSpeak: true }
                  );
                  toast.success('Voice Play-by-Play Commentary ON');
                } else {
                  stopSpeechCommentary();
                  toast.info('Voice Commentary Paused');
                }
              }}
              aria-label={voiceCommentaryEnabled ? 'Pause voice commentary' : 'Enable voice commentary'}
              className={`text-xs min-h-[44px] sm:min-h-0 sm:h-9 gap-1.5 font-semibold whitespace-nowrap ${
                voiceCommentaryEnabled
                  ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-600'
                  : 'bg-[#141E27] border-slate-800 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{voiceCommentaryEnabled ? 'Voice ON' : 'Voice'}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (pushAlertsEnabled) {
                  setPushAlertsEnabled(false);
                  toast.info('Browser goal notifications paused');
                  return;
                }
                const perm = await requestGoalPushPermission();
                if (perm === 'granted') {
                  setPushAlertsEnabled(true);
                  toast.success('Browser Goal Push Notifications Enabled');
                } else {
                  setPushAlertsEnabled(true);
                  toast.success('In-App Live Goal Alerts Enabled');
                }
              }}
              aria-label={pushAlertsEnabled ? 'Pause goal push notifications' : 'Enable goal alerts'}
              className="text-xs min-h-[44px] sm:min-h-0 sm:h-9 gap-1.5 font-semibold bg-[#141E27] border-slate-800 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
            >
              <Bell className={`h-3.5 w-3.5 ${pushAlertsEnabled ? 'text-[#F5B942]' : 'text-[#A7B2BE]'}`} aria-hidden="true" />
              <span className="hidden sm:inline">{pushAlertsEnabled ? 'Push ON' : 'Alerts'}</span>
            </Button>

            <div className="flex items-center gap-1.5 px-2.5 min-h-[44px] sm:min-h-0 sm:h-9 rounded-md border border-slate-800 bg-[#141E27] text-xs font-semibold">
              <Send className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">Telegram</span>
              <Switch
                checked={autoAlertsEnabled}
                onCheckedChange={(checked) => {
                  setAutoAlertsEnabled(checked);
                  toast.success(
                    checked
                      ? `Live score alerts enabled for ${telegramChatId}`
                      : 'Telegram live auto-alerts paused'
                  );
                }}
                aria-label="Toggle Telegram live score alerts"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => refresh()}
              disabled={loading || isLiveFetching}
              className="text-xs min-h-[44px] sm:min-h-0 sm:h-9 gap-1.5 font-semibold bg-[#141E27] border-slate-800 text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading || isLiveFetching ? 'animate-spin text-[#16C784]' : ''}`} aria-hidden="true" />
              <span>{isLiveFetching ? 'Syncing...' : 'Refresh'}</span>
            </Button>
          </div>
        </div>

        {/* 5-Day Matchday Date Ribbon */}
        <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl border border-slate-800 bg-[#101820] overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5">
            {dateRibbonOptions.map((item) => {
              const active = dateOffset === item.offset;
              return (
                <button
                  key={item.offset}
                  type="button"
                  onClick={() => {
                    setDateOffset(item.offset);
                    if (item.offset < 0) setStatusTab('finished');
                    else if (item.offset > 0) setStatusTab('upcoming');
                    else setStatusTab('all');
                  }}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#16C784] text-[#080D12] font-black'
                      : 'text-[#A7B2BE] hover:text-white hover:bg-[#141E27] font-semibold'
                  }`}
                >
                  <span>{item.shortDay}</span>
                  <span className={`text-[10px] ${active ? 'text-[#080D12]/80' : 'text-[#A7B2BE]'}`}>
                    {item.dateLabel}
                  </span>
                  {item.isToday && liveCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-rose-600 text-white">
                      {liveCount} LIVE
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2 pr-2 text-[11px] font-mono text-[#A7B2BE]">
            <Activity className="h-3.5 w-3.5 text-[#16C784]" />
            <span>Click any match row to inspect lineups, stats &amp; probability split</span>
          </div>
        </div>

        {/* Honest Live Radar (only mounts when genuine live matches are active) */}
        <Suspense fallback={null}>
          <LiveMomentumRadar />
        </Suspense>

        {/* Honest Live Status Notice when no live games are in-play */}
        {!loading && liveCount === 0 && (
          <div className="px-4 py-3 rounded-xl border border-slate-800 bg-[#101820] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#A7B2BE]">
              <Activity className="h-4 w-4 text-[#F5B942] shrink-0" />
              <span>
                <strong className="text-white">No live matches currently in-play.</strong>{' '}
                Showing {upcomingCount} upcoming scheduled fixtures and {finishedCount} completed results across supported leagues.
              </span>
            </div>
            <Link
              to="/match-centre"
              className="font-bold text-[#16C784] hover:underline whitespace-nowrap shrink-0"
            >
              Open Match Analytics Centre →
            </Link>
          </div>
        )}

        {/* Pinned Multi-Match Watchlist Strip */}
        {pinnedMatchesList.length > 0 && (
          <div
            className="p-3.5 rounded-xl border border-[#F5B942]/30 bg-[#F5B942]/5 space-y-2.5"
            data-testid="pinned-watchlist-strip"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F5B942]">
                <Star className="h-3.5 w-3.5 fill-[#F5B942]" />
                <span>Pinned Watchlist ({pinnedMatchesList.length})</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPinnedIds([]);
                  try {
                    localStorage.removeItem(PINNED_STORAGE_KEY);
                  } catch {
                    // ignore
                  }
                }}
                className="text-[11px] text-[#A7B2BE] hover:text-white underline cursor-pointer"
              >
                Clear All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {pinnedMatchesList.map((pm) => {
                const pStats = getMatchStats(pm);
                const pmHasGoal = Boolean(recentGoalIds[pm.id]);
                return (
                  <div
                    key={pm.id}
                    onClick={() => {
                      setSelectedMatchId(String(pm.id));
                      setExpandedId(expandedId === pm.id ? null : pm.id);
                    }}
                    className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      pmHasGoal
                        ? 'border-[#16C784] bg-[#16C784]/10'
                        : 'border-slate-800 bg-[#141E27] hover:border-[#16C784]/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-bold truncate">{pm.home_team}</div>
                          <div className="text-xs font-bold truncate">{pm.away_team}</div>
                        </div>
                        <div className="px-2 py-0.5 rounded-md border border-slate-800 bg-[#080D12] font-mono text-xs font-black tabular-nums shrink-0 text-center">
                          <div>{pm.home_score ?? '–'}</div>
                          <div>{pm.away_score ?? '–'}</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#A7B2BE] pt-0.5 font-mono">
                        <span>
                          {pStats.homeXG !== null && pStats.awayXG !== null
                            ? `xG ${pStats.homeXG.toFixed(2)}–${pStats.awayXG.toFixed(2)}`
                            : pm.league}
                        </span>
                        <span>{pm.minute ? `${pm.minute}'` : String(pm.status ?? 'UPCOMING').toUpperCase()}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Saved Favourites & Quick Matchday Alerts Strip */}
        <SavedFavoritesBar
          tone="dark"
          activeLeague={selectedLeague}
          activeSearch={searchQuery}
          onSelectLeague={(nextLeague) => setSelectedLeague(nextLeague)}
          onSelectTeam={(nextTeam) => setSearchQuery(nextTeam)}
        />

        {/* Status Tab Navigation + Country + Search Filters */}
        <div className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Status Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#101820] border border-slate-800 w-full lg:w-auto overflow-x-auto scrollbar-none">
              {[
                { id: 'all', label: `All (${matches.length})`, activeClass: 'bg-[#141E27] text-white' },
                { id: 'live', label: `Live Now (${liveCount})`, activeClass: 'bg-rose-600 text-white' },
                { id: 'upcoming', label: `Upcoming (${upcomingCount})`, activeClass: 'bg-[#141E27] text-white' },
                { id: 'finished', label: `Completed (${finishedCount})`, activeClass: 'bg-[#141E27] text-white' },
                { id: 'watchable', label: `Broadcast (${watchableCount})`, activeClass: 'bg-[#16C784] text-[#080D12]' },
                { id: 'pinned', label: `Pinned (${pinnedIds.length})`, activeClass: 'bg-[#F5B942] text-[#080D12]' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id as typeof statusTab)}
                  data-testid={`status-tab-${tab.id}`}
                  className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-md text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    statusTab === tab.id ? tab.activeClass : 'text-[#A7B2BE] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <select
                aria-label="Filter by country"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="min-h-[44px] sm:h-9 rounded-md border border-slate-800 bg-[#141E27] px-2.5 text-xs font-semibold text-white"
              >
                <option value="ALL">All Countries ({countries.length})</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#A7B2BE]" aria-hidden="true" />
                <Input
                  type="text"
                  aria-label="Search club, league, or country"
                  placeholder="Search club, league, or country..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 text-xs min-h-[44px] sm:h-9 bg-[#141E27] border-slate-800 text-white placeholder:text-[#A7B2BE]"
                />
              </div>
            </div>
          </div>

          {/* Competition Horizontal Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <Button
              size="sm"
              variant={selectedLeague === 'all' ? 'default' : 'outline'}
              onClick={() => setSelectedLeague('all')}
              className={`text-xs min-h-[44px] sm:min-h-0 sm:h-7 px-2.5 font-semibold shrink-0 whitespace-nowrap ${
                selectedLeague === 'all'
                  ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90'
                  : 'bg-[#141E27] border-slate-800 text-[#A7B2BE] hover:text-white'
              }`}
            >
              <span>All Competitions</span>
              <span className="ml-1 font-mono tabular-nums opacity-75">({matches.length})</span>
            </Button>
            <Button
              size="sm"
              variant={selectedLeague === 'top5' ? 'default' : 'outline'}
              onClick={() => setSelectedLeague(selectedLeague === 'top5' ? 'all' : 'top5')}
              data-testid="live-filter-top5-btn"
              className={`text-xs min-h-[44px] sm:min-h-0 sm:h-7 px-2.5 font-semibold shrink-0 whitespace-nowrap ${
                selectedLeague === 'top5'
                  ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90'
                  : 'bg-[#141E27] border-slate-800 text-[#A7B2BE] hover:text-white'
              }`}
            >
              <span>Top 5 Leagues</span>
              <span className="ml-1 font-mono tabular-nums opacity-75">({top5Count})</span>
            </Button>
            {prioritizedLeagues.map((lg) => {
              const isSelected =
                selectedLeague.toLowerCase() === lg.id.toLowerCase() ||
                selectedLeague.toLowerCase() === lg.name.toLowerCase();
              const count = leagueMatchCounts.get(lg.id) ?? 0;
              return (
                <Button
                  key={lg.id}
                  size="sm"
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={() => setSelectedLeague(isSelected ? 'all' : lg.id)}
                  className={`text-xs min-h-[44px] sm:min-h-0 sm:h-7 px-2.5 gap-1.5 font-semibold shrink-0 whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90'
                      : 'bg-[#141E27] border-slate-800 text-[#A7B2BE] hover:text-white'
                  }`}
                >
                  <CompetitionLogo league={lg.id} size="xs" />
                  <span>{lg.name}</span>
                  {count > 0 && (
                    <span className="font-mono tabular-nums opacity-75">({count})</span>
                  )}
                </Button>
              );
            })}
            {hasActiveFilters && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedLeague('all');
                  setSelectedCountry('ALL');
                  setSearchQuery('');
                }}
                data-testid="live-clear-filters-btn"
                className="text-xs min-h-[44px] sm:min-h-0 sm:h-7 px-2.5 gap-1 font-semibold shrink-0 whitespace-nowrap border-amber-500/40 bg-amber-500/10 text-[#F5B942] hover:bg-amber-500/20"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Clear filter</span>
              </Button>
            )}
          </div>
        </div>

        {/* Provider Error Notice */}
        {liveError && (
          <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3 text-amber-200 text-xs">
            <ShieldAlert className="h-5 w-5 text-[#F5B942] mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">Live Feed Connectivity Notice</p>
              <p className="mt-0.5 text-[#A7B2BE]">
                Unable to reach the live engine endpoint cleanly. Cached fixture schedules remain visible below.
              </p>
            </div>
          </div>
        )}

        {/* VIEW MODE 2: MULTIPLEX GRID */}
        {viewMode === 'multiplex' && !loading && filteredMatches.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Multi-Match Inspector Grid
              </h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setViewMode('split')}
                className="h-8 text-xs font-bold bg-[#141E27] border-slate-800 text-white"
              >
                Return to Split Scoreboard
              </Button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredMatches.slice(0, 6).map((m) => (
                <Suspense key={m.id} fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
                  <LiveMatchCenterInspector
                    match={m}
                    stats={getMatchStats(m)}
                    liveTickSeconds={liveTickSeconds}
                    isPinned={pinnedIds.includes(m.id)}
                    hasRecentGoal={Boolean(recentGoalIds[m.id])}
                    recentGoalSide={recentGoalSides[m.id]}
                    onTogglePin={() => togglePinMatch(m.id, `${m.home_team} vs ${m.away_team}`)}
                    onOpenWatchModal={() => handleOpenWatchModal(m)}
                    onOpenAiPulse={() => handleOpenInPlayPulse(m)}
                  />
                </Suspense>
              ))}
            </div>
          </div>
        )}

        {/* VIEW MODE 1: SPLIT-SCREEN SCOREBOARD + MATCH INSPECTOR */}
        {viewMode === 'split' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 7 COLUMNS: Competition-Grouped Scoreboard */}
            <div className="lg:col-span-7 space-y-5">
              {loading ? (
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-8 w-48 rounded-lg bg-[#141E27]" />
                      <div className="h-20 rounded-xl border border-slate-800 bg-[#101820] animate-pulse" />
                      <div className="h-20 rounded-xl border border-slate-800 bg-[#101820] animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : Object.keys(groupedMatches).length === 0 ? (
                <div className="text-center py-16 rounded-2xl border border-slate-800 bg-[#101820] p-8 space-y-4">
                  <Calendar className="h-12 w-12 mx-auto text-[#A7B2BE]" />
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-white">No Matches Matching Selected Filters</h3>
                    <p className="text-xs text-[#A7B2BE] max-w-sm mx-auto">
                      Switch back to &quot;All&quot; or reset competition and country filters to inspect active fixtures.
                    </p>
                  </div>
                  <div className="flex gap-2 justify-center">
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-[#141E27] border-slate-700 text-white"
                      onClick={() => {
                        setSelectedLeague('all');
                        setSelectedCountry('ALL');
                        setStatusTab('all');
                        setDateOffset(0);
                        setFreeStreamOnly(false);
                        setSearchQuery('');
                      }}
                    >
                      Reset Filters
                    </Button>
                    <Link to="/match-centre">
                      <Button size="sm" className="bg-[#16C784] text-[#080D12] font-bold">
                        Open Match Centre
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedMatches).map(([leagueName, leagueFixtures]) => {
                    const regionalMeta = getLeagueBadge(leagueName);
                    const isCollapsed = Boolean(collapsedLeagues[leagueName]);
                    const leagueCountry = leagueFixtures[0]?.country;

                    return (
                      <div
                        key={leagueName}
                        className="rounded-2xl border border-slate-800 bg-[#101820] overflow-hidden"
                      >
                        <div
                          onClick={() =>
                            setCollapsedLeagues((prev) => ({
                              ...prev,
                              [leagueName]: !prev[leagueName],
                            }))
                          }
                          className="px-4 py-2.5 bg-[#141E27] border-b border-slate-800 flex items-center justify-between cursor-pointer hover:bg-slate-800/70 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CompetitionLogo league={leagueName} size="sm" className="shrink-0" />
                            <h2 className="font-extrabold text-xs sm:text-sm text-white truncate">
                              {leagueName}
                            </h2>
                            {leagueCountry && (
                              <span className="text-[11px] text-[#A7B2BE] hidden sm:inline">
                                · {leagueCountry}
                              </span>
                            )}
                            {regionalMeta.badgeLabel && (
                              <span className="text-[10px] font-semibold text-[#16C784] hidden md:inline">
                                · {regionalMeta.badgeLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                              {leagueFixtures.length} {leagueFixtures.length === 1 ? 'match' : 'matches'}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 text-[#A7B2BE] transition-transform duration-150 ${
                                isCollapsed ? '' : 'rotate-180'
                              }`}
                            />
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="divide-y divide-slate-800/80">
                            {leagueFixtures.map((m) => {
                              const isLive = m.status === 'live' || m.status === 'halftime';
                              const isFinished = m.status === 'finished';
                              const isExpanded = expandedId === m.id;
                              const isInspected = activeInspectedMatch?.id === m.id;
                              const isPinned = pinnedIds.includes(m.id);
                              const hasRecentGoal = Boolean(recentGoalIds[m.id]);
                              const recentGoalSide = recentGoalSides[m.id];
                              const stats = getMatchStats(m);
                              const broadcastInfo = getMatchBroadcastInfo({
                                matchId: String(m.id),
                                homeTeam: m.home_team,
                                awayTeam: m.away_team,
                                league: m.league,
                                regionId,
                              });

                              const parsedMin = parseInt(String(m.minute ?? '').replace(/\D/g, ''), 10);
                              const liveClockLabel =
                                m.status === 'halftime' || String(m.minute).toUpperCase() === 'HT'
                                  ? 'HT'
                                  : Number.isFinite(parsedMin) && parsedMin > 0
                                  ? `${parsedMin}:${String((liveTickSeconds + parsedMin) % 60).padStart(2, '0')}'`
                                  : 'LIVE';

                              const homeRedCards = stats.events.filter(
                                (e) => e.team === 'home' && e.type === 'red_card'
                              ).length;
                              const awayRedCards = stats.events.filter(
                                (e) => e.team === 'away' && e.type === 'red_card'
                              ).length;

                              const matchTitle = `${m.home_team} vs ${m.away_team}`;

                              return (
                                <div
                                  key={m.id}
                                  onClick={() => setSelectedMatchId(String(m.id))}
                                  className={`p-3 transition-colors cursor-pointer ${
                                    hasRecentGoal
                                      ? 'bg-[#16C784]/15 ring-1 ring-inset ring-[#16C784]/50'
                                      : isInspected
                                      ? 'bg-[#141E27] ring-1 ring-inset ring-[#16C784]/40'
                                      : isLive
                                      ? 'bg-rose-500/[0.04] hover:bg-[#141E27]/80'
                                      : 'hover:bg-[#141E27]/60'
                                  }`}
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                    {/* Left: Pin + Status Clock + Teams & Scores */}
                                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          togglePinMatch(m.id, matchTitle);
                                        }}
                                        className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                                          isPinned
                                            ? 'text-[#F5B942] bg-[#F5B942]/10'
                                            : 'text-slate-500 hover:text-[#F5B942]'
                                        }`}
                                        aria-label={isPinned ? `Unpin ${matchTitle}` : `Pin ${matchTitle}`}
                                      >
                                        <Star className={`h-3.5 w-3.5 ${isPinned ? 'fill-[#F5B942]' : ''}`} />
                                      </button>

                                      <div className="w-20 shrink-0 text-center">
                                        {isLive ? (
                                          <span className="inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-mono font-black tabular-nums w-full">
                                            <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" aria-hidden="true" />
                                            {liveClockLabel}
                                          </span>
                                        ) : isFinished ? (
                                          <span className="inline-block px-2 py-0.5 rounded bg-[#080D12] border border-slate-800 text-[#16C784] text-[10px] font-mono font-bold">
                                            FT
                                          </span>
                                        ) : (
                                          <span className="inline-block px-1.5 py-0.5 rounded bg-[#080D12] border border-slate-800 text-[#F5B942] text-[10px] font-mono font-semibold tabular-nums">
                                            {formatKickoff(m.match_date)}
                                          </span>
                                        )}
                                      </div>

                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex items-stretch justify-between gap-2">
                                          <div className="flex-1 min-w-0 space-y-1">
                                            <div className="flex items-center justify-between gap-2">
                                              <div className="flex items-center gap-1.5 min-w-0">
                                                <TeamLogo team={m.home_team} logoUrl={m.home_logo} size="xs" />
                                                <span
                                                  className={`text-xs sm:text-sm font-bold truncate ${
                                                    (m.home_score ?? 0) > (m.away_score ?? 0)
                                                      ? 'text-white font-black'
                                                      : 'text-slate-200'
                                                  }`}
                                                >
                                                  {m.home_team}
                                                </span>
                                                {homeRedCards > 0 && (
                                                  <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-mono font-black">
                                                    {homeRedCards} RC
                                                  </span>
                                                )}
                                              </div>
                                              {stats.homeXG !== null && (
                                                <span className="text-[10px] font-mono tabular-nums text-[#16C784] hidden sm:inline shrink-0">
                                                  {stats.homeXG.toFixed(2)} xG
                                                </span>
                                              )}
                                            </div>

                                            <div className="flex items-center justify-between gap-2">
                                              <div className="flex items-center gap-1.5 min-w-0">
                                                <TeamLogo team={m.away_team} logoUrl={m.away_logo} size="xs" />
                                                <span
                                                  className={`text-xs sm:text-sm font-bold truncate ${
                                                    (m.away_score ?? 0) > (m.home_score ?? 0)
                                                      ? 'text-white font-black'
                                                      : 'text-slate-200'
                                                  }`}
                                                >
                                                  {m.away_team}
                                                </span>
                                                {awayRedCards > 0 && (
                                                  <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-mono font-black">
                                                    {awayRedCards} RC
                                                  </span>
                                                )}
                                              </div>
                                              {stats.awayXG !== null && (
                                                <span className="text-[10px] font-mono tabular-nums text-[#F5B942] hidden sm:inline shrink-0">
                                                  {stats.awayXG.toFixed(2)} xG
                                                </span>
                                              )}
                                            </div>
                                          </div>

                                          <div
                                            data-testid={`live-score-container-${m.id}`}
                                            data-goal-alert={hasRecentGoal ? 'true' : 'false'}
                                            className={`flex flex-col justify-between items-center min-w-[2.25rem] px-2 py-0.5 rounded-lg border font-mono text-sm font-black tabular-nums shrink-0 ${
                                              hasRecentGoal
                                                ? 'border-[#16C784] bg-[#16C784]/20 text-emerald-200 animate-goal-score-pulse'
                                                : isLive
                                                ? 'border-rose-500/40 bg-rose-500/10 text-white'
                                                : 'border-slate-800 bg-[#080D12] text-white'
                                            }`}
                                          >
                                            <span>{m.home_score ?? (isFinished || isLive ? 0 : '–')}</span>
                                            <span>{m.away_score ?? (isFinished || isLive ? 0 : '–')}</span>
                                          </div>
                                        </div>

                                        {/* Subline: Verified possession bar or event/date summary */}
                                        <div className="flex items-center gap-2 pt-0.5 text-[10px] text-[#A7B2BE]">
                                          {stats.homeMomentum !== null && stats.awayMomentum !== null && (
                                            <div className="h-1 w-16 rounded-full bg-slate-800 overflow-hidden flex shrink-0">
                                              <div style={{ width: `${stats.homeMomentum}%` }} className="bg-[#16C784]" />
                                              <div style={{ width: `${stats.awayMomentum}%` }} className="bg-[#F5B942]" />
                                            </div>
                                          )}
                                          <span className="truncate">
                                            {stats.events.length > 0
                                              ? `${stats.events[stats.events.length - 1].minute} ${stats.events[stats.events.length - 1].text}`
                                              : `${new Date(m.match_date).toLocaleDateString()} · ${stats.momentumLabel}`}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Right: Model Split + Watch + Analysis Link */}
                                    <div className="flex items-center justify-between sm:justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/70 shrink-0">
                                      <div className="flex items-center gap-1" aria-label="Bivariate outcome probabilities">
                                        {[
                                          { code: '1', prob: stats.homeProb },
                                          { code: 'X', prob: stats.drawProb },
                                          { code: '2', prob: stats.awayProb },
                                        ].map((item) => (
                                          <span
                                            key={item.code}
                                            className="px-1.5 py-1 rounded border border-slate-800 bg-[#080D12] text-[10px] font-mono tabular-nums text-white font-bold flex items-center gap-1"
                                          >
                                            <span className="text-[#A7B2BE]">{item.code}</span>
                                            <span>{item.prob}%</span>
                                          </span>
                                        ))}
                                      </div>

                                      <Button
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenWatchModal(m);
                                        }}
                                        className="min-h-[44px] sm:min-h-0 sm:h-7 text-[11px] px-2.5 gap-1 font-bold bg-[#16C784] hover:bg-[#16C784]/90 text-[#080D12]"
                                        title={`Broadcast guide: ${broadcastInfo.primaryBroadcaster.name}`}
                                        data-testid={`watch-live-btn-${m.id}`}
                                      >
                                        <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                                        <span className="hidden xl:inline">Watch</span>
                                      </Button>

                                      <Link
                                        to={`/match-centre?id=${encodeURIComponent(String(m.id))}`}
                                        onClick={(e) => e.stopPropagation()}
                                        className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 sm:h-7 px-2.5 rounded-md border border-slate-800 bg-[#080D12] hover:border-[#16C784]/60 text-[11px] font-bold text-[#16C784] whitespace-nowrap"
                                      >
                                        <span>Analyze</span>
                                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                      </Link>

                                      <Button
                                        size="sm"
                                        variant={isExpanded ? 'secondary' : 'outline'}
                                        aria-label={isExpanded ? `Collapse quick inspector for ${matchTitle}` : `Inspect ${matchTitle}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedMatchId(String(m.id));
                                          setExpandedId(isExpanded ? null : m.id);
                                        }}
                                        className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-7 text-[11px] px-2 gap-1 font-semibold lg:hidden bg-[#080D12] border-slate-800 text-white"
                                      >
                                        <Crosshair className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
                                      </Button>
                                    </div>
                                  </div>

                                  {isExpanded && (
                                    <div
                                      className="mt-3 pt-3 border-t border-slate-800 lg:hidden"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
                                        <LiveMatchCenterInspector
                                          match={m}
                                          stats={stats}
                                          liveTickSeconds={liveTickSeconds}
                                          isPinned={isPinned}
                                          hasRecentGoal={hasRecentGoal}
                                          recentGoalSide={recentGoalSide}
                                          onTogglePin={() => togglePinMatch(m.id, matchTitle)}
                                          onOpenWatchModal={() => handleOpenWatchModal(m)}
                                          onOpenAiPulse={() => handleOpenInPlayPulse(m)}
                                          onClose={() => setExpandedId(null)}
                                        />
                                      </Suspense>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <AdBannerCardFooter className="rounded-xl border border-slate-800 bg-[#101820] text-white" />

              {/* Interactive Poisson & Game-State Decay Simulator */}
              <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
                <InPlayXgMomentumEngine
                  key={activeInspectedMatch?.id || 'default'}
                  compact
                  fixture={
                    activeInspectedMatch
                      ? {
                          homeTeam: activeInspectedMatch.home_team,
                          awayTeam: activeInspectedMatch.away_team,
                          league: activeInspectedMatch.league,
                          initialMinute:
                            Number(String(activeInspectedMatch.minute || '45').replace(/\D/g, '')) || 45,
                          initialHomeGoals: activeInspectedMatch.home_score ?? 0,
                          initialAwayGoals: activeInspectedMatch.away_score ?? 0,
                        }
                      : undefined
                  }
                />
              </Suspense>
            </div>

            {/* RIGHT 5 COLUMNS: Sticky Desktop Match Inspector */}
            <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
              {activeInspectedMatch ? (
                <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
                  <LiveMatchCenterInspector
                    match={activeInspectedMatch}
                    stats={getMatchStats(activeInspectedMatch)}
                    liveTickSeconds={liveTickSeconds}
                    isPinned={pinnedIds.includes(activeInspectedMatch.id)}
                    hasRecentGoal={Boolean(recentGoalIds[activeInspectedMatch.id])}
                    recentGoalSide={recentGoalSides[activeInspectedMatch.id]}
                    onTogglePin={() =>
                      togglePinMatch(
                        activeInspectedMatch.id,
                        `${activeInspectedMatch.home_team} vs ${activeInspectedMatch.away_team}`
                      )
                    }
                    onOpenWatchModal={() => handleOpenWatchModal(activeInspectedMatch)}
                    onOpenAiPulse={() => handleOpenInPlayPulse(activeInspectedMatch)}
                  />
                </Suspense>
              ) : (
                <div className="rounded-2xl border border-slate-800 bg-[#101820] p-6 text-center text-xs text-[#A7B2BE]">
                  Select any match on the scoreboard to inspect official lineups, verified boxscore telemetry, and probability splits.
                </div>
              )}

              <AdBannerSidebar className="hidden lg:block" />
            </div>
          </div>
        )}

        {watchModalMatch && (
          <Suspense fallback={null}>
            <LiveStreamHubModal
              match={watchModalMatch}
              regionId={regionId}
              onClose={() => setWatchModalMatch(null)}
            />
          </Suspense>
        )}

        {/* Gemini AI Tactical Tempo Dialog */}
        <Dialog open={!!inplayMatch} onOpenChange={(open) => !open && setInplayMatch(null)}>
          <DialogContent className="sm:max-w-md bg-[#101820] border-slate-800 text-white">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-md bg-[#16C784]/15 text-[#16C784]">
                  <Activity className="h-4 w-4" />
                </span>
                <DialogTitle className="text-base font-bold">
                  {inplayMatch ? `${inplayMatch.home_team} vs ${inplayMatch.away_team}` : 'Match Tempo Analysis'}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-[#A7B2BE]">
                {inplayMatch?.league} · Status:{' '}
                {inplayMatch?.minute ? `${inplayMatch.minute}'` : inplayMatch?.status?.toUpperCase()}
                {inplayMatch?.home_score != null && ` · Score: ${inplayMatch.home_score} – ${inplayMatch.away_score}`}
              </DialogDescription>
            </DialogHeader>

            {loadingInplay ? (
              <div className="py-8 text-center space-y-3">
                <Sparkles className="h-7 w-7 animate-spin mx-auto text-[#16C784]" />
                <p className="text-xs font-semibold text-[#A7B2BE]">
                  Generating non-gambling tactical tempo evaluation...
                </p>
              </div>
            ) : inplayResult ? (
              <div className="space-y-4 pt-2">
                <div className="p-3.5 rounded-xl border border-slate-800 bg-[#141E27] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#16C784] flex items-center gap-1.5">
                      <Flame className="h-4 w-4 text-[#F5B942]" />
                      {inplayResult.game_phase}
                    </span>
                    <Badge variant="outline" className="text-[11px] bg-[#080D12] border-slate-700 text-white">
                      Tempo Index: {inplayResult.pressure_index}%
                    </Badge>
                  </div>

                  <div className="bg-[#080D12] p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-[#A7B2BE] uppercase tracking-wider font-semibold">
                        Primary Tactical Trend
                      </p>
                      <p className="text-sm font-black text-white">{inplayResult.inplay_tip}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-[#A7B2BE] uppercase tracking-wider font-semibold">
                        Model Confidence
                      </p>
                      <p className="text-sm font-black font-mono tabular-nums text-[#16C784]">
                        {inplayResult.confidence}%
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#A7B2BE] leading-relaxed">
                    {inplayResult.tactical_pulse}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-[#A7B2BE] pt-1 border-t border-slate-800">
                    <span>Projected Trajectory:</span>
                    <span className="font-bold font-mono text-white">{inplayResult.projected_final_score}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleSendInPlayTelegramAlert}
                    disabled={sendingTelegramAlert}
                    className="flex-1 text-xs font-semibold gap-1.5 bg-sky-600 hover:bg-sky-700 text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingTelegramAlert ? 'Sending...' : 'Share to Telegram'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs font-semibold bg-[#141E27] border-slate-700 text-white"
                    onClick={() => setInplayMatch(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>
        <div className="container mx-auto max-w-7xl px-4 pb-6">
          <TelegramPromoBanner
            shareUrl="https://www.predictpro.guru/live"
            shareTitle="Live football scores, momentum & xG trackers on PredictPro"
            campaign="live_scores"
            message="Follow live kickoff updates on Telegram or share the live scoreboard on WhatsApp."
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
