import { useState, useMemo, Suspense } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { usePersonalizedDashboard } from '@/hooks/usePersonalizedDashboard';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { useSubscription } from '@/hooks/useSubscription';
import { PinnedTeamCard } from '@/components/PinnedTeamCard';
import { PinnedLeagueCard } from '@/components/PinnedLeagueCard';
import { PinSelectionModal } from '@/components/PinSelectionModal';
import { TeamLogo } from '@/components/TeamLogo';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Pin,
  Shield,
  Trophy,
  Calendar,
  Plus,
  PlusCircle,
  UserCheck,
  LogIn,
  Layers,
  Activity,
  ChevronRight,
  BellRing,
  Bookmark,
  BookmarkCheck,
  History,
  Users,
  Trash2,
  ExternalLink,
  CloudOff,
  CheckCircle2,
  BookOpen,
  BellOff,
  Flame,
  Eye,
  Copy,
  ArrowUpDown,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { getKickoffFreshness } from '@/utils/kickoffFreshness';
import { Skeleton } from '@/components/ui/skeleton';
import { useDailyVisitStreak } from '@/hooks/useDailyVisitStreak';

const ForecastCalibrationPortfolio = lazyWithRetry(() =>
  import('@/components/ForecastCalibrationPortfolio').then((m) => ({
    default: m.ForecastCalibrationPortfolio,
  }))
);

