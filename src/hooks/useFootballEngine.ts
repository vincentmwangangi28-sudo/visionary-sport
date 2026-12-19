/**
 * Unified React Query Hooks for the Central Football Data Engine
 */

import { useQuery } from '@tanstack/react-query';
import { footballDataEngine } from '@/services/footballDataEngine';

export const engineQueryKeys = {
  competitions: (region?: string) => ['engine', 'competitions', region || 'all'] as const,
  fixtures: (league?: string, status = 'upcoming', date?: string) =>
    ['engine', 'fixtures', status, league || 'all', date || 'any'] as const,
  live: (league?: string) => ['engine', 'live', league || 'all'] as const,
  completed: (league?: string, limit = 60) => ['engine', 'completed', league || 'all', limit] as const,
  standings: (league = 'eng.1') => ['engine', 'standings', league] as const,
  matchCentre: (eventId?: string, league?: string) =>
    ['engine', 'match-centre', eventId || '', league || 'auto'] as const,
  teamProfile: (team?: string, league?: string) =>
    ['engine', 'team', team || '', league || 'auto'] as const,
  teams: (league = 'eng.1', query?: string) => ['engine', 'teams', league, query || ''] as const,
  players: (league?: string, team?: string, query?: string) =>
    ['engine', 'players', league || 'all', team || 'all', query || ''] as const,
  playerProfile: (slug?: string) => ['engine', 'player', slug || ''] as const,
  history: (team?: string, league?: string) =>
    ['engine', 'history', team || 'all', league || 'all'] as const,
  modelEvaluation: (league?: string, modelVersion?: string) =>
    ['engine', 'model-evaluation', league || 'all', modelVersion || 'all'] as const,
  status: () => ['engine', 'status'] as const,
  dataControl: (hasToken: boolean) => ['engine', 'data-control', hasToken ? 'auth' : 'anon'] as const,
};

export function useEngineCompetitions(region?: string) {
  return useQuery({
    queryKey: engineQueryKeys.competitions(region),
    queryFn: () => footballDataEngine.getCompetitions(region),
    staleTime: 1000 * 60 * 60 * 6,
  });
}

export function useEngineLiveMatches(league?: string, refetchInterval: number | false = 60_000) {
  return useQuery({
    queryKey: engineQueryKeys.live(league),
    queryFn: () => footballDataEngine.getLiveMatches(league),
    refetchInterval:
      refetchInterval === false
        ? false
        : () =>
            typeof document !== 'undefined' && document.visibilityState === 'hidden'
              ? false
              : refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 45_000,
  });
}

export function useEngineFixtures(opts?: {
  league?: string;
  status?: 'upcoming' | 'live' | 'finished' | 'all';
  date?: string;
  limit?: number;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: engineQueryKeys.fixtures(opts?.league, opts?.status || 'upcoming', opts?.date),
    queryFn: () => footballDataEngine.getFixtures(opts),
    staleTime: opts?.status === 'live' ? 15_000 : 1000 * 60 * 5,
    enabled: opts?.enabled ?? true,
  });
}

export function useEngineStandings(league = 'eng.1', enabled = true) {
  return useQuery({
    queryKey: engineQueryKeys.standings(league),
    queryFn: () => footballDataEngine.getStandings(league),
    staleTime: 1000 * 60 * 5,
    enabled,
  });
}

export function useEngineMatchCentre(eventId?: string, league?: string) {
  return useQuery({
    queryKey: engineQueryKeys.matchCentre(eventId, league),
    queryFn: () => footballDataEngine.getMatchCentre(eventId || '', league),
    enabled: Boolean(eventId),
    staleTime: 1000 * 60 * 2,
  });
}

export function useEngineTeamProfile(team?: string, league?: string) {
  return useQuery({
    queryKey: engineQueryKeys.teamProfile(team, league),
    queryFn: () => footballDataEngine.getTeamProfile(team || '', league),
    enabled: Boolean(team),
    staleTime: 1000 * 60 * 5,
  });
}

export function useEnginePlayers(opts?: { league?: string; team?: string; query?: string; enabled?: boolean }) {
  return useQuery({
    queryKey: engineQueryKeys.players(opts?.league, opts?.team, opts?.query),
    queryFn: () => footballDataEngine.getPlayers(opts),
    enabled: opts?.enabled ?? true,
    staleTime: 1000 * 60 * 5,
  });
}

export function useEnginePlayerProfile(slug?: string) {
  return useQuery({
    queryKey: engineQueryKeys.playerProfile(slug),
    queryFn: () => footballDataEngine.getPlayerProfile(slug || ''),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 5,
  });
}

export function useEngineHistory(opts?: { team?: string; league?: string; limit?: number; enabled?: boolean }) {
  return useQuery({
    queryKey: engineQueryKeys.history(opts?.team, opts?.league),
    queryFn: () => footballDataEngine.getHistoricalRecords(opts),
    enabled: opts?.enabled ?? true,
    staleTime: 1000 * 60 * 5,
  });
}

export function useEngineModelEvaluation(opts?: { league?: string; modelVersion?: string }) {
  return useQuery({
    queryKey: engineQueryKeys.modelEvaluation(opts?.league, opts?.modelVersion),
    queryFn: () => footballDataEngine.getModelEvaluation(opts),
    staleTime: 1000 * 60 * 5,
  });
}

export function useEngineStatus() {
  return useQuery({
    queryKey: engineQueryKeys.status(),
    queryFn: () => footballDataEngine.getEngineStatus(),
    staleTime: 15_000,
  });
}

export function useEngineDataControl(accessToken?: string | null, enabled = false) {
  return useQuery({
    queryKey: engineQueryKeys.dataControl(Boolean(accessToken)),
    queryFn: () => footballDataEngine.getDataControlReport(accessToken),
    enabled: Boolean(enabled && accessToken),
    staleTime: 15_000,
  });
}
