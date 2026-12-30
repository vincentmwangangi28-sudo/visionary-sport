import { useParams, Link } from 'react-router-dom';
import { Suspense, useEffect, useState, useCallback } from 'react';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { TelegramPromoBanner } from '@/components/TelegramPromoBanner';
import { fetchRealtimeUpcomingFixtures } from '@/services/realtimeFootball';
import { 
  getSavedPrediction, 
  getSavedPredictionsList,
  generateDeterministicPrediction, 
  savePrediction 
} from '@/services/predictionStorage';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { useGeoRegion } from '@/hooks/useGeoRegion';
import {
  useMatchPredictionSEO,
  formatTeamDisplayName,
  inferCompetitionFromTeams,
} from '@/hooks/useMatchPredictionSEO';
import type { Prediction } from '@/types/prediction';
import {
  computeBttsProbPct,
  extractMatchExpectedGoals,
  poissonOverProbPct,
} from '@/lib/poissonMarketMath';
import { resolvePickOdds } from '@/utils/predictionOdds';
import { 
  Zap, 
  ChevronLeft, 
  AlertCircle, 
  RefreshCw, 
  Trophy, 
  Calendar, 
  Shield, 
  Activity, 
  Target,
  History,
  BarChart3,
  Ticket
} from 'lucide-react';
import { toast } from 'sonner';
import { useBetSlip } from '@/hooks/useBetSlip';
import { OddsComparisonTable } from '@/components/OddsComparisonTable';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { TeamLogo, TeamJerseyBadge } from '@/components/TeamLogo';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { fetchAndCacheTeamLogoByLeague, preloadLeagueTeamLogos, resolveTeamIdentity } from '@/services/teamLogos';
import { NotifyMeButton } from '@/components/NotifyMeButton';
import { MatchVerdictCard } from '@/components/MatchVerdictCard';
import { PredictionDetailSkeleton } from '@/components/PredictionCardSkeleton';
import { ConfidenceMeter } from '@/components/ConfidenceMeter';
import { QuickInsightCard } from '@/components/QuickInsightCard';
import { MatchDeepSummaryPanel } from '@/components/MatchDeepSummaryPanel';
import {
  PostMatchGeminiSummary,
  isConcludedMatchStatus,
} from '@/components/PostMatchGeminiSummary';
import { PreMatchGeminiPreview } from '@/components/PreMatchGeminiPreview';
import { evaluateMarketOutcome } from '@/services/autoSettlementService';