export default function PersonalizedDashboard() {
  const {
    isAuthenticated,
    user,
    syncStatus,
    pinnedLeagues,
    pinnedTeams,
    favoritePlayers,
    savedMatches,
    savedArticles,
    recentlyViewed,
    notificationPreferences,
    pinnedTeamStatsList,
    pinnedLeagueOverviews,
    favoritePlayerProfiles,
    personalizedMatches,
    isMatchSaved,
    toggleSaveMatch,
    clearSavedMatches,
    toggleSavedArticle,
    toggleFavoritePlayer,
    updateNotificationPreferences,
    unsubscribeAllNotifications,
    unpinLeague,
    unpinTeam,
  } = usePersonalizedDashboard();

  const { formatKickoff } = useUserPreferences();
  const { streak, lastMatch } = useDailyVisitStreak();
  const { subscription, isAdFree } = useSubscription();
  const [searchParams] = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [savedSort, setSavedSort] = useState<'saved' | 'kickoff' | 'confidence'>('saved');
  const [confirmClearSaved, setConfirmClearSaved] = useState(false);
  const validTabs = ['overview', 'watchlist', 'teams', 'players', 'leagues', 'saved', 'articles', 'history'] as const;
  type DashboardTab = (typeof validTabs)[number];
  const initialTabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    initialTabParam && (validTabs as readonly string[]).includes(initialTabParam)
      ? (initialTabParam as DashboardTab)
      : 'overview'
  );

  const sortedSavedMatches = useMemo(() => {
    const list = [...savedMatches];
    if (savedSort === 'kickoff') {
      list.sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime());
    } else if (savedSort === 'confidence') {
      list.sort((a, b) => (b.confidence ?? -1) - (a.confidence ?? -1));
    } else {
      list.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
    }
    return list;
  }, [savedMatches, savedSort]);

  const handleCopySavedSummary = async () => {
    if (sortedSavedMatches.length === 0) return;
    const lines = sortedSavedMatches.map((m, idx) => {
      const details = [
        m.league,
        m.pick ? `Pick: ${m.pick}` : null,
        typeof m.confidence === 'number' ? `${m.confidence}%` : null,
        formatKickoff(m.kickoffAt, { includeDate: true, includeWeekday: false }),
      ]
        .filter(Boolean)
        .join(' · ');
      return `${idx + 1}. ${m.homeTeam} vs ${m.awayTeam} (${details})\n   https://www.predictpro.guru/match-centre?match=${encodeURIComponent(m.matchId)}`;
    });
    const text = `PredictPro Saved Watchlist (${sortedSavedMatches.length})\n\n${lines.join('\n\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied Watchlist summary to clipboard');
    } catch {
      toast.error('Could not access clipboard');
    }
  };

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Football Researcher';

  return (
    <div className="min-h-screen bg-[#080D12] text-[#F1F5F9] flex flex-col justify-between">
      <SEO
        title="Personal Research Workspace | PredictPro Intelligence"
        description="Your private PredictPro Intelligence dashboard: favourite clubs, players, competitions, saved matches, recently viewed research pages, and notification preferences."
        keywords="personalized football analytics, favourite clubs tracker, player watchlist, saved matches, PredictPro Intelligence"
      />

      <Navbar />

      <main
        id="main-content"
        className="container mx-auto px-3 sm:px-4 py-20 pb-24 md:pb-12 max-w-7xl flex-1 space-y-6"
      >
        {/* HERO / WORKSPACE HEADER */}
        <section className="rounded-2xl border border-[#1E2B38] bg-gradient-to-br from-[#101820] via-[#101820] to-[#141E27] p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="font-semibold text-[#16C784] inline-flex items-center gap-1.5">
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  Personal Research Workspace
                </span>
                <span className="text-[#475569]" aria-hidden="true">·</span>
                {isAuthenticated ? (
                  syncStatus === 'cloud_synced' ? (
                    <span className="inline-flex items-center gap-1 text-[#16C784]">
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Account Synced ({user?.email})
                    </span>
                  ) : syncStatus === 'sync_error' ? (
                    <span className="inline-flex items-center gap-1 text-[#F5B942]">
                      <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Local Fallback ({user?.email})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sky-400">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Private Workspace ({user?.email})
                    </span>
                  )
                ) : (
                  <span className="text-[#F5B942]">Free Browsing Mode</span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#F1F5F9]">
                Welcome back, {displayName}
              </h1>

              <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
                Track your favourite clubs, players, and competitions powered by the Central Football
                Data Engine, with private saved fixtures, research history, and notification rules.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap flex-shrink-0">
              <Button
                onClick={() => setModalOpen(true)}
                className="gap-2 font-bold text-xs sm:text-sm bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90"
              >
                <Pin className="h-4 w-4" />
                Manage Favourites
              </Button>

              {!isAuthenticated && (
                <Link to="/auth">
                  <Button
                    variant="outline"
                    className="gap-2 text-xs sm:text-sm border-[#1E2B38] bg-[#141E27] text-[#F1F5F9] hover:bg-[#1E2B38]"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign In to Sync
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {!isAuthenticated && (
            <div className="mt-5 p-3 rounded-xl bg-[#F5B942]/10 border border-[#F5B942]/30 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#F1F5F9]">
                <UserCheck className="h-4 w-4 text-[#F5B942] flex-shrink-0" aria-hidden="true" />
                <span>
                  <strong>Account Sync:</strong> Sign in or create a free account to sync your
                  favourite teams, players, saved matches, and alert settings privately to your
                  profile.
                </span>
              </div>
              <Link to="/auth">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs font-semibold whitespace-nowrap border-[#F5B942]/40 text-[#F5B942]"
                >
                  Sign In Now
                </Button>
              </Link>
            </div>
          )}

          <div
            className={`mt-4 p-3 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isAdFree
                ? 'bg-[#16C784]/10 border-[#16C784]/35'
                : 'bg-[#0B1219] border-[#1E2B38]'
            }`}
          >
            <div className="flex items-center gap-2 text-[#F1F5F9]">
              <Sparkles
                className={`h-4 w-4 flex-shrink-0 ${isAdFree ? 'text-[#16C784]' : 'text-[#F5B942]'}`}
                aria-hidden="true"
              />
              {isAdFree ? (
                <span>
                  <strong>Ad-Free Pro Active</strong>
                  {subscription?.expires_at && (
                    <> · Renews / expires {new Date(subscription.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</>
                  )}
                </span>
              ) : (
                <span>
                  <strong>Free Ad-Supported Plan:</strong> Upgrade to Ad-Free Pro ($4.99/mo or KES 500/mo) for zero banners, vignettes, or overlays.
                </span>
              )}
            </div>
            <Link to="/shop" className="shrink-0">
              <Button
                size="sm"
                variant={isAdFree ? 'outline' : 'default'}
                className={`h-7 text-xs font-bold whitespace-nowrap ${
                  isAdFree
                    ? 'border-[#16C784]/40 text-[#16C784]'
                    : 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90'
                }`}
              >
                {isAdFree ? 'Manage Plan' : 'Go Ad-Free Pro'}
              </Button>
            </Link>
          </div>

          {/* 4-KPI WORKSPACE STRIP */}
          <div className="mt-5 pt-4 border-t border-[#1E2B38] grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B1219] border border-[#1E2B38]">
              <div className="p-2 rounded-lg bg-[#16C784]/15 text-[#16C784]">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[#94A3B8]">Favourite Clubs</p>
                <p className="text-base font-black font-mono text-[#F1F5F9]">{pinnedTeams.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B1219] border border-[#1E2B38]">
              <div className="p-2 rounded-lg bg-sky-500/15 text-sky-400">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[#94A3B8]">Favourite Players</p>
                <p className="text-base font-black font-mono text-[#F1F5F9]">{favoritePlayers.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B1219] border border-[#1E2B38]">
              <div className="p-2 rounded-lg bg-[#F5B942]/15 text-[#F5B942]">
                <Trophy className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-[#94A3B8]">Competitions</p>
                <p className="text-base font-black font-mono text-[#F1F5F9]">{pinnedLeagues.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B1219] border border-[#1E2B38]">
              <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                <Bookmark className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#94A3B8]">Saved Matches</p>
                <p className="text-base font-black font-mono tabular-nums text-[#F1F5F9]">{savedMatches.length}</p>
              </div>
            </div>
          </div>

          <div
            className="mt-4 pt-3 border-t border-[#1E2B38] flex items-center gap-2 overflow-x-auto scrollbar-none flex-nowrap"
            data-testid="dashboard-quick-actions"
          >
            <Link
              to="/live"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1E2B38] bg-[#141E27] hover:border-[#16C784] text-xs font-semibold text-[#F1F5F9] whitespace-nowrap shrink-0 transition-colors"
            >
              <Activity className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
              Live Centre
            </Link>
            <Link
              to="/upcoming"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1E2B38] bg-[#141E27] hover:border-[#16C784] text-xs font-semibold text-[#F1F5F9] whitespace-nowrap shrink-0 transition-colors"
            >
              <Calendar className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Upcoming Fixtures
            </Link>
            <Link
              to="/alert-center"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1E2B38] bg-[#141E27] hover:border-[#16C784] text-xs font-semibold text-[#F1F5F9] whitespace-nowrap shrink-0 transition-colors"
            >
              <BellRing className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
              Alert Center
            </Link>
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#1E2B38] bg-[#141E27] hover:border-[#16C784] text-xs font-semibold text-[#F1F5F9] whitespace-nowrap shrink-0 transition-colors"
            >
              <Trophy className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Leaderboard
            </Link>
          </div>
        </section>

        {/* NOTIFICATION PREFERENCES PANEL */}
        <section className="rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[#16C784]/15 text-[#16C784] shrink-0">
                <BellRing className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-[#F1F5F9]">Notification Preferences</h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Per-account alert settings scoped exclusively to your private user preferences.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center justify-between gap-3 px-3 py-2.5 min-h-[44px] rounded-lg bg-[#141E27] border border-[#1E2B38] text-xs cursor-pointer">
                <span className="font-medium text-[#F1F5F9]">Match Kickoff Alerts</span>
                <Switch
                  aria-label="Match Kickoff Alerts"
                  checked={notificationPreferences.matchKickoff}
                  onCheckedChange={(checked) =>
                    updateNotificationPreferences({ matchKickoff: checked })
                  }
                />
              </label>

              <label className="flex items-center justify-between gap-3 px-3 py-2.5 min-h-[44px] rounded-lg bg-[#141E27] border border-[#1E2B38] text-xs cursor-pointer">
                <span className="font-medium text-[#F1F5F9]">Goal &amp; Live Events</span>
                <Switch
                  aria-label="Goal and Live Events"
                  checked={notificationPreferences.goalAlerts}
                  onCheckedChange={(checked) =>
                    updateNotificationPreferences({ goalAlerts: checked })
                  }
                />
              </label>

              <label className="flex items-center justify-between gap-3 px-3 py-2.5 min-h-[44px] rounded-lg bg-[#141E27] border border-[#1E2B38] text-xs cursor-pointer">
                <span className="font-medium text-[#F1F5F9]">Weekly Research Digest</span>
                <Switch
                  aria-label="Weekly Research Digest"
                  checked={notificationPreferences.weeklyResearchDigest}
                  onCheckedChange={(checked) =>
                    updateNotificationPreferences({ weeklyResearchDigest: checked })
                  }
                />
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1E2B38] flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#94A3B8]">
              {!notificationPreferences.matchKickoff &&
              !notificationPreferences.goalAlerts &&
              !notificationPreferences.weeklyResearchDigest
                ? 'All notifications and email digests are currently turned off.'
                : 'Opt out of all alerts and digests in one click at any time.'}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={unsubscribeAllNotifications}
              data-testid="unsubscribe-all-notifications-btn"
              disabled={
                !notificationPreferences.matchKickoff &&
                !notificationPreferences.goalAlerts &&
                !notificationPreferences.weeklyResearchDigest
              }
              className="min-h-[44px] px-3 text-xs font-semibold gap-1.5 border-[#1E2B38] bg-[#141E27] text-[#F1F5F9] hover:border-rose-500/40 hover:text-rose-300"
            >
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              Unsubscribe from All Notifications
            </Button>
          </div>
        </section>

        {/* WORKSPACE TABS */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as typeof activeTab)}
          className="space-y-6"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#1E2B38] pb-2">
            <TabsList className="h-auto w-full sm:w-auto justify-start overflow-x-auto scrollbar-none flex-nowrap sm:flex-wrap p-1 bg-[#101820] border border-[#1E2B38]">
              <TabsTrigger value="overview" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px] whitespace-nowrap shrink-0">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="watchlist" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Watchlist ({savedMatches.length + personalizedMatches.length})
              </TabsTrigger>
              <TabsTrigger value="teams" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Clubs ({pinnedTeams.length})
              </TabsTrigger>
              <TabsTrigger value="players" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Players ({favoritePlayers.length})
              </TabsTrigger>
              <TabsTrigger value="leagues" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Competitions ({pinnedLeagues.length})
              </TabsTrigger>
              <TabsTrigger value="saved" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                Saved Matches ({savedMatches.length})
              </TabsTrigger>
              <TabsTrigger value="articles" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Saved Articles ({savedArticles.length})
              </TabsTrigger>
              <TabsTrigger value="history" className="text-xs font-semibold gap-1.5 px-3 py-2 min-h-[44px]">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                Recently Viewed ({recentlyViewed.length})
              </TabsTrigger>
            </TabsList>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(true)}
              className="text-xs h-8 gap-1.5 border-[#1E2B38] bg-[#101820] text-[#F1F5F9] hover:border-[#16C784]"
            >
              <PlusCircle className="h-3.5 w-3.5 text-[#16C784]" />
              Add Clubs, Players or Leagues
            </Button>
          </div>

          {/* TAB: PERSONAL WATCHLIST */}
          <TabsContent value="watchlist" className="space-y-6 mt-0">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2B38] bg-[#101820] p-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F1F5F9]">
                  <Flame className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                  {streak.currentStreak > 1
                    ? `${streak.currentStreak}-day matchday streak`
                    : 'Day 1 check-in active'}
                  {streak.totalVisitsDays > 1 && (
                    <span className="font-normal text-[#94A3B8]">
                      · {streak.totalVisitsDays} total check-ins
                    </span>
                  )}
                </span>
                {lastMatch && (
                  <Link
                    to={`/predict/${lastMatch.slug}`}
                    className="inline-flex items-center gap-1 text-[#16C784] hover:underline font-medium"
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    Resume {lastMatch.label}
                  </Link>
                )}
              </div>
              <Link to="/alert-center">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9] hover:border-[#16C784]"
                >
                  <BellRing className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
                  {notificationPreferences.alertCenter
                    ? `Alert Center (${notificationPreferences.alertCenter.enabledTriggerIds.length} active)`
                    : 'Configure Alert Rules'}
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold flex items-center gap-2">
                      <BookmarkCheck className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                      Bookmarked Fixtures ({savedMatches.length})
                    </h2>
                    <Link to="/upcoming" className="text-[11px] font-semibold text-[#16C784] hover:underline">
                      Browse Fixtures
                    </Link>
                  </div>
                  {savedMatches.length > 0 ? (
                    <div className="space-y-2">
                      {savedMatches.slice(0, 6).map((m) => {
                        const slug = `${m.homeTeam}-vs-${m.awayTeam}`
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, '');
                        return (
                          <div
                            key={m.matchId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#1E2B38] bg-[#0B1219] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold truncate">
                                {m.homeTeam} vs {m.awayTeam}
                              </p>
                              <p className="text-[11px] text-[#94A3B8] truncate">
                                {m.league} ·{' '}
                                {m.kickoffAt
                                  ? formatKickoff(m.kickoffAt, { includeDate: true, includeWeekday: false })
                                  : 'TBD'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Link
                                to={`/predict/${slug}`}
                                className="text-[#16C784] hover:underline font-medium"
                              >
                                Open
                              </Link>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Remove ${m.homeTeam} vs ${m.awayTeam} from watchlist`}
                                onClick={() => toggleSaveMatch(m)}
                                className="h-7 w-7 text-[#94A3B8] hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#94A3B8] py-4 text-center">
                      No bookmarked fixtures yet. Save any match from the Match Centre to watch it here.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-sky-400" aria-hidden="true" />
                      Upcoming for Your Clubs ({personalizedMatches.length})
                    </h2>
                    <Link to="/match-centre" className="text-[11px] font-semibold text-[#16C784] hover:underline">
                      Match Centre
                    </Link>
                  </div>
                  {personalizedMatches.length > 0 ? (
                    <div className="space-y-2">
                      {personalizedMatches.slice(0, 6).map((m) => {
                        const slug = `${m.home_team}-vs-${m.away_team}`
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, '');
                        return (
                          <Link
                            key={m.id}
                            to={`/predict/${slug}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#1E2B38] bg-[#0B1219] px-3 py-2 text-xs hover:border-[#16C784]/50 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold truncate">
                                {m.home_team} vs {m.away_team}
                              </p>
                              <p className="text-[11px] text-[#94A3B8] truncate">
                                {m.league} ·{' '}
                                {m.match_date
                                  ? formatKickoff(m.match_date, { includeDate: true, includeWeekday: false })
                                  : 'TBD'}
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#94A3B8] py-4 text-center">
                      Pin favourite clubs or competitions to populate your upcoming fixture watchlist automatically.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 1: OVERVIEW */}
          <TabsContent value="overview" className="space-y-8 mt-0">
            {/* PINNED CLUBS */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-[#16C784]" />
                  <h2 className="text-lg font-bold">Favourite Clubs Performance</h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="text-xs text-[#16C784] hover:text-[#16C784] gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Club
                </Button>
              </div>

              {pinnedTeamStatsList.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pinnedTeamStatsList.map((team) => (
                    <PinnedTeamCard key={team.name} team={team} onUnpin={unpinTeam} />
                  ))}
                </div>
              ) : (
                <Card className="p-8 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                  <Shield className="h-10 w-10 mx-auto text-[#94A3B8]/50 mb-3" />
                  <h3 className="font-bold text-sm">No Clubs Pinned Yet</h3>
                  <p className="text-xs text-[#94A3B8] mt-1 max-w-sm mx-auto">
                    Pin your favourite football clubs to track table standings, goals per match, and upcoming fixtures.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => setModalOpen(true)}
                    className="mt-4 gap-1.5 text-xs bg-[#16C784] text-[#080D12] font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Select Favourite Clubs
                  </Button>
                </Card>
              )}
            </section>

            {/* PINNED COMPETITIONS */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-[#F5B942]" />
                  <h2 className="text-lg font-bold">Favourite Competitions Snapshot</h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="text-xs text-[#16C784] hover:text-[#16C784] gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Competition
                </Button>
              </div>

              {pinnedLeagueOverviews.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pinnedLeagueOverviews.map((league) => (
                    <PinnedLeagueCard key={league.name} league={league} onUnpin={unpinLeague} />
                  ))}
                </div>
              ) : (
                <Card className="p-8 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                  <Trophy className="h-10 w-10 mx-auto text-[#94A3B8]/50 mb-3" />
                  <h3 className="font-bold text-sm">No Competitions Pinned Yet</h3>
                  <p className="text-xs text-[#94A3B8] mt-1 max-w-sm mx-auto">
                    Pin leagues like Premier League, Champions League, La Liga, or FKF Premier League.
                  </p>
                  <Button
                    size="sm"
                    onClick={() => setModalOpen(true)}
                    className="mt-4 gap-1.5 text-xs bg-[#16C784] text-[#080D12] font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Select Competitions
                  </Button>
                </Card>
              )}
            </section>

            {/* PERSONALIZED MATCH FEED */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[#16C784]" />
                  <h2 className="text-lg font-bold">
                    Tailored Match Feed ({personalizedMatches.length})
                  </h2>
                </div>
                <Link
                  to="/live-centre"
                  className="text-xs font-semibold text-[#16C784] hover:underline flex items-center gap-1"
                >
                  Open Live Football Centre <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {personalizedMatches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {personalizedMatches.slice(0, 6).map((match) => {
                    const saved = isMatchSaved(match.id);
                    return (
                      <div
                        key={match.id}
                        className="p-4 rounded-xl border border-[#1E2B38] bg-[#101820] hover:border-[#16C784]/50 transition-all flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#F1F5F9]">{match.league}</span>
                            {match.isPinnedTeamMatch && (
                              <Badge className="text-[9px] px-1.5 py-0 bg-[#16C784]/15 text-[#16C784] border-[#16C784]/30">
                                Favourite Club
                              </Badge>
                            )}
                            {match.isPinnedLeagueMatch && !match.isPinnedTeamMatch && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-[#1E2B38] text-[#94A3B8]">
                                Favourite League
                              </Badge>
                            )}
                          </div>
                          <span>
                            {formatKickoff(match.match_date, { includeDate: true, includeWeekday: false })}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamLogo
                              teamName={match.home_team}
                              logoUrl={match.homeLogo}
                              className="w-7 h-7 object-contain"
                            />
                            <span className="font-bold text-xs sm:text-sm truncate">
                              {match.home_team}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-[#94A3B8] px-2 font-mono">
                            {match.status === 'live'
                              ? `${match.homeScore ?? 0}-${match.awayScore ?? 0}`
                              : 'VS'}
                          </span>
                          <div className="flex items-center gap-2 min-w-0 justify-end">
                            <span className="font-bold text-xs sm:text-sm truncate text-right">
                              {match.away_team}
                            </span>
                            <TeamLogo
                              teamName={match.away_team}
                              logoUrl={match.awayLogo}
                              className="w-7 h-7 object-contain"
                            />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[#1E2B38] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Badge className="text-[10px] font-semibold bg-[#16C784]/15 text-[#16C784] border border-[#16C784]/30">
                              {match.predicted_outcome || match.prediction || 'Statistical Outlook'}
                            </Badge>
                            <span className="text-[10px] text-[#94A3B8] font-mono">
                              {match.confidence_score ?? match.confidence ?? 65}% Prob
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                toggleSaveMatch({
                                  matchId: match.id,
                                  homeTeam: match.home_team,
                                  awayTeam: match.away_team,
                                  league: match.league,
                                  kickoffAt: match.match_date,
                                })
                              }
                              className={`h-7 px-2.5 text-[10px] font-semibold gap-1 border-[#1E2B38] ${
                                saved
                                  ? 'bg-[#16C784]/15 text-[#16C784] border-[#16C784]/40'
                                  : 'bg-[#141E27] text-[#F1F5F9]'
                              }`}
                            >
                              {saved ? (
                                <>
                                  <BookmarkCheck className="h-3 w-3" /> Saved
                                </>
                              ) : (
                                <>
                                  <Bookmark className="h-3 w-3" /> Save Match
                                </>
                              )}
                            </Button>

                            <Link to={`/match-centre?match=${encodeURIComponent(match.id)}`}>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[10px] text-[#16C784]"
                              >
                                Analyse &rarr;
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Card className="p-8 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                  <Calendar className="h-10 w-10 mx-auto text-[#94A3B8]/50 mb-3" />
                  <p className="text-xs text-[#94A3B8]">
                    No upcoming fixtures found for your current favourite selections right now.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setModalOpen(true)}
                    className="mt-3 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                  >
                    Pin More Clubs or Competitions
                  </Button>
                </Card>
              )}
            </section>
          </TabsContent>

          {/* TAB 2: CLUBS */}
          <TabsContent value="teams" className="space-y-4 mt-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Favourite Club Stats Tracker</h2>
                <p className="text-xs text-[#94A3B8]">
                  Standings positions, goal averages, and upcoming fixtures from the Central Engine.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setModalOpen(true)}
                className="gap-1.5 text-xs bg-[#16C784] text-[#080D12] font-bold"
              >
                <Plus className="h-3.5 w-3.5" /> Pin Clubs
              </Button>
            </div>

            {pinnedTeamStatsList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pinnedTeamStatsList.map((team) => (
                  <PinnedTeamCard key={team.name} team={team} onUnpin={unpinTeam} />
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                <Shield className="h-12 w-12 mx-auto text-[#94A3B8]/40 mb-3" />
                <h3 className="font-bold text-sm">No Favourite Clubs Selected</h3>
                <Button
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="mt-4 text-xs bg-[#16C784] text-[#080D12] font-bold"
                >
                  Choose Clubs
                </Button>
              </Card>
            )}
          </TabsContent>

          {/* TAB 3: PLAYERS */}
          <TabsContent value="players" className="space-y-4 mt-0">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-lg font-bold">Favourite Players Watchlist</h2>
                <p className="text-xs text-[#94A3B8]">
                  Verified match-event goals and appearances for your tracked players.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link to="/player-centre">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                  >
                    Explore Player Centre <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </Link>
                <Button
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="gap-1.5 text-xs bg-[#16C784] text-[#080D12] font-bold"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Players
                </Button>
              </div>
            </div>

            {favoritePlayerProfiles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoritePlayerProfiles.map(({ name, profile }) => (
                  <Card
                    key={name}
                    className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]"
                  >
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/player-centre?query=${encodeURIComponent(name)}`}
                            className="font-bold text-sm hover:text-[#16C784]"
                          >
                            {name}
                          </Link>
                          <p className="text-xs text-[#94A3B8]">
                            {profile
                              ? `${profile.team} • ${profile.league}`
                              : 'Outside recent match-event cache'}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleFavoritePlayer(name)}
                          aria-label={`Remove ${name}`}
                          className="h-7 w-7 text-[#94A3B8] hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {profile ? (
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
                            <span className="text-[10px] text-[#94A3B8] block">Apps</span>
                            <span className="font-mono font-bold text-sm">
                              {profile.stats.appearances ?? '—'}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
                            <span className="text-[10px] text-[#94A3B8] block">Goals</span>
                            <span className="font-mono font-bold text-sm text-[#16C784]">
                              {profile.stats.goals ?? '—'}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
                            <span className="text-[10px] text-[#94A3B8] block">Yellows</span>
                            <span className="font-mono font-bold text-sm text-[#F5B942]">
                              {profile.stats.yellowCards ?? '—'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#94A3B8]">
                          Open Player Centre to search season statistics when API-Football is active.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                <Users className="h-10 w-10 mx-auto text-[#94A3B8]/40 mb-3" />
                <h3 className="font-bold text-sm">No Favourite Players Tracked</h3>
                <p className="text-xs text-[#94A3B8] mt-1 max-w-md mx-auto">
                  Follow players observed in recent match events or from the Player Centre.
                </p>
                <Button
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="mt-4 text-xs bg-[#16C784] text-[#080D12] font-bold"
                >
                  Select Favourite Players
                </Button>
              </Card>
            )}
          </TabsContent>

          {/* TAB 4: COMPETITIONS */}
          <TabsContent value="leagues" className="space-y-4 mt-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Favourite Competition Tables</h2>
                <p className="text-xs text-[#94A3B8]">
                  Live league leaders, goal differences, and scheduled fixtures.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setModalOpen(true)}
                className="gap-1.5 text-xs bg-[#16C784] text-[#080D12] font-bold"
              >
                <Plus className="h-3.5 w-3.5" /> Pin Competitions
              </Button>
            </div>

            {pinnedLeagueOverviews.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pinnedLeagueOverviews.map((league) => (
                  <PinnedLeagueCard key={league.name} league={league} onUnpin={unpinLeague} />
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                <Trophy className="h-12 w-12 mx-auto text-[#94A3B8]/40 mb-3" />
                <h3 className="font-bold text-sm">No Competitions Pinned</h3>
                <Button
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="mt-4 text-xs bg-[#16C784] text-[#080D12] font-bold"
                >
                  Choose Competitions
                </Button>
              </Card>
            )}
          </TabsContent>

          {/* TAB 5: SAVED MATCHES */}
          <TabsContent value="saved" className="space-y-4 mt-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Saved Research Fixtures</h2>
                <p className="text-xs text-[#94A3B8]">
                  Synced Watchlist matches saved from cards, Upcoming Fixtures, and Archive.
                </p>
              </div>

              {savedMatches.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex items-center rounded-lg border border-[#1E2B38] bg-[#101820] p-0.5 text-[11px]">
                    <ArrowUpDown className="h-3 w-3 text-[#94A3B8] mx-1.5" aria-hidden="true" />
                    {(
                      [
                        { id: 'saved', label: 'Recent' },
                        { id: 'kickoff', label: 'Kickoff' },
                        { id: 'confidence', label: 'Confidence' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSavedSort(opt.id)}
                        className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                          savedSort === opt.id
                            ? 'bg-[#16C784] text-[#080D12]'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCopySavedSummary}
                    className="h-8 text-xs gap-1.5 border-[#1E2B38] bg-[#101820] text-[#F1F5F9] hover:bg-[#1E2B38]"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy summary
                  </Button>

                  {confirmClearSaved ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          clearSavedMatches();
                          setConfirmClearSaved(false);
                        }}
                        className="h-8 text-xs font-bold"
                      >
                        Confirm Clear
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmClearSaved(false)}
                        className="h-8 text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmClearSaved(true)}
                      className="h-8 text-xs gap-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear all
                    </Button>
                  )}
                </div>
              )}
            </div>

            {sortedSavedMatches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sortedSavedMatches.map((item) => {
                  const freshness = getKickoffFreshness(item.kickoffAt);
                  return (
                    <Card key={item.matchId} className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
                      <CardContent className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[11px] text-[#16C784] font-semibold">{item.league}</p>
                            {freshness?.label && (
                              <span className="text-[10px] font-semibold text-[#F5B942]">
                                {freshness.label}
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold truncate">
                            {item.homeTeam} vs {item.awayTeam}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#94A3B8]">
                            <span>{formatKickoff(item.kickoffAt, { includeDate: true, includeWeekday: false })}</span>
                            {item.pick && (
                              <span className="text-[#F1F5F9] font-medium">
                                · {item.pick}
                              </span>
                            )}
                            {typeof item.confidence === 'number' && (
                              <span className="font-mono font-bold text-[#16C784]">
                                {item.confidence}%
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link to={`/match-centre?match=${encodeURIComponent(item.matchId)}`}>
                            <Button
                              size="sm"
                              className="h-8 text-xs bg-[#16C784] text-[#080D12] font-bold"
                            >
                              Open Match
                            </Button>
                          </Link>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove saved match ${item.homeTeam} vs ${item.awayTeam}`}
                            onClick={() => toggleSaveMatch(item)}
                            className="h-8 w-8 text-[#94A3B8] hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="p-10 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                <Bookmark className="h-10 w-10 mx-auto text-[#94A3B8]/40 mb-3" />
                <h3 className="font-bold text-sm">No Saved Matches Yet</h3>
                <p className="text-xs text-[#94A3B8] mt-1 max-w-md mx-auto">
                  Click the bookmark icon on any fixture card or Archive result to keep it ready for analysis.
                </p>
              </Card>
            )}
          </TabsContent>

          {/* TAB 6: SAVED ARTICLES */}
          <TabsContent value="articles" className="space-y-4 mt-0">
            <div>
              <h2 className="text-lg font-bold">Saved Educational Articles</h2>
              <p className="text-xs text-[#94A3B8]">
                Research guides and statistical explainers bookmarked for offline or repeat study.
              </p>
            </div>

            {savedArticles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedArticles.map((art) => (
                  <Card key={art.slug} className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
                    <CardContent className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#16C784] font-semibold">{art.category}</p>
                        <p className="text-sm font-bold truncate">{art.title}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          Saved {new Date(art.savedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link to={`/blog/${encodeURIComponent(art.slug)}`}>
                          <Button
                            size="sm"
                            className="min-h-[44px] px-3 text-xs bg-[#16C784] text-[#080D12] font-bold"
                          >
                            Read Article
                          </Button>
                        </Link>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove saved article ${art.title}`}
                          onClick={() => toggleSavedArticle(art)}
                          className="min-h-[44px] min-w-[44px] text-[#94A3B8] hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                <BookOpen className="h-10 w-10 mx-auto text-[#94A3B8]/40 mb-3" aria-hidden="true" />
                <h3 className="font-bold text-sm">No Saved Articles Yet</h3>
                <p className="text-xs text-[#94A3B8] mt-1 max-w-md mx-auto">
                  Bookmark any research guide in the Editorial Library to build your personal study shelf.
                </p>
                <Link to="/blog" className="inline-block mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-[44px] px-4 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                  >
                    Browse Educational Articles
                  </Button>
                </Link>
              </Card>
            )}
          </TabsContent>

          {/* TAB 7: RECENTLY VIEWED */}
          <TabsContent value="history" className="space-y-4 mt-0">
            <div>
              <h2 className="text-lg font-bold">Recently Viewed Pages</h2>
              <p className="text-xs text-[#94A3B8]">
                Quick return links to your recent Match Centre, Team, Player, and Model evaluations.
              </p>
            </div>

            {recentlyViewed.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentlyViewed.map((entry) => (
                  <Link
                    key={`${entry.path}-${entry.viewedAt}`}
                    to={entry.path}
                    className="p-3.5 rounded-xl border border-[#1E2B38] bg-[#101820] hover:border-[#16C784]/50 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <Badge
                        variant="outline"
                        className="text-[10px] uppercase border-[#1E2B38] text-[#16C784] mb-1"
                      >
                        {entry.category}
                      </Badge>
                      <p className="text-xs font-bold truncate text-[#F1F5F9]">{entry.label}</p>
                      <p className="text-[10px] text-[#94A3B8] truncate font-mono">{entry.path}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#94A3B8] shrink-0" />
                  </Link>
                ))}
              </div>
            ) : (
              <Card className="p-10 text-center border-dashed border-[#1E2B38] bg-[#101820]">
                <History className="h-10 w-10 mx-auto text-[#94A3B8]/40 mb-3" />
                <h3 className="font-bold text-sm">No Research History Recorded Yet</h3>
                <p className="text-xs text-[#94A3B8] mt-1 max-w-md mx-auto">
                  Visit Match Centre, Teams, Player Centre, Football Explorer, or Model Transparency to build your quick-return trail.
                </p>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-8 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#94A3B8] uppercase tracking-wider">
              Model Verification Quick View
            </h2>
            <Link
              to="/model-transparency"
              className="text-xs font-semibold text-[#16C784] hover:underline"
            >
              Full Model Evaluation Ledger &rarr;
            </Link>
          </div>
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl bg-[#101820]" />}>
            <ForecastCalibrationPortfolio />
          </Suspense>
        </div>
      </main>

      <Footer />

      <PinSelectionModal open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  );
}
