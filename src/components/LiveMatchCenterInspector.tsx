import React, { useState, useMemo } from 'react';
import { ApiFootballLiveFixture } from '@/hooks/useFootballData';
import { TeamLogo } from '@/components/TeamLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { LivePitchVisualizer } from '@/components/LivePitchVisualizer';
import { MatchDeepSummaryPanel } from '@/components/MatchDeepSummaryPanel';
import { PostMatchGeminiSummary } from '@/components/PostMatchGeminiSummary';
import { useEngineMatchCentre } from '@/hooks/useFootballEngine';
import { slugifyEntity } from '@/lib/footballEngineTypes';
import { Button } from '@/components/ui/button';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  Crosshair,
  Info,
  Play,
  Sparkles,
  Star,
  Trophy,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { speakMatchCommentary } from '@/services/liveCommentaryPushService';

export interface ComputedLiveStats {
  homePossession: number | null;
  awayPossession: number | null;
  homeShots: number | null;
  awayShots: number | null;
  homeOnTarget: number | null;
  awayOnTarget: number | null;
  homeCorners: number | null;
  awayCorners: number | null;
  homeFouls: number | null;
  awayFouls: number | null;
  homeXG: number | null;
  awayXG: number | null;
  hasBoxscoreTelemetry: boolean;
  homeProb: number;
  drawProb: number;
  awayProb: number;
  projectedOutcome?: string;
  homeMomentum: number | null;
  awayMomentum: number | null;
  momentumLabel: string;
  goalThreatIndex: number | null;
  isHighGoalThreat: boolean;
  events: Array<{
    minute: string;
    type: string;
    team: 'home' | 'away';
    text: string;
    player?: string;
    detailText?: string;
  }>;
}

interface LiveMatchCenterInspectorProps {
  match: ApiFootballLiveFixture;
  stats: ComputedLiveStats;
  liveTickSeconds: number;
  isPinned: boolean;
  hasRecentGoal?: boolean;
  recentGoalSide?: 'home' | 'away' | 'both';
  onTogglePin: () => void;
  onOpenWatchModal: () => void;
  onOpenAiPulse: () => void;
  onClose?: () => void;
}

