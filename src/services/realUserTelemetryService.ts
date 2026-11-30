import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  detectDevicePlatform,
  getPageVisitCount,
  isPWAInstalled,
  type DevicePlatform,
} from '@/hooks/usePWAInstall';

const VISITOR_ID_KEY = 'predictpro_visitor_id_v1';
const LAST_SYNC_TS_KEY = 'predictpro_telemetry_last_sync_ts_v1';
const SYNC_THROTTLE_MS = 45 * 1000;

export interface LivePresenceSnapshot {
  presenceKey: string;
  visitorKey: string;
  userId?: string;
  displayName?: string;
  isAuthenticated: boolean;
  platform: DevicePlatform | 'unknown';
  pwaInstalled: boolean;
  country: string;
  route: string;
  feature: string;
  joinedAt: string;
}

const TIMEZONE_COUNTRY_MAP: Record<string, string> = {
  'Africa/Nairobi': 'Kenya',
  'Africa/Lagos': 'Nigeria',
  'Africa/Johannesburg': 'South Africa',
  'Africa/Dar_es_Salaam': 'Tanzania',
  'Africa/Kampala': 'Uganda',
  'Africa/Accra': 'Ghana',
  'Africa/Cairo': 'Egypt',
  'Africa/Casablanca': 'Morocco',
  'Africa/Addis_Ababa': 'Ethiopia',
  'Africa/Kigali': 'Rwanda',
  'Europe/London': 'United Kingdom',
  'Europe/Berlin': 'Germany',
  'Europe/Paris': 'France',
  'Europe/Madrid': 'Spain',
  'Europe/Rome': 'Italy',
  'Europe/Amsterdam': 'Netherlands',
  'America/New_York': 'United States',
  'America/Chicago': 'United States',
  'America/Los_Angeles': 'United States',
  'America/Toronto': 'Canada',
  'America/Sao_Paulo': 'Brazil',
  'Asia/Riyadh': 'Saudi Arabia',
  'Asia/Tokyo': 'Japan',
  'Asia/Seoul': 'South Korea',
  'Australia/Sydney': 'Australia',
};

export function inferCountryFromBrowser(): string {
  if (typeof Intl === 'undefined') return 'Unknown';
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz && TIMEZONE_COUNTRY_MAP[tz]) {
      return TIMEZONE_COUNTRY_MAP[tz];
    }
    if (tz.includes('/')) {
      const region = tz.split('/')[0];
      if (region === 'Europe') return 'Europe';
      if (region === 'America') return 'Americas';
      if (region === 'Africa') return 'Africa';
      if (region === 'Asia') return 'Asia';
    }
  } catch {
    // ignore Intl errors
  }
  return 'Unknown';
}

export function classifyRouteToFeature(pathname: string): string {
  const path = (pathname || '/').toLowerCase();
  if (path.startsWith('/accumulator') || path.includes('acca') || path.includes('long-bet')) {
    return 'Accumulator & Acca Builder';
  }
  if (path.includes('jackpot')) {
    return 'Jackpot Generator';
  }
  if (path.includes('code-converter') || path.includes('booking')) {
    return 'Booking Code Converter';
  }
  if (path.startsWith('/live')) {
    return 'Live Scores & Match Alerts';
  }
  if (path.startsWith('/bankroll') || path.includes('tracker') || path.includes('roi')) {
    return 'Personal Bet & ROI Tracker';
  }
  if (path.startsWith('/correct-score') || path.includes('ht-ft') || path.includes('halftime')) {
    return 'Correct Score & HT/FT';
  }
  if (path.startsWith('/leaderboard') || path.startsWith('/tipsters') || path.includes('community')) {
    return 'Leaderboard & Tipsters';
  }
  if (path.startsWith('/value-bets') || path.startsWith('/best-bets') || path.includes('sure-win')) {
    return 'Daily Bankers & Value Bets';
  }
  if (path.startsWith('/standings') || path.startsWith('/teams') || path.startsWith('/h2h')) {
    return 'League Tables & H2H Stats';
  }
  if (path.startsWith('/admin')) {
    return 'Admin Operations Console';
  }
  return 'Daily Bankers & 1X2';
}

export function getOrCreateVisitorKey(userId?: string): string {
  if (userId) {
    return `user:${userId}`;
  }
  if (typeof window === 'undefined') {
    return 'anon:ssr';
  }
  try {
    let existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (!existing) {
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      existing = `anon:${rand}`;
      window.localStorage.setItem(VISITOR_ID_KEY, existing);
    }
    return existing;
  } catch {
    return 'anon:ephemeral';
  }
}

