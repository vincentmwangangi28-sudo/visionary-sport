import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOptionalAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

const getSupabase = () => import('@/integrations/supabase/client').then((m) => m.supabase);
import type {
  RecentlyViewedRecord,
  SavedArticleRecord,
  SavedMatchRecord,
  UserNotificationPreferences,
} from '@/lib/footballEngineTypes';
import { trackPrivacyEvent } from '@/services/privacyAnalyticsService';

export const DEFAULT_PINNED_LEAGUES = ['Premier League', 'Champions League', 'La Liga'];
export const DEFAULT_PINNED_TEAMS = ['Arsenal', 'Real Madrid', 'Manchester City'];
export const DEFAULT_FAVORITE_PLAYERS: string[] = [];
export const DEFAULT_NOTIFICATION_PREFS: UserNotificationPreferences = {
  matchKickoff: true,
  goalAlerts: false,
  weeklyResearchDigest: true,
};

export interface PinnedDashboardData {
  pinnedLeagues: string[];
  pinnedTeams: string[];
  favoritePlayers?: string[];
  savedMatches?: SavedMatchRecord[];
  savedArticles?: SavedArticleRecord[];
  recentlyViewed?: RecentlyViewedRecord[];
  notificationPreferences?: UserNotificationPreferences;
  lastUpdated: string;
}

const PINS_UPDATED_EVENT = 'predictpro_pins_updated';
const hydratedUserIds = new Set<string>();
const inFlightHydration = new Map<string, Promise<void>>();

function getStorageKeyForUser(userId?: string | null): string {
  return userId ? `predictpro_pinned_dashboard_${userId}` : 'predictpro_pinned_dashboard_guest';
}

interface StoredPrefs {
  pinnedLeagues: string[];
  pinnedTeams: string[];
  favoritePlayers: string[];
  savedMatches: SavedMatchRecord[];
  savedArticles: SavedArticleRecord[];
  recentlyViewed: RecentlyViewedRecord[];
  notificationPreferences: UserNotificationPreferences;
}

function normalizeStoredPrefs(parsed: any): StoredPrefs {
  return {
    pinnedLeagues:
      Array.isArray(parsed?.pinnedLeagues)
        ? parsed.pinnedLeagues.filter((x: unknown) => typeof x === 'string')
        : DEFAULT_PINNED_LEAGUES,
    pinnedTeams:
      Array.isArray(parsed?.pinnedTeams)
        ? parsed.pinnedTeams.filter((x: unknown) => typeof x === 'string')
        : DEFAULT_PINNED_TEAMS,
    favoritePlayers: Array.isArray(parsed?.favoritePlayers)
      ? parsed.favoritePlayers.filter((x: unknown) => typeof x === 'string')
      : DEFAULT_FAVORITE_PLAYERS,
    savedMatches: Array.isArray(parsed?.savedMatches) ? parsed.savedMatches : [],
    savedArticles: Array.isArray(parsed?.savedArticles) ? parsed.savedArticles : [],
    recentlyViewed: Array.isArray(parsed?.recentlyViewed) ? parsed.recentlyViewed : [],
    notificationPreferences: {
      matchKickoff:
        typeof parsed?.notificationPreferences?.matchKickoff === 'boolean'
          ? parsed.notificationPreferences.matchKickoff
          : DEFAULT_NOTIFICATION_PREFS.matchKickoff,
      goalAlerts:
        typeof parsed?.notificationPreferences?.goalAlerts === 'boolean'
          ? parsed.notificationPreferences.goalAlerts
          : DEFAULT_NOTIFICATION_PREFS.goalAlerts,
      weeklyResearchDigest:
        typeof parsed?.notificationPreferences?.weeklyResearchDigest === 'boolean'
          ? parsed.notificationPreferences.weeklyResearchDigest
          : DEFAULT_NOTIFICATION_PREFS.weeklyResearchDigest,
      ...(parsed?.notificationPreferences?.alertCenter &&
      typeof parsed.notificationPreferences.alertCenter === 'object'
        ? {
            alertCenter: {
              minConfidence: [70, 75, 80, 85].includes(
                Number(parsed.notificationPreferences.alertCenter.minConfidence)
              )
                ? Number(parsed.notificationPreferences.alertCenter.minConfidence)
                : 75,
              enabledTriggerIds: Array.isArray(
                parsed.notificationPreferences.alertCenter.enabledTriggerIds
              )
                ? parsed.notificationPreferences.alertCenter.enabledTriggerIds.filter(
                    (id: unknown): id is string => typeof id === 'string'
                  )
                : ['banker-drops', 'late-goal-spikes', 'clv-steam-moves', 'slip-settlement'],
              customChatId:
                typeof parsed.notificationPreferences.alertCenter.customChatId === 'string' &&
                parsed.notificationPreferences.alertCenter.customChatId.trim()
                  ? parsed.notificationPreferences.alertCenter.customChatId.trim()
                  : '@predictproAi',
            },
          }
        : {}),
    },
  };
}

