import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Prediction, getPrediction, getConfidence, getAnalysis } from '@/types/prediction';
import { TeamLogo, TeamJerseyBadge } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { resolveTeamIdentity } from '@/services/teamLogos';
import {
  PredictionCardSkeleton,
  PredictionCompactSkeleton,
  PredictionCondensedSkeleton,
} from '@/components/PredictionCardSkeleton';
import { Pin, ArrowRight, BarChart3, Bookmark, BookmarkCheck, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useMemo, memo, Suspense } from 'react';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { hapticService } from '@/services/hapticService';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { getKickoffFreshness } from '@/utils/kickoffFreshness';

const MatchAnalyticsModal = lazyWithRetry(() =>
  import('./MatchAnalyticsModal').then((m) => ({ default: m.MatchAnalyticsModal }))
);
const SharePrediction = lazyWithRetry(() =>
  import('@/components/SharePrediction').then((m) => ({ default: m.SharePrediction }))
);
const NotifyMeButton = lazyWithRetry(() =>
  import('@/components/NotifyMeButton').then((m) => ({ default: m.NotifyMeButton }))
);

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
});

function formatMatchSlug(homeTeam: string, awayTeam: string, _matchDate?: string): string {
  const clean = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  return `${clean(homeTeam)}-vs-${clean(awayTeam)}`;
}

interface Props {
  prediction: Prediction;
  viewMode?: 'card' | 'compact' | 'condensed';
  isLoading?: boolean;
}