function readPersistedAuthUser(): { id?: string; displayName?: string } {
  if (typeof window === 'undefined') return {};
  try {
    const knownRaw = window.localStorage.getItem('predictpro_known_account_v1');
    if (knownRaw) {
      const parsed = JSON.parse(knownRaw);
      if (parsed?.id) {
        return { id: parsed.id, displayName: parsed.fullName };
      }
    }
    const sessRaw = window.localStorage.getItem('predictpro_member_session_v1');
    if (sessRaw) {
      const parsed = JSON.parse(sessRaw);
      if (parsed?.user?.id) {
        return {
          id: parsed.user.id,
          displayName:
            parsed.user.user_metadata?.full_name ||
            parsed.user.user_metadata?.name ||
            parsed.user.email?.split('@')[0],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export async function syncTelemetryHeartbeatToSupabase(options?: {
  userId?: string;
  route?: string;
  force?: boolean;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  try {
    const lastSyncRaw = window.sessionStorage.getItem(LAST_SYNC_TS_KEY);
    const lastSyncMs = lastSyncRaw ? parseInt(lastSyncRaw, 10) : 0;
    if (!options?.force && lastSyncMs && Date.now() - lastSyncMs < SYNC_THROTTLE_MS) {
      return;
    }
    window.sessionStorage.setItem(LAST_SYNC_TS_KEY, String(Date.now()));
  } catch {
    // continue even if sessionStorage is restricted
  }

  const activeUser = readPersistedAuthUser();
  const resolvedUserId = options?.userId || activeUser.id;
  const visitorKey = getOrCreateVisitorKey(resolvedUserId);
  const route = options?.route || window.location?.pathname || '/';
  const feature = classifyRouteToFeature(route);
  const platformInfo = detectDevicePlatform();
  const pwaInstalled = isPWAInstalled();
  const visitCount = Math.max(1, getPageVisitCount());
  const country = inferCountryFromBrowser();

  try {
    const { supabase } = await import('@/integrations/supabase/client');
    await supabase.rpc('sync_user_telemetry_heartbeat', {
      _visitor_key: visitorKey,
      _visit_count: visitCount,
      _pwa_installed: pwaInstalled,
      _device_platform: platformInfo.platform || 'unknown',
      _country: country !== 'Unknown' ? country : null,
      _favorite_feature: feature,
      _last_route: route,
    });
  } catch {
    // Non-fatal when remote SQL migration is standby or offline
  }
}

let sharedPresenceChannel: RealtimeChannel | null = null;
let sharedPresenceRefCount = 0;
let sharedPresenceSubscribed = false;
let latestPresenceSnapshots: LivePresenceSnapshot[] = [];
const presenceListeners = new Set<(snapshots: LivePresenceSnapshot[]) => void>();

function extractPresenceSnapshots(
  presenceState: Record<string, Array<Record<string, unknown>>>
): LivePresenceSnapshot[] {
  const snapshots: LivePresenceSnapshot[] = [];
  const seenKeys = new Set<string>();

  Object.entries(presenceState || {}).forEach(([presenceKey, metas]) => {
    if (!Array.isArray(metas) || metas.length === 0) return;
    const latest = metas[metas.length - 1] || {};
    const visitorKey = String(latest.visitorKey || presenceKey);
    if (seenKeys.has(visitorKey)) return;
    seenKeys.add(visitorKey);

    snapshots.push({
      presenceKey,
      visitorKey,
      userId: typeof latest.userId === 'string' ? latest.userId : undefined,
      displayName: typeof latest.displayName === 'string' ? latest.displayName : undefined,
      isAuthenticated: Boolean(latest.isAuthenticated || latest.userId),
      platform: (typeof latest.platform === 'string'
        ? latest.platform
        : 'unknown') as DevicePlatform | 'unknown',
      pwaInstalled: Boolean(latest.pwaInstalled),
      country: typeof latest.country === 'string' ? latest.country : 'Unknown',
      route: typeof latest.route === 'string' ? latest.route : '/',
      feature: typeof latest.feature === 'string' ? latest.feature : 'Daily Bankers & 1X2',
      joinedAt: typeof latest.joinedAt === 'string' ? latest.joinedAt : new Date().toISOString(),
    });
  });

  return snapshots;
}

function buildPresencePayload(options?: {
  userId?: string;
  displayName?: string;
  route?: string;
}) {
  const authInfo = readPersistedAuthUser();
  const userId = options?.userId || authInfo.id;
  const displayName = options?.displayName || authInfo.displayName;
  const visitorKey = getOrCreateVisitorKey(userId);
  const route = options?.route || (typeof window !== 'undefined' ? window.location?.pathname : '/') || '/';

  return {
    visitorKey,
    userId: userId || null,
    displayName: displayName || null,
    isAuthenticated: Boolean(userId),
    platform: detectDevicePlatform().platform,
    pwaInstalled: isPWAInstalled(),
    country: inferCountryFromBrowser(),
    route,
    feature: classifyRouteToFeature(route),
    joinedAt: new Date().toISOString(),
  };
}

function emitSharedPresenceState() {
  if (!sharedPresenceChannel) return;
  try {
    const state = sharedPresenceChannel.presenceState() as Record<
      string,
      Array<Record<string, unknown>>
    >;
    latestPresenceSnapshots = extractPresenceSnapshots(state);
    presenceListeners.forEach((listener) => {
      try {
        listener(latestPresenceSnapshots);
      } catch {
        // ignore subscriber callback error
      }
    });
  } catch {
    // ignore parse errors
  }
}

export async function startGlobalRealtimePresence(options?: {
  userId?: string;
  displayName?: string;
}): Promise<() => void> {
  if (typeof window === 'undefined') return () => {};
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return () => {};

  let cancelled = false;
  let acquired = false;
  const payload = buildPresencePayload(options);

  try {
    const { supabase } = await import('@/integrations/supabase/client');
    if (cancelled) return () => {};

    sharedPresenceRefCount += 1;
    acquired = true;

    if (!sharedPresenceChannel) {
      sharedPresenceSubscribed = false;
      const room = supabase.channel('predictpro:presence:global', {
        config: { presence: { key: payload.visitorKey } },
      });
      sharedPresenceChannel = room;

      room
        .on('presence', { event: 'sync' }, emitSharedPresenceState)
        .on('presence', { event: 'join' }, emitSharedPresenceState)
        .on('presence', { event: 'leave' }, emitSharedPresenceState)
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED' && sharedPresenceChannel === room) {
            sharedPresenceSubscribed = true;
            await room.track(buildPresencePayload(options));
            emitSharedPresenceState();
          }
        });
    } else if (sharedPresenceSubscribed) {
      sharedPresenceChannel.track(payload).catch(() => {});
      emitSharedPresenceState();
    }
  } catch {
    if (acquired) {
      sharedPresenceRefCount = Math.max(0, sharedPresenceRefCount - 1);
    }
    return () => {};
  }

  return () => {
    cancelled = true;
    if (!acquired) return;
    acquired = false;
    sharedPresenceRefCount = Math.max(0, sharedPresenceRefCount - 1);
    if (sharedPresenceRefCount === 0 && sharedPresenceChannel) {
      const ch = sharedPresenceChannel;
      sharedPresenceChannel = null;
      sharedPresenceSubscribed = false;
      latestPresenceSnapshots = [];
      import('@/integrations/supabase/client')
        .then(({ supabase }) => supabase.removeChannel(ch))
        .catch(() => {});
    }
  };
}

export async function updateRealtimePresenceRoute(route?: string): Promise<void> {
  if (typeof window === 'undefined' || !sharedPresenceChannel || !sharedPresenceSubscribed) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await sharedPresenceChannel.track(buildPresencePayload({ route }));
  } catch {
    // ignore transient presence errors
  }
}

export async function subscribeToLiveUserPresence(
  onUpdate: (snapshots: LivePresenceSnapshot[]) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => {};

  let disposed = false;
  presenceListeners.add(onUpdate);
  if (latestPresenceSnapshots.length > 0) {
    onUpdate(latestPresenceSnapshots);
  }

  let releasePresence: (() => void) | undefined;
  try {
    releasePresence = await startGlobalRealtimePresence();
    if (disposed) {
      releasePresence();
    } else {
      emitSharedPresenceState();
    }
  } catch {
    if (!disposed) onUpdate([]);
  }

  return () => {
    disposed = true;
    presenceListeners.delete(onUpdate);
    releasePresence?.();
  };
}

