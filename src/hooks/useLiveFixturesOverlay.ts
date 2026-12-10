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
let lastLiveMatchesCache: { ts: number; data: LiveOverlayMatchRecord[] } | null = null;

export async function fetchSharedLiveMatches(): Promise<LiveOverlayMatchRecord[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return [];
  }

  const now = Date.now();
  if (lastLiveMatchesCache && now - lastLiveMatchesCache.ts < 12_000) {
    return lastLiveMatchesCache.data;
  }

  if (inFlightLivePromise) {
    return inFlightLivePromise;
  }

  inFlightLivePromise = (async () => {
    let json: { offline?: boolean; matches?: LiveOverlayMatchRecord[] } | null = null;
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
      try {
        const r = await fetch('/api/football?type=live', {
          headers: { Accept: 'application/json' },
          signal: controller?.signal,
        });
        if (r.ok && (r.headers.get('content-type') || '').includes('application/json')) {
          json = await r.json();
        }
      } finally {
        if (timer) clearTimeout(timer);
      }
    } catch {
      // Fall back to direct handler on static hosts
    }

    if (json?.offline || !Array.isArray(json?.matches) || json.matches.length === 0) {
      const { handleFootballRequest } = await import('@/server/footballHandler');
      json = (await handleFootballRequest({ type: 'live' })) as {
        offline?: boolean;
        matches?: LiveOverlayMatchRecord[];
      };
    }

    const result = Array.isArray(json?.matches) ? json.matches : [];
    lastLiveMatchesCache = { ts: Date.now(), data: result };
    return result;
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