export const LiveMatchCenterInspector: React.FC<LiveMatchCenterInspectorProps> = ({
  match,
  stats,
  liveTickSeconds,
  isPinned,
  hasRecentGoal = false,
  recentGoalSide,
  onTogglePin,
  onOpenWatchModal,
  onOpenAiPulse,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'incidents' | 'pitch' | 'stats' | 'lineups' | 'table'>('incidents');
  const [lineupSide, setLineupSide] = useState<'both' | 'home' | 'away'>('both');

  const { data: matchCentreResp, isLoading: loadingDossier } = useEngineMatchCentre(
    String(match.id),
    match.league_id || match.league
  );
  const dossier = matchCentreResp?.data ?? null;

  const isLive = match.status === 'live' || match.status === 'halftime';
  const isFinished = match.status === 'finished';

  const parsedMinuteNum = useMemo(() => {
    const raw = String(match.minute ?? '').replace(/\D/g, '');
    const n = parseInt(raw, 10);
    return !isNaN(n) && n > 0 ? n : null;
  }, [match.minute]);

  const formattedLiveClock = useMemo(() => {
    if (match.status === 'halftime' || String(match.minute).toUpperCase() === 'HT') return 'HT 45:00';
    if (isFinished) return 'FT 90:00';
    if (!isLive) return 'PRE-MATCH';
    if (parsedMinuteNum === null) return 'LIVE';
    const secStr = String(liveTickSeconds % 60).padStart(2, '0');
    return `${parsedMinuteNum}:${secStr}'`;
  }, [match.status, match.minute, isFinished, isLive, liveTickSeconds, parsedMinuteNum]);

  const htScore = useMemo(() => {
    if (!isLive && !isFinished) return null;
    if (stats.events.length === 0) return null;
    let h = 0;
    let a = 0;
    for (const ev of stats.events) {
      if (ev.type === 'goal' || ev.type === 'penalty' || ev.type === 'own_goal') {
        const min = parseInt(String(ev.minute).replace(/\D/g, ''), 10) || 0;
        if (min > 0 && min <= 45) {
          if (ev.team === 'home') h++;
          else a++;
        }
      }
    }
    return `${h} – ${a}`;
  }, [stats.events, isLive, isFinished]);

  const telemetryRows = useMemo(() => {
    if (!stats.hasBoxscoreTelemetry) return [];
    const rows: Array<{
      label: string;
      home: number;
      away: number;
      isDecimal?: boolean;
      suffix?: string;
      highlight?: boolean;
    }> = [];

    if (stats.homeXG !== null && stats.awayXG !== null) {
      rows.push({
        label: 'Expected Goals (xG)',
        home: stats.homeXG,
        away: stats.awayXG,
        isDecimal: true,
        highlight: true,
      });
    }
    if (stats.homePossession !== null && stats.awayPossession !== null) {
      rows.push({
        label: 'Ball Possession',
        home: stats.homePossession,
        away: stats.awayPossession,
        suffix: '%',
        highlight: true,
      });
    }
    if (stats.homeShots !== null && stats.awayShots !== null) {
      rows.push({ label: 'Total Shots', home: stats.homeShots, away: stats.awayShots });
    }
    if (stats.homeOnTarget !== null && stats.awayOnTarget !== null) {
      rows.push({ label: 'Shots on Target', home: stats.homeOnTarget, away: stats.awayOnTarget });
    }
    if (stats.homeCorners !== null && stats.awayCorners !== null) {
      rows.push({ label: 'Corner Kicks', home: stats.homeCorners, away: stats.awayCorners });
    }
    if (stats.homeFouls !== null && stats.awayFouls !== null) {
      rows.push({ label: 'Fouls Committed', home: stats.homeFouls, away: stats.awayFouls });
    }
    return rows;
  }, [stats]);

  const matchLabel = `${match.home_team} vs ${match.away_team}`;

  const handleSpeakLiveBrief = () => {
    const hScore = match.home_score ?? 0;
    const aScore = match.away_score ?? 0;
    const xgFragment =
      stats.homeXG !== null && stats.awayXG !== null
        ? `Expected goals stand at ${stats.homeXG.toFixed(2)} to ${stats.awayXG.toFixed(2)}. `
        : '';
    const summaryText = `${match.league} update: ${match.home_team} ${hScore}, ${match.away_team} ${aScore} at ${formattedLiveClock}. ${xgFragment}${stats.momentumLabel}.`;
    speakMatchCommentary(
      {
        matchLabel,
        minute: formattedLiveClock,
        category: 'summary',
        text: summaryText,
      },
      { forceSpeak: true }
    );
    toast.success(`Audio Commentary: ${matchLabel}`, {
      description: summaryText,
    });
  };

  const timelineItems = useMemo(() => {
    if (stats.events.length > 0) {
      return stats.events.map((ev) => ({
        minute: ev.minute,
        type: ev.type,
        team: ev.team,
        text: ev.text,
        player: ev.player,
      }));
    }
    if (dossier?.commentary && dossier.commentary.length > 0) {
      return dossier.commentary.slice(0, 15).map((c) => ({
        minute: c.minute || 'Info',
        type: c.type || 'commentary',
        team: 'home' as const,
        text: c.text,
        player: undefined,
      }));
    }
    return [];
  }, [stats.events, dossier?.commentary]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#101820] text-white overflow-hidden flex flex-col">
      {/* 1. Dark Broadcast Scoreboard Header */}
      <div className="bg-[#080D12] p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CompetitionLogo league={match.league} size="xs" className="shrink-0" />
            <span className="text-xs font-bold text-[#A7B2BE] truncate">{match.league}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-mono font-black tabular-nums whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                {formattedLiveClock}
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#141E27] border border-slate-800 text-[#A7B2BE] text-[11px] font-mono font-bold whitespace-nowrap shrink-0">
                {formattedLiveClock}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onTogglePin}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                isPinned
                  ? 'border-[#F5B942]/50 bg-[#F5B942]/15 text-[#F5B942]'
                  : 'border-slate-800 bg-[#141E27] text-[#A7B2BE] hover:text-white'
              }`}
              title={isPinned ? 'Unpin from Watchlist' : 'Pin to Watchlist'}
            >
              <Star className={`h-3.5 w-3.5 ${isPinned ? 'fill-[#F5B942]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleSpeakLiveBrief}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-800 bg-[#141E27] hover:bg-slate-800 text-sky-400 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Listen to Match Audio Brief"
            >
              <Volume2 className="h-3 w-3" />
              <span className="hidden sm:inline">Audio Brief</span>
            </button>
            <button
              type="button"
              onClick={onOpenWatchModal}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16C784] hover:bg-[#16C784]/90 text-[#080D12] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="h-3 w-3 fill-current" />
              <span>Watch</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg border border-slate-800 bg-[#141E27] text-[#A7B2BE] hover:text-white lg:hidden cursor-pointer"
                aria-label="Close Match Inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Center Teams & Score Display */}
        <div className="grid grid-cols-11 items-center gap-2 py-1">
          {/* Home Club */}
          <div className="col-span-4 flex flex-col items-center text-center space-y-1.5">
            <TeamLogo team={match.home_team} logoUrl={match.home_logo} size="md" />
            <div className="space-y-0.5 max-w-full">
              <Link
                to={`/teams/${slugifyEntity(match.home_team)}`}
                className="text-xs sm:text-sm font-extrabold text-white hover:text-[#16C784] truncate block px-1"
              >
                {match.home_team}
              </Link>
              <div className="text-[10px] font-mono tabular-nums text-[#A7B2BE]">
                {stats.homeXG !== null
                  ? `${stats.homeXG.toFixed(2)} xG`
                  : dossier?.homeStanding
                  ? `#${dossier.homeStanding.position} · ${dossier.homeStanding.points} pts`
                  : 'Telemetry pending'}
                {stats.homePossession !== null ? ` · ${stats.homePossession}%` : ''}
              </div>
            </div>
          </div>

          {/* Score Container */}
          <div className="col-span-3 flex flex-col items-center justify-center">
            <div
              data-testid="inspector-live-score-container"
              data-goal-alert={hasRecentGoal ? 'true' : 'false'}
              className={`relative px-3 py-1.5 rounded-xl border font-mono text-2xl sm:text-3xl font-black tracking-tight tabular-nums transition-colors ${
                hasRecentGoal
                  ? 'bg-emerald-950/90 border-[#16C784] text-emerald-200 animate-goal-score-pulse'
                  : 'bg-[#141E27] border-slate-800 text-white'
              }`}
            >
              {isLive || isFinished ? (
                <>
                  <span
                    key={`${match.id}-h-${match.home_score ?? 0}`}
                    className={`${recentGoalSide === 'home' || recentGoalSide === 'both' ? 'text-[#16C784] ' : ''}${hasRecentGoal ? 'animate-goal-digit-flip' : ''}`}
                  >
                    {match.home_score ?? 0}
                  </span>{' '}
                  <span className="text-slate-600">:</span>{' '}
                  <span
                    key={`${match.id}-a-${match.away_score ?? 0}`}
                    className={`${recentGoalSide === 'away' || recentGoalSide === 'both' ? 'text-[#16C784] ' : ''}${hasRecentGoal ? 'animate-goal-digit-flip' : ''}`}
                  >
                    {match.away_score ?? 0}
                  </span>
                </>
              ) : (
                <span className="text-lg text-[#A7B2BE]">VS</span>
              )}
            </div>
            {hasRecentGoal ? (
              <span className="mt-1 text-[10px] font-mono font-bold tracking-wider uppercase text-[#16C784]">
                Goal Alert
              </span>
            ) : htScore ? (
              <span className="mt-1 text-[10px] font-mono tabular-nums text-[#A7B2BE]">
                HT {htScore}
              </span>
            ) : null}
          </div>

          {/* Away Club */}
          <div className="col-span-4 flex flex-col items-center text-center space-y-1.5">
            <TeamLogo team={match.away_team} logoUrl={match.away_logo} size="md" />
            <div className="space-y-0.5 max-w-full">
              <Link
                to={`/teams/${slugifyEntity(match.away_team)}`}
                className="text-xs sm:text-sm font-extrabold text-white hover:text-[#16C784] truncate block px-1"
              >
                {match.away_team}
              </Link>
              <div className="text-[10px] font-mono tabular-nums text-[#A7B2BE]">
                {stats.awayXG !== null
                  ? `${stats.awayXG.toFixed(2)} xG`
                  : dossier?.awayStanding
                  ? `#${dossier.awayStanding.position} · ${dossier.awayStanding.points} pts`
                  : 'Telemetry pending'}
                {stats.awayPossession !== null ? ` · ${stats.awayPossession}%` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Venue / Official Metadata + Full Match Dossier Link */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-[#A7B2BE]">
          <span className="truncate">
            {[
              dossier?.venue || match.venue,
              dossier?.referee ? `Ref: ${dossier.referee}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'Matchday telemetry feed active'}
          </span>
          <Link
            to={`/match-centre?id=${encodeURIComponent(String(match.id))}`}
            className="inline-flex items-center gap-1 font-bold text-[#16C784] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Open Match Dossier</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Live Timeline Bar when match has elapsed minute */}
        {(isLive || isFinished) && parsedMinuteNum !== null && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#A7B2BE]">
              <span>0&apos;</span>
              <span className="text-white font-semibold truncate px-2">{stats.momentumLabel}</span>
              <span>90&apos;</span>
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${Math.min(100, Math.round((parsedMinuteNum / 90) * 100))}%` }}
                className="h-full bg-[#16C784] transition-all duration-500"
              />
              <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-500/60" title="45' Halftime" />
            </div>
          </div>
        )}
      </div>

      {/* 2. Bivariate Statistical Model Distribution */}
      <div className="p-3 bg-[#141E27]/70 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#A7B2BE]">
          <span className="flex items-center gap-1 font-bold text-white">
            <Activity className="h-3 w-3 text-[#16C784]" /> Statistical Model Probability Split
          </span>
          <span className="text-[#F5B942] font-semibold">
            {stats.projectedOutcome || match.prediction || 'Poisson Baseline'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: 'Home Win (1)', short: '1', prob: stats.homeProb },
            { label: 'Draw (X)', short: 'X', prob: stats.drawProb },
            { label: 'Away Win (2)', short: '2', prob: stats.awayProb },
          ].map((mkt) => (
            <div
              key={mkt.short}
              className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#080D12] text-xs font-mono flex items-center justify-between text-white"
              title={mkt.label}
            >
              <span className="text-[11px] font-bold text-[#A7B2BE]">{mkt.short}</span>
              <span className="font-black tabular-nums text-[#16C784]">{mkt.prob}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 5-Tab Navigation Bar */}
      <div className="flex items-center border-b border-slate-800 bg-[#080D12]/60 overflow-x-auto scrollbar-none px-2 pt-1.5 gap-1">
        {[
          { id: 'incidents', label: 'Events', icon: Clock },
          { id: 'pitch', label: '2D Pitch', icon: Crosshair },
          { id: 'stats', label: 'Boxscore', icon: BarChart3 },
          { id: 'lineups', label: 'Lineups', icon: Users },
          { id: 'table', label: 'Table & H2H', icon: Trophy },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'border-[#16C784] text-[#16C784] bg-[#141E27]/60 rounded-t-md'
                  : 'border-transparent text-[#A7B2BE] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Tab Content Body */}
      <div className="p-4 space-y-4 max-h-[640px] overflow-y-auto">
        {/* TAB 1: EVENTS & AI TACTICAL READ */}
        {activeTab === 'incidents' && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl border border-slate-800 bg-[#141E27] flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[11px] font-bold text-[#16C784] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>AI Match Tempo Analysis</span>
                </div>
                <p className="text-xs text-[#A7B2BE]">
                  {stats.hasBoxscoreTelemetry && stats.homePossession !== null
                    ? `${match.home_team} ${stats.homePossession}% possession · Shots ${stats.homeShots ?? '—'}–${stats.awayShots ?? '—'}`
                    : 'Request a Gemini tactical tempo assessment for the current match state.'}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={onOpenAiPulse}
                className="h-8 text-xs font-bold shrink-0 gap-1 border-[#16C784]/40 bg-[#080D12] text-[#16C784] hover:bg-[#16C784]/10 whitespace-nowrap"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Tactical Pulse</span>
              </Button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#A7B2BE]">
                <span>Match Events &amp; Commentary</span>
                <span>{timelineItems.length} Entries</span>
              </div>

              {timelineItems.length === 0 ? (
                <div className="p-5 text-center rounded-xl border border-slate-800 bg-[#141E27]/60 text-xs text-[#A7B2BE]">
                  {isLive
                    ? 'Match underway — no official goals, cards, or key events recorded yet.'
                    : isFinished
                    ? 'Detailed event timeline was not supplied by the provider for this completed fixture.'
                    : 'Match events will populate automatically after kickoff.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {timelineItems.map((ev, idx) => {
                    const isHomeEvent = ev.team === 'home';
                    const isGoal = ev.type === 'goal' || ev.type === 'penalty' || ev.type === 'own_goal';
                    const isRed = ev.type === 'red_card';
                    const eventClub = isHomeEvent ? match.home_team : match.away_team;
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          isGoal
                            ? 'border-[#16C784]/40 bg-[#16C784]/10'
                            : isRed
                            ? 'border-rose-500/40 bg-rose-500/10'
                            : 'border-slate-800 bg-[#141E27]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-[#080D12] text-white tabular-nums shrink-0">
                            {ev.minute}
                          </span>
                          {ev.player && (
                            <PlayerAvatar
                              name={ev.player}
                              team={eventClub}
                              size="xs"
                              showClubBadge={false}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{ev.text}</div>
                            <div className="text-[10px] text-[#A7B2BE]">
                              {ev.type === 'commentary' ? 'Official Feed' : eventClub}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {isFinished &&
              typeof match.home_score === 'number' &&
              typeof match.away_score === 'number' && (
                <PostMatchGeminiSummary
                  matchId={String(match.id)}
                  homeTeam={match.home_team}
                  awayTeam={match.away_team}
                  league={match.league}
                  status={match.status}
                  homeScore={match.home_score}
                  awayScore={match.away_score}
                  matchDate={match.match_date}
                  homeXg={stats.homeXG ?? undefined}
                  awayXg={stats.awayXG ?? undefined}
                  stats={
                    stats.hasBoxscoreTelemetry
                      ? {
                          homePossession: stats.homePossession ?? undefined,
                          awayPossession: stats.awayPossession ?? undefined,
                          homeShots: stats.homeShots ?? undefined,
                          awayShots: stats.awayShots ?? undefined,
                          homeOnTarget: stats.homeOnTarget ?? undefined,
                          awayOnTarget: stats.awayOnTarget ?? undefined,
                          homeCorners: stats.homeCorners ?? undefined,
                          awayCorners: stats.awayCorners ?? undefined,
                        }
                      : undefined
                  }
                  keyEvents={stats.events}
                  preMatchPrediction={match.prediction}
                  confidence={match.confidence}
                />
              )}
          </div>
        )}

        {/* TAB 2: 2D PITCH (Only rendered when real boxscore telemetry exists) */}
        {activeTab === 'pitch' && (
          <>
            {stats.hasBoxscoreTelemetry &&
            stats.homePossession !== null &&
            stats.awayPossession !== null ? (
              <LivePitchVisualizer
                matchId={String(match.id)}
                homeTeam={match.home_team}
                awayTeam={match.away_team}
                homeScore={match.home_score ?? 0}
                awayScore={match.away_score ?? 0}
                homeXG={stats.homeXG ?? 0}
                awayXG={stats.awayXG ?? 0}
                homePossession={stats.homePossession}
                awayPossession={stats.awayPossession}
                prediction={stats.projectedOutcome || match.prediction}
                confidence={Math.max(stats.homeProb, stats.drawProb, stats.awayProb)}
                status={match.status}
              />
            ) : (
              <div className="p-6 rounded-xl border border-slate-800 bg-[#141E27] text-center space-y-2">
                <Info className="h-6 w-6 text-[#F5B942] mx-auto" />
                <p className="text-xs font-bold text-white">
                  2D Shot Map &amp; Possession Telemetry Unavailable
                </p>
                <p className="text-xs text-[#A7B2BE] max-w-sm mx-auto">
                  The upstream provider has not published possession or shot coordinates for this match yet. We never fabricate pitch telemetry.
                </p>
              </div>
            )}
          </>
        )}

        {/* TAB 3: FULL VERIFIED BOXSCORE STATS */}
        {activeTab === 'stats' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold border-b border-slate-800 pb-2">
              <span className="text-[#16C784] truncate max-w-[130px]">{match.home_team}</span>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A7B2BE]">
                Provider Boxscore
              </span>
              <span className="text-[#F5B942] truncate max-w-[130px] text-right">{match.away_team}</span>
            </div>

            {telemetryRows.length === 0 ? (
              <div className="p-6 rounded-xl border border-slate-800 bg-[#141E27] text-center space-y-1.5">
                <p className="text-xs font-bold text-white">Boxscore Telemetry Unavailable</p>
                <p className="text-xs text-[#A7B2BE]">
                  Possession, shots, corners, and xG metrics are not available from the live provider for this fixture.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {telemetryRows.map((row) => {
                  const total = Number(row.home) + Number(row.away) || 1;
                  const homePct = Math.round((Number(row.home) / total) * 100);
                  const awayPct = 100 - homePct;
                  const homeLeads = Number(row.home) > Number(row.away);
                  const awayLeads = Number(row.away) > Number(row.home);

                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className={homeLeads ? 'font-black text-[#16C784]' : 'font-semibold text-white'}>
                          {row.isDecimal ? Number(row.home).toFixed(2) : row.home}
                          {row.suffix || ''}
                        </span>
                        <span className="text-[11px] font-sans text-[#A7B2BE]">{row.label}</span>
                        <span className={awayLeads ? 'font-black text-[#F5B942]' : 'font-semibold text-white'}>
                          {row.isDecimal ? Number(row.away).toFixed(2) : row.away}
                          {row.suffix || ''}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden flex gap-0.5">
                        <div style={{ width: `${homePct}%` }} className="bg-[#16C784] transition-all duration-300" />
                        <div style={{ width: `${awayPct}%` }} className="bg-[#F5B942] transition-all duration-300" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: VERIFIED STARTING LINEUPS */}
        {activeTab === 'lineups' && (
          <div className="space-y-4">
            {loadingDossier ? (
              <div className="py-8 text-center text-xs text-[#A7B2BE]">
                Loading official starting lineups...
              </div>
            ) : dossier?.homeRoster || dossier?.awayRoster ? (
              <>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#080D12] border border-slate-800 w-fit">
                  {[
                    { id: 'both', label: 'Both Teams' },
                    { id: 'home', label: `${match.home_team}${dossier.homeRoster?.formation ? ` (${dossier.homeRoster.formation})` : ''}` },
                    { id: 'away', label: `${match.away_team}${dossier.awayRoster?.formation ? ` (${dossier.awayRoster.formation})` : ''}` },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLineupSide(opt.id as typeof lineupSide)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        lineupSide === opt.id ? 'bg-[#141E27] text-white' : 'text-[#A7B2BE] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'home', club: match.home_team, roster: dossier.homeRoster, accent: 'text-[#16C784]' },
                    { key: 'away', club: match.away_team, roster: dossier.awayRoster, accent: 'text-[#F5B942]' },
                  ]
                    .filter((s) => lineupSide === 'both' || lineupSide === s.key)
                    .map((side) => (
                      <div key={side.key} className="rounded-xl border border-slate-800 bg-[#141E27] p-3 space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <span className={`text-xs font-extrabold ${side.accent} truncate`}>{side.club}</span>
                          <span className="text-[10px] font-mono text-[#A7B2BE]">
                            {side.roster?.formation || 'Lineup'}
                          </span>
                        </div>
                        {side.roster?.starters?.length ? (
                          <div className="space-y-1.5">
                            {side.roster.starters.map((p) => (
                              <div key={p.id} className="flex items-center justify-between text-[11px] py-0.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <PlayerAvatar
                                    name={p.name}
                                    team={side.club}
                                    photoUrl={p.photoUrl || undefined}
                                    jerseyNumber={Number(p.jersey) || undefined}
                                    size="xs"
                                    showClubBadge={false}
                                  />
                                  <span className="font-mono text-[10px] text-[#A7B2BE] w-5 shrink-0">
                                    #{p.jersey || '—'}
                                  </span>
                                  <span className="font-semibold text-white truncate">{p.name}</span>
                                </div>
                                <span className="text-[10px] font-mono text-[#A7B2BE] shrink-0">
                                  {p.position}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-[#A7B2BE] py-2">Starting XI unavailable.</p>
                        )}
                      </div>
                    ))}
                </div>
              </>
            ) : (
              <div className="p-6 rounded-xl border border-slate-800 bg-[#141E27] text-center space-y-1.5">
                <Users className="h-6 w-6 text-[#A7B2BE] mx-auto" />
                <p className="text-xs font-bold text-white">Official Starting XIs Not Published Yet</p>
                <p className="text-xs text-[#A7B2BE]">
                  Confirmed team sheets typically become available ~60 minutes before kickoff for supported competitions.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: STANDINGS & H2H */}
        {activeTab === 'table' && (
          <div className="space-y-4">
            {(dossier?.homeStanding || dossier?.awayStanding) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[dossier.homeStanding, dossier.awayStanding].map(
                  (row, idx) =>
                    row && (
                      <div key={idx} className="p-3 rounded-xl border border-slate-800 bg-[#141E27] space-y-1">
                        <div className="flex items-center justify-between font-bold">
                          <span className="truncate">{row.team}</span>
                          <span className="font-mono text-[#16C784]">#{row.position}</span>
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-[#A7B2BE]">
                          {row.played}P · {row.won}W-{row.drawn}D-{row.lost}L · {row.points} pts · GD{' '}
                          {row.gd >= 0 ? `+${row.gd}` : row.gd}
                        </div>
                      </div>
                    )
                )}
              </div>
            )}

            <MatchDeepSummaryPanel
              matchId={String(match.id)}
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              league={match.league}
              status={match.status}
              homeScore={match.home_score}
              awayScore={match.away_score}
              prediction={stats.projectedOutcome || match.prediction}
              venue={dossier?.venue || match.venue}
            />

            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
              <Link
                to={`/match-centre?id=${encodeURIComponent(String(match.id))}`}
                className="font-bold text-[#16C784] hover:underline"
              >
                Open Full Match Centre →
              </Link>
              <Link to="/football-explorer" className="font-bold text-[#F5B942] hover:underline">
                Competition Explorer →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveMatchCenterInspector;
