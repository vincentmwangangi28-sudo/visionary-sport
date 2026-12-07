/**
 * Client-Side Central Football Data Engine Consumer
 *
 * Provides a single unified data-fetching, caching, and deduplication entry point
 * for all React components & hooks, routing via /api/engine with direct engine
 * fallback for static/test environments.
 */

import type {
  AdminDataControlReport,
  CanonicalCompetition,
  CanonicalHistoricalRecord,
  CanonicalMatch,
  CanonicalMatchCentrePayload,
  CanonicalModelEvaluationReport,
  CanonicalPlayerProfile,
  CanonicalStandingRow,
  CanonicalStandingsSummary,
  CanonicalTeamProfile,
  DataSyncRunRecord,
  EngineStatusReport,
  FootballEngineResponse,
} from '@/lib/footballEngineTypes';
import {
  CACHE_TTLS,
  fetchWithCacheAndDeduplication,
} from '@/services/footballDataCache';

async function callEngine<T>(
  action: string,
  params: Record<string, string | number | undefined>,
  ttlMs: number
): Promise<FootballEngineResponse<T>> {
  const searchParams = new URLSearchParams({ action });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      searchParams.set(k, String(v));
    }
  }
  const cacheKey = `client:engine:${searchParams.toString()}`;

  return fetchWithCacheAndDeduplication<FootballEngineResponse<T>>(
    cacheKey,
    ttlMs,
    async () => {
      try {
        const res = await fetch(`/api/engine?${searchParams.toString()}`, {
          headers: { Accept: 'application/json' },
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = (await res.json()) as FootballEngineResponse<T>;
          if (json && typeof json === 'object' && 'data' in json) {
            return json;
          }
        }
      } catch {
        // Fallback to direct engine module in static/test environments
      }

      const { handleEngineRequest } = await import('@/server/footballDataEngine');
      return (await handleEngineRequest({
        action,
        league: params.league ? String(params.league) : undefined,
        region: params.region ? String(params.region) : undefined,
        status: params.status ? (String(params.status) as any) : undefined,
        eventId: params.eventId ? String(params.eventId) : undefined,
        team: params.team ? String(params.team) : undefined,
        player: params.player ? String(params.player) : undefined,
        query: params.query ? String(params.query) : undefined,
        date: params.date ? String(params.date) : undefined,
        limit: params.limit ? Number(params.limit) : undefined,
      })) as FootballEngineResponse<T>;
    }
  );
}

export const footballDataEngine = {
  getCompetitions: (region?: string) =>
    callEngine<CanonicalCompetition[]>('competitions', { region }, CACHE_TTLS.LEAGUES),

  getFixtures: (opts?: {
    league?: string;
    status?: 'upcoming' | 'live' | 'finished' | 'all';
    date?: string;
    limit?: number;
  }) =>
    callEngine<CanonicalMatch[]>(
      'fixtures',
      {
        league: opts?.league,
        status: opts?.status || 'upcoming',
        date: opts?.date,
        limit: opts?.limit,
      },
      opts?.status === 'live' ? CACHE_TTLS.LIVE_MATCHES : CACHE_TTLS.UPCOMING_FIXTURES
    ),

  getLiveMatches: (league?: string) =>
    callEngine<CanonicalMatch[]>('live', { league }, CACHE_TTLS.LIVE_MATCHES),

  getCompletedMatches: (league?: string, limit = 60) =>
    callEngine<CanonicalMatch[]>('results', { league, limit }, CACHE_TTLS.MATCHES_BY_DATE),

  getStandings: (league = 'eng.1') =>
    callEngine<CanonicalStandingsSummary>('standings', { league }, CACHE_TTLS.STANDINGS),

  getMatchCentre: (eventIdOrSlug: string, league?: string) =>
    callEngine<CanonicalMatchCentrePayload | null>(
      'match',
      { eventId: eventIdOrSlug, league },
      CACHE_TTLS.H2H_AND_DETAILS
    ),

  getTeams: (league = 'eng.1', query?: string) =>
    callEngine<CanonicalStandingRow[]>('teams', { league, query }, CACHE_TTLS.STANDINGS),

  getTeamProfile: (team: string, league?: string) =>
    callEngine<CanonicalTeamProfile | null>('team', { team, league }, CACHE_TTLS.STANDINGS),

  getPlayers: (opts?: { league?: string; team?: string; query?: string }) =>
    callEngine<CanonicalPlayerProfile[]>(
      'players',
      { league: opts?.league, team: opts?.team, query: opts?.query },
      CACHE_TTLS.UPCOMING_FIXTURES
    ),

  getPlayerProfile: (player: string) =>
    callEngine<CanonicalPlayerProfile | null>('player', { player }, CACHE_TTLS.UPCOMING_FIXTURES),

  getHistoricalRecords: (opts?: { team?: string; league?: string; limit?: number }) =>
    callEngine<CanonicalHistoricalRecord[]>(
      'history',
      { team: opts?.team, league: opts?.league, limit: opts?.limit },
      CACHE_TTLS.MATCHES_BY_DATE
    ),

  getModelEvaluation: (opts?: { league?: string; modelVersion?: string }) =>
    callEngine<CanonicalModelEvaluationReport>(
      'model_evaluation',
      { league: opts?.league, query: opts?.modelVersion },
      CACHE_TTLS.STANDINGS
    ),

  getEngineStatus: () =>
    callEngine<EngineStatusReport>('status', {}, 10_000),

  getDataControlReport: async (
    accessToken?: string | null
  ): Promise<FootballEngineResponse<AdminDataControlReport | null>> => {
    if (!accessToken) {
      return {
        success: false,
        data: null,
        source: 'auth_required',
        cached: false,
        lastUpdated: new Date().toISOString(),
        error: 'Verified sole-administrator token required.',
      };
    }
    const res = await fetch('/api/engine?action=data_control', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      throw new Error(`Unexpected response from /api/engine (${res.status})`);
    }
    const json = (await res.json()) as FootballEngineResponse<AdminDataControlReport | null>;
    if (!res.ok) {
      return {
        success: false,
        data: null,
        source: 'admin_auth_denied',
        cached: false,
        lastUpdated: new Date().toISOString(),
        error: json?.error || `HTTP ${res.status}`,
      };
    }
    return json;
  },

  triggerEngineSync: async (
    league = 'eng.1',
    accessToken?: string | null
  ): Promise<{
    persisted: boolean;
    status: 'success' | 'partial' | 'failed';
    reason?: string;
    recordsSynced: number;
    run?: DataSyncRunRecord;
    error?: string;
  }> => {
    if (!accessToken) {
      return {
        persisted: false,
        status: 'failed',
        recordsSynced: 0,
        reason: 'Verified sole-administrator token required.',
      };
    }
    const res = await fetch('/api/engine?action=sync', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ action: 'sync', league }),
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return {
        persisted: false,
        status: 'failed',
        recordsSynced: 0,
        reason: `HTTP ${res.status} non-JSON response`,
      };
    }
    const json = await res.json();
    if (!res.ok) {
      return {
        persisted: false,
        status: 'failed',
        recordsSynced: 0,
        reason: json?.error || `HTTP ${res.status}`,
      };
    }
    return json;
  },
};

export default footballDataEngine;