export const PredictionCard = memo(({ prediction: p, viewMode = 'compact', isLoading = false }: Props) => {
  const { formatKickoff, getKickoffRelative, t } = useUserPreferences();
  const { isLeaguePinned, togglePinLeague, isTeamPinned, togglePinTeam, isMatchSaved, toggleSaveMatch } = usePinnedFavorites();
  const [showAnalytics, setShowAnalytics] = useState(false);

  const outcome = getPrediction(p);
  const confidence = getConfidence(p);
  const analysis = getAnalysis(p);
  const relativeKickoff = getKickoffRelative(p.match_date);
  const freshness = useMemo(
    () => getKickoffFreshness(p.match_date, p.status, p.ai_model),
    [p.match_date, p.status, p.ai_model]
  );
  const matchIsSaved = isMatchSaved(p.id);
  const matchSlug = formatMatchSlug(p.home_team, p.away_team, p.match_date);
  const matchUrl = `/predict/${matchSlug}`;

  const { winProbabilities, hasExactProbabilities } = useMemo(() => {
    const raw = p as Record<string, any>;
    const meta = (raw.metadata as Record<string, any>) || {};
    const explicitHome = p.home_win_probability ?? raw.home_probability ?? meta.home_win_probability;
    const explicitDraw = p.draw_probability ?? meta.draw_probability;
    const explicitAway = p.away_win_probability ?? raw.away_probability ?? meta.away_win_probability;

    if (explicitHome != null && explicitDraw != null && explicitAway != null) {
      return {
        hasExactProbabilities: true,
        winProbabilities: {
          home: Math.round(Number(explicitHome)),
          draw: Math.round(Number(explicitDraw)),
          away: Math.round(Number(explicitAway)),
        },
      };
    }

    const isHome = outcome.includes('Home');
    const isAway = outcome.includes('Away');
    if (isHome) {
      return {
        hasExactProbabilities: false,
        winProbabilities: { home: Math.max(52, confidence), draw: 25, away: Math.max(10, 100 - Math.max(52, confidence) - 25) },
      };
    }
    if (isAway) {
      return {
        hasExactProbabilities: false,
        winProbabilities: { home: 20, draw: 25, away: Math.max(52, confidence) },
      };
    }
    return {
      hasExactProbabilities: false,
      winProbabilities: { home: 34, draw: Math.max(34, confidence), away: 32 },
    };
  }, [p, outcome, confidence]);

  const teamStats = useMemo(() => {
    const raw = p as Record<string, any>;
    const meta = (raw.metadata as Record<string, any>) || {};
    const rawHomeXg = raw.expected_home_goals ?? raw.home_xg ?? meta.home_xg;
    const rawAwayXg = raw.expected_away_goals ?? raw.away_xg ?? meta.away_xg;

    const homeXg = rawHomeXg != null && Number.isFinite(Number(rawHomeXg))
      ? Number(rawHomeXg).toFixed(2)
      : null;
    const awayXg = rawAwayXg != null && Number.isFinite(Number(rawAwayXg))
      ? Number(rawAwayXg).toFixed(2)
      : null;

    return { homeXg, awayXg };
  }, [p]);

  const homeIdentity = useMemo(
    () => resolveTeamIdentity(p.home_team, p.league, p.home_logo),
    [p.home_team, p.league, p.home_logo]
  );
  const awayIdentity = useMemo(
    () => resolveTeamIdentity(p.away_team, p.league, p.away_logo),
    [p.away_team, p.league, p.away_logo]
  );

  const displayOutcome =
    outcome === 'Home Win' ? t('pred.home_win', 'Home Win') :
    outcome === 'Draw' ? t('pred.draw', 'Draw') :
    outcome === 'Away Win' ? t('pred.away_win', 'Away Win') :
    outcome;

  const formattedTime = formatKickoff(p.match_date, { includeTimezone: false }).slice(-5);
  const formattedShortDate = useMemo(() => {
    try {
      const d = new Date(p.match_date);
      if (isNaN(d.getTime())) return 'Upcoming';
      return SHORT_DATE_FORMATTER.format(d);
    } catch {
      return 'Upcoming';
    }
  }, [p.match_date]);

  if (isLoading) {
    if (viewMode === 'condensed') return <PredictionCondensedSkeleton />;
    if (viewMode === 'compact') return <PredictionCompactSkeleton />;
    return <PredictionCardSkeleton />;
  }

  const openAnalytics = (e: React.MouseEvent) => {
    e.stopPropagation();
    hapticService.selection();
    setShowAnalytics(true);
  };

  if (viewMode === 'condensed') {
    return (
      <>
        <article
          data-testid="prediction-card-condensed"
          className="py-2.5 px-4 bg-card hover:bg-muted/40 transition-all duration-200 ease-out hover:scale-[1.005] animate-card-reveal grid grid-cols-[52px_1fr_auto] sm:grid-cols-[64px_1fr_130px_168px] items-center gap-3 text-xs"
        >
          <span className="font-mono tabular-nums text-muted-foreground">
            {formattedTime}
          </span>

          <div className="flex items-center gap-2 min-w-0 truncate">
            <TeamLogo team={p.home_team} logoUrl={p.home_logo} league={p.league} size="xs" />
            <Link
              to={matchUrl}
              className="font-medium truncate text-foreground hover:text-primary transition-colors"
            >
              {p.home_team} vs {p.away_team}
            </Link>
            <TeamLogo team={p.away_team} logoUrl={p.away_logo} league={p.league} size="xs" />
          </div>

          <div className="hidden sm:flex items-center justify-end gap-2 text-xs">
            <span className="font-medium text-foreground truncate">{displayOutcome}</span>
            <span className="font-mono tabular-nums font-bold text-primary">{confidence}%</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 w-[156px] sm:w-[168px] font-mono tabular-nums">
            {[
              { label: 'Home Win', key: '1', prob: winProbabilities.home },
              { label: 'Draw', key: 'X', prob: winProbabilities.draw },
              { label: 'Away Win', key: '2', prob: winProbabilities.away },
            ].map(({ label, key, prob }) => {
              const favored = outcome === label;
              return (
                <button
                  type="button"
                  key={key}
                  aria-pressed={favored}
                  aria-label={`${key} ${prob}% ${hasExactProbabilities ? 'model' : 'estimated'} probability for ${p.home_team} vs ${p.away_team} ${label}`}
                  onClick={openAnalytics}
                  className={`py-1 rounded text-center text-[11px] border transition-all select-none cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                    favored
                      ? 'bg-primary/10 text-primary border-primary/30 font-bold hover:bg-primary/20'
                      : 'bg-muted/40 border-border text-foreground font-medium hover:bg-muted'
                  }`}
                  title={hasExactProbabilities ? `Inspect ${label} statistical model` : `Estimated from ${confidence}% lean — tap to inspect`}
                >
                  {hasExactProbabilities ? `${prob}%` : `~${prob}%`}
                </button>
              );
            })}
          </div>
        </article>

        {showAnalytics && (
          <Suspense fallback={null}>
            <MatchAnalyticsModal prediction={p} open={showAnalytics} onClose={() => setShowAnalytics(false)} />
          </Suspense>
        )}
      </>
    );
  }

  if (viewMode === 'compact') {
    return (
      <>
        <article
          data-testid="prediction-card-compact"
          className={`px-4 py-3.5 bg-card hover:bg-muted/35 transition-all duration-200 ease-out hover:scale-[1.01] hover:shadow-xs animate-card-reveal grid grid-cols-1 sm:grid-cols-[64px_1fr_130px_168px] items-center gap-3 border-l-2 ${
            relativeKickoff.status === 'live'
              ? 'border-l-rose-500'
              : confidence >= 75
              ? 'border-l-emerald-500'
              : 'border-l-transparent'
          }`}
        >
          <div className="flex sm:flex-col items-center sm:items-start justify-between sm:justify-center gap-2 sm:gap-0.5 font-mono tabular-nums sm:border-r sm:border-border/60 sm:pr-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={isTeamPinned(p.home_team)}
                aria-label={
                  isTeamPinned(p.home_team)
                    ? `Unpin ${p.home_team} from Pinned matches`
                    : `Pin ${p.home_team} vs ${p.away_team} to Pinned matches`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  hapticService.selection();
                  togglePinTeam(p.home_team);
                }}
                className="p-1.5 -m-1.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                title={isTeamPinned(p.home_team) ? 'Unpin match' : 'Pin match'}
              >
                <Pin
                  className={`h-3 w-3 ${isTeamPinned(p.home_team) ? 'fill-primary text-primary' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {relativeKickoff.status === 'live' ? (
                <span className="text-xs font-bold text-rose-900 dark:text-rose-300 animate-pulse">
                  LIVE
                </span>
              ) : (
                <span className="text-xs font-semibold text-foreground">{formattedTime}</span>
              )}
            </div>
            {relativeKickoff.status !== 'live' && (
              <span className="text-[11px] text-muted-foreground">{formattedShortDate}</span>
            )}
            <span className="sm:hidden text-xs font-semibold text-primary">
              {displayOutcome} · {confidence}%
            </span>
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <Link
                to={matchUrl}
                className="flex items-center gap-2 min-w-0 group/team"
              >
                <TeamLogo team={p.home_team} logoUrl={p.home_logo} league={p.league} size="xs" />
                <span className="text-sm font-semibold text-foreground truncate group-hover/team:text-primary transition-colors">
                  {p.home_team}
                </span>
              </Link>
              {teamStats.homeXg && (
                <span className="font-mono tabular-nums text-xs text-muted-foreground shrink-0">
                  {teamStats.homeXg} xG
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <Link
                to={matchUrl}
                className="flex items-center gap-2 min-w-0 group/team"
              >
                <TeamLogo team={p.away_team} logoUrl={p.away_logo} league={p.league} size="xs" />
                <span className="text-sm font-semibold text-foreground truncate group-hover/team:text-primary transition-colors">
                  {p.away_team}
                </span>
              </Link>
              {teamStats.awayXg && (
                <span className="font-mono tabular-nums text-xs text-muted-foreground shrink-0">
                  {teamStats.awayXg} xG
                </span>
              )}
            </div>

            <div className="pt-0.5" aria-hidden="true">
              <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-muted">
                <div className="h-full bg-primary/85 transition-all" style={{ width: `${winProbabilities.home}%` }} />
                <div className="h-full bg-muted-foreground/30 transition-all" style={{ width: `${winProbabilities.draw}%` }} />
                <div className="h-full bg-sky-600/80 dark:bg-sky-400/80 transition-all" style={{ width: `${winProbabilities.away}%` }} />
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center justify-end gap-2.5 pr-2">
            <div
              className="flex items-center -space-x-1.5 shrink-0"
              title={`Key Players: ${homeIdentity.starPlayer.name} vs ${awayIdentity.starPlayer.name}`}
            >
              <PlayerAvatar
                name={homeIdentity.starPlayer.name}
                team={p.home_team}
                jerseyNumber={homeIdentity.starPlayer.jerseyNumber}
                size="xs"
                showClubBadge={false}
              />
              <PlayerAvatar
                name={awayIdentity.starPlayer.name}
                team={p.away_team}
                jerseyNumber={awayIdentity.starPlayer.jerseyNumber}
                size="xs"
                showClubBadge={false}
              />
            </div>
            <div className="flex flex-col items-end justify-center text-right">
              <span className="text-xs font-semibold text-foreground truncate max-w-[100px]">
                {displayOutcome}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-primary font-semibold mt-0.5">
                {confidence}% model
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 w-full sm:w-[168px] font-mono tabular-nums">
            {[
              { label: 'Home Win', key: '1', prob: winProbabilities.home },
              { label: 'Draw', key: 'X', prob: winProbabilities.draw },
              { label: 'Away Win', key: '2', prob: winProbabilities.away },
            ].map(({ label, key, prob }) => {
              const isFavored = outcome === label;
              return (
                <button
                  type="button"
                  key={key}
                  aria-pressed={isFavored}
                  aria-label={`${key} ${prob}% ${hasExactProbabilities ? 'model' : 'estimated'} probability for ${p.home_team} vs ${p.away_team} ${label}`}
                  onClick={openAnalytics}
                  className={`min-h-[42px] sm:h-9 sm:min-h-0 rounded-md text-xs border flex flex-col items-center justify-center transition-all select-none cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                    isFavored
                      ? 'bg-primary/10 hover:bg-primary/20 border-primary/35 text-primary font-bold'
                      : 'bg-muted/40 hover:bg-muted border-border text-foreground font-medium'
                  }`}
                  title={hasExactProbabilities ? `Inspect ${label} statistical model` : `Estimated from ${confidence}% lean — tap to inspect`}
                >
                  <span className="text-[9px] leading-none text-muted-foreground">
                    {key}
                  </span>
                  <span className="text-[11px] leading-tight mt-0.5">
                    {hasExactProbabilities ? `${prob}%` : `~${prob}%`}
                  </span>
                </button>
              );
            })}
          </div>
        </article>

        {showAnalytics && (
          <Suspense fallback={null}>
            <MatchAnalyticsModal prediction={p} open={showAnalytics} onClose={() => setShowAnalytics(false)} />
          </Suspense>
        )}
      </>
    );
  }

  return (
    <>
      <Card
        data-testid="prediction-card"
        className="group overflow-hidden transition-all duration-200 ease-out hover:scale-[1.015] hover:-translate-y-0.5 hover:shadow-md hover:border-primary/40 animate-card-reveal border border-border bg-card flex flex-col justify-between shadow-sm"
      >
        <CardHeader className="pb-3 pt-4 px-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 min-w-0 truncate">
              <CompetitionLogo league={p.league} size="xs" />
              <span className="font-semibold text-foreground truncate">{p.league}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[11px] shrink-0">
                {formattedShortDate}, {formattedTime}
              </span>
              <span
                className={`hidden sm:inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold shrink-0 ${
                  freshness.tone === 'live'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : freshness.tone === 'soon'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-muted text-muted-foreground'
                }`}
                title={`Kickoff timing (${freshness.timezoneLabel})`}
              >
                <Clock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                {freshness.label}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-pressed={matchIsSaved}
                onClick={() => {
                  hapticService.selection();
                  toggleSaveMatch({
                    matchId: p.id,
                    homeTeam: p.home_team,
                    awayTeam: p.away_team,
                    league: p.league,
                    kickoffAt: p.match_date,
                  });
                }}
                className="h-9 w-9 sm:h-7 sm:w-7 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all inline-flex items-center justify-center select-none cursor-pointer active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={matchIsSaved ? `Remove ${p.home_team} vs ${p.away_team} from Watchlist` : `Save ${p.home_team} vs ${p.away_team} to Watchlist`}
                title={matchIsSaved ? 'Saved to Watchlist' : 'Save to Watchlist'}
              >
                {matchIsSaved ? (
                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                aria-pressed={isLeaguePinned(p.league)}
                onClick={() => {
                  hapticService.selection();
                  togglePinLeague(p.league);
                }}
                className="h-9 w-9 sm:h-7 sm:w-7 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all inline-flex items-center justify-center select-none cursor-pointer active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={isLeaguePinned(p.league) ? `Unpin ${p.league} from My Dashboard` : `Pin ${p.league} to My Dashboard`}
              >
                <Pin className={`h-3.5 w-3.5 ${isLeaguePinned(p.league) ? 'fill-primary text-primary' : ''}`} aria-hidden="true" />
              </button>
              <Suspense fallback={null}>
                <NotifyMeButton
                  match={{
                    id: p.id,
                    home_team: p.home_team,
                    away_team: p.away_team,
                    league: p.league,
                    match_date: p.match_date,
                    prediction: outcome,
                    confidence,
                  }}
                  variant="icon"
                />
              </Suspense>
            </div>
          </div>

          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <TeamLogo team={p.home_team} logoUrl={p.home_logo} league={p.league} size="sm" />
                <TeamJerseyBadge team={p.home_team} league={p.league} size="xs" />
                <span className="font-semibold text-sm text-foreground truncate">{p.home_team}</span>
              </div>
              {teamStats.homeXg && (
                <span className="font-mono tabular-nums text-xs text-muted-foreground shrink-0">
                  {teamStats.homeXg} xG
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <TeamLogo team={p.away_team} logoUrl={p.away_logo} league={p.league} size="sm" />
                <TeamJerseyBadge team={p.away_team} league={p.league} size="xs" />
                <span className="font-semibold text-sm text-foreground truncate">{p.away_team}</span>
              </div>
              {teamStats.awayXg && (
                <span className="font-mono tabular-nums text-xs text-muted-foreground shrink-0">
                  {teamStats.awayXg} xG
                </span>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <PlayerAvatar
                name={homeIdentity.starPlayer.name}
                team={p.home_team}
                jerseyNumber={homeIdentity.starPlayer.jerseyNumber}
                size="xs"
                showClubBadge={false}
              />
              <span className="font-medium text-foreground truncate">
                {homeIdentity.starPlayer.name}
              </span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground shrink-0">vs</span>
            <div className="flex items-center gap-1.5 min-w-0 justify-end">
              <span className="font-medium text-foreground truncate">
                {awayIdentity.starPlayer.name}
              </span>
              <PlayerAvatar
                name={awayIdentity.starPlayer.name}
                team={p.away_team}
                jerseyNumber={awayIdentity.starPlayer.jerseyNumber}
                size="xs"
                showClubBadge={false}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-4 space-y-3">
          <div className="pt-2.5 border-t border-border/70 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                Statistical Lean: <strong className="text-foreground font-semibold">{displayOutcome}</strong>
              </span>
              <span className="font-mono tabular-nums font-semibold text-primary">
                {confidence}% {hasExactProbabilities ? 'model' : 'lean · est.'}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full overflow-hidden flex bg-muted" aria-hidden="true">
              <div className="h-full bg-primary/85" style={{ width: `${winProbabilities.home}%` }} />
              <div className="h-full bg-muted-foreground/35" style={{ width: `${winProbabilities.draw}%` }} />
              <div className="h-full bg-sky-600/80 dark:bg-sky-400/80" style={{ width: `${winProbabilities.away}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 font-mono tabular-nums">
            {[
              { label: 'Home Win', key: '1', prob: winProbabilities.home },
              { label: 'Draw', key: 'X', prob: winProbabilities.draw },
              { label: 'Away Win', key: '2', prob: winProbabilities.away },
            ].map(({ label, key, prob }) => {
              const favored = outcome === label;
              return (
                <button
                  type="button"
                  key={label}
                  aria-pressed={favored}
                  aria-label={`${key} ${prob}% ${hasExactProbabilities ? 'model' : 'estimated'} probability for ${p.home_team} vs ${p.away_team} ${label}`}
                  onClick={openAnalytics}
                  className={`min-h-[40px] sm:min-h-[36px] py-1 px-2.5 rounded-md border text-xs flex items-center justify-between transition-all select-none cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                    favored
                      ? 'bg-primary/10 border-primary/35 text-primary font-bold hover:bg-primary/20'
                      : 'bg-muted/40 hover:bg-muted border-border text-foreground'
                  }`}
                  title={hasExactProbabilities ? `Inspect ${label} statistical model` : `Estimated from ${confidence}% lean — tap to inspect`}
                >
                  <span className="text-muted-foreground">{key}</span>
                  <span className="font-semibold">
                    {hasExactProbabilities ? `${prob}%` : `~${prob}%`}
                  </span>
                </button>
              );
            })}
          </div>

          {analysis && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {analysis}
            </p>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-border/70 text-xs">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={openAnalytics}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-primary/10 hover:bg-primary/20 text-primary transition-all select-none cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
              >
                <BarChart3 className="h-3 w-3" aria-hidden="true" />
                <span>Inspect Stats</span>
              </button>
              <Link
                to={matchUrl}
                className="font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
              >
                <span>Match Analysis</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <Suspense fallback={null}>
              <SharePrediction
                prediction={{
                  ...p,
                  predicted_outcome: outcome,
                  confidence_score: confidence,
                  status: p.status ?? 'pending',
                  is_premium: p.is_premium,
                  created_at: p.created_at,
                }}
              />
            </Suspense>
          </div>
        </CardContent>
      </Card>

      {showAnalytics && (
        <Suspense fallback={null}>
          <MatchAnalyticsModal prediction={p} open={showAnalytics} onClose={() => setShowAnalytics(false)} />
        </Suspense>
      )}
    </>
  );
});

PredictionCard.displayName = 'PredictionCard';
