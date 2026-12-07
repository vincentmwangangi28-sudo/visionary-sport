import { CURRENT_SEASON_STANDINGS, LEAGUES, StandingRow } from '@/data/standingsData';
import { CANONICAL_TEAM_LOGOS } from '@/services/teamLogos';
import { Prediction } from '@/types/prediction';
import { getSavedPredictionsList } from '@/services/predictionStorage';
import type {
  CanonicalCompetition,
  CanonicalMatch,
  CanonicalStandingRow,
} from '@/lib/footballEngineTypes';

export interface PinnedTeamStats {
  name: string;
  league: string;
  logo: string;
  shortName: string;
  position: number | null;
  points: number | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  winRate: number | null;
  cleanSheetRate: number | null;
  goalsPerGame: string;
  concededPerGame: string;
  form: string[];
  streak: string;
  hasLiveStanding: boolean;
  nextMatch?: {
    matchId: string;
    opponent: string;
    opponentLogo: string;
    isHome: boolean;
    date: string;
    prediction: string;
    confidence: number;
    competition: string;
  };
}

export interface PinnedLeagueOverview {
  id: string;
  name: string;
  flag: string;
  season: string;
  matchdayLabel: string;
  totalMatchdays: number;
  currentMatchday: number;
  logoUrl?: string;
  topTeams: Array<{ position: number; team: string; logo?: string; points: number; gd: number; form?: string }>;
  upcomingMatchesCount: number;
  hasLiveStandings: boolean;
  nextMatch?: {
    matchId: string;
    home: string;
    homeLogo: string;
    away: string;
    awayLogo: string;
    date: string;
    prediction: string;
    confidence: number;
  };
}

export interface ClubCatalogItem {
  name: string;
  league: string;
  shortName: string;
  country: string;
  logo: string;
}

