import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { usePredictions } from '@/hooks/usePredictions';
import { isPlayedOrPastMatch, sortMatchesByDatePriority } from '@/lib/dateFilterUtils';
import {
  calculateTeamStats,
  calculateLeagueOverview,
  PinnedTeamStats,
  PinnedLeagueOverview,
  POPULAR_LEAGUES_CATALOG,
  POPULAR_CLUBS_CATALOG,
} from '@/services/personalizedDashboardService';
import { usePinnedFavorites, PinnedDashboardData } from '@/hooks/usePinnedFavorites';
import {
  useEngineCompetitions,
  useEngineFixtures,
  useEnginePlayers,
  engineQueryKeys,
} from '@/hooks/useFootballEngine';
import { footballDataEngine } from '@/services/footballDataEngine';
import type { CanonicalStandingRow } from '@/lib/footballEngineTypes';

export type { PinnedDashboardData };

export function usePersonalizedDashboard(options?: { lightweight?: boolean }) {
  const isLightweight = Boolean(options?.lightweight);
  const pins = usePinnedFavorites();
  const { pinnedLeagues, pinnedTeams, favoritePlayers } = pins;

  const { predictions: pagePredictions, data } = usePredictions(1);
  const predictions = useMemo(() => {
    if (isLightweight) return [];
    const raw = data?.allPredictions ?? pagePredictions;
    return sortMatchesByDatePriority(raw.filter((p) => !isPlayedOrPastMatch(p)));
  }, [isLightweight, data?.allPredictions, pagePredictions]);

  const competitionsQuery = useEngineCompetitions();
  const fixturesQuery = useEngineFixtures({
    status: 'all',
    limit: 80,
    enabled: !isLightweight,
  });
  const playersQuery = useEnginePlayers({ enabled: !isLightweight });

  const engineCompetitions = useMemo(
    () => competitionsQuery.data?.data ?? [],
    [competitionsQuery.data]
  );

  const engineMatches = useMemo(
    () => fixturesQuery.data?.data ?? [],
    [fixturesQuery.data]
  );

  const enginePlayers = useMemo(
    () => playersQuery.data?.data ?? [],
    [playersQuery.data]
  );

  const targetStandingsCodes = useMemo(() => {
    if (isLightweight) return [];
    const codes = new Set<string>();
    for (const lgName of pinnedLeagues) {
      const norm = lgName.toLowerCase().trim();
      const comp = engineCompetitions.find(
        (c) =>
          c.name.toLowerCase() === norm ||
          c.name.toLowerCase().includes(norm) ||
          norm.includes(c.name.toLowerCase()) ||
          ((norm === 'kpl' || norm.includes('kenya')) && c.espnCode === 'ken.1')
      );
      if (comp) codes.add(comp.espnCode);
    }
    if (codes.size === 0) {
      codes.add('eng.1');
    }
    return Array.from(codes).slice(0, 6);
  }, [isLightweight, pinnedLeagues, engineCompetitions]);

  const standingQueries = useQueries({
    queries: targetStandingsCodes.map((code) => ({
      queryKey: engineQueryKeys.standings(code),
      queryFn: () => footballDataEngine.getStandings(code),
      staleTime: 1000 * 60 * 5,
      enabled: !isLightweight,
    })),
  });

  const engineStandingsByLeague = useMemo(() => {
    const map: Record<string, CanonicalStandingRow[]> = {};
    for (const q of standingQueries) {
      const summary = q.data?.data;
      if (summary?.competition?.name && Array.isArray(summary.rows)) {
        map[summary.competition.name] = summary.rows;
      }
    }
    return map;
  }, [standingQueries]);

  const pinnedTeamStatsList: PinnedTeamStats[] = useMemo(() => {
    if (isLightweight) return [];
    return pinnedTeams.map((teamName) =>
      calculateTeamStats(teamName, predictions, engineStandingsByLeague, engineMatches)
    );
  }, [isLightweight, pinnedTeams, predictions, engineStandingsByLeague, engineMatches]);

  const pinnedLeagueOverviews: PinnedLeagueOverview[] = useMemo(() => {
    if (isLightweight) return [];
    return pinnedLeagues.map((leagueName) =>
      calculateLeagueOverview(
        leagueName,
        predictions,
        engineStandingsByLeague,
        engineMatches,
        engineCompetitions
      )
    );
  }, [isLightweight, pinnedLeagues, predictions, engineStandingsByLeague, engineMatches, engineCompetitions]);

  const favoritePlayerProfiles = useMemo(() => {
    if (isLightweight) return [];
    return favoritePlayers.map((name) => {
      const norm = name.toLowerCase().trim();
      const matched = enginePlayers.find((p) => p.name.toLowerCase().trim() === norm);
      return {
        name,
        profile: matched || null,
      };
    });
  }, [isLightweight, favoritePlayers, enginePlayers]);

  const personalizedMatches = useMemo(() => {
    if (isLightweight) return [];
    const pinnedTeamsNorm = pinnedTeams.map((t) => t.toLowerCase().trim());
    const pinnedLeaguesNorm = pinnedLeagues.map((l) => l.toLowerCase().trim());

    if (engineMatches.length > 0) {
      const upcoming = engineMatches.filter((m) => m.status !== 'finished');
      const matched = upcoming
        .filter((m) => {
          const h = m.homeTeam.toLowerCase().trim();
          const a = m.awayTeam.toLowerCase().trim();
          const lg = m.league.toLowerCase().trim();
          const matchesTeam = pinnedTeamsNorm.some(
            (t) => h.includes(t) || a.includes(t) || t.includes(h) || t.includes(a)
          );
          const matchesLeague = pinnedLeaguesNorm.some(
            (l) =>
              lg.includes(l) ||
              l.includes(lg) ||
              ((l === 'kpl' || l.includes('kenya')) && m.competitionId === 'ken-fkf-pl')
          );
          return matchesTeam || matchesLeague;
        })
        .sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime())
        .map((m) => {
          const h = m.homeTeam.toLowerCase().trim();
          const a = m.awayTeam.toLowerCase().trim();
          const lg = m.league.toLowerCase().trim();
          const isPinnedTeamMatch = pinnedTeamsNorm.some(
            (t) => h.includes(t) || a.includes(t) || t.includes(h) || t.includes(a)
          );
          const isPinnedLeagueMatch = pinnedLeaguesNorm.some(
            (l) =>
              lg.includes(l) ||
              l.includes(lg) ||
              ((l === 'kpl' || l.includes('kenya')) && m.competitionId === 'ken-fkf-pl')
          );
          return {
            id: m.id,
            league: m.league,
            home_team: m.homeTeam,
            away_team: m.awayTeam,
            homeLogo: m.homeLogo,
            awayLogo: m.awayLogo,
            match_date: m.kickoffAt,
            status: m.status,
            minute: m.minute,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
            predicted_outcome: m.probabilities.projectedOutcome,
            prediction: m.probabilities.projectedOutcome,
            confidence_score: m.probabilities.confidencePct,
            confidence: m.probabilities.confidencePct,
            expectedGoals: m.probabilities.expectedGoals,
            isPinnedTeamMatch,
            isPinnedLeagueMatch,
          };
        });
      if (matched.length > 0) return matched;
    }

    if (!predictions || predictions.length === 0) return [];

    return sortMatchesByDatePriority(
      predictions
        .filter((p) => {
          if (isPlayedOrPastMatch(p)) return false;

          const h = p.home_team.toLowerCase().trim();
          const a = p.away_team.toLowerCase().trim();
          const lg = p.league.toLowerCase().trim();

          const matchesTeam = pinnedTeamsNorm.some(
            (t) => h.includes(t) || a.includes(t) || t.includes(h) || t.includes(a)
          );
          const matchesLeague = pinnedLeaguesNorm.some((l) => lg.includes(l) || l.includes(lg));

          return matchesTeam || matchesLeague;
        })
        .map((p) => {
          const h = p.home_team.toLowerCase().trim();
          const a = p.away_team.toLowerCase().trim();
          const lg = p.league.toLowerCase().trim();

          const isPinnedTeamMatch = pinnedTeamsNorm.some(
            (t) => h.includes(t) || a.includes(t) || t.includes(h) || t.includes(a)
          );
          const isPinnedLeagueMatch = pinnedLeaguesNorm.some((l) => lg.includes(l) || l.includes(lg));

          return {
            ...p,
            homeLogo: null as string | null,
            awayLogo: null as string | null,
            status: 'upcoming' as const,
            minute: null as string | number | null,
            homeScore: null as number | null,
            awayScore: null as number | null,
            expectedGoals: null as { home: number; away: number } | null,
            isPinnedTeamMatch,
            isPinnedLeagueMatch,
          };
        })
    );
  }, [isLightweight, engineMatches, predictions, pinnedTeams, pinnedLeagues]);

  return {
    ...pins,
    pinnedTeamStatsList,
    pinnedLeagueOverviews,
    favoritePlayerProfiles,
    personalizedMatches,
    enginePlayers,
    engineCompetitions,
    isLoadingEngine: fixturesQuery.isLoading || competitionsQuery.isLoading,
    popularLeagues: POPULAR_LEAGUES_CATALOG,
    popularClubs: POPULAR_CLUBS_CATALOG,
  };
}