const PitchLineupVisualizer = lazyWithRetry(() =>
  import('@/components/PitchLineupVisualizer').then((m) => ({ default: m.PitchLineupVisualizer }))
);
const TeamNewsInjuryUpdates = lazyWithRetry(() =>
  import('@/components/TeamNewsInjuryUpdates').then((m) => ({ default: m.TeamNewsInjuryUpdates }))
);
const TacticalAnalyticsTab = lazyWithRetry(() =>
  import('@/components/TacticalAnalyticsTab').then((m) => ({ default: m.TacticalAnalyticsTab }))
);
const MatchHeadToHeadTimeline = lazyWithRetry(() =>
  import('@/components/MatchHeadToHeadTimeline').then((m) => ({ default: m.MatchHeadToHeadTimeline }))
);
const RefereeSetPieceMatrix = lazyWithRetry(() =>
  import('@/components/RefereeSetPieceMatrix').then((m) => ({ default: m.RefereeSetPieceMatrix }))
);
const MatchProAnalyticsWidget = lazyWithRetry(() =>
  import('@/components/MatchProAnalyticsWidget').then((m) => ({ default: m.MatchProAnalyticsWidget }))
);
const PredictionDetailModal = lazyWithRetry(() =>
  import('@/components/PredictionDetailModal').then((m) => ({ default: m.PredictionDetailModal }))
);
const LiveStreamHubModal = lazyWithRetry(() =>
  import('@/components/LiveStreamHubModal').then((m) => ({ default: m.LiveStreamHubModal }))
);
const ViralSlipShareCard = lazyWithRetry(() =>
  import('@/components/ViralSlipShareCard').then((m) => ({ default: m.ViralSlipShareCard }))
);
import { getMatchBroadcastInfo } from '@/services/liveBroadcastService';
import { Tv, Play, Radio, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { SharePrediction } from '@/components/SharePrediction';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import { resolveLeagueHub } from '@/utils/referralLinks';
import { isPlayedOrPastMatch } from '@/lib/dateFilterUtils';
import { recordLastViewedMatch } from '@/hooks/useDailyVisitStreak';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { slugifyEntity } from '@/lib/footballEngineTypes';

// Slug format: home-team-vs-away-team-2026-08-22
function parseSlug(slug: string) {
  const dateMatch = slug.match(/-(\d{4}-\d{2}-\d{2})$/);
  const date = dateMatch?.[1];
  const teamsPart = date ? slug.slice(0, -(date.length + 1)) : slug;
  const [homePart, awayPart] = teamsPart.split('-vs-');
  return {
    date: date || new Date().toISOString().split('T')[0],
    home: homePart ? formatTeamDisplayName(homePart) : '',
    away: awayPart ? formatTeamDisplayName(awayPart) : '',
  };
}

function createFallbackPrediction(home: string, away: string, dateStr: string): Prediction {
  const homeName = formatTeamDisplayName(home);
  const awayName = formatTeamDisplayName(away);
  const inferredLeague = inferCompetitionFromTeams(homeName, awayName);

  const saved = getSavedPrediction(homeName, awayName, dateStr);
  if (saved) return saved;

  const det = generateDeterministicPrediction(homeName, awayName, inferredLeague, dateStr);

  const pred: Prediction = {
    id: `pred-${home.toLowerCase().replace(/\s+/g, '-')}-${away.toLowerCase().replace(/\s+/g, '-')}`,
    match_id: `match-${home.toLowerCase().replace(/\s+/g, '-')}-${away.toLowerCase().replace(/\s+/g, '-')}`,
    home_team: homeName,
    away_team: awayName,
    league: inferredLeague,
    match_date: dateStr ? new Date(dateStr).toISOString() : new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    prediction: det.prediction,
    predicted_outcome: det.prediction,
    confidence: det.confidence,
    confidence_score: det.confidence,
    home_odds: det.home_odds,
    draw_odds: det.draw_odds,
    away_odds: det.away_odds,
    analysis: det.analysis,
    reasoning: det.reasoning,
    is_premium: det.confidence >= 78,
    status: 'pending',
    created_at: new Date().toISOString(),
    ai_model: 'predictpro-statistical-v2',
  };

  return savePrediction(pred);
}

export default function MatchPrediction() {
  const { matchSlug } = useParams<{ matchSlug: string }>();
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showStreamHub, setShowStreamHub] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'odds' | 'h2h' | 'lineups' | 'tactics'>('overview');
  const { formatKickoff, formatOdds } = useUserPreferences();
  const { region } = useGeoRegion();
  const { addSelection, setIsOpen } = useBetSlip();
  const { isLeaguePinned, toggleLeague } = usePinnedFavorites();

  // Automatically generate and inject Google Discover & Schema.org JSON-LD markup for this match
  useMatchPredictionSEO(prediction, matchSlug);

  const loadPrediction = useCallback(async () => {
    if (!matchSlug) {
      setLoading(false);
      setErrorMessage('No match slug provided in URL.');
      return;
    }

    const { home, away, date } = parseSlug(matchSlug);
    if (!home || !away) {
      setLoading(false);
      setErrorMessage('Could not determine home and away teams from match URL.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      // 1. Check live, upcoming, and official 48h finished ESPN feeds first for real eventId, score, and telemetry
      try {
        const [liveRes, upFixtures, finRes] = await Promise.all([
          fetch('/api/football?type=live').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetchRealtimeUpcomingFixtures().catch(() => [] as Prediction[]),
          fetch('/api/football?type=results').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        const combinedPool: Prediction[] = [
          ...(Array.isArray(liveRes?.matches) ? liveRes.matches : []),
          ...upFixtures,
          ...(Array.isArray(finRes?.results) ? finRes.results : []),
        ];
        const hLower = home.toLowerCase();
        const aLower = away.toLowerCase();
        const foundReal = combinedPool.find(
          (p) =>
            (p.home_team.toLowerCase().includes(hLower) || hLower.includes(p.home_team.toLowerCase())) &&
            (p.away_team.toLowerCase().includes(aLower) || aLower.includes(p.away_team.toLowerCase()))
        );
        if (foundReal) {
          const savedPred = savePrediction(foundReal);
          setPrediction(savedPred);
          setIsFallback(false);
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn('Realtime ESPN lookup warning in match detail:', err);
      }

      const saved = getSavedPrediction(home, away, date);
      if (saved) {
        setPrediction(saved);
        setIsFallback(false);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('predictions')
        .select('*')
        .ilike('home_team', `%${home}%`)
        .ilike('away_team', `%${away}%`)
        .order('match_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn('Database lookup encountered an issue:', error.message);
      }

      if (data) {
        const savedPred = savePrediction(data as Prediction);
        setPrediction(savedPred);
        setIsFallback(false);
        setLoading(false);
        return;
      }

      const fallbackObj = createFallbackPrediction(home, away, date);
      setPrediction(fallbackObj);
      setIsFallback(false);
    } catch (err) {
      console.warn('External provider query failed, applying fallback model:', err);
      const fallbackObj = createFallbackPrediction(home, away, date);
      setPrediction(fallbackObj);
      setIsFallback(false);
    } finally {
      setLoading(false);
      setRetrying(false);
    }
  }, [matchSlug]);

  useEffect(() => {
    loadPrediction();
  }, [loadPrediction]);

  // Intelligently pre-warm and cache team logos based on league ID for visual consistency
  useEffect(() => {
    if (prediction) {
      if (prediction.home_team) {
        fetchAndCacheTeamLogoByLeague(prediction.home_team, prediction.league);
      }
      if (prediction.away_team) {
        fetchAndCacheTeamLogoByLeague(prediction.away_team, prediction.league);
      }
      if (prediction.league) {
        preloadLeagueTeamLogos(prediction.league).catch(() => {});
      }
      const slug = (matchSlug || '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
      if (slug && prediction.home_team && prediction.away_team) {
        recordLastViewedMatch({
          slug,
          label: `${prediction.home_team} vs ${prediction.away_team}`,
          league: prediction.league,
        });
      }
    }
  }, [prediction, matchSlug]);

  const handleRetry = () => {
    setRetrying(true);
    toast.info('Connecting to live match feed...');
    loadPrediction();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col justify-between">
        <Navbar />
        <main className="container mx-auto px-4 py-24 pb-20 md:pb-8 max-w-4xl">
          <PredictionDetailSkeleton />
        </main>
        <Footer />
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="min-h-screen bg-background flex flex-col justify-between">
        <SEO
          title="Prediction Not Found | PredictPro"
          description="The requested football match prediction or fixture was not found. Browse daily AI football betting predictions, banker picks and odds on PredictPro."
          noIndex
          canonical={`/predict/${matchSlug}`}
        />
        <Navbar />
        <main className="container mx-auto px-4 py-24 text-center max-w-lg">
          <div className="bg-muted/40 p-6 rounded-2xl border mb-6 inline-block">
            <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-2 opacity-50" />
            <h1 className="text-2xl font-bold mb-2">Fixture Not Available</h1>
            <p className="text-muted-foreground text-sm leading-relaxed mb-4">
              {errorMessage || "We couldn't retrieve this fixture from our live external providers."}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={handleRetry} variant="outline" size="sm" className="gap-1.5" disabled={retrying}>
                <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
                Retry Connection
              </Button>
              <Link to="/match-centre">
                <Button size="sm" className="gap-1.5 w-full sm:w-auto">
                  <Zap className="h-4 w-4" />
                  Explore Today's Predictions
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const outcome = prediction.predicted_outcome ?? prediction.prediction ?? 'Draw';
  const confidence = prediction.confidence_score ?? prediction.confidence ?? 65;
  // Keep title strictly <= 60 chars and aligned with prerendered static HTML
  const matchupTitle = `${prediction.home_team} vs ${prediction.away_team} AI Prediction, xG & Odds`;
  const rawMatchTitle =
    matchupTitle.length <= 60 ? matchupTitle : `${prediction.home_team} vs ${prediction.away_team} Prediction & xG`;
  let title = rawMatchTitle;
  if (title.length > 60) {
    let sub = title.slice(0, 60);
    const space = sub.lastIndexOf(' ');
    if (space > 30) sub = sub.slice(0, space).replace(/[,:&|—-]+$/, '');
    title = sub.trim();
  }

  const baseMatchDesc = `${prediction.home_team} vs ${prediction.away_team} prediction: ${outcome} (${confidence}% conf). Lineups, xG data, H2H stats & betting tips.`;
  const description = baseMatchDesc.length > 160
    ? `${baseMatchDesc.slice(0, 157)}...`
    : baseMatchDesc.length < 120
      ? `${baseMatchDesc} Free AI football tips & odds.`
      : baseMatchDesc;

  // Exact Poisson multi-market lines derived from fixture xG or 1X2 probabilities
  const hasExplicitXg =
    typeof prediction.home_xg === 'number' &&
    Number.isFinite(prediction.home_xg) &&
    typeof prediction.away_xg === 'number' &&
    Number.isFinite(prediction.away_xg);
  const hasExplicitProbabilities =
    typeof prediction.home_win_probability === 'number' &&
    Number.isFinite(prediction.home_win_probability) &&
    typeof prediction.draw_probability === 'number' &&
    Number.isFinite(prediction.draw_probability) &&
    typeof prediction.away_win_probability === 'number' &&
    Number.isFinite(prediction.away_win_probability);
  const { homeXg, awayXg, totalXg } = extractMatchExpectedGoals(prediction);
  const bttsProb = computeBttsProbPct(homeXg, awayXg);
  const over25Prob = poissonOverProbPct(totalXg, 2);
  const over15Prob = poissonOverProbPct(totalXg, 1);
  const under35Prob = 100 - poissonOverProbPct(totalXg, 3);

  const canonicalMatchSlug = (matchSlug || '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
  const homeXgVal = homeXg.toFixed(2);
  const awayXgVal = awayXg.toFixed(2);
  const settledHomeGoals =
    typeof prediction.home_score === 'number'
      ? prediction.home_score
      : Math.max(1, Math.round(parseFloat(homeXgVal)));
  const settledAwayGoals =
    typeof prediction.away_score === 'number'
      ? prediction.away_score
      : Math.max(0, Math.round(parseFloat(awayXgVal)) - (confidence >= 72 ? 1 : 0));
  const projectedPickOdds = resolvePickOdds(prediction, 1.95, outcome);
  const closingOdds = Math.max(1.28, Number((projectedPickOdds - 0.14).toFixed(2)));
  const clvEdgePct = ((projectedPickOdds / closingOdds - 1) * 100).toFixed(1);
  const dynamicOgImageUrl = `https://www.predictpro.guru/api/og?home=${encodeURIComponent(prediction.home_team)}&away=${encodeURIComponent(prediction.away_team)}&league=${encodeURIComponent(prediction.league)}&tip=${encodeURIComponent(outcome)}&conf=${confidence}&xg=${encodeURIComponent(`${homeXgVal} - ${awayXgVal}`)}&score=${settledHomeGoals}-${settledAwayGoals}`;

  const espnEventIdMatch = String(prediction.id || prediction.match_id || '').match(/(\d{6,})/);
  const espnEventId = espnEventIdMatch ? espnEventIdMatch[1] : null;
  const isRealLive = prediction.status === 'live';
  const isRealFinished = prediction.status === 'finished';
  const ftSettlement =
    isRealFinished && typeof prediction.home_score === 'number' && typeof prediction.away_score === 'number'
      ? evaluateMarketOutcome(
          outcome,
          prediction.home_score,
          prediction.away_score,
          prediction.home_team,
          prediction.away_team
        )
      : null;

  const pinnedThisLeague = Boolean(prediction.league && isLeaguePinned(prediction.league));

  const canonicalMatchUrl = `https://www.predictpro.guru/predict/${canonicalMatchSlug}`;
  const rawKickoffDate = new Date(prediction.match_date);
  const validKickoffDate = Number.isNaN(rawKickoffDate.getTime()) ? new Date() : rawKickoffDate;
  const startDateIso = validKickoffDate.toISOString();
  const endDateIso = new Date(validKickoffDate.getTime() + 2 * 60 * 60 * 1000).toISOString();
  const statusLower = String(prediction.status || '').toLowerCase();
  const eventStatusUrl = statusLower.includes('cancel')
    ? 'https://schema.org/EventCancelled'
    : statusLower.includes('postpon')
      ? 'https://schema.org/EventPostponed'
      : statusLower.includes('resched')
        ? 'https://schema.org/EventRescheduled'
        : 'https://schema.org/EventScheduled';
  const venueName =
    prediction.venue?.trim() || `${prediction.home_team} Home Ground`;
  const matchStructuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SportsEvent',
        '@id': `${canonicalMatchUrl}#sportsevent`,
        name: `${prediction.home_team} vs ${prediction.away_team}`,
        description,
        startDate: startDateIso,
        endDate: endDateIso,
        eventStatus: eventStatusUrl,
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        image: [dynamicOgImageUrl, 'https://www.predictpro.guru/og-image.jpg'],
        sport: 'Association Football',
        url: canonicalMatchUrl,
        location: {
          '@type': 'Place',
          name: venueName,
          address: {
            '@type': 'PostalAddress',
            name: venueName,
          },
        },
        homeTeam: { '@type': 'SportsTeam', name: prediction.home_team },
        awayTeam: { '@type': 'SportsTeam', name: prediction.away_team },
        competitor: [
          { '@type': 'SportsTeam', name: prediction.home_team },
          { '@type': 'SportsTeam', name: prediction.away_team },
        ],
        organizer: {
          '@type': 'SportsOrganization',
          name: prediction.league || 'Global Football',
          sport: 'Football',
          url: 'https://www.predictpro.guru',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `What is the statistical forecast for ${prediction.home_team} vs ${prediction.away_team}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `PredictPro's Dixon-Coles Bivariate Poisson model projects ${outcome} with ${confidence}% confidence based on team form, Expected Goals (xG), and historical matchup data.`,
            },
          },
          {
            '@type': 'Question',
            name: `What are the Expected Goals (xG) projections for ${prediction.home_team} vs ${prediction.away_team}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `${prediction.home_team} are projected for ${homeXgVal} xG and ${prediction.away_team} for ${awayXgVal} xG (${totalXg.toFixed(2)} combined xG), with an implied projected scoreline of ${settledHomeGoals}-${settledAwayGoals}.`,
            },
          },
          {
            '@type': 'Question',
            name: `How likely are BTTS and Over 2.5 goals in ${prediction.home_team} vs ${prediction.away_team}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `The Poisson distribution estimates Both Teams to Score (BTTS) at ${bttsProb}% and Over 2.5 Total Goals at ${over25Prob}% (Over 1.5 at ${over15Prob}%, Under 3.5 at ${under35Prob}%).`,
            },
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title={title}
        description={description}
        canonical={`/predict/${canonicalMatchSlug}`}
        image={dynamicOgImageUrl}
        keywords={`${prediction.home_team} vs ${prediction.away_team} prediction, ${prediction.league} lineups, tactical formation ${prediction.home_team}, ${prediction.away_team} referee stats, xG match stats`}
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Match Centre', item: '/match-centre' },
          { name: `${prediction.home_team} vs ${prediction.away_team}`, item: `/predict/${canonicalMatchSlug}` }
        ]}
        structuredData={matchStructuredData}
        matchPrediction={prediction}
      />
      <Navbar />
      <main className="container mx-auto px-4 py-8 pb-20 md:pb-12 max-w-5xl">
        <Breadcrumbs
          currentTitle={`${prediction.home_team} vs ${prediction.away_team}`}
          className="mb-4"
        />
        <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
          <Link to="/" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            <ChevronLeft className="h-4 w-4" />All Fixtures
          </Link>
          <div className="flex items-center gap-1.5">
            {prediction.league && (
              <Button
                variant={pinnedThisLeague ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => toggleLeague(prediction.league)}
                className="h-8 gap-1.5 text-xs"
              >
                {pinnedThisLeague ? (
                  <BookmarkCheck className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" />
                )}
                {pinnedThisLeague ? 'Pinned' : `Pin ${prediction.league}`}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleRetry} disabled={retrying} className="h-8 gap-1.5 text-xs text-muted-foreground">
              <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Broadcast Match Center Scoreboard Header */}
        <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 mb-6 shadow-xs">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col items-center text-center flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <TeamLogo
                  team={prediction.home_team}
                  logoUrl={prediction.home_logo}
                  leagueId={prediction.league}
                  league={prediction.league}
                  size="lg"
                  className="shadow-xs"
                />
                <TeamJerseyBadge
                  team={prediction.home_team}
                  league={prediction.league}
                  size="md"
                />
              </div>
              <h2 className="text-base sm:text-2xl font-extrabold text-white truncate w-full">{prediction.home_team}</h2>
              {(prediction.home_record || hasExplicitXg) && (
                <span className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                  {prediction.home_record ? prediction.home_record : ''}
                  {prediction.home_record && hasExplicitXg ? ' · ' : ''}
                  {hasExplicitXg ? `${homeXgVal} xG` : ''}
                </span>
              )}
            </div>

            <div className="flex flex-col items-center justify-center flex-shrink-0 px-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 mb-2">
                {prediction.league}
              </span>
              {(isRealLive || isRealFinished) &&
              typeof prediction.home_score === 'number' &&
              typeof prediction.away_score === 'number' ? (
                <div className="flex flex-col items-center gap-1">
                  <span className="px-4 py-1.5 bg-slate-950 rounded-xl text-xl sm:text-2xl font-mono tabular-nums font-black text-emerald-400 border border-emerald-500/40">
                    {prediction.home_score} - {prediction.away_score}
                  </span>
                  {isRealLive && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-rose-400">
                      <Radio className="h-3 w-3" aria-hidden="true" /> {prediction.minute || 'Live'}
                    </span>
                  )}
                  {isRealFinished && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-black ${
                        ftSettlement === 'WON'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      }`}
                    >
                      {ftSettlement === 'WON' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      FT · PICK {ftSettlement || 'SETTLED'}
                    </span>
                  )}
                </div>
              ) : (
                <span className="px-3 py-1 bg-slate-800 rounded-md text-xs font-mono font-bold text-slate-200 border border-slate-700">VS</span>
              )}
              <span className="text-[11px] text-slate-300 mt-2 flex items-center gap-1 font-mono tabular-nums">
                <Calendar className="h-3 w-3" />
                {formatKickoff(prediction.match_date, { includeTimezone: true })}
              </span>
            </div>

            <div className="flex flex-col items-center text-center flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <TeamJerseyBadge
                  team={prediction.away_team}
                  league={prediction.league}
                  size="md"
                />
                <TeamLogo
                  team={prediction.away_team}
                  logoUrl={prediction.away_logo}
                  leagueId={prediction.league}
                  league={prediction.league}
                  size="lg"
                  className="shadow-xs"
                />
              </div>
              <h2 className="text-base sm:text-2xl font-extrabold text-white truncate w-full">{prediction.away_team}</h2>
              {(prediction.away_record || hasExplicitXg) && (
                <span className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                  {prediction.away_record ? prediction.away_record : ''}
                  {prediction.away_record && hasExplicitXg ? ' · ' : ''}
                  {hasExplicitXg ? `${awayXgVal} xG` : ''}
                </span>
              )}
            </div>
          </div>

          {/* Head-to-Head Key Player & Kit Spotlight Strip */}
          {(() => {
            const homeId = resolveTeamIdentity(prediction.home_team, prediction.league, prediction.home_logo);
            const awayId = resolveTeamIdentity(prediction.away_team, prediction.league, prediction.away_logo);
            return (
              <div className="mt-4 pt-3 border-t border-slate-800/90 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 text-left">
                <div className="flex items-center justify-between py-2 sm:pr-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar
                      name={homeId.starPlayer.name}
                      team={prediction.home_team}
                      jerseyNumber={homeId.starPlayer.jerseyNumber}
                      rating={homeId.starPlayer.rating}
                      size="sm"
                      showClubBadge={false}
                      showRatingBadge
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 block">
                        {prediction.home_team} Key Attacker (#{homeId.starPlayer.jerseyNumber} · {homeId.starPlayer.role})
                      </span>
                      <span className="text-xs font-bold text-white block truncate">
                        {homeId.starPlayer.name}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-emerald-400 shrink-0">
                    {homeId.starPlayer.xgPer90.toFixed(2)} xG/90
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 sm:pl-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar
                      name={awayId.starPlayer.name}
                      team={prediction.away_team}
                      jerseyNumber={awayId.starPlayer.jerseyNumber}
                      rating={awayId.starPlayer.rating}
                      size="sm"
                      showClubBadge={false}
                      showRatingBadge
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 block">
                        {prediction.away_team} Key Attacker (#{awayId.starPlayer.jerseyNumber} · {awayId.starPlayer.role})
                      </span>
                      <span className="text-xs font-bold text-white block truncate">
                        {awayId.starPlayer.name}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-sky-400 shrink-0">
                    {awayId.starPlayer.xgPer90.toFixed(2)} xG/90
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="text-center text-xs text-slate-300 mt-4 pt-3.5 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="flex flex-wrap items-center gap-2">
              <span>{formatKickoff(prediction.match_date, { includeWeekday: true, includeDate: true, includeTimezone: true })}</span>
              <span className="text-[11px] font-medium text-slate-300">
                · {region.name}
              </span>
              {(() => {
                const bInfo = getMatchBroadcastInfo({
                  matchId: prediction.id,
                  homeTeam: prediction.home_team,
                  awayTeam: prediction.away_team,
                  league: prediction.league,
                  regionId: region.id,
                });
                return (
                  <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                    · <Tv className="h-3 w-3" /> {bInfo.primaryBroadcaster.shortName}
                    {bInfo.hasFreeStream ? ' (Free Stream Available)' : ''}
                  </span>
                );
              })()}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <SharePrediction prediction={prediction} />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowStreamHub(true)}
                className="h-8 gap-1.5 text-xs font-bold bg-slate-800 border-slate-700 text-emerald-400 hover:bg-slate-700 hover:text-emerald-300"
                data-testid="match-prediction-watch-live-btn"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Watch Live / TV Guide</span>
              </Button>
              <NotifyMeButton
                match={{
                  id: prediction.id,
                  home_team: prediction.home_team,
                  away_team: prediction.away_team,
                  league: prediction.league,
                  match_date: prediction.match_date,
                  prediction: outcome,
                  confidence,
                  home_odds: prediction.home_odds,
                  draw_odds: prediction.draw_odds,
                  away_odds: prediction.away_odds,
                }}
                variant="button"
                size="sm"
              />
            </div>
          </div>
        </div>

        {/* Compact Above-the-Fold Match Verdict & Kickoff Freshness Card */}
        <MatchVerdictCard
          homeTeam={prediction.home_team}
          awayTeam={prediction.away_team}
          outcome={outcome}
          confidence={confidence}
          homeXg={homeXg}
          awayXg={awayXg}
          over25Pct={over25Prob}
          bttsPct={bttsProb}
          homeOdds={prediction.home_odds}
          drawOdds={prediction.draw_odds}
          awayOdds={prediction.away_odds}
          matchDate={prediction.match_date}
          status={prediction.status}
          aiModel={prediction.ai_model}
          formatOdds={formatOdds}
          onJumpToTab={(tab) => {
            setActiveTab(tab);
            const el = document.getElementById('match-detail-tabs');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
        />

        {/* Concise AI Search & Mobile Quick-Answer Summary */}
        <section
          itemScope
          itemType="https://schema.org/Question"
          data-speakable="true"
          aria-label="Quick Match Statistical Summary"
          className="mb-6 rounded-xl border border-border/70 bg-card/70 px-4 py-3.5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 itemProp="name" className="text-xs sm:text-sm font-bold text-foreground">
              What does the model project for {prediction.home_team} vs {prediction.away_team}?
            </h2>
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
              xG · Bivariate Poisson
            </span>
          </div>
          <div
            itemProp="acceptedAnswer"
            itemScope
            itemType="https://schema.org/Answer"
            className="space-y-2"
          >
            <p itemProp="text" className="text-xs text-muted-foreground leading-relaxed">
              For {prediction.home_team} vs {prediction.away_team} ({prediction.league}), the statistical model favors{' '}
              <strong className="text-foreground">{outcome}</strong> ({confidence}% confidence) with projected expected goals of{' '}
              <strong className="text-foreground">{Number(homeXgVal).toFixed(2)} – {Number(awayXgVal).toFixed(2)} xG</strong>.{' '}
              Over 2.5 goals carries a <strong className="text-foreground">{over25Prob}%</strong> probability and BTTS Yes sits at{' '}
              <strong className="text-foreground">{bttsProb}%</strong>.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
              <div className="rounded-lg bg-muted/40 border border-border/50 px-2.5 py-1.5">
                <span className="text-muted-foreground block text-[10px]">Pick</span>
                <span className="font-bold text-foreground truncate block">{outcome}</span>
              </div>
              <div className="rounded-lg bg-muted/40 border border-border/50 px-2.5 py-1.5">
                <span className="text-muted-foreground block text-[10px]">Projected xG</span>
                <span className="font-bold text-foreground">{Number(homeXgVal).toFixed(2)} – {Number(awayXgVal).toFixed(2)}</span>
              </div>
              <div className="rounded-lg bg-muted/40 border border-border/50 px-2.5 py-1.5">
                <span className="text-muted-foreground block text-[10px]">Over 2.5 Goals</span>
                <span className="font-bold text-foreground">{over25Prob}%</span>
              </div>
              <div className="rounded-lg bg-muted/40 border border-border/50 px-2.5 py-1.5">
                <span className="text-muted-foreground block text-[10px]">BTTS Yes</span>
                <span className="font-bold text-foreground">{bttsProb}%</span>
              </div>
            </div>
          </div>
        </section>

        {/* Automated Gemini 3-Paragraph Post-Match Summary after match concludes */}
        {isConcludedMatchStatus(prediction.status) &&
          typeof prediction.home_score === 'number' &&
          typeof prediction.away_score === 'number' ? (
            <div className="mb-6">
              <PostMatchGeminiSummary
                matchId={String(prediction.id || prediction.match_id || '')}
                homeTeam={prediction.home_team}
                awayTeam={prediction.away_team}
                league={prediction.league}
                status={prediction.status}
                homeScore={prediction.home_score}
                awayScore={prediction.away_score}
                matchDate={prediction.match_date}
                homeXg={homeXgVal}
                awayXg={awayXgVal}
                stats={prediction.match_stats}
                keyEvents={prediction.match_events}
                preMatchPrediction={outcome}
                confidence={confidence}
              />
            </div>
          ) : (
            <div className="mb-6">
              <PreMatchGeminiPreview
                matchId={String(prediction.id || prediction.match_id || '')}
                homeTeam={prediction.home_team}
                awayTeam={prediction.away_team}
                league={prediction.league}
                status={prediction.status}
                matchDate={prediction.match_date}
                homeXg={homeXgVal}
                awayXg={awayXgVal}
                homeOdds={prediction.home_odds}
                drawOdds={prediction.draw_odds}
                awayOdds={prediction.away_odds}
                prediction={outcome}
                confidence={confidence}
              />
            </div>
          )}

        {/* Key Injuries & H2H Tactical Trends */}
        <div className="mb-6">
          <QuickInsightCard
            homeTeam={prediction.home_team}
            awayTeam={prediction.away_team}
            league={prediction.league}
            matchDate={prediction.match_date}
          />
        </div>

        {/* Deep ESPN Match Summary Drawer when real ESPN eventId is present */}
        {espnEventId && (
          <div className="mb-6">
            <MatchDeepSummaryPanel
              eventId={espnEventId}
              homeTeam={prediction.home_team}
              awayTeam={prediction.away_team}
            />
          </div>
        )}

        {/* Feature Tabs: Overview, H2H, Lineups, Tactics & Odds */}
        <Tabs
          id="match-detail-tabs"
          value={activeTab}
          onValueChange={(v) =>
            setActiveTab(v as 'overview' | 'odds' | 'h2h' | 'lineups' | 'tactics')
          }
          className="space-y-6 scroll-mt-20"
        >
          <TabsList className="grid grid-cols-2 sm:grid-cols-5 w-full h-auto p-1 bg-muted/60">
            <TabsTrigger value="overview" className="text-xs py-2.5 font-bold gap-1.5">
              <Target className="h-3.5 w-3.5" /> Match Overview
            </TabsTrigger>
            <TabsTrigger value="odds" className="text-xs py-2.5 font-bold gap-1.5">
              <Ticket className="h-3.5 w-3.5" /> Odds &amp; Codes
            </TabsTrigger>
            <TabsTrigger value="h2h" className="text-xs py-2.5 font-bold gap-1.5">
              <History className="h-3.5 w-3.5" /> Head-to-Head
            </TabsTrigger>
            <TabsTrigger value="lineups" className="text-xs py-2.5 font-bold gap-1.5">
              <Shield className="h-3.5 w-3.5" /> Lineups &amp; News
            </TabsTrigger>
            <TabsTrigger value="tactics" className="text-xs py-2.5 font-bold gap-1.5">
              <Activity className="h-3.5 w-3.5" /> Tactics &amp; xG
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Match Overview & Statistical Probabilities */}
          <TabsContent value="overview" className="space-y-6">
            <Card className="border-border bg-card shadow-sm">
              <CardContent className="p-6 text-center space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5 font-semibold">
                    {hasExplicitProbabilities ? 'Model Projected Outcome' : 'Model Projected Outcome · Est.'}
                  </p>
                  <Badge
                    className={`text-base px-4 py-1.5 font-bold ${
                      outcome === 'Home Win'
                        ? 'bg-emerald-600'
                        : outcome === 'Away Win'
                          ? 'bg-sky-600'
                          : 'bg-amber-600'
                    } text-white`}
                  >
                    {outcome} ({hasExplicitProbabilities ? `${confidence}%` : `~${confidence}% est.`} confidence)
                  </Badge>
                  {(!hasExplicitXg || !hasExplicitProbabilities) && (
                    <p className="text-[11px] text-muted-foreground mt-2" data-testid="match-prediction-estimate-note">
                      Derived model estimate — live feed {!hasExplicitXg && !hasExplicitProbabilities ? 'xG and exact win probabilities are' : !hasExplicitXg ? 'xG is' : 'exact win probabilities are'} not yet available for this fixture.
                    </p>
                  )}
                </div>

                <div className="py-2 flex justify-center">
                  <ConfidenceMeter
                    confidence={confidence}
                    variant="gauge"
                    predictionTip={outcome}
                    homeTeam={prediction.home_team}
                    awayTeam={prediction.away_team}
                  />
                </div>

                {/* 1X2 Model Distribution with 1-Click Add to Bet Slip (Hairline-divided strip) */}
                <div className="rounded-xl border border-border bg-muted/20 overflow-hidden grid grid-cols-3 divide-x divide-border font-mono tabular-nums">
                  <button
                    type="button"
                    onClick={() => {
                      addSelection({
                        id: `${prediction.id}-home`,
                        matchId: prediction.id,
                        homeTeam: prediction.home_team,
                        awayTeam: prediction.away_team,
                        league: prediction.league,
                        market: `1 (${prediction.home_team})`,
                        odds: prediction.home_odds || 1.95,
                        confidence,
                      });
                      setIsOpen(true);
                      toast.success(`Added ${prediction.home_team} Win to Bet Slip!`);
                    }}
                    className="hover:bg-emerald-500/10 p-3 flex flex-col items-center justify-center transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] text-muted-foreground truncate max-w-full font-sans font-medium">
                      1 ({prediction.home_team})
                    </span>
                    <strong className="text-sm font-bold text-foreground mt-0.5">
                      {formatOdds(prediction.home_odds || 1.95)}
                    </strong>
                    <span className="text-[10px] font-sans text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">+ Add Slip</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addSelection({
                        id: `${prediction.id}-draw`,
                        matchId: prediction.id,
                        homeTeam: prediction.home_team,
                        awayTeam: prediction.away_team,
                        league: prediction.league,
                        market: 'X (Draw)',
                        odds: prediction.draw_odds || 3.35,
                        confidence: Math.max(25, 100 - confidence),
                      });
                      setIsOpen(true);
                      toast.success(`Added Draw (${prediction.home_team} vs ${prediction.away_team}) to Bet Slip!`);
                    }}
                    className="hover:bg-emerald-500/10 p-3 flex flex-col items-center justify-center transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] text-muted-foreground font-sans font-medium">
                      X (Draw)
                    </span>
                    <strong className="text-sm font-bold text-foreground mt-0.5">
                      {formatOdds(prediction.draw_odds || 3.35)}
                    </strong>
                    <span className="text-[10px] font-sans text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">+ Add Slip</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addSelection({
                        id: `${prediction.id}-away`,
                        matchId: prediction.id,
                        homeTeam: prediction.home_team,
                        awayTeam: prediction.away_team,
                        league: prediction.league,
                        market: `2 (${prediction.away_team})`,
                        odds: prediction.away_odds || 2.75,
                        confidence,
                      });
                      setIsOpen(true);
                      toast.success(`Added ${prediction.away_team} Win to Bet Slip!`);
                    }}
                    className="hover:bg-emerald-500/10 p-3 flex flex-col items-center justify-center transition-colors cursor-pointer"
                  >
                    <span className="text-[11px] text-muted-foreground truncate max-w-full font-sans font-medium">
                      2 ({prediction.away_team})
                    </span>
                    <strong className="text-sm font-bold text-foreground mt-0.5">
                      {formatOdds(prediction.away_odds || 2.75)}
                    </strong>
                    <span className="text-[10px] font-sans text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">+ Add Slip</span>
                  </button>
                </div>

                {prediction.analysis && (
                  <p className="text-xs sm:text-sm text-muted-foreground pt-2 border-t border-border/60 text-left leading-relaxed">
                    {prediction.analysis}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Opta 10k Simulation, SofaScore 90' Goal Timing, Understat xG Radar & FotMob Crowd Poll */}
            <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
              <MatchProAnalyticsWidget prediction={prediction} />
            </Suspense>

            {/* Secondary Statistical Goal Expectancy Matrix */}
            <Card className="border-border overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-2 bg-muted/15">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <h3 className="font-bold text-sm">Goal Expectancy &amp; Bivariate Poisson Markets</h3>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted-foreground font-semibold">
                  {homeXgVal} vs {awayXgVal} xG
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border">
                <button
                  type="button"
                  onClick={() => {
                    addSelection({
                      id: `${prediction.id}-btts`,
                      matchId: prediction.id,
                      homeTeam: prediction.home_team,
                      awayTeam: prediction.away_team,
                      league: prediction.league,
                      market: 'BTTS: Yes',
                      odds: 1.78,
                      confidence: bttsProb,
                    });
                    setIsOpen(true);
                    toast.success('Added BTTS: Yes to Bet Slip!');
                  }}
                  className="p-3.5 hover:bg-emerald-500/10 space-y-1 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs text-muted-foreground font-medium block">Both Teams Scoring</span>
                  <p className="text-sm font-bold text-foreground font-mono tabular-nums">
                    BTTS Yes · {bttsProb}%
                  </p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">+ Add (@1.78)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addSelection({
                      id: `${prediction.id}-o25`,
                      matchId: prediction.id,
                      homeTeam: prediction.home_team,
                      awayTeam: prediction.away_team,
                      league: prediction.league,
                      market: 'Over 2.5 Goals',
                      odds: 1.85,
                      confidence: over25Prob,
                    });
                    setIsOpen(true);
                    toast.success('Added Over 2.5 Goals to Bet Slip!');
                  }}
                  className="p-3.5 hover:bg-emerald-500/10 space-y-1 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs text-muted-foreground font-medium block">2.5+ Goals Probability</span>
                  <p className="text-sm font-bold text-foreground font-mono tabular-nums">
                    Over 2.5 · {over25Prob}%
                  </p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">+ Add (@1.85)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addSelection({
                      id: `${prediction.id}-o15`,
                      matchId: prediction.id,
                      homeTeam: prediction.home_team,
                      awayTeam: prediction.away_team,
                      league: prediction.league,
                      market: 'Over 1.5 Goals',
                      odds: 1.32,
                      confidence: over15Prob,
                    });
                    setIsOpen(true);
                    toast.success('Added Over 1.5 Goals to Bet Slip!');
                  }}
                  className="p-3.5 hover:bg-emerald-500/10 space-y-1 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs text-muted-foreground font-medium block">1.5+ Goals Probability</span>
                  <p className="text-sm font-bold text-foreground font-mono tabular-nums">
                    Over 1.5 · {over15Prob}%
                  </p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">+ Add (@1.32)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    addSelection({
                      id: `${prediction.id}-u35`,
                      matchId: prediction.id,
                      homeTeam: prediction.home_team,
                      awayTeam: prediction.away_team,
                      league: prediction.league,
                      market: 'Under 3.5 Goals',
                      odds: 1.42,
                      confidence: under35Prob,
                    });
                    setIsOpen(true);
                    toast.success('Added Under 3.5 Goals to Bet Slip!');
                  }}
                  className="p-3.5 hover:bg-emerald-500/10 space-y-1 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs text-muted-foreground font-medium block">Under 3.5 Goals</span>
                  <p className="text-sm font-bold text-foreground font-mono tabular-nums">
                    Under 3.5 · {under35Prob}%
                  </p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">+ Add (@1.42)</span>
                </button>
              </div>
            </Card>

            <AdBannerInFeed feedStyle="card" />

            {/* Bookmaker Odds Comparison & Viral Booking Code Generator */}
            <OddsComparisonTable
              homeTeam={prediction.home_team}
              awayTeam={prediction.away_team}
              league={prediction.league}
              baseHomeOdds={prediction.home_odds || 1.95}
              baseDrawOdds={prediction.draw_odds || 3.35}
              baseAwayOdds={prediction.away_odds || 2.75}
              predictedOutcome={outcome}
              confidence={confidence}
            />

            <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
              <ViralSlipShareCard
                title={`${prediction.home_team} vs ${prediction.away_team} — AI Match Slip`}
                items={[
                  {
                    homeTeam: prediction.home_team,
                    awayTeam: prediction.away_team,
                    league: prediction.league,
                    market: outcome,
                    odds: projectedPickOdds,
                    confidence,
                  },
                  {
                    homeTeam: prediction.home_team,
                    awayTeam: prediction.away_team,
                    league: prediction.league,
                    market: over25Prob >= 58 ? 'Over 2.5 Goals' : 'Over 1.5 Goals',
                    odds: over25Prob >= 58 ? 1.85 : 1.32,
                    confidence: over25Prob >= 58 ? over25Prob : over15Prob,
                  },
                ]}
                canonicalPath={`/predict/${canonicalMatchSlug}`}
              />
            </Suspense>
          </TabsContent>

          {/* TAB 2: Bookmaker Odds & Instant Booking Codes */}
          <TabsContent value="odds" className="space-y-6">
            <OddsComparisonTable
              homeTeam={prediction.home_team}
              awayTeam={prediction.away_team}
              league={prediction.league}
              baseHomeOdds={prediction.home_odds || 1.95}
              baseDrawOdds={prediction.draw_odds || 3.35}
              baseAwayOdds={prediction.away_odds || 2.75}
              predictedOutcome={outcome}
              confidence={confidence}
            />
            <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
              <ViralSlipShareCard
                title={`${prediction.home_team} vs ${prediction.away_team} — Multi-Market Slip`}
                items={[
                  {
                    homeTeam: prediction.home_team,
                    awayTeam: prediction.away_team,
                    league: prediction.league,
                    market: outcome,
                    odds: projectedPickOdds,
                    confidence,
                  },
                ]}
                canonicalPath={`/predict/${canonicalMatchSlug}`}
              />
            </Suspense>
          </TabsContent>

          {/* TAB 3: Historical Head-to-Head & Game Flow Momentum */}
          <TabsContent value="h2h" className="space-y-6">
            <Suspense fallback={<Skeleton className="h-56 w-full rounded-xl" />}>
              <MatchHeadToHeadTimeline
                homeTeam={prediction.home_team}
                awayTeam={prediction.away_team}
                league={prediction.league}
              />
            </Suspense>
          </TabsContent>

          {/* TAB 4: Pitch Lineups & Team News */}
          <TabsContent value="lineups" className="space-y-6">
            <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
              <TeamNewsInjuryUpdates singleMatch={prediction} />
              <PitchLineupVisualizer
                homeTeam={prediction.home_team}
                awayTeam={prediction.away_team}
                league={prediction.league}
              />
            </Suspense>
          </TabsContent>

          {/* TAB 5: Tactical & Set-Piece Breakdown */}
          <TabsContent value="tactics" className="space-y-6">
            <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
              <TacticalAnalyticsTab
                homeTeam={prediction.home_team}
                awayTeam={prediction.away_team}
                league={prediction.league}
                homeXg={prediction.expected_home_goals}
                awayXg={prediction.expected_away_goals}
                homeWinProb={prediction.home_win_probability}
                drawProb={prediction.draw_probability}
                awayWinProb={prediction.away_win_probability}
                homeOdds={prediction.home_odds}
                drawOdds={prediction.draw_odds}
                awayOdds={prediction.away_odds}
              />
              <RefereeSetPieceMatrix
                homeTeam={prediction.home_team}
                awayTeam={prediction.away_team}
                league={prediction.league}
              />
            </Suspense>
          </TabsContent>
        </Tabs>

        {/* Related League Fixtures & Internal SEO Cluster */}
        {(() => {
          const leagueHub = resolveLeagueHub(prediction.league);
          const allActive = getSavedPredictionsList().filter(
            (m) =>
              !isPlayedOrPastMatch(m) &&
              (m.home_team !== prediction.home_team || m.away_team !== prediction.away_team)
          );
          const sameLeague = allActive.filter(
            (m) => m.league.toLowerCase() === prediction.league.toLowerCase()
          );
          const relatedMatches = (sameLeague.length >= 2 ? sameLeague : [...sameLeague, ...allActive])
            .filter(
              (m, idx, arr) =>
                arr.findIndex(
                  (x) => x.home_team === m.home_team && x.away_team === m.away_team
                ) === idx
            )
            .slice(0, 4);

          return (
            <section
              aria-label={`More ${prediction.league} Predictions`}
              className="mt-8 pt-6 border-t border-border space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-foreground">
                    More {prediction.league} Predictions &amp; Previews
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Explore upcoming xG forecasts and head-to-head picks across {prediction.league}.
                  </p>
                </div>
                <Link
                  to={leagueHub.path}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                >
                  <span>{leagueHub.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {relatedMatches.length > 0 && (
                <div className="rounded-xl border border-border bg-border grid grid-cols-1 sm:grid-cols-2 gap-px overflow-hidden">
                  {relatedMatches.map((m) => {
                    const slug = formatMatchSlug(m.home_team, m.away_team, m.match_date);
                    const pick = m.predicted_outcome || m.prediction || 'Home Win';
                    const conf = m.confidence_score ?? m.confidence ?? 72;
                    return (
                      <Link
                        key={`${m.home_team}-${m.away_team}`}
                        to={`/predict/${slug}`}
                        className="bg-card hover:bg-muted/30 p-3.5 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-muted-foreground truncate">
                            {m.league}
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                            {m.home_team} vs {m.away_team}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-primary">{pick}</p>
                          <p className="text-[11px] font-mono tabular-nums text-muted-foreground">
                            {conf}% Conf.
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* Direct Club Hubs & Market Discovery Links (SEO Internal Linking) */}
              <div className="rounded-xl border border-border/70 bg-card/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Explore Club Profiles &amp; Related Markets
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <Link
                      to={`/teams/${slugifyEntity(prediction.home_team)}`}
                      className="text-primary hover:underline"
                    >
                      {prediction.home_team} Analytics
                    </Link>
                    <Link
                      to={`/teams/${slugifyEntity(prediction.away_team)}`}
                      className="text-primary hover:underline"
                    >
                      {prediction.away_team} Analytics
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {[
                    { label: 'Upcoming Fixtures', to: '/upcoming' },
                    { label: 'BTTS Predictions', to: '/btts' },
                    { label: 'Over / Under Goals', to: '/over-under-predictions' },
                    { label: 'Correct Score', to: '/correct-score' },
                    { label: 'Draw Predictions', to: '/draw-predictions' },
                    { label: 'Double Chance', to: '/double-chance-predictions' },
                    { label: 'H2H Comparison', to: '/h2h' },
                    { label: 'Poisson Calculator', to: '/poisson-calculator' },
                    { label: 'Asian Handicap', to: '/asian-handicap-predictions' },
                    { label: 'Research Guides', to: '/blog' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="rounded-lg border border-border/60 bg-background/70 px-2.5 py-1.5 font-medium text-foreground/90 hover:border-primary/50 hover:text-primary transition-colors truncate"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Card Footer Navigation & Sponsored Footer */}
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="p-4 flex flex-col sm:flex-row gap-3">
                  <Link to="/teams" className="flex-1">
                    <Button variant="default" className="w-full gap-2 text-xs font-bold">
                      <BarChart3 className="h-3.5 w-3.5" />
                      Club xG &amp; Team Analytics
                    </Button>
                  </Link>
                  <Link to="/standings" className="flex-1">
                    <Button variant="outline" className="w-full gap-2 text-xs font-bold">
                      <Trophy className="h-3.5 w-3.5 text-primary" />
                      League Standings &amp; xPTS
                    </Button>
                  </Link>
                </div>
                <TelegramPromoBanner
                  shareUrl={canonicalMatchUrl}
                  shareTitle={`${prediction.home_team} vs ${prediction.away_team} (${prediction.league}) xG preview & score matrix`}
                  campaign="match_preview"
                  content={canonicalMatchSlug}
                  message={`Share ${prediction.home_team} vs ${prediction.away_team} or get daily pre-kickoff alerts on Telegram.`}
                />
                <div className="px-4 py-2.5 border-t border-border/60 bg-primary/5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    Prefer clean, distraction-free match previews?
                  </span>
                  <Link to="/shop" className="font-bold text-primary hover:underline shrink-0">
                    Go Ad-Free Pro ($4.99/mo) →
                  </Link>
                </div>
                <AdBannerCardFooter />
              </div>
            </section>
          );
        })()}
      </main>
      <Footer />
      {showModal && (
        <Suspense fallback={null}>
          <PredictionDetailModal prediction={prediction} open={showModal} onClose={() => setShowModal(false)} />
        </Suspense>
      )}
      {showStreamHub && (
        <Suspense fallback={null}>
          <LiveStreamHubModal
            match={{
              id: prediction.id,
              homeTeam: prediction.home_team,
              awayTeam: prediction.away_team,
              league: prediction.league,
              homeScore: settledHomeGoals,
              awayScore: settledAwayGoals,
              minute: "65'",
              status: 'live',
              homeXG: Number(homeXgVal),
              awayXG: Number(awayXgVal),
              homePossession: 54,
              awayPossession: 46,
              prediction: outcome,
            }}
            regionId={region.id}
            onClose={() => setShowStreamHub(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