export const POPULAR_LEAGUES_CATALOG = [
  { name: 'Premier League', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', country: 'England', id: 39 },
  { name: 'Champions League', flag: '🏆', country: 'Europe', id: 2 },
  { name: 'La Liga', flag: '🇪🇸', country: 'Spain', id: 140 },
  { name: 'Serie A', flag: '🇮🇹', country: 'Italy', id: 135 },
  { name: 'Bundesliga', flag: '🇩🇪', country: 'Germany', id: 78 },
  { name: 'Ligue 1', flag: '🇫🇷', country: 'France', id: 61 },
  { name: 'KPL', flag: '🇰🇪', country: 'Kenya', id: 276, aliases: ['Kenyan Premier League', 'FKF Premier League'] },
  { name: 'AFCON Qualifier', flag: '🌍', country: 'Africa', id: 1001, aliases: ['AFCON'] },
  { name: 'World Cup', flag: '🌐', country: 'International', id: 1, aliases: ['World Cup Qualifiers'] },
  { name: 'MLS', flag: '🇺🇸', country: 'USA', id: 253 },
];

export const POPULAR_CLUBS_CATALOG: ClubCatalogItem[] = [
  // Premier League
  { name: 'Arsenal', league: 'Premier League', shortName: 'ARS', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png' },
  { name: 'Manchester City', league: 'Premier League', shortName: 'MCI', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/382.png' },
  { name: 'Liverpool', league: 'Premier League', shortName: 'LIV', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png' },
  { name: 'Chelsea', league: 'Premier League', shortName: 'CHE', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/363.png' },
  { name: 'Manchester United', league: 'Premier League', shortName: 'MUN', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/360.png' },
  { name: 'Tottenham Hotspur', league: 'Premier League', shortName: 'TOT', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/367.png' },
  { name: 'Aston Villa', league: 'Premier League', shortName: 'AVL', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/362.png' },
  { name: 'Newcastle United', league: 'Premier League', shortName: 'NEW', country: 'England', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/361.png' },

  // La Liga
  { name: 'Real Madrid', league: 'La Liga', shortName: 'RMA', country: 'Spain', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/86.png' },
  { name: 'Barcelona', league: 'La Liga', shortName: 'BAR', country: 'Spain', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/83.png' },
  { name: 'Atlético Madrid', league: 'La Liga', shortName: 'ATM', country: 'Spain', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/1068.png' },
  { name: 'Athletic Club', league: 'La Liga', shortName: 'ATH', country: 'Spain', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/93.png' },
  { name: 'Real Sociedad', league: 'La Liga', shortName: 'RSO', country: 'Spain', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/89.png' },
  { name: 'Sevilla', league: 'La Liga', shortName: 'SEV', country: 'Spain', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/243.png' },

  // Serie A
  { name: 'Internazionale', league: 'Serie A', shortName: 'INT', country: 'Italy', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/110.png' },
  { name: 'Juventus', league: 'Serie A', shortName: 'JUV', country: 'Italy', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/111.png' },
  { name: 'AC Milan', league: 'Serie A', shortName: 'MIL', country: 'Italy', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/103.png' },
  { name: 'Napoli', league: 'Serie A', shortName: 'NAP', country: 'Italy', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/114.png' },
  { name: 'Atalanta', league: 'Serie A', shortName: 'ATA', country: 'Italy', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/105.png' },

  // Bundesliga
  { name: 'Bayern Munich', league: 'Bundesliga', shortName: 'BAY', country: 'Germany', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/132.png' },
  { name: 'Bayer Leverkusen', league: 'Bundesliga', shortName: 'B04', country: 'Germany', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/131.png' },
  { name: 'Borussia Dortmund', league: 'Bundesliga', shortName: 'BVB', country: 'Germany', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/124.png' },
  { name: 'RB Leipzig', league: 'Bundesliga', shortName: 'RBL', country: 'Germany', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/11420.png' },
  { name: 'VfB Stuttgart', league: 'Bundesliga', shortName: 'VFB', country: 'Germany', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/134.png' },

  // Ligue 1
  { name: 'Paris Saint-Germain', league: 'Ligue 1', shortName: 'PSG', country: 'France', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/160.png' },
  { name: 'AS Monaco', league: 'Ligue 1', shortName: 'MON', country: 'France', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/174.png' },
  { name: 'Marseille', league: 'Ligue 1', shortName: 'OM', country: 'France', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/166.png' },
  { name: 'Lille', league: 'Ligue 1', shortName: 'LOSC', country: 'France', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/164.png' },

  // Kenyan Premier League (KPL)
  { name: 'Gor Mahia', league: 'FKF Premier League', shortName: 'GOR', country: 'Kenya', logo: '' },
  { name: 'AFC Leopards', league: 'FKF Premier League', shortName: 'AFC', country: 'Kenya', logo: '' },
  { name: 'Tusker FC', league: 'FKF Premier League', shortName: 'TUS', country: 'Kenya', logo: '' },
  { name: 'Bandari FC', league: 'FKF Premier League', shortName: 'BAN', country: 'Kenya', logo: '' },

  // MLS & International
  { name: 'Inter Miami CF', league: 'MLS', shortName: 'MIA', country: 'USA', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png' },
  { name: 'Brazil', league: 'World Cup', shortName: 'BRA', country: 'Brazil', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/205.png' },
  { name: 'Argentina', league: 'World Cup', shortName: 'ARG', country: 'Argentina', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/202.png' },
  { name: 'Senegal', league: 'AFCON Qualifier', shortName: 'SEN', country: 'Senegal', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/654.png' },
  { name: 'Morocco', league: 'AFCON Qualifier', shortName: 'MAR', country: 'Morocco', logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/2869.png' },
];

export function getTeamLogo(teamName: string): string {
  const norm = teamName.toLowerCase().trim();
  if (CANONICAL_TEAM_LOGOS[norm]?.logo) {
    return CANONICAL_TEAM_LOGOS[norm].logo;
  }
  const club = POPULAR_CLUBS_CATALOG.find(c => c.name.toLowerCase() === norm);
  if (club?.logo) return club.logo;

  for (const list of Object.values(CURRENT_SEASON_STANDINGS)) {
    const found = list.find(s => s.team.toLowerCase() === norm);
    if (found?.logo) return found.logo;
  }

  return `https://ui-avatars.com/api/?name=${encodeURIComponent(teamName)}&background=0F1923&color=16C784&size=128&bold=true`;
}

export function calculateTeamStats(
  teamName: string,
  predictionsList: Prediction[] = getSavedPredictionsList(),
  engineStandingsByLeague?: Record<string, CanonicalStandingRow[]>,
  engineMatches: CanonicalMatch[] = []
): PinnedTeamStats {
  const norm = teamName.toLowerCase().trim();
  let engineRow: CanonicalStandingRow | undefined;
  let staticRow: StandingRow | undefined;
  let leagueName = 'Football';

  if (engineStandingsByLeague) {
    for (const [lgName, rows] of Object.entries(engineStandingsByLeague)) {
      const found = rows.find(
        (r) => r.team.toLowerCase().includes(norm) || norm.includes(r.team.toLowerCase())
      );
      if (found) {
        engineRow = found;
        leagueName = lgName;
        break;
      }
    }
  }

  if (!engineRow) {
    for (const [leagueId, rows] of Object.entries(CURRENT_SEASON_STANDINGS)) {
      const found = rows.find((r) => r.team.toLowerCase().includes(norm) || norm.includes(r.team.toLowerCase()));
      if (found) {
        staticRow = found;
        const lg = LEAGUES.find((l) => l.id === Number(leagueId));
        if (lg) leagueName = lg.name;
        break;
      }
    }
  }

  const catalogItem = POPULAR_CLUBS_CATALOG.find(
    (c) => c.name.toLowerCase().includes(norm) || norm.includes(c.name.toLowerCase())
  );
  if (!engineRow && !staticRow && catalogItem) {
    leagueName = catalogItem.league;
  }

  const activeRow = engineRow || staticRow;
  const hasLiveStanding = Boolean(engineRow);

  const played = activeRow?.played ?? 0;
  const won = activeRow?.won ?? 0;
  const drawn = activeRow?.drawn ?? 0;
  const lost = activeRow?.lost ?? 0;
  const gf = activeRow?.gf ?? 0;
  const ga = activeRow?.ga ?? 0;
  const gd = activeRow?.gd ?? 0;
  const points = activeRow ? activeRow.points : null;
  const position = activeRow ? activeRow.position : null;

  const winRate = played > 0 ? Math.round((won / played) * 100) : null;
  const cleanSheetRate =
    played > 0 ? Math.round(Math.max(10, Math.min(85, (1 - ga / (played * 2)) * 100))) : null;
  const goalsPerGame = played > 0 ? (gf / played).toFixed(2) : 'N/A';
  const concededPerGame = played > 0 ? (ga / played).toFixed(2) : 'N/A';

  const rawForm = activeRow?.form || '';
  const formChars = rawForm ? rawForm.split('').slice(-5) : [];
  const streak =
    formChars.length === 0
      ? 'No standings telemetry'
      : formChars[formChars.length - 1] === 'W'
      ? `${formChars.filter((c) => c === 'W').length}W Recent`
      : formChars.includes('L')
      ? 'Mixed Form'
      : 'Unbeaten Run';

  const nowMs = Date.now() - 105 * 60 * 1000;
  const upcomingEngineMatch = engineMatches
    .filter((m) => m.status !== 'finished')
    .filter((m) => {
      const h = m.homeTeam.toLowerCase();
      const a = m.awayTeam.toLowerCase();
      return h.includes(norm) || a.includes(norm);
    })
    .sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime())[0];

  let nextMatch: PinnedTeamStats['nextMatch'] | undefined;
  if (upcomingEngineMatch) {
    const isHome = upcomingEngineMatch.homeTeam.toLowerCase().includes(norm);
    const opponent = isHome ? upcomingEngineMatch.awayTeam : upcomingEngineMatch.homeTeam;
    nextMatch = {
      matchId: upcomingEngineMatch.id,
      opponent,
      opponentLogo: (isHome ? upcomingEngineMatch.awayLogo : upcomingEngineMatch.homeLogo) || getTeamLogo(opponent),
      isHome,
      date: upcomingEngineMatch.kickoffAt,
      prediction: upcomingEngineMatch.probabilities.projectedOutcome,
      confidence: upcomingEngineMatch.probabilities.confidencePct,
      competition: upcomingEngineMatch.league,
    };
  } else {
    const upcomingPredictionMatch = predictionsList
      .filter((p) => {
        const matchTime = new Date(p.match_date).getTime();
        return !isNaN(matchTime) && matchTime >= nowMs;
      })
      .sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime())
      .find((p) => p.home_team.toLowerCase().includes(norm) || p.away_team.toLowerCase().includes(norm));

    if (upcomingPredictionMatch) {
      const isHome = upcomingPredictionMatch.home_team.toLowerCase().includes(norm);
      const opponent = isHome ? upcomingPredictionMatch.away_team : upcomingPredictionMatch.home_team;
      nextMatch = {
        matchId: upcomingPredictionMatch.id,
        opponent,
        opponentLogo: getTeamLogo(opponent),
        isHome,
        date: upcomingPredictionMatch.match_date,
        prediction: upcomingPredictionMatch.predicted_outcome || upcomingPredictionMatch.prediction || 'Statistical Projection',
        confidence: upcomingPredictionMatch.confidence_score ?? upcomingPredictionMatch.confidence ?? 65,
        competition: upcomingPredictionMatch.league,
      };
    }
  }

  return {
    name: activeRow?.team || catalogItem?.name || teamName,
    league: leagueName,
    logo: (engineRow?.logo || staticRow?.logo || catalogItem?.logo || getTeamLogo(teamName)),
    shortName: CANONICAL_TEAM_LOGOS[norm]?.shortName || catalogItem?.shortName || teamName.slice(0, 3).toUpperCase(),
    position,
    points,
    played,
    won,
    drawn,
    lost,
    gf,
    ga,
    gd,
    winRate,
    cleanSheetRate,
    goalsPerGame,
    concededPerGame,
    form: formChars,
    streak,
    hasLiveStanding,
    nextMatch,
  };
}

export function calculateLeagueOverview(
  leagueName: string,
  predictionsList: Prediction[] = getSavedPredictionsList(),
  engineStandingsByLeague?: Record<string, CanonicalStandingRow[]>,
  engineMatches: CanonicalMatch[] = [],
  engineCompetitions: CanonicalCompetition[] = []
): PinnedLeagueOverview {
  const norm = leagueName.toLowerCase().trim();
  const engineComp = engineCompetitions.find(
    (c) =>
      c.name.toLowerCase() === norm ||
      c.name.toLowerCase().includes(norm) ||
      norm.includes(c.name.toLowerCase()) ||
      ((norm === 'kpl' || norm.includes('kenya')) && c.espnCode === 'ken.1')
  );
  const lgConfig =
    LEAGUES.find((l) => l.name.toLowerCase().includes(norm) || norm.includes(l.name.toLowerCase())) ||
    LEAGUES[0];

  const resolvedName = engineComp?.name || lgConfig.name;
  const engineRows =
    engineStandingsByLeague?.[resolvedName] ||
    engineStandingsByLeague?.[leagueName] ||
    [];
  const hasLiveStandings = engineRows.length > 0;

  const fallbackRows = CURRENT_SEASON_STANDINGS[lgConfig.id] || [];
  const topTeams = (hasLiveStandings ? engineRows : fallbackRows).slice(0, 4).map((s) => ({
    position: s.position,
    team: s.team,
    logo: s.logo || getTeamLogo(s.team),
    points: s.points,
    gd: s.gd,
    form: s.form || undefined,
  }));

  const engineLeagueMatches = engineMatches
    .filter((m) => m.status !== 'finished')
    .filter((m) => {
      const ml = m.league.toLowerCase();
      return (
        ml === resolvedName.toLowerCase() ||
        ml.includes(norm) ||
        norm.includes(ml) ||
        ((norm === 'kpl' || norm.includes('kenya')) && m.competitionId === 'ken-fkf-pl')
      );
    })
    .sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime());

  const nowMs = Date.now() - 105 * 60 * 1000;
  const fallbackMatches = predictionsList
    .filter((p) => {
      const matchTime = new Date(p.match_date).getTime();
      const isUpcoming = !isNaN(matchTime) && matchTime >= nowMs;
      const isMatch = p.league.toLowerCase().includes(norm) || norm.includes(p.league.toLowerCase());
      return isUpcoming && isMatch;
    })
    .sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime());

  const nextEngine = engineLeagueMatches[0];
  const nextFallback = fallbackMatches[0];

  return {
    id: engineComp?.espnCode || String(lgConfig.id),
    name: resolvedName,
    flag: lgConfig.flag,
    season: engineComp?.season || lgConfig.season,
    matchdayLabel: lgConfig.matchdayLabel,
    totalMatchdays: lgConfig.totalMatchdays,
    currentMatchday: lgConfig.currentMatchday,
    logoUrl: engineComp?.logoUrl,
    topTeams,
    upcomingMatchesCount: engineLeagueMatches.length || fallbackMatches.length,
    hasLiveStandings,
    nextMatch: nextEngine
      ? {
          matchId: nextEngine.id,
          home: nextEngine.homeTeam,
          homeLogo: nextEngine.homeLogo || getTeamLogo(nextEngine.homeTeam),
          away: nextEngine.awayTeam,
          awayLogo: nextEngine.awayLogo || getTeamLogo(nextEngine.awayTeam),
          date: nextEngine.kickoffAt,
          prediction: nextEngine.probabilities.projectedOutcome,
          confidence: nextEngine.probabilities.confidencePct,
        }
      : nextFallback
      ? {
          matchId: nextFallback.id,
          home: nextFallback.home_team,
          homeLogo: getTeamLogo(nextFallback.home_team),
          away: nextFallback.away_team,
          awayLogo: getTeamLogo(nextFallback.away_team),
          date: nextFallback.match_date,
          prediction: nextFallback.predicted_outcome || nextFallback.prediction || 'Statistical Projection',
          confidence: nextFallback.confidence_score ?? nextFallback.confidence ?? 65,
        }
      : undefined,
  };
}