function readStoredPins(storageKey: string): StoredPrefs {
  if (typeof window === 'undefined') {
    return {
      pinnedLeagues: DEFAULT_PINNED_LEAGUES,
      pinnedTeams: DEFAULT_PINNED_TEAMS,
      favoritePlayers: DEFAULT_FAVORITE_PLAYERS,
      savedMatches: [],
      savedArticles: [],
      recentlyViewed: [],
      notificationPreferences: DEFAULT_NOTIFICATION_PREFS,
    };
  }
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      return normalizeStoredPrefs(JSON.parse(saved));
    }
  } catch {
    // Ignore parse error
  }
  return {
    pinnedLeagues: DEFAULT_PINNED_LEAGUES,
    pinnedTeams: DEFAULT_PINNED_TEAMS,
    favoritePlayers: DEFAULT_FAVORITE_PLAYERS,
    savedMatches: [],
    savedArticles: [],
    recentlyViewed: [],
    notificationPreferences: DEFAULT_NOTIFICATION_PREFS,
  };
}

const LEGACY_WATCHLIST_KEY = 'predictpro_user_watchlist';

function migrateLegacyWatchlistOnce(storageKey: string): void {
  if (typeof window === 'undefined') return;
  const flagKey = `predictpro_watchlist_migrated_v1_${storageKey}`;
  try {
    if (localStorage.getItem(flagKey) === '1') return;
    const rawLegacy = localStorage.getItem(LEGACY_WATCHLIST_KEY);
    localStorage.setItem(flagKey, '1');
    if (!rawLegacy) return;
    const legacy = JSON.parse(rawLegacy);
    if (!Array.isArray(legacy) || legacy.length === 0) return;

    const current = readStoredPins(storageKey);
    const existingIds = new Set(current.savedMatches.map((m) => m.matchId));
    const converted: SavedMatchRecord[] = [];
    for (const item of legacy) {
      const id = typeof item?.matchId === 'string' ? item.matchId : '';
      if (!id || existingIds.has(id)) continue;
      existingIds.add(id);
      converted.push({
        matchId: id,
        homeTeam: typeof item.homeTeam === 'string' ? item.homeTeam : 'Home',
        awayTeam: typeof item.awayTeam === 'string' ? item.awayTeam : 'Away',
        league: typeof item.league === 'string' ? item.league : 'Football',
        kickoffAt: typeof item.matchDate === 'string' ? item.matchDate : new Date().toISOString(),
        savedAt: typeof item.addedAt === 'string' ? item.addedAt : new Date().toISOString(),
        ...(typeof item.pick === 'string' ? { pick: item.pick } : {}),
        ...(typeof item.confidence === 'number' ? { confidence: item.confidence } : {}),
      });
    }
    if (converted.length > 0) {
      writeStoredPins(storageKey, {
        ...current,
        savedMatches: [...converted, ...current.savedMatches].slice(0, 30),
      });
    }
  } catch {
    // Ignore parse/storage errors during one-time legacy migration
  }
}

