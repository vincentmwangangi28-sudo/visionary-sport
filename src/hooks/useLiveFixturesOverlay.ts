import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

export interface LiveOverlayMatchRecord {
  id: string;
  home_team: string;
  away_team: string;
  league?: string;
  status: 'live' | 'halftime' | 'finished' | 'upcoming';
  minute?: string | number | null;
  home_score?: number | null;
  away_score?: number | null;
  confidence?: number;
  prediction?: string;
  match_events?: unknown[];
  match_stats?: unknown;
}

let inFlightLivePromise: Promise<LiveOverlayMatchRecord[]> | null = null;
let lastLiveMatchesCache: {
  ts: number;
  data: LiveOverlayMatchRecord[];
  cacheState: 'fresh' | 'cached' | 'stale' | 'unavailable';
  cachedAt: string | null;
} | null = null;

export function getLastLiveOverlayMeta() {
  return {
    cacheState: lastLiveMatchesCache?.cacheState ?? 'unavailable',
    cachedAt: lastLiveMatchesCache?.cachedAt ?? null,
    hasData: (lastLiveMatchesCache?.data.length ?? 0) > 0,
  };
}

export async function fetchSharedLiveMatches(): Promise<LiveOverlayMatchRecord[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return lastLiveMatchesCache?.data ?? [];
  }

  const now = Date.now();
  if (lastLiveMatchesCache && now - lastLiveMatchesCache.ts < 25_000) {
    return lastLiveMatchesCache.data;
  }

  if (inFlightLivePromise) {
    return inFlightLivePromise;
  }

  inFlightLivePromise = (async () => {
    let json: {
      offline?: boolean;
      matches?: LiveOverlayMatchRecord[];
      cacheState?: 'fresh' | 'cached' | 'stale' | 'unavailable';
      cachedAt?: string | null;
      stale?: boolean;
    } | null = null;
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
      try {
        const r = await fetch('/api/football?type=live', {
          headers: { Accept: 'application/json' },
          signal: controller?.signal,
        });
        if ((r.headers.get('content-type') || '').includes('application/json')) {
          json = await r.json();
        }
      } finally {
        if (timer) clearTimeout(timer);
      }
    } catch {
      // Preserves prior cached snapshot when network is unreachable
    }

    const result = Array.isArray(json?.matches) ? json.matches : [];
    if (result.length > 0) {
      lastLiveMatchesCache = {
        ts: Date.now(),
        data: result,
        cacheState: json?.cacheState || (json?.stale ? 'stale' : 'fresh'),
        cachedAt: json?.cachedAt || new Date().toISOString(),
      };
      return result;
    }

    // Preserve previous known matches cleanly if upstream returned 503/offline during an outage
    if (lastLiveMatchesCache && lastLiveMatchesCache.data.length > 0 && (json?.cacheState === 'unavailable' || !json)) {
      lastLiveMatchesCache = {
        ...lastLiveMatchesCache,
        cacheState: 'stale',
      };
      return lastLiveMatchesCache.data;
    }

    lastLiveMatchesCache = {
      ts: Date.now(),
      data: [],
      cacheState: json?.cacheState || 'unavailable',
      cachedAt: json?.cachedAt || null,
    };
    return [];
  })();

  try {
    return await inFlightLivePromise;
  } finally {
    inFlightLivePromise = null;
  }
}

async function fetchLiveOverlayMatches(): Promise<LiveOverlayMatchRecord[]> {
  return fetchSharedLiveMatches();
}

/**
 * Shared React Query hook for live score overlay on the homepage ribbon & dashboard.
 * Coalesces duplicate `/api/football?type=live` calls into a single cached request and
 * yields briefly to critical FCP/LCP hydration work on initial mount.
 */
export function useLiveFixturesOverlay() {
  const [enabled, setEnabled] = useState(() => import.meta.env.MODE === 'test');

  useEffect(() => {
    if (enabled) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(() => setEnabled(true), { timeout: 2500 });
      return () => w.cancelIdleCallback?.(idleId);
    }

    const timer = window.setTimeout(() => setEnabled(true), 2000);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  return useQuery({
    queryKey: ['live-fixtures', 'overlay'],
    queryFn: fetchLiveOverlayMatches,
    enabled,
    staleTime: 45_000,
    gcTime: 180_000,
    refetchOnWindowFocus: false,
    retry: 0,
  });
}