function writeStoredPins(storageKey: string, next: StoredPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PinnedDashboardData = {
      pinnedLeagues: next.pinnedLeagues,
      pinnedTeams: next.pinnedTeams,
      favoritePlayers: next.favoritePlayers,
      savedMatches: next.savedMatches,
      savedArticles: next.savedArticles,
      recentlyViewed: next.recentlyViewed,
      notificationPreferences: next.notificationPreferences,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(storageKey, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent(PINS_UPDATED_EVENT));
  } catch {
    // Ignore storage quota issues
  }
}

async function syncPrefsToSupabase(
  userId: string,
  next: StoredPrefs
): Promise<'cloud_synced' | 'sync_error'> {
  try {
    const supabase = await getSupabase();
    const { error } = await (supabase as any)
      .from('user_preferences')
      .upsert(
        {
          user_id: userId,
          favorite_leagues: next.pinnedLeagues,
          favorite_teams: next.pinnedTeams,
          saved_matches: next.savedMatches,
          recently_viewed: next.recentlyViewed,
          notification_preferences: {
            ...next.notificationPreferences,
            favoritePlayers: next.favoritePlayers,
            savedArticles: next.savedArticles,
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
    if (error) {
      return 'sync_error';
    }
    return 'cloud_synced';
  } catch {
    return 'sync_error';
  }
}

/**
 * Lightweight standalone helper used by RouteHistoryTracker to record analytics
 * page visits without mounting duplicate hook listeners.
 */
export function recordAnalyticsPageVisit(
  record: Omit<RecentlyViewedRecord, 'viewedAt'>,
  userId?: string | null,
  hasLiveSession?: boolean
): void {
  if (typeof window === 'undefined' || !record.path) return;
  const storageKey = getStorageKeyForUser(userId);
  const current = readStoredPins(storageKey);
  const entry: RecentlyViewedRecord = {
    ...record,
    viewedAt: new Date().toISOString(),
  };
  const nextVisited = [
    entry,
    ...current.recentlyViewed.filter((item) => item.path !== record.path),
  ].slice(0, 15);
  const next: StoredPrefs = {
    ...current,
    recentlyViewed: nextVisited,
  };
  writeStoredPins(storageKey, next);
  if (userId && hasLiveSession) {
    void syncPrefsToSupabase(userId, next);
  }
}

export function usePinnedFavorites() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const session = auth?.session ?? null;
  const hasLiveSession = Boolean(user?.id && session?.user?.id === user.id);

  const storageKey = useMemo(() => getStorageKeyForUser(user?.id), [user?.id]);

  const [prefs, setPrefs] = useState<StoredPrefs>(() => readStoredPins(storageKey));
  const [syncStatus, setSyncStatus] = useState<'local' | 'cloud_synced' | 'sync_error'>('local');

  useEffect(() => {
    migrateLegacyWatchlistOnce(storageKey);
    setPrefs(readStoredPins(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const syncFromStorage = () => {
      setPrefs(readStoredPins(storageKey));
    };

    window.addEventListener(PINS_UPDATED_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(PINS_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, [storageKey]);

  // Migrate guest pins on initial user sign-in, then hydrate once per user from Supabase user_preferences
  useEffect(() => {
    if (!user?.id) {
      setSyncStatus('local');
      return;
    }

    const userKey = getStorageKeyForUser(user.id);
    const userSaved = typeof window !== 'undefined' ? localStorage.getItem(userKey) : null;
    if (!userSaved && typeof window !== 'undefined') {
      const guestSaved = localStorage.getItem('predictpro_pinned_dashboard_guest');
      if (guestSaved) {
        try {
          const normalized = normalizeStoredPrefs(JSON.parse(guestSaved));
          writeStoredPins(userKey, normalized);
          setPrefs(normalized);
        } catch {
          // ignore
        }
      }
    }

    if (!hasLiveSession) {
      setSyncStatus('local');
      return;
    }

    if (hydratedUserIds.has(user.id)) {
      setSyncStatus('cloud_synced');
      return;
    }

    let cancelled = false;
    const existingPromise = inFlightHydration.get(user.id);
    const runHydration =
      existingPromise ||
      (async () => {
        try {
          const supabase = await getSupabase();
          const { data, error } = await (supabase as any)
            .from('user_preferences')
            .select('favorite_leagues, favorite_teams, saved_matches, recently_viewed, notification_preferences')
            .eq('user_id', user.id)
            .maybeSingle();

          if (error) {
            if (!cancelled) setSyncStatus('sync_error');
            return;
          }

          hydratedUserIds.add(user.id);

          if (data) {
            const np = (data.notification_preferences && typeof data.notification_preferences === 'object'
              ? data.notification_preferences
              : {}) as Record<string, unknown>;
            const merged = normalizeStoredPrefs({
              pinnedLeagues: Array.isArray(data.favorite_leagues) ? data.favorite_leagues : readStoredPins(userKey).pinnedLeagues,
              pinnedTeams: Array.isArray(data.favorite_teams) ? data.favorite_teams : readStoredPins(userKey).pinnedTeams,
              favoritePlayers: Array.isArray(np.favoritePlayers) ? np.favoritePlayers : readStoredPins(userKey).favoritePlayers,
              savedMatches: Array.isArray(data.saved_matches) ? data.saved_matches : [],
              savedArticles: Array.isArray(np.savedArticles) ? np.savedArticles : readStoredPins(userKey).savedArticles,
              recentlyViewed: Array.isArray(data.recently_viewed) ? data.recently_viewed : [],
              notificationPreferences: np,
            });
            writeStoredPins(userKey, merged);
            if (!cancelled) {
              setPrefs(merged);
              setSyncStatus('cloud_synced');
            }
          } else {
            // Seed initial user_preferences row for this authenticated account
            const localCurrent = readStoredPins(userKey);
            const result = await syncPrefsToSupabase(user.id, localCurrent);
            if (!cancelled) setSyncStatus(result);
          }
        } catch {
          if (!cancelled) setSyncStatus('sync_error');
        } finally {
          inFlightHydration.delete(user.id);
        }
      })();

    if (!existingPromise) {
      inFlightHydration.set(user.id, runHydration);
    }

    void runHydration;

    return () => {
      cancelled = true;
    };
  }, [user?.id, hasLiveSession]);

  const commitPrefs = useCallback(
    (updater: (prev: StoredPrefs) => StoredPrefs) => {
      const current = readStoredPins(storageKey);
      const next = updater(current);
      setPrefs(next);
      writeStoredPins(storageKey, next);
      if (user?.id && hasLiveSession) {
        void syncPrefsToSupabase(user.id, next).then((status) => {
          setSyncStatus(status);
        });
      }
    },
    [storageKey, user?.id, hasLiveSession]
  );

  const isLeaguePinned = useCallback(
    (leagueName: string) => {
      const norm = leagueName.toLowerCase().trim();
      return prefs.pinnedLeagues.some((l) => l.toLowerCase().trim() === norm);
    },
    [prefs.pinnedLeagues]
  );

  const isTeamPinned = useCallback(
    (teamName: string) => {
      const norm = teamName.toLowerCase().trim();
      return prefs.pinnedTeams.some((t) => t.toLowerCase().trim() === norm);
    },
    [prefs.pinnedTeams]
  );

  const isPlayerFavorited = useCallback(
    (playerName: string) => {
      const norm = playerName.toLowerCase().trim();
      return prefs.favoritePlayers.some((p) => p.toLowerCase().trim() === norm);
    },
    [prefs.favoritePlayers]
  );

  const isMatchSaved = useCallback(
    (matchId: string) => {
      return prefs.savedMatches.some((m) => m.matchId === matchId);
    },
    [prefs.savedMatches]
  );

  const isArticleSaved = useCallback(
    (slug: string) => {
      return prefs.savedArticles.some((a) => a.slug === slug);
    },
    [prefs.savedArticles]
  );

  const togglePinLeague = useCallback(
    (leagueName: string) => {
      const norm = leagueName.toLowerCase().trim();
      const exists = prefs.pinnedLeagues.some((l) => l.toLowerCase().trim() === norm);
      commitPrefs((prev) => ({
        ...prev,
        pinnedLeagues: prev.pinnedLeagues.some((l) => l.toLowerCase().trim() === norm)
          ? prev.pinnedLeagues.filter((l) => l.toLowerCase().trim() !== norm)
          : [...prev.pinnedLeagues, leagueName],
      }));
      if (exists) {
        toast.info(`Removed ${leagueName} from favourite competitions`);
      } else {
        void trackPrivacyEvent('favourite_add', { category: 'competition' });
        toast.success(`Pinned ${leagueName} to favourite competitions`);
      }
    },
    [prefs.pinnedLeagues, commitPrefs]
  );

  const togglePinTeam = useCallback(
    (teamName: string) => {
      const norm = teamName.toLowerCase().trim();
      const exists = prefs.pinnedTeams.some((t) => t.toLowerCase().trim() === norm);
      commitPrefs((prev) => ({
        ...prev,
        pinnedTeams: prev.pinnedTeams.some((t) => t.toLowerCase().trim() === norm)
          ? prev.pinnedTeams.filter((t) => t.toLowerCase().trim() !== norm)
          : [...prev.pinnedTeams, teamName],
      }));
      if (exists) {
        toast.info(`Removed ${teamName} from favourite clubs`);
      } else {
        void trackPrivacyEvent('favourite_add', { category: 'club' });
        toast.success(`Pinned ${teamName} to favourite clubs`);
      }
    },
    [prefs.pinnedTeams, commitPrefs]
  );

  const toggleFavoritePlayer = useCallback(
    (playerName: string) => {
      const norm = playerName.toLowerCase().trim();
      const exists = prefs.favoritePlayers.some((p) => p.toLowerCase().trim() === norm);
      commitPrefs((prev) => ({
        ...prev,
        favoritePlayers: prev.favoritePlayers.some((p) => p.toLowerCase().trim() === norm)
          ? prev.favoritePlayers.filter((p) => p.toLowerCase().trim() !== norm)
          : [...prev.favoritePlayers, playerName],
      }));
      if (exists) {
        toast.info(`Removed ${playerName} from favourite players`);
      } else {
        void trackPrivacyEvent('favourite_add', { category: 'player' });
        toast.success(`Added ${playerName} to favourite players`);
      }
    },
    [prefs.favoritePlayers, commitPrefs]
  );

  const toggleSaveMatch = useCallback(
    (match: Omit<SavedMatchRecord, 'savedAt'>) => {
      const exists = prefs.savedMatches.some((m) => m.matchId === match.matchId);
      commitPrefs((prev) => ({
        ...prev,
        savedMatches: prev.savedMatches.some((m) => m.matchId === match.matchId)
          ? prev.savedMatches.filter((m) => m.matchId !== match.matchId)
          : [{ ...match, savedAt: new Date().toISOString() }, ...prev.savedMatches].slice(0, 30),
      }));
      if (exists) {
        toast.info(`Removed ${match.homeTeam} vs ${match.awayTeam} from saved matches`);
      } else {
        void trackPrivacyEvent('favourite_add', { category: 'match' });
        toast.success(`Saved ${match.homeTeam} vs ${match.awayTeam} to workspace`);
      }
    },
    [prefs.savedMatches, commitPrefs]
  );

  const toggleSavedArticle = useCallback(
    (article: Omit<SavedArticleRecord, 'savedAt'>) => {
      const exists = prefs.savedArticles.some((a) => a.slug === article.slug);
      commitPrefs((prev) => ({
        ...prev,
        savedArticles: prev.savedArticles.some((a) => a.slug === article.slug)
          ? prev.savedArticles.filter((a) => a.slug !== article.slug)
          : [{ ...article, savedAt: new Date().toISOString() }, ...prev.savedArticles].slice(0, 40),
      }));
      if (exists) {
        toast.info(`Removed "${article.title}" from saved articles`);
      } else {
        void trackPrivacyEvent('favourite_add', { category: 'article' });
        toast.success(`Saved "${article.title}" to your research library`);
      }
    },
    [prefs.savedArticles, commitPrefs]
  );

  const recordRecentlyViewed = useCallback(
    (record: Omit<RecentlyViewedRecord, 'viewedAt'>) => {
      recordAnalyticsPageVisit(record, user?.id, hasLiveSession);
    },
    [user?.id, hasLiveSession]
  );

  const updateNotificationPreferences = useCallback(
    (patch: Partial<UserNotificationPreferences>) => {
      commitPrefs((prev) => ({
        ...prev,
        notificationPreferences: {
          ...prev.notificationPreferences,
          ...patch,
        },
      }));
      toast.success('Notification preferences updated');
    },
    [commitPrefs]
  );

  const unsubscribeAllNotifications = useCallback(() => {
    commitPrefs((prev) => ({
      ...prev,
      notificationPreferences: {
        ...prev.notificationPreferences,
        matchKickoff: false,
        goalAlerts: false,
        weeklyResearchDigest: false,
        ...(prev.notificationPreferences.alertCenter
          ? {
              alertCenter: {
                ...prev.notificationPreferences.alertCenter,
                enabledTriggerIds: [],
              },
            }
          : {}),
      },
    }));
    toast.success('Unsubscribed from all notifications and email digests');
  }, [commitPrefs]);

  const pinLeague = useCallback(
    (leagueName: string) => {
      if (!isLeaguePinned(leagueName)) togglePinLeague(leagueName);
    },
    [isLeaguePinned, togglePinLeague]
  );

  const unpinLeague = useCallback(
    (leagueName: string) => {
      if (isLeaguePinned(leagueName)) togglePinLeague(leagueName);
    },
    [isLeaguePinned, togglePinLeague]
  );

  const pinTeam = useCallback(
    (teamName: string) => {
      if (!isTeamPinned(teamName)) togglePinTeam(teamName);
    },
    [isTeamPinned, togglePinTeam]
  );

  const unpinTeam = useCallback(
    (teamName: string) => {
      if (isTeamPinned(teamName)) togglePinTeam(teamName);
    },
    [isTeamPinned, togglePinTeam]
  );

  const clearSavedMatches = useCallback(() => {
    commitPrefs((prev) => ({
      ...prev,
      savedMatches: [],
    }));
    toast.info('Cleared all saved matches from your Watchlist');
  }, [commitPrefs]);

  const clearAllPins = useCallback(() => {
    commitPrefs((prev) => ({
      ...prev,
      pinnedLeagues: [],
      pinnedTeams: [],
      favoritePlayers: [],
    }));
    toast.info('Cleared all favourite leagues, clubs, and players');
  }, [commitPrefs]);

  const resetPins = useCallback(() => {
    commitPrefs((prev) => ({
      ...prev,
      pinnedLeagues: DEFAULT_PINNED_LEAGUES,
      pinnedTeams: DEFAULT_PINNED_TEAMS,
      favoritePlayers: DEFAULT_FAVORITE_PLAYERS,
    }));
    toast.success('Reset favourite selections to defaults');
  }, [commitPrefs]);

  return {
    isAuthenticated: !!user,
    user,
    syncStatus,
    pinnedLeagues: prefs.pinnedLeagues,
    pinnedTeams: prefs.pinnedTeams,
    favoritePlayers: prefs.favoritePlayers,
    savedMatches: prefs.savedMatches,
    savedArticles: prefs.savedArticles,
    recentlyViewed: prefs.recentlyViewed,
    notificationPreferences: prefs.notificationPreferences,
    isLeaguePinned,
    isTeamPinned,
    isPlayerFavorited,
    isMatchSaved,
    isArticleSaved,
    togglePinLeague,
    togglePinTeam,
    toggleFavoritePlayer,
    toggleSaveMatch,
    clearSavedMatches,
    toggleSavedArticle,
    recordRecentlyViewed,
    updateNotificationPreferences,
    unsubscribeAllNotifications,
    pinLeague,
    unpinLeague,
    pinTeam,
    unpinTeam,
    clearAllPins,
    resetPins,
  };
}
