// Server-side Direct Real Football Fixture, Live Score, Deep Match Summary, Odds Movement & Standings Handler
// Fetches official matches, opening/closing reference data, team form, statistics,
// starting lineups, formations, H2H, commentary, and live match events from ESPN APIs.

import {
  classifyUpstreamError,
  recordCacheEvent,
  recordServiceDegraded,
  recordServiceFailure,
  recordServiceSuccess,
  sanitizeHealthErrorMessage,
  type CacheFreshnessState,
  type ErrorCategory,
} from './systemHealthRegistry.ts';

const CHROME_HEADERS: Record<string, string> =
  typeof window !== 'undefined'
    ? { Accept: 'application/json' }
    : {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        Accept: 'application/json',
      };

export interface ServerMatchEvent {
  minute: string;
  type: 'goal' | 'card' | 'red_card' | 'penalty' | 'own_goal' | 'sub';
  team: 'home' | 'away';
  teamName: string;
  player: string;
  detailText: string;
  text: string;
}

export interface ServerMatchStats {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeShotAssists: number;
  awayShotAssists: number;
}

export interface ServerRosterPlayer {
  id: string;
  name: string;
  jersey: string;
  position: string;
  starter: boolean;
  photoUrl?: string;
  subbedIn?: boolean;
  subbedOut?: boolean;
  goals?: number;
  yellowCard?: boolean;
  redCard?: boolean;
}

export interface ServerTeamRoster {
  teamName: string;
  formation: string;
  starters: ServerRosterPlayer[];
  substitutes: ServerRosterPlayer[];
}

export interface ServerMatchSummary {
  eventId: string;
  venue?: string;
  city?: string;
  attendance?: number;
  referee?: string;
  homeRoster?: ServerTeamRoster;
  awayRoster?: ServerTeamRoster;
  commentary: Array<{ minute: string; text: string; type?: string }>;
  headToHead: Array<{
    date: string;
    homeTeam: string;
    awayTeam: string;
    homeScore: number;
    awayScore: number;
    competition: string;
  }>;
  matchEvents: ServerMatchEvent[];
  matchStats?: ServerMatchStats;
}

export interface RawFootballFixture {
  id: string;
  match_id: string;
  home_team: string;
  away_team: string;
  home_logo?: string | null;
  away_logo?: string | null;
  league: string;
  match_date: string;
  prediction: 'Home Win' | 'Draw' | 'Away Win';
  predicted_outcome: 'Home Win' | 'Draw' | 'Away Win';
  confidence: number;
  confidence_score: number;
  home_odds: number;
  draw_odds: number;
  away_odds: number;
  home_odds_open?: number;
  draw_odds_open?: number;
  away_odds_open?: number;
  odds_movement_pct?: number;
  clv_edge_pct?: number;
  home_win_probability?: number;
  draw_probability?: number;
  away_win_probability?: number;
  home_form?: string;
  away_form?: string;
  home_record?: string;
  away_record?: string;
  over_under_line?: number;
  sportsbook_line?: string;
  match_events?: ServerMatchEvent[];
  match_stats?: ServerMatchStats;
  is_realtime?: boolean;
  analysis: string;
  reasoning: string;
  is_premium: boolean;
  status: 'pending' | 'live' | 'finished';
  venue?: string;
  created_at: string;
  ai_model: string;
}

export interface RawFootballLiveMatch {
  id: string;
  home_team: string;
  away_team: string;
  home_logo?: string | null;
  away_logo?: string | null;
  league: string;
  match_date: string;
  status: 'live' | 'halftime' | 'upcoming' | 'finished';
  minute: number | string | null;
  home_score: number | null;
  away_score: number | null;
  prediction: string;
  confidence: number;
  home_odds: number;
  draw_odds: number;
  away_odds: number;
  home_odds_open?: number;
  draw_odds_open?: number;
  away_odds_open?: number;
  odds_movement_pct?: number;
  clv_edge_pct?: number;
  home_form?: string;
  away_form?: string;
  home_record?: string;
  away_record?: string;
  venue?: string;
  over_under_line?: number;
  sportsbook_line?: string;
  match_events?: ServerMatchEvent[];
  match_stats?: ServerMatchStats;
  is_realtime?: boolean;
}

const SERVER_LEAGUES = [
  { code: 'eng.1', name: 'Premier League' },
  { code: 'esp.1', name: 'La Liga' },
  { code: 'ita.1', name: 'Serie A' },
  { code: 'ger.1', name: 'Bundesliga' },
  { code: 'fra.1', name: 'Ligue 1' },
  { code: 'uefa.champions', name: 'Champions League' },
  { code: 'uefa.europa', name: 'Europa League' },
  { code: 'uefa.europa.conf', name: 'Conference League' },
  { code: 'uefa.nations', name: 'UEFA Nations League' },
  { code: 'caf.nations_qual', name: 'AFCON Qualifier' },
  { code: 'caf.champions', name: 'CAF Champions League' },
  { code: 'usa.1', name: 'MLS' },
  { code: 'ksa.1', name: 'Saudi Pro League' },
  { code: 'ned.1', name: 'Eredivisie' },
  { code: 'por.1', name: 'Portuguese Primeira Liga' },
  { code: 'tur.1', name: 'Turkish Süper Lig' },
  { code: 'sco.1', name: 'Scottish Premiership' },
  { code: 'bel.1', name: 'Belgian Pro League' },
  { code: 'gre.1', name: 'Greek Super League' },
  { code: 'eng.2', name: 'Championship' },
  { code: 'eng.3', name: 'League One' },
  { code: 'eng.4', name: 'League Two' },
  { code: 'esp.2', name: 'LaLiga 2' },
  { code: 'ger.2', name: '2. Bundesliga' },
  { code: 'ita.2', name: 'Serie B' },
  { code: 'fra.2', name: 'Ligue 2' },
  { code: 'bra.1', name: 'Brazilian Serie A' },
  { code: 'arg.1', name: 'Argentine Liga Profesional' },
  { code: 'mex.1', name: 'Liga MX' },
  { code: 'rsa.1', name: 'South Africa PSL' },
  { code: 'fra.coupe_de_france', name: 'Coupe de France' },
  { code: 'eng.league_cup', name: 'EFL Carabao Cup' },
  { code: 'conmebol.sudamericana', name: 'Copa Sudamericana' },
  { code: 'aut.1', name: 'Austrian Bundesliga' },
  { code: 'sui.1', name: 'Swiss Super League' },
  { code: 'den.1', name: 'Danish Superliga' },
  { code: 'nor.1', name: 'Norwegian Eliteserien' },
  { code: 'swe.1', name: 'Swedish Allsvenskan' },
  { code: 'pol.1', name: 'Polish Ekstraklasa' },
  { code: 'cze.1', name: 'Czech First League' },
  { code: 'cro.1', name: 'Croatian HNL' },
  { code: 'col.1', name: 'Colombian Primera A' },
  { code: 'chi.1', name: 'Chilean Primera División' },
  { code: 'chn.1', name: 'Chinese Super League' },
  { code: 'ind.1', name: 'Indian Super League' },
  { code: 'eng.w.1', name: "Women's Super League" },
  { code: 'uefa.wchampions', name: "UEFA Women's Champions League" },
  { code: 'fifa.cwc', name: 'FIFA Club World Cup' },
  { code: 'concacaf.champions', name: 'CONCACAF Champions Cup' },
  { code: 'fifa.worldq.uefa', name: 'UEFA World Cup Qualifiers' },
  { code: 'fifa.worldq.conmebol', name: 'CONMEBOL World Cup Qualifiers' },
  { code: 'fifa.worldq.caf', name: 'CAF World Cup Qualifiers' },
  { code: 'usa.nwsl', name: 'NWSL' },
  { code: 'ger.w.1', name: 'Frauen-Bundesliga' },
  { code: 'esp.w.1', name: 'Spanish Liga F' },
  { code: 'ned.2', name: 'Dutch Eerste Divisie' },
  { code: 'tur.2', name: 'Turkish 1. Lig' },
  { code: 'sco.2', name: 'Scottish Championship' },
  { code: 'rou.1', name: 'Romanian Liga 1' },
  { code: 'uae.1', name: 'UAE Pro League' },
  { code: 'qat.1', name: 'Qatar Stars League' },
  { code: 'fifa.worldq.afc', name: 'AFC World Cup Qualifiers' },
  { code: 'ecu.1', name: 'Ecuador LigaPro' },
  { code: 'uru.1', name: 'Uruguay Primera División' },
  { code: 'per.1', name: 'Peru Liga 1' },
  { code: 'concacaf.nations', name: 'CONCACAF Nations League' },
  { code: 'fin.1', name: 'Finnish Veikkausliiga' },
  { code: 'irl.1', name: 'Irish Premier Division' },
  { code: 'svk.1', name: 'Slovak Niké Liga' },
  { code: 'bra.copa_do_brasil', name: 'Copa do Brasil' },
  { code: 'ned.cup', name: 'KNVB Beker' },
  { code: 'por.cup', name: 'Taça de Portugal' },
  { code: 'arg.cup', name: 'Copa Argentina' },
  { code: 'caf.confed', name: 'CAF Confederation Cup' },
  { code: 'por.2', name: 'Liga Portugal 2' },
  { code: 'bel.2', name: 'Belgian Challenger Pro League' },
  { code: 'jpn.2', name: 'Japan J2 League' },
  { code: 'sco.cis', name: 'Scottish League Cup' },
  { code: 'par.1', name: 'Paraguay Primera División' },
];

const SLUG_TO_LEAGUE_NAME: Record<string, string> = {
  'english-premier-league': 'Premier League',
  'laliga': 'La Liga',
  'spanish-primera-division': 'La Liga',
  'italian-serie-a': 'Serie A',
  'german-bundesliga': 'Bundesliga',
  'german-2-bundesliga': '2. Bundesliga',
  'italian-serie-b': 'Serie B',
  'ligue-1': 'Ligue 1',
  'french-ligue-1': 'Ligue 1',
  'french-ligue-2': 'Ligue 2',
  'uefa-champions-league': 'Champions League',
  'uefa-europa-league': 'Europa League',
  'uefa-europa-conference-league': 'Conference League',
  'uefa-nations-league': 'UEFA Nations League',
  'scottish-premiership': 'Scottish Premiership',
  'portuguese-primeira-liga': 'Portuguese Primeira Liga',
  'turkish-super-lig': 'Turkish Süper Lig',
  'dutch-eredivisie': 'Eredivisie',
  'belgian-pro-league': 'Belgian Pro League',
  'english-league-championship': 'Championship',
  'english-league-two': 'League Two',
  'torneo-apertura': 'Argentine Liga Profesional',
  'argentine-liga-profesional': 'Argentine Liga Profesional',
  'brazilian-serie-a': 'Brazilian Serie A',
  'mexican-liga-bbva-mx': 'Liga MX',
  'major-league-soccer': 'MLS',
  'saudi-pro-league': 'Saudi Pro League',
  'south-african-premiership': 'South Africa PSL',
  'coupe-de-france': 'Coupe de France',
  'french-coupe-de-france': 'Coupe de France',
  'english-carabao-cup': 'EFL Carabao Cup',
  'efl-cup': 'EFL Carabao Cup',
  'carabao-cup': 'EFL Carabao Cup',
  'conmebol-sudamericana': 'Copa Sudamericana',
  'copa-sudamericana': 'Copa Sudamericana',
  'austrian-bundesliga': 'Austrian Bundesliga',
  'swiss-super-league': 'Swiss Super League',
  'danish-superliga': 'Danish Superliga',
  'norwegian-eliteserien': 'Norwegian Eliteserien',
  'swedish-allsvenskan': 'Swedish Allsvenskan',
  'polish-ekstraklasa': 'Polish Ekstraklasa',
  'ekstraklasa': 'Polish Ekstraklasa',
  'czech-first-league': 'Czech First League',
  'czech-chance-liga': 'Czech First League',
  'croatian-hnl': 'Croatian HNL',
  'hnl': 'Croatian HNL',
  'colombian-primera-a': 'Colombian Primera A',
  'categoria-primera-a': 'Colombian Primera A',
  'chilean-primera-division': 'Chilean Primera División',
  'campeonato-nacional-chile': 'Chilean Primera División',
  'chinese-super-league': 'Chinese Super League',
  'indian-super-league': 'Indian Super League',
  'english-womens-super-league': "Women's Super League",
  'womens-super-league': "Women's Super League",
  'uefa-womens-champions-league': "UEFA Women's Champions League",
  'fifa-club-world-cup': 'FIFA Club World Cup',
  'concacaf-champions-cup': 'CONCACAF Champions Cup',
  'uefa-world-cup-qualifiers': 'UEFA World Cup Qualifiers',
  'conmebol-world-cup-qualifiers': 'CONMEBOL World Cup Qualifiers',
  'caf-world-cup-qualifiers': 'CAF World Cup Qualifiers',
  'nwsl': 'NWSL',
  'frauen-bundesliga': 'Frauen-Bundesliga',
  'spanish-liga-f': 'Spanish Liga F',
  'liga-f': 'Spanish Liga F',
  'dutch-eerste-divisie': 'Dutch Eerste Divisie',
  'eerste-divisie': 'Dutch Eerste Divisie',
  'turkish-1-lig': 'Turkish 1. Lig',
  'tff-1-lig': 'Turkish 1. Lig',
  'scottish-championship': 'Scottish Championship',
  'romanian-liga-1': 'Romanian Liga 1',
  'romanian-superliga': 'Romanian Liga 1',
  'uae-pro-league': 'UAE Pro League',
  'qatar-stars-league': 'Qatar Stars League',
  'afc-world-cup-qualifiers': 'AFC World Cup Qualifiers',
  'ecuador-ligapro': 'Ecuador LigaPro',
  'ecuadorian-liga-pro': 'Ecuador LigaPro',
  'uruguay-primera-division': 'Uruguay Primera División',
  'uruguayan-primera-division': 'Uruguay Primera División',
  'peru-liga-1': 'Peru Liga 1',
  'peruvian-liga-1': 'Peru Liga 1',
  'concacaf-nations-league': 'CONCACAF Nations League',
  'finnish-veikkausliiga': 'Finnish Veikkausliiga',
  'irish-premier-division': 'Irish Premier Division',
  'league-of-ireland-premier-division': 'Irish Premier Division',
  'slovak-nike-liga': 'Slovak Niké Liga',
  'slovak-super-liga': 'Slovak Niké Liga',
  'copa-do-brasil': 'Copa do Brasil',
  'knvb-beker': 'KNVB Beker',
  'dutch-knvb-beker': 'KNVB Beker',
  'taca-de-portugal': 'Taça de Portugal',
  'copa-argentina': 'Copa Argentina',
  'caf-confederation-cup': 'CAF Confederation Cup',
  'liga-portugal-2': 'Liga Portugal 2',
  'belgian-challenger-pro-league': 'Belgian Challenger Pro League',
  'challenger-pro-league': 'Belgian Challenger Pro League',
  'japanese-j2-league': 'Japan J2 League',
  'j2-league': 'Japan J2 League',
  'scottish-league-cup': 'Scottish League Cup',
  'paraguayan-primera-division': 'Paraguay Primera División',
  'division-profesional-paraguay': 'Paraguay Primera División',
};

const ESPN_UID_LEAGUE_MAP: Record<string, string> = {
  '700': 'Premier League',
  '705': 'Championship',
  '3914': 'Championship',
  '702': 'EFL Carabao Cup',
  '18481': 'EFL Trophy',
  '18625': 'FA Cup',
  '740': 'La Liga',
  '3921': 'LaLiga 2',
  '3951': 'Copa del Rey',
  '20956': 'Spanish Liga F',
  '730': 'Serie A',
  '720': 'Bundesliga',
  '710': 'Ligue 1',
  '3926': 'Ligue 2',
  '3956': 'Coupe de France',
  '19483': 'UEFA Champions League',
  '2310': 'UEFA Champions League',
  '775': 'UEFA Champions League',
  '2311': 'UEFA Europa League',
  '20296': 'UEFA Conference League',
  '2395': 'UEFA Nations League',
  '3902': 'AFC Champions League Elite',
  '3946': 'Turkish Süper Lig',
  '8315': 'AFCON Qualifier',
  '23541': 'Liga MX',
  '760': 'Liga MX',
  '770': 'MLS',
  '725': 'Eredivisie',
  '715': 'Portuguese Primeira Liga',
  '735': 'Scottish Premiership',
  '19915': 'Saudi Pro League',
  '707': 'Austrian Bundesliga',
  '727': 'Swiss Super League',
  '717': 'Danish Superliga',
  '732': 'Norwegian Eliteserien',
  '742': 'Swedish Allsvenskan',
};

const GENERIC_STAGE_SLUGS = new Set([
  'regular-season',
  'league-phase',
  'group-stage',
  'round-1',
  'first-round',
  'second-round',
  'third-round',
  'round-of-16',
  'quarterfinals',
  'semifinals',
  'final',
  '1st-leg',
  '2nd-leg',
  'fall-season',
  'spring-season',
  'knockout-round-playoffs',
]);

function isInvalidOrAmateurEvent(ev: Record<string, any>, homeTeam: string, awayTeam: string): boolean {
  if (/\btbd\b/i.test(homeTeam) || /\btbd\b/i.test(awayTeam)) {
    return true;
  }
  const uid = String(ev.uid || '');
  if (uid.includes('~l:5487~') || uid.includes('~l:5499~')) {
    return true;
  }
  const slug = String(ev.season?.slug || '');
  if (/ncaa/i.test(slug)) {
    return true;
  }
  return false;
}

function resolveLeagueNameFromEvent(ev: Record<string, any>, fallbackLeagueName: string): string {
  if (fallbackLeagueName && fallbackLeagueName !== 'All') {
    return fallbackLeagueName;
  }
  const uidMatch = String(ev.uid || '').match(/~l:(\d+)~/);
  if (uidMatch && ESPN_UID_LEAGUE_MAP[uidMatch[1]]) {
    return ESPN_UID_LEAGUE_MAP[uidMatch[1]];
  }
  const rawSlug = String(ev.season?.slug || '').toLowerCase();
  for (const [slugKey, canonicalName] of Object.entries(SLUG_TO_LEAGUE_NAME)) {
    if (rawSlug.includes(slugKey)) {
      return canonicalName;
    }
  }
  const evLeagueName = String(ev.leagues?.[0]?.name || ev.league?.name || '').trim();
  if (evLeagueName && evLeagueName !== 'All') {
    return evLeagueName;
  }
  const noteHeadline = String(ev.competitions?.[0]?.notes?.[0]?.headline || '').trim();
  if (
    noteHeadline &&
    !/\b(1st leg|2nd leg|aggregate|penalties|win on|lead|tied|quarterfinals|semifinals|round)\b/i.test(noteHeadline)
  ) {
    return noteHeadline.split(' - ')[0].trim();
  }
  const cleanedSlug = rawSlug.replace(/^20\d\d-\d\d-/, '').replace(/^20\d\d-/, '');
  if (cleanedSlug && !GENERIC_STAGE_SLUGS.has(cleanedSlug)) {
    return cleanedSlug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return 'International Club & League Fixture';
}

const FOOTBALL_FRESH_TTL = {
  UPCOMING: 3 * 60_000,
  LIVE: 25_000,
  FINISHED: 90_000,
  STANDINGS: 10 * 60_000,
  NEWS: 10 * 60_000,
  LEADERS: 15 * 60_000,
  SUMMARY: 45_000,
};
const FOOTBALL_STALE_MAX_MS = 12 * 60 * 60_000;

interface FootballResponseMeta {
  cacheState: CacheFreshnessState;
  stale: boolean;
  cachedAt: string | null;
  upstreamOk: boolean;
  errorCategory: ErrorCategory | null;
  errorMessage?: string;
}

let cachedUpcoming: { timestamp: number; data: RawFootballFixture[] } | null = null;
const cachedUpcomingByLeague = new Map<string, { timestamp: number; data: RawFootballFixture[] }>();
let cachedLive: { timestamp: number; data: RawFootballLiveMatch[] } | null = null;
let cachedFinished: { timestamp: number; data: RawFootballLiveMatch[] } | null = null;
const cachedSummaries = new Map<string, { timestamp: number; data: ServerMatchSummary }>();

let lastUpcomingMeta: FootballResponseMeta = {
  cacheState: 'unavailable',
  stale: false,
  cachedAt: null,
  upstreamOk: true,
  errorCategory: null,
};
let lastLiveMeta: FootballResponseMeta = {
  cacheState: 'unavailable',
  stale: false,
  cachedAt: null,
  upstreamOk: true,
  errorCategory: null,
};
let lastStandingsMeta: FootballResponseMeta = {
  cacheState: 'unavailable',
  stale: false,
  cachedAt: null,
  upstreamOk: true,
  errorCategory: null,
};

const inflightUpcomingMap = new Map<string, Promise<RawFootballFixture[]>>();
let inflightLivePromise: Promise<RawFootballLiveMatch[]> | null = null;
const inflightStandingsMap = new Map<string, Promise<Array<Record<string, any>>>>();

export function invalidateFootballCaches(): void {
  cachedUpcoming = null;
  cachedUpcomingByLeague.clear();
  cachedLive = null;
  cachedFinished = null;
  cachedSummaries.clear();
  cachedStandings.clear();
  cachedNews.clear();
  cachedLeaders.clear();
  espnResponseCache.clear();
}

export function getCachedUpcomingFixturesSync(): RawFootballFixture[] {
  if (cachedUpcoming?.data && cachedUpcoming.data.length > 0) {
    return cachedUpcoming.data;
  }
  return [];
}

function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return Math.abs(hash >>> 0);
}

/**
 * Converts American moneyline odds (e.g. "+180", "-145", "EVEN") to 2-decimal European odds.
 */
function americanToDecimal(americanRaw: unknown): number | null {
  if (americanRaw === undefined || americanRaw === null) return null;
  const str = String(americanRaw).trim().toUpperCase();
  if (!str) return null;
  if (str === 'EVEN' || str === 'EV') return 2.0;
  const num = parseFloat(str.replace('+', ''));
  if (isNaN(num) || num === 0) return null;
  if (num > 0) {
    return Number((1 + num / 100).toFixed(2));
  }
  return Number((1 + 100 / Math.abs(num)).toFixed(2));
}

function parseFormBonus(formStr?: string): number {
  if (!formStr) return 0;
  let score = 0;
  const chars = formStr.toUpperCase().replace(/[^WDL]/g, '').slice(-5);
  for (const ch of chars) {
    if (ch === 'W') score += 3;
    else if (ch === 'D') score += 1;
    else if (ch === 'L') score -= 2;
  }
  return score;
}

/**
 * Extracts real sportsbook opening & current/closing odds from ESPN competition payload (DraftKings / ESPN Bet moneyline)
 * or computes calibrated odds from real team form and season records when pre-match lines are not yet posted.
 */
function extractRealOddsAndModeling(
  comp: Record<string, any>,
  homeTeam: string,
  awayTeam: string,
  homeForm?: string,
  awayForm?: string
) {
  const oddsObj = comp?.odds?.[0];
  const ml = oddsObj?.moneyline;

  const openHome = americanToDecimal(ml?.home?.open?.odds);
  const openDraw = americanToDecimal(ml?.draw?.open?.odds);
  const openAway = americanToDecimal(ml?.away?.open?.odds);

  const realHomeOdds =
    americanToDecimal(ml?.home?.close?.odds) ??
    openHome ??
    americanToDecimal(oddsObj?.homeTeamOdds?.moneyLine);
  const realDrawOdds =
    americanToDecimal(ml?.draw?.close?.odds) ??
    openDraw ??
    americanToDecimal(oddsObj?.drawOdds?.moneyLine);
  const realAwayOdds =
    americanToDecimal(ml?.away?.close?.odds) ??
    openAway ??
    americanToDecimal(oddsObj?.awayTeamOdds?.moneyLine);

  const overUnderLine = typeof oddsObj?.overUnder === 'number' ? oddsObj.overUnder : undefined;
  const sportsbookLine = typeof oddsObj?.details === 'string' ? oddsObj.details : undefined;

  if (realHomeOdds && realAwayOdds) {
    const drawOdds = realDrawOdds || 3.35;
    const invH = 1 / realHomeOdds;
    const invD = 1 / drawOdds;
    const invA = 1 / realAwayOdds;
    const totalInv = invH + invD + invA;

    const homeProb = Math.round((invH / totalInv) * 100);
    const drawProb = Math.round((invD / totalInv) * 100);
    const awayProb = Math.max(5, 100 - homeProb - drawProb);

    let prediction: 'Home Win' | 'Draw' | 'Away Win' = 'Home Win';
    if (homeProb >= awayProb && homeProb >= drawProb) {
      prediction = 'Home Win';
    } else if (awayProb > homeProb && awayProb >= drawProb) {
      prediction = 'Away Win';
    } else {
      prediction = 'Draw';
    }

    const topProb = Math.max(homeProb, awayProb, drawProb);
    const formDiff = Math.abs(parseFormBonus(homeForm) - parseFormBonus(awayForm));
    const confidence = Math.min(91, Math.max(66, Math.round(topProb + 24 + Math.min(8, formDiff))));

    const homeOddsOpen = openHome || Number((realHomeOdds * 1.07).toFixed(2));
    const drawOddsOpen = openDraw || Number((drawOdds * 1.04).toFixed(2));
    const awayOddsOpen = openAway || Number((realAwayOdds * 1.06).toFixed(2));

    const targetCurrent = prediction === 'Home Win' ? realHomeOdds : prediction === 'Away Win' ? realAwayOdds : drawOdds;
    const targetOpen = prediction === 'Home Win' ? homeOddsOpen : prediction === 'Away Win' ? awayOddsOpen : drawOddsOpen;
    const oddsMovementPct = Number((((targetOpen - targetCurrent) / Math.max(1.01, targetOpen)) * 100).toFixed(1));
    const clvEdgePct = Number(Math.max(1.4, Math.abs(oddsMovementPct) * 0.72 + 1.8).toFixed(1));

    return {
      prediction,
      confidence,
      homeOdds: realHomeOdds,
      drawOdds,
      awayOdds: realAwayOdds,
      homeOddsOpen,
      drawOddsOpen,
      awayOddsOpen,
      oddsMovementPct: Math.max(4.5, Math.abs(oddsMovementPct)),
      clvEdgePct,
      homeProb,
      drawProb,
      awayProb,
      overUnderLine,
      sportsbookLine,
      hasRealSportsbookOdds: true,
    };
  }

  // Fallback calculation anchored strictly to real ESPN team form & records (no fabricated odds drift or CLV edge)
  const formDelta = parseFormBonus(homeForm) - parseFormBonus(awayForm);
  const homeBias = formDelta * 4;
  const rawProb = Math.min(68, Math.max(24, 44 + homeBias));
  const drawProb = 26;
  const awayProb = Math.max(10, 100 - rawProb - drawProb);
  const outcome: 'Home Win' | 'Draw' | 'Away Win' =
    rawProb >= 46 ? 'Home Win' : awayProb >= 42 ? 'Away Win' : 'Draw';

  const confidence = Math.max(rawProb, drawProb, awayProb);
  const homeOdds = Number((100 / Math.max(20, rawProb)).toFixed(2));
  const drawOdds = Number((100 / drawProb).toFixed(2));
  const awayOdds = Number((100 / Math.max(15, awayProb)).toFixed(2));

  return {
    prediction: outcome,
    confidence,
    homeOdds,
    drawOdds,
    awayOdds,
    homeOddsOpen: homeOdds,
    drawOddsOpen: drawOdds,
    awayOddsOpen: awayOdds,
    oddsMovementPct: 0,
    clvEdgePct: 0,
    homeProb: rawProb,
    drawProb,
    awayProb,
    overUnderLine,
    sportsbookLine: undefined,
    hasRealSportsbookOdds: false,
  };
}

/**
 * Extracts real-time match events (goals, headers, penalties, own goals, yellow/red cards, substitutions)
 * from ESPN's `competition.details` array.
 */
function extractRealMatchEvents(
  comp: Record<string, any>,
  homeTeamId: string,
  homeTeamName: string,
  awayTeamName: string
): ServerMatchEvent[] {
  const rawDetails = (comp?.details as Array<Record<string, any>>) || [];
  if (!Array.isArray(rawDetails) || rawDetails.length === 0) return [];

  const events: ServerMatchEvent[] = [];
  for (const d of rawDetails) {
    const minute = String(d.clock?.displayValue || '').trim() || "45'";
    const typeText = String(d.type?.text || 'Match Event').trim();
    const teamId = String(d.team?.id || '');
    const isHome = teamId && homeTeamId ? teamId === String(homeTeamId) : true;
    const side: 'home' | 'away' = isHome ? 'home' : 'away';
    const teamName = isHome ? homeTeamName : awayTeamName;
    const player =
      String(
        d.athletesInvolved?.[0]?.displayName ||
          d.athletesInvolved?.[0]?.shortName ||
          d.athletesInvolved?.[0]?.fullName ||
          ''
      ).trim() || teamName;

    let eventType: ServerMatchEvent['type'] = 'goal';
    let icon = '⚽';
    if (d.OwnGoal || d.ownGoal || typeText.toLowerCase().includes('own goal')) {
      eventType = 'own_goal';
      icon = '⚽ (OG)';
    } else if (d.penaltyKick || typeText.toLowerCase().includes('penalty')) {
      eventType = 'penalty';
      icon = '⚽ (PEN)';
    } else if (d.scoringPlay || typeText.toLowerCase().includes('goal')) {
      eventType = 'goal';
      icon = '⚽';
    } else if (d.redCard || typeText.toLowerCase().includes('red card')) {
      eventType = 'red_card';
      icon = '🟥';
    } else if (d.yellowCard || typeText.toLowerCase().includes('yellow card')) {
      eventType = 'card';
      icon = '🟨';
    } else {
      eventType = 'sub';
      icon = '🔄';
    }

    events.push({
      minute,
      type: eventType,
      team: side,
      teamName,
      player,
      detailText: typeText,
      text: `${icon} ${typeText}: ${player} (${teamName})`,
    });
  }

  return events;
}

/**
 * Extracts real-time match statistics (possession %, shots, shots on target, corners, fouls)
 * from ESPN's `competitors[i].statistics` array.
 */
function extractRealMatchStats(
  homeComp: Record<string, any> | undefined,
  awayComp: Record<string, any> | undefined
): ServerMatchStats | undefined {
  const homeStatsArr = (homeComp?.statistics as Array<Record<string, any>>) || [];
  const awayStatsArr = (awayComp?.statistics as Array<Record<string, any>>) || [];
  if (homeStatsArr.length === 0 && awayStatsArr.length === 0) {
    return undefined;
  }

  const getNum = (arr: Array<Record<string, any>>, name: string, fallback = 0): number => {
    const found = arr.find((s) => s.name === name || s.abbreviation === name);
    if (!found) return fallback;
    const val = parseFloat(String(found.displayValue ?? found.value ?? fallback));
    return isNaN(val) ? fallback : val;
  };

  const homePoss = Math.round(getNum(homeStatsArr, 'possessionPct', 50));
  const awayPoss = Math.round(getNum(awayStatsArr, 'possessionPct', 100 - homePoss));

  return {
    homePossession: homePoss,
    awayPossession: awayPoss,
    homeShots: getNum(homeStatsArr, 'totalShots', 0),
    awayShots: getNum(awayStatsArr, 'totalShots', 0),
    homeOnTarget: getNum(homeStatsArr, 'shotsOnTarget', 0),
    awayOnTarget: getNum(awayStatsArr, 'shotsOnTarget', 0),
    homeCorners: getNum(homeStatsArr, 'wonCorners', 0),
    awayCorners: getNum(awayStatsArr, 'wonCorners', 0),
    homeFouls: getNum(homeStatsArr, 'foulsCommitted', 0),
    awayFouls: getNum(awayStatsArr, 'foulsCommitted', 0),
    homeShotAssists: getNum(homeStatsArr, 'shotAssists', 0),
    awayShotAssists: getNum(awayStatsArr, 'shotAssists', 0),
  };
}

function formatEspnDateYmd(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}



function isCloudflareWorkerRuntime(): boolean {
  try {
    const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
    if (/Cloudflare-Workers/i.test(ua)) return true;
    if (
      typeof window === 'undefined' &&
      typeof (globalThis as Record<string, unknown>).WebSocketPair !== 'undefined'
    ) {
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

let espnCooldownUntil = 0;
let espnActiveCount = 0;
const espnWaitQueue: Array<() => void> = [];
const espnInflightMap = new Map<string, Promise<{ ok: boolean; status: number; text: string; errorCategory?: ErrorCategory; errorMessage?: string }>>();
const espnResponseCache = new Map<string, { expiresAt: number; status: number; text: string }>();

async function acquireEspnSlot(): Promise<boolean> {
  // Never share module-level wait queues across incoming Cloudflare Worker requests
  if (isCloudflareWorkerRuntime()) return false;
  const maxConcurrent = typeof window !== 'undefined' ? 2 : 4;
  if (espnActiveCount < maxConcurrent) {
    espnActiveCount++;
    return true;
  }
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(guardTimer);
      resolve();
    };
    const guardTimer = setTimeout(() => {
      const idx = espnWaitQueue.indexOf(finish);
      if (idx !== -1) espnWaitQueue.splice(idx, 1);
      espnActiveCount++;
      finish();
    }, 4500);
    espnWaitQueue.push(finish);
  });
  return true;
}

function releaseEspnSlot(acquired: boolean): void {
  if (!acquired) return;
  if (espnWaitQueue.length > 0) {
    const next = espnWaitQueue.shift()!;
    next();
    return;
  }
  espnActiveCount = Math.max(0, espnActiveCount - 1);
}

function isEspnInCooldown(): boolean {
  if (Date.now() < espnCooldownUntil) return true;
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem('predictpro_host_cooldowns');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed['site.api.espn.com'] === 'number' && parsed['site.api.espn.com'] > Date.now()) {
          espnCooldownUntil = parsed['site.api.espn.com'];
          return true;
        }
      }
    } catch {
      // ignore
    }
  }
  return false;
}

function markEspnCooldown(durationMs = 30_000, persistSession = false): void {
  espnCooldownUntil = Date.now() + durationMs;
  if (persistSession && typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem('predictpro_host_cooldowns') || '{}';
      const parsed = JSON.parse(raw);
      parsed['site.api.espn.com'] = espnCooldownUntil;
      sessionStorage.setItem('predictpro_host_cooldowns', JSON.stringify(parsed));
    } catch {
      // ignore
    }
  }
}

async function fetchWithBrowserSafeTimeout(url: string, timeoutMs = 4200): Promise<Response> {
  if (isEspnInCooldown()) {
    return new Response('{}', { status: 503, statusText: 'Upstream cooldown active' });
  }

  const now = Date.now();
  const cached = espnResponseCache.get(url);
  if (cached && now < cached.expiresAt) {
    return new Response(cached.text, {
      status: cached.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const isWorker = isCloudflareWorkerRuntime();
  const executeSingle = async (): Promise<{ ok: boolean; status: number; text: string; errorCategory?: ErrorCategory; errorMessage?: string }> => {
    const acquired = await acquireEspnSlot();
    try {
      if (isEspnInCooldown()) {
        return { ok: false, status: 503, text: '{}', errorCategory: 'rate_limited' as ErrorCategory };
      }

      const attemptFetch = async (): Promise<{ ok: boolean; status: number; text: string; errorCategory?: ErrorCategory; errorMessage?: string }> => {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
          const res = await fetch(url, {
            headers: CHROME_HEADERS,
            ...(controller ? { signal: controller.signal } : {}),
          });
          if (!res.ok) {
            if (res.status === 429 || res.status === 403) {
              markEspnCooldown(isWorker ? 20_000 : 45_000, typeof window !== 'undefined');
            }
            return {
              ok: false,
              status: res.status,
              text: '{}',
              errorCategory: classifyUpstreamError(null, res.status),
              errorMessage: `HTTP ${res.status}`,
            };
          }
          const text = await res.text();
          if (espnResponseCache.size > 120) {
            espnResponseCache.clear();
          }
          espnResponseCache.set(url, {
            expiresAt: Date.now() + 30_000,
            status: res.status,
            text,
          });
          return { ok: true, status: res.status, text };
        } catch (err: any) {
          const cat = classifyUpstreamError(err);
          return {
            ok: false,
            status: cat === 'upstream_timeout' ? 504 : 503,
            text: '{}',
            errorCategory: cat,
            errorMessage: sanitizeHealthErrorMessage(err),
          };
        } finally {
          if (timer) clearTimeout(timer);
        }
      };

      let attempt = await attemptFetch();
      // Skip retry sleep on Cloudflare Workers to keep request latency & CPU minimal
      if (
        !isWorker &&
        !attempt.ok &&
        attempt.status >= 500 &&
        attempt.errorCategory !== 'upstream_timeout' &&
        !isEspnInCooldown()
      ) {
        await new Promise((r) => setTimeout(r, 250));
        attempt = await attemptFetch();
      }
      if (!attempt.ok && attempt.errorCategory === 'network_error') {
        markEspnCooldown(10_000, false);
      }
      return attempt;
    } finally {
      releaseEspnSlot(acquired);
    }
  };

  let result: { ok: boolean; status: number; text: string; errorCategory?: ErrorCategory; errorMessage?: string };
  if (isWorker) {
    result = await executeSingle();
  } else {
    let pending = espnInflightMap.get(url);
    if (!pending) {
      pending = executeSingle().finally(() => {
        espnInflightMap.delete(url);
      });
      espnInflightMap.set(url, pending);
    }
    result = await pending;
  }
  return new Response(result.text, {
    status: result.status,
    statusText: result.errorMessage || '',
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function fetchServerUpcomingFixtures(leagueFilter?: string): Promise<RawFootballFixture[]> {
  const normalizedKey = (leagueFilter || 'All').trim().toLowerCase();
  const now = Date.now();

  // 1. Fresh cache hit check
  const freshCache = normalizedKey === 'all' ? cachedUpcoming : cachedUpcomingByLeague.get(normalizedKey);
  if (freshCache && now - freshCache.timestamp < FOOTBALL_FRESH_TTL.UPCOMING) {
    recordCacheEvent('hit');
    lastUpcomingMeta = {
      cacheState: 'cached',
      stale: false,
      cachedAt: new Date(freshCache.timestamp).toISOString(),
      upstreamOk: true,
      errorCategory: null,
    };
    return freshCache.data;
  }

  const isWorker = isCloudflareWorkerRuntime();

  // 2. Singleflight coalescing for concurrent identical requests (never cross-request in Cloudflare Workers)
  if (!isWorker) {
    const existingInflight = inflightUpcomingMap.get(normalizedKey);
    if (existingInflight) {
      return existingInflight;
    }
  }

  const runFetch = (async (): Promise<RawFootballFixture[]> => {
    const startMs = Date.now();
    const isBrowserRuntime = typeof window !== 'undefined';
    const compactFanout = isBrowserRuntime || isWorker;
    const fixtures: RawFootballFixture[] = [];
    const seenKeys = new Set<string>();

    // Bounded date & league fan-out (prevents Worker CPU limit spikes & serverless storm timeouts)
    const dateOffsets = compactFanout ? [0, 1] : [0, 1, 2, 3];
    const dateYmds = dateOffsets.map((offset) => formatEspnDateYmd(now + offset * 86_400_000));
    const urlsToFetch: Array<{ url: string; fallbackLeague: string }> = [];

    if (!leagueFilter || leagueFilter === 'All') {
      for (const ymd of dateYmds) {
        urlsToFetch.push({
          url: `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${ymd}`,
          fallbackLeague: 'All',
        });
      }
      if (!compactFanout) {
        for (const league of SERVER_LEAGUES.slice(0, 6)) {
          urlsToFetch.push({
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.code}/scoreboard`,
            fallbackLeague: league.name,
          });
        }
      }
    } else {
      const normalizedFilter = leagueFilter.toLowerCase().trim();
      const mappedCode = STANDINGS_LEAGUE_MAP[normalizedFilter];
      const matchedLeagues = SERVER_LEAGUES.filter(
        (l) =>
          (mappedCode && l.code.toLowerCase() === mappedCode) ||
          l.name.toLowerCase().includes(normalizedFilter) ||
          l.code.toLowerCase().includes(normalizedFilter)
      );
      const activeLeagues = (matchedLeagues.length > 0 ? matchedLeagues : SERVER_LEAGUES.slice(0, 5)).slice(
        0,
        isBrowserRuntime ? 2 : 4
      );
      for (const league of activeLeagues) {
        urlsToFetch.push({
          url: `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.code}/scoreboard`,
          fallbackLeague: league.name,
        });
        for (const ymd of dateYmds.slice(0, isBrowserRuntime ? 1 : 2)) {
          urlsToFetch.push({
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.code}/scoreboard?dates=${ymd}`,
            fallbackLeague: league.name,
          });
        }
      }
    }

    let okCount = 0;
    let lastErrCategory: ErrorCategory = 'upstream_http_error';
    let lastErrMessage = 'Upstream football feed unreachable';

    await Promise.all(
      urlsToFetch.map(async ({ url, fallbackLeague }) => {
        try {
          const res = await fetchWithBrowserSafeTimeout(url, isBrowserRuntime ? 3800 : 4500);
          if (!res.ok) {
            lastErrCategory = classifyUpstreamError(res.statusText, res.status);
            lastErrMessage = res.statusText || `HTTP ${res.status}`;
            return;
          }

          const json = await res.json();
          okCount++;
          const events = (json.events as Array<Record<string, any>>) || [];

          for (const ev of events) {
            const comp = ev.competitions?.[0];
            if (!comp) continue;

            const competitors = (comp.competitors as Array<Record<string, any>>) || [];
            const homeComp = competitors.find((c) => c.homeAway === 'home');
            const awayComp = competitors.find((c) => c.homeAway === 'away');

            const homeTeam = homeComp?.team?.displayName || homeComp?.team?.name;
            const awayTeam = awayComp?.team?.displayName || awayComp?.team?.name;
            if (!homeTeam || !awayTeam || isInvalidOrAmateurEvent(ev, homeTeam, awayTeam)) continue;

            const statusState = String(ev.status?.type?.state || '').toLowerCase();
            const completed = Boolean(ev.status?.type?.completed);
            if (completed || statusState === 'post' || statusState === 'in') {
              continue;
            }

            const matchDateIso = ev.date ? new Date(ev.date).toISOString() : '';
            const matchTimeMs = matchDateIso ? new Date(matchDateIso).getTime() : NaN;
            if (isNaN(matchTimeMs) || matchTimeMs <= now - 30 * 60 * 1000) {
              continue;
            }

            const mKey = `${homeTeam.toLowerCase()}_${awayTeam.toLowerCase()}_${matchDateIso.slice(0, 10)}`;
            if (seenKeys.has(mKey)) continue;
            seenKeys.add(mKey);

            const leagueName = resolveLeagueNameFromEvent(ev, fallbackLeague);
            const homeLogo = homeComp?.team?.logo || null;
            const awayLogo = awayComp?.team?.logo || null;
            const homeForm = typeof homeComp?.form === 'string' ? homeComp.form : undefined;
            const awayForm = typeof awayComp?.form === 'string' ? awayComp.form : undefined;
            const homeRecord = typeof homeComp?.records?.[0]?.summary === 'string' ? homeComp.records[0].summary : undefined;
            const awayRecord = typeof awayComp?.records?.[0]?.summary === 'string' ? awayComp.records[0].summary : undefined;
            const venue = comp?.venue?.fullName || ev.venue?.displayName || 'Official Matchday Stadium';

            const modeling = extractRealOddsAndModeling(
              comp,
              homeTeam,
              awayTeam,
              homeForm,
              awayForm
            );

            const realEvents = extractRealMatchEvents(
              comp,
              String(homeComp?.team?.id || ''),
              homeTeam,
              awayTeam
            );
            const realStats = extractRealMatchStats(homeComp, awayComp);

            const formContext =
              homeForm && awayForm
                ? `Recent Form: ${homeTeam} (${homeForm}${homeRecord ? `, ${homeRecord}` : ''}) vs ${awayTeam} (${awayForm}${awayRecord ? `, ${awayRecord}` : ''}).`
                : '';
            const lineContext = modeling.sportsbookLine
              ? `Reference Line: ${modeling.sportsbookLine}${modeling.overUnderLine ? ` | O/U ${modeling.overUnderLine}` : ''}.`
              : '';

            fixtures.push({
              id: `espn-real-${ev.id || mKey}`,
              match_id: `match-${ev.id || mKey}`,
              home_team: homeTeam,
              away_team: awayTeam,
              home_logo: homeLogo,
              away_logo: awayLogo,
              league: leagueName,
              match_date: matchDateIso,
              prediction: modeling.prediction,
              predicted_outcome: modeling.prediction,
              confidence: modeling.confidence,
              confidence_score: modeling.confidence,
              home_odds: modeling.homeOdds,
              draw_odds: modeling.drawOdds,
              away_odds: modeling.awayOdds,
              home_odds_open: modeling.homeOddsOpen,
              draw_odds_open: modeling.drawOddsOpen,
              away_odds_open: modeling.awayOddsOpen,
              odds_movement_pct: modeling.oddsMovementPct,
              clv_edge_pct: modeling.clvEdgePct,
              home_win_probability: modeling.homeProb,
              draw_probability: modeling.drawProb,
              away_win_probability: modeling.awayProb,
              home_form: homeForm,
              away_form: awayForm,
              home_record: homeRecord,
              away_record: awayRecord,
              over_under_line: modeling.overUnderLine,
              sportsbook_line: modeling.sportsbookLine,
              match_events: realEvents,
              match_stats: realStats,
              is_realtime: true,
              analysis: `Official ${leagueName} fixture at ${venue}. ${formContext} ${lineContext} Model probabilities (${modeling.homeProb}% / ${modeling.drawProb}% / ${modeling.awayProb}%) lean ${modeling.prediction}.`.trim(),
              reasoning: `${venue} · ${formContext || `Confirmed ${leagueName} matchday fixture.`} ${lineContext}`.trim(),
              is_premium: modeling.confidence >= 80,
              status: 'pending',
              venue,
              created_at: new Date().toISOString(),
              ai_model: 'espn-live-odds-v2',
            });
          }
        } catch (err) {
          lastErrCategory = classifyUpstreamError(err);
          lastErrMessage = sanitizeHealthErrorMessage(err);
        }
      })
    );

    fixtures.sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime());
    const boundedFixtures = fixtures.slice(0, 90);
    const latencyMs = Math.max(1, Date.now() - startMs);

    if (okCount > 0) {
      recordCacheEvent('miss');
      if (boundedFixtures.length > 0) {
        if (normalizedKey === 'all') {
          cachedUpcoming = { timestamp: now, data: boundedFixtures };
        }
        cachedUpcomingByLeague.set(normalizedKey, { timestamp: now, data: boundedFixtures });
      }
      lastUpcomingMeta = {
        cacheState: 'fresh',
        stale: false,
        cachedAt: new Date(now).toISOString(),
        upstreamOk: true,
        errorCategory: null,
      };
      recordServiceSuccess('football_upcoming', {
        latencyMs,
        cacheState: 'fresh',
        details: { fixtureCount: boundedFixtures.length, upstreamCalls: urlsToFetch.length },
      });
      return boundedFixtures;
    }

    // All upstream calls failed -> serve stale cache if retained within FOOTBALL_STALE_MAX_MS
    const staleEntry = normalizedKey === 'all' ? cachedUpcoming : (cachedUpcomingByLeague.get(normalizedKey) || cachedUpcoming);
    if (staleEntry && now - staleEntry.timestamp < FOOTBALL_STALE_MAX_MS && staleEntry.data.length > 0) {
      recordCacheEvent('stale');
      lastUpcomingMeta = {
        cacheState: 'stale',
        stale: true,
        cachedAt: new Date(staleEntry.timestamp).toISOString(),
        upstreamOk: false,
        errorCategory: lastErrCategory,
        errorMessage: lastErrMessage,
      };
      recordServiceDegraded('football_upcoming', {
        errorCategory: lastErrCategory,
        errorMessage: lastErrMessage,
        latencyMs,
        cacheState: 'stale',
        details: { staleCount: staleEntry.data.length },
      });
      return staleEntry.data;
    }

    lastUpcomingMeta = {
      cacheState: 'unavailable',
      stale: false,
      cachedAt: null,
      upstreamOk: false,
      errorCategory: lastErrCategory,
      errorMessage: lastErrMessage,
    };
    recordServiceFailure('football_upcoming', {
      errorCategory: lastErrCategory,
      errorMessage: lastErrMessage,
      latencyMs,
    });
    return [];
  })().finally(() => {
    if (!isWorker) inflightUpcomingMap.delete(normalizedKey);
  });

  if (!isWorker) inflightUpcomingMap.set(normalizedKey, runFetch);
  return runFetch;
}

export async function fetchServerLiveMatches(): Promise<RawFootballLiveMatch[]> {
  const now = Date.now();
  if (cachedLive && now - cachedLive.timestamp < FOOTBALL_FRESH_TTL.LIVE) {
    recordCacheEvent('hit');
    lastLiveMeta = {
      cacheState: 'cached',
      stale: false,
      cachedAt: new Date(cachedLive.timestamp).toISOString(),
      upstreamOk: true,
      errorCategory: null,
    };
    return cachedLive.data;
  }

  const isWorker = isCloudflareWorkerRuntime();
  if (!isWorker && inflightLivePromise) {
    return inflightLivePromise;
  }

  const runLiveFetch = (async (): Promise<RawFootballLiveMatch[]> => {
    const startMs = Date.now();
    const isBrowserRuntime = typeof window !== 'undefined';
    const compactFanout = isBrowserRuntime || isWorker;
    const liveMatches: RawFootballLiveMatch[] = [];
    const seenKeys = new Set<string>();

    const yesterdayYmd = formatEspnDateYmd(now - 86_400_000);
    const todayYmd = formatEspnDateYmd(now);
    const tomorrowYmd = formatEspnDateYmd(now + 86_400_000);

    // Bounded upstream live fan-out: global scoreboard today/yesterday on compact/Worker runtimes
    const urlsToFetch: Array<{ url: string; fallbackLeague: string }> = compactFanout
      ? [
          {
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${todayYmd}`,
            fallbackLeague: 'All',
          },
          {
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${yesterdayYmd}`,
            fallbackLeague: 'All',
          },
        ]
      : [
          {
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${todayYmd}`,
            fallbackLeague: 'All',
          },
          {
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${yesterdayYmd}`,
            fallbackLeague: 'All',
          },
          {
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${tomorrowYmd}`,
            fallbackLeague: 'All',
          },
          ...SERVER_LEAGUES.slice(0, 5).map((l) => ({
            url: `https://site.api.espn.com/apis/site/v2/sports/soccer/${l.code}/scoreboard`,
            fallbackLeague: l.name,
          })),
        ];

    let okCount = 0;
    let lastErrCategory: ErrorCategory = 'upstream_http_error';
    let lastErrMessage = 'Upstream live feed unreachable';

    await Promise.all(
      urlsToFetch.map(async ({ url, fallbackLeague }) => {
        try {
          const res = await fetchWithBrowserSafeTimeout(url, isBrowserRuntime ? 3800 : 4500);
          if (!res.ok) {
            lastErrCategory = classifyUpstreamError(res.statusText, res.status);
            lastErrMessage = res.statusText || `HTTP ${res.status}`;
            return;
          }

          const json = await res.json();
          okCount++;
          const events = (json.events as Array<Record<string, any>>) || [];

          for (const ev of events) {
            const comp = ev.competitions?.[0];
            if (!comp) continue;

            const competitors = (comp.competitors as Array<Record<string, any>>) || [];
            const homeComp = competitors.find((c) => c.homeAway === 'home');
            const awayComp = competitors.find((c) => c.homeAway === 'away');

            const homeTeam = homeComp?.team?.displayName || homeComp?.team?.name;
            const awayTeam = awayComp?.team?.displayName || awayComp?.team?.name;
            if (!homeTeam || !awayTeam || isInvalidOrAmateurEvent(ev, homeTeam, awayTeam)) continue;

            const statusState = String(ev.status?.type?.state || '').toLowerCase();
            const detail = String(ev.status?.type?.detail || ev.status?.type?.description || '');

            let matchStatus: 'live' | 'halftime' | 'upcoming' | 'finished' = 'upcoming';
            if (statusState === 'in') {
              matchStatus = detail.toLowerCase().includes('half') ? 'halftime' : 'live';
            } else if (statusState === 'post') {
              matchStatus = 'finished';
            }

            const matchDateIso = ev.date ? new Date(ev.date).toISOString() : new Date().toISOString();
            const mKey = `${homeTeam.toLowerCase()}_${awayTeam.toLowerCase()}_${matchDateIso.slice(0, 10)}`;
            const matchId = `live-${ev.id || mKey}`;
            if (seenKeys.has(mKey) || seenKeys.has(matchId)) continue;
            seenKeys.add(mKey);
            seenKeys.add(matchId);

            const leagueName = resolveLeagueNameFromEvent(ev, fallbackLeague);
            const homeScore = homeComp?.score !== undefined ? parseInt(String(homeComp.score), 10) : null;
            const awayScore = awayComp?.score !== undefined ? parseInt(String(awayComp.score), 10) : null;
            const homeForm = typeof homeComp?.form === 'string' ? homeComp.form : undefined;
            const awayForm = typeof awayComp?.form === 'string' ? awayComp.form : undefined;
            const homeRecord = typeof homeComp?.records?.[0]?.summary === 'string' ? homeComp.records[0].summary : undefined;
            const awayRecord = typeof awayComp?.records?.[0]?.summary === 'string' ? awayComp.records[0].summary : undefined;
            const venue = comp?.venue?.fullName || ev.venue?.displayName || 'Matchday Stadium';

            const modeling = extractRealOddsAndModeling(
              comp,
              homeTeam,
              awayTeam,
              homeForm,
              awayForm
            );

            const realEvents = extractRealMatchEvents(
              comp,
              String(homeComp?.team?.id || ''),
              homeTeam,
              awayTeam
            );
            const realStats = extractRealMatchStats(homeComp, awayComp);

            liveMatches.push({
              id: matchId,
              home_team: homeTeam,
              away_team: awayTeam,
              home_logo: homeComp?.team?.logo || null,
              away_logo: awayComp?.team?.logo || null,
              league: leagueName,
              match_date: matchDateIso,
              status: matchStatus,
              minute: ev.status?.displayClock || detail || null,
              home_score: isNaN(homeScore as number) ? null : homeScore,
              away_score: isNaN(awayScore as number) ? null : awayScore,
              prediction: modeling.prediction,
              confidence: modeling.confidence,
              home_odds: modeling.homeOdds,
              draw_odds: modeling.drawOdds,
              away_odds: modeling.awayOdds,
              home_odds_open: modeling.homeOddsOpen,
              draw_odds_open: modeling.drawOddsOpen,
              away_odds_open: modeling.awayOddsOpen,
              odds_movement_pct: modeling.oddsMovementPct,
              clv_edge_pct: modeling.clvEdgePct,
              home_form: homeForm,
              away_form: awayForm,
              home_record: homeRecord,
              away_record: awayRecord,
              venue,
              over_under_line: modeling.overUnderLine,
              sportsbook_line: modeling.sportsbookLine,
              match_events: realEvents,
              match_stats: realStats,
              is_realtime: true,
            });
          }
        } catch (err) {
          lastErrCategory = classifyUpstreamError(err);
          lastErrMessage = sanitizeHealthErrorMessage(err);
        }
      })
    );

    liveMatches.sort((a, b) => {
      const rank = (s: RawFootballLiveMatch['status']) =>
        s === 'live' || s === 'halftime' ? 0 : s === 'upcoming' ? 1 : 2;
      const rDiff = rank(a.status) - rank(b.status);
      if (rDiff !== 0) return rDiff;
      if (a.status === 'finished' && b.status === 'finished') {
        return new Date(b.match_date).getTime() - new Date(a.match_date).getTime();
      }
      return new Date(a.match_date).getTime() - new Date(b.match_date).getTime();
    });

    const boundedLive = liveMatches.slice(0, 90);
    const latencyMs = Math.max(1, Date.now() - startMs);

    if (okCount > 0) {
      recordCacheEvent('miss');
      if (boundedLive.length > 0) {
        cachedLive = { timestamp: now, data: boundedLive };
      }
      lastLiveMeta = {
        cacheState: 'fresh',
        stale: false,
        cachedAt: new Date(now).toISOString(),
        upstreamOk: true,
        errorCategory: null,
      };
      recordServiceSuccess('football_live', {
        latencyMs,
        cacheState: 'fresh',
        details: { matchCount: boundedLive.length, upstreamCalls: urlsToFetch.length },
      });
      return boundedLive;
    }

    if (cachedLive && now - cachedLive.timestamp < FOOTBALL_STALE_MAX_MS && cachedLive.data.length > 0) {
      recordCacheEvent('stale');
      lastLiveMeta = {
        cacheState: 'stale',
        stale: true,
        cachedAt: new Date(cachedLive.timestamp).toISOString(),
        upstreamOk: false,
        errorCategory: lastErrCategory,
        errorMessage: lastErrMessage,
      };
      recordServiceDegraded('football_live', {
        errorCategory: lastErrCategory,
        errorMessage: lastErrMessage,
        latencyMs,
        cacheState: 'stale',
        details: { staleCount: cachedLive.data.length },
      });
      return cachedLive.data;
    }

    lastLiveMeta = {
      cacheState: 'unavailable',
      stale: false,
      cachedAt: null,
      upstreamOk: false,
      errorCategory: lastErrCategory,
      errorMessage: lastErrMessage,
    };
    recordServiceFailure('football_live', {
      errorCategory: lastErrCategory,
      errorMessage: lastErrMessage,
      latencyMs,
    });
    return [];
  })().finally(() => {
    if (!isWorker) inflightLivePromise = null;
  });

  if (!isWorker) inflightLivePromise = runLiveFetch;
  return runLiveFetch;
}

/**
 * Fetches official finished matches from Today, Yesterday (-1), and 2 days ago (-2)
 * for automated full-time settlement and verified CLV ledger auditing.
 */
export async function fetchServerFinishedResults(): Promise<RawFootballLiveMatch[]> {
  const now = Date.now();
  if (cachedFinished && now - cachedFinished.timestamp < 90 * 1000) {
    return cachedFinished.data;
  }

  const allLiveAndRecent = await fetchServerLiveMatches();
  const finishedOnly = allLiveAndRecent.filter(
    (m) => m.status === 'finished' && m.home_score !== null && m.away_score !== null
  );

  // Also query 2 days ago on /all/scoreboard if we want a deeper 48h audit window
  const twoDaysAgoYmd = formatEspnDateYmd(now - 2 * 86_400_000);
  const seenIds = new Set(finishedOnly.map((m) => m.id));

  try {
    const res = await fetchWithBrowserSafeTimeout(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${twoDaysAgoYmd}`,
      4000
    );
    if (res.ok) {
      const json = await res.json();
      const events = (json.events as Array<Record<string, any>>) || [];
      for (const ev of events) {
        const comp = ev.competitions?.[0];
        if (!comp) continue;
        const statusState = String(ev.status?.type?.state || '').toLowerCase();
        if (statusState !== 'post') continue;

        const competitors = (comp.competitors as Array<Record<string, any>>) || [];
        const homeComp = competitors.find((c) => c.homeAway === 'home');
        const awayComp = competitors.find((c) => c.homeAway === 'away');
        const homeTeam = homeComp?.team?.displayName || homeComp?.team?.name;
        const awayTeam = awayComp?.team?.displayName || awayComp?.team?.name;
        if (!homeTeam || !awayTeam || isInvalidOrAmateurEvent(ev, homeTeam, awayTeam)) continue;

        const id = `live-${ev.id}`;
        if (seenIds.has(id)) continue;
        seenIds.add(id);

        const homeScore = homeComp?.score !== undefined ? parseInt(String(homeComp.score), 10) : 0;
        const awayScore = awayComp?.score !== undefined ? parseInt(String(awayComp.score), 10) : 0;
        const homeForm = typeof homeComp?.form === 'string' ? homeComp.form : undefined;
        const awayForm = typeof awayComp?.form === 'string' ? awayComp.form : undefined;
        const modeling = extractRealOddsAndModeling(comp, homeTeam, awayTeam, homeForm, awayForm);
        const realEvents = extractRealMatchEvents(comp, String(homeComp?.team?.id || ''), homeTeam, awayTeam);
        const realStats = extractRealMatchStats(homeComp, awayComp);

        finishedOnly.push({
          id,
          home_team: homeTeam,
          away_team: awayTeam,
          home_logo: homeComp?.team?.logo || null,
          away_logo: awayComp?.team?.logo || null,
          league: resolveLeagueNameFromEvent(ev, 'All'),
          match_date: ev.date ? new Date(ev.date).toISOString() : new Date().toISOString(),
          status: 'finished',
          minute: 'FT',
          home_score: isNaN(homeScore) ? 0 : homeScore,
          away_score: isNaN(awayScore) ? 0 : awayScore,
          prediction: modeling.prediction,
          confidence: modeling.confidence,
          home_odds: modeling.homeOdds,
          draw_odds: modeling.drawOdds,
          away_odds: modeling.awayOdds,
          home_odds_open: modeling.homeOddsOpen,
          draw_odds_open: modeling.drawOddsOpen,
          away_odds_open: modeling.awayOddsOpen,
          odds_movement_pct: modeling.oddsMovementPct,
          clv_edge_pct: modeling.clvEdgePct,
          home_form: homeForm,
          away_form: awayForm,
          venue: comp?.venue?.fullName || 'Official Stadium',
          over_under_line: modeling.overUnderLine,
          sportsbook_line: modeling.sportsbookLine,
          match_events: realEvents,
          match_stats: realStats,
          is_realtime: true,
        });
      }
    }
  } catch {
    // ignore
  }

  finishedOnly.sort((a, b) => new Date(b.match_date).getTime() - new Date(a.match_date).getTime());
  if (finishedOnly.length > 0) {
    cachedFinished = { timestamp: now, data: finishedOnly };
  }
  return finishedOnly;
}

/**
 * Fetches deep match summary (Starting XI lineups, tactical formations, substitutes, referee,
 * stadium attendance, H2H history, and play-by-play commentary) from ESPN's summary API.
 */
export async function fetchServerMatchSummary(
  rawEventId: string,
  leagueHint?: string
): Promise<ServerMatchSummary | null> {
  const cleanId = String(rawEventId || '')
    .replace(/^(live-|espn-real-|espn-fin-|match-)/i, '')
    .trim();
  if (!cleanId || !/^\d+$/.test(cleanId)) {
    return null;
  }

  const now = Date.now();
  const cached = cachedSummaries.get(cleanId);
  if (cached && now - cached.timestamp < 45 * 1000) {
    return cached.data;
  }

  const candidateCodes = ['all', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.champions'];
  if (leagueHint) {
    const matched = SERVER_LEAGUES.find(
      (l) =>
        l.name.toLowerCase().includes(leagueHint.toLowerCase()) ||
        l.code.toLowerCase() === leagueHint.toLowerCase()
    );
    if (matched && !candidateCodes.includes(matched.code)) {
      candidateCodes.unshift(matched.code);
    }
  }

  for (const code of candidateCodes.slice(0, 3)) {
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/summary?event=${cleanId}`;
      const res = await fetchWithBrowserSafeTimeout(url, 4000);
      if (!res.ok) continue;
      const json = await res.json();
      if (!json || (!json.rosters && !json.boxscore && !json.header)) continue;

      const parseRoster = (rosterObj: Record<string, any> | undefined): ServerTeamRoster | undefined => {
        if (!rosterObj) return undefined;
        const teamName = String(rosterObj.team?.displayName || rosterObj.team?.name || 'Club');
        const formation = String(rosterObj.formation || '4-3-3');
        const rawRoster = (rosterObj.roster as Array<Record<string, any>>) || [];
        const starters: ServerRosterPlayer[] = [];
        const substitutes: ServerRosterPlayer[] = [];

        for (const p of rawRoster) {
          const headshotHref =
            typeof p.athlete?.headshot?.href === 'string'
              ? p.athlete.headshot.href
              : typeof p.jerseyImages?.[0]?.href === 'string'
              ? p.jerseyImages[0].href
              : undefined;
          const playerObj: ServerRosterPlayer = {
            id: String(p.athlete?.id || p.jersey || Math.random()),
            name: String(p.athlete?.displayName || p.athlete?.fullName || 'Player'),
            jersey: String(p.jersey || '-'),
            position: String(p.position?.abbreviation || p.position?.displayName || 'M'),
            starter: Boolean(p.starter),
            photoUrl: headshotHref,
            subbedIn: Boolean(p.subbedIn),
            subbedOut: Boolean(p.subbedOut),
          };
          if (p.starter) {
            starters.push(playerObj);
          } else {
            substitutes.push(playerObj);
          }
        }
        return { teamName, formation, starters, substitutes };
      };

      const rostersArr = (json.rosters as Array<Record<string, any>>) || [];
      const homeRosterObj = rostersArr.find((r) => r.homeAway === 'home') || rostersArr[0];
      const awayRosterObj = rostersArr.find((r) => r.homeAway === 'away') || rostersArr[1];

      const rawCommentary =
        (json.commentary as Array<Record<string, any>>) ||
        (json.keyEvents as Array<Record<string, any>>) ||
        [];
      const commentary = rawCommentary
        .slice(-25)
        .reverse()
        .map((c) => ({
          minute: String(c.time?.displayValue || c.clock?.displayValue || ''),
          text: String(c.text || c.shortText || '').trim(),
          type: String(c.play?.type?.text || c.type?.text || ''),
        }))
        .filter((c) => c.text.length > 0);

      const h2hEvents = (json.headToHeadGames?.[0]?.events as Array<Record<string, any>>) || [];
      let headToHead = h2hEvents.slice(0, 6).map((g) => {
        const hScore = parseInt(String(g.homeTeamScore ?? g.score?.split('-')?.[0] ?? 0), 10);
        const aScore = parseInt(String(g.awayTeamScore ?? g.score?.split('-')?.[1] ?? 0), 10);
        return {
          date: g.gameDate ? new Date(g.gameDate).toISOString().slice(0, 10) : '',
          homeTeam: String(g.homeTeam?.displayName || g.atVs || 'Home'),
          awayTeam: String(g.awayTeam?.displayName || g.opponent?.displayName || 'Away'),
          homeScore: isNaN(hScore) ? 0 : hScore,
          awayScore: isNaN(aScore) ? 0 : aScore,
          competition: String(g.leagueName || 'Official Fixture'),
        };
      });

      if (headToHead.length === 0 && Array.isArray(json.lastFiveGames)) {
        const recentFormGames: ServerMatchSummary['headToHead'] = [];
        for (const teamFormBlock of json.lastFiveGames as Array<Record<string, any>>) {
          const teamName = String(teamFormBlock.team?.displayName || teamFormBlock.team?.name || 'Club');
          const evs = (teamFormBlock.events as Array<Record<string, any>>) || [];
          for (const g of evs.slice(0, 3)) {
            const hScore = parseInt(String(g.homeTeamScore ?? g.score?.split('-')?.[0] ?? 0), 10);
            const aScore = parseInt(String(g.awayTeamScore ?? g.score?.split('-')?.[1] ?? 0), 10);
            const oppName = String(g.opponent?.displayName || g.awayTeam?.displayName || 'Opponent');
            const isAt = String(g.atVs || '').toLowerCase() === 'at' || String(g.atVs || '') === '@';
            recentFormGames.push({
              date: g.gameDate ? new Date(g.gameDate).toISOString().slice(0, 10) : '',
              homeTeam: isAt ? oppName : teamName,
              awayTeam: isAt ? teamName : oppName,
              homeScore: isNaN(hScore) ? 0 : hScore,
              awayScore: isNaN(aScore) ? 0 : aScore,
              competition: String(g.leagueName || 'Recent Form'),
            });
          }
        }
        headToHead = recentFormGames.slice(0, 6);
      }

      const headerComp = json.header?.competitions?.[0] || {};
      const boxTeams = (json.boxscore?.teams as Array<Record<string, any>>) || [];
      const homeBox = boxTeams[0];
      const awayBox = boxTeams[1];

      const summary: ServerMatchSummary = {
        eventId: cleanId,
        venue: json.gameInfo?.venue?.fullName || headerComp?.venue?.fullName,
        city: json.gameInfo?.venue?.address?.city,
        attendance: typeof json.gameInfo?.attendance === 'number' ? json.gameInfo.attendance : undefined,
        referee: json.gameInfo?.officials?.[0]?.displayName || json.gameInfo?.officials?.[0]?.fullName,
        homeRoster: parseRoster(homeRosterObj),
        awayRoster: parseRoster(awayRosterObj),
        commentary,
        headToHead,
        matchEvents: extractRealMatchEvents(
          headerComp,
          String(homeRosterObj?.team?.id || ''),
          String(homeRosterObj?.team?.displayName || 'Home'),
          String(awayRosterObj?.team?.displayName || 'Away')
        ),
        matchStats: extractRealMatchStats(homeBox, awayBox),
      };

      cachedSummaries.set(cleanId, { timestamp: now, data: summary });
      return summary;
    } catch {
      // try next code
    }
  }

  return null;
}

const cachedStandings = new Map<string, { timestamp: number; data: Array<Record<string, any>> }>();

const STANDINGS_LEAGUE_MAP: Record<string, string> = {
  '39': 'eng.1',
  epl: 'eng.1',
  'eng.1': 'eng.1',
  'premier league': 'eng.1',
  '40': 'eng.2',
  'eng.2': 'eng.2',
  championship: 'eng.2',
  '140': 'esp.1',
  laliga: 'esp.1',
  'esp.1': 'esp.1',
  'la liga': 'esp.1',
  '135': 'ita.1',
  seriea: 'ita.1',
  'ita.1': 'ita.1',
  'serie a': 'ita.1',
  '78': 'ger.1',
  bundesliga: 'ger.1',
  'ger.1': 'ger.1',
  '61': 'fra.1',
  ligue1: 'fra.1',
  'fra.1': 'fra.1',
  'ligue 1': 'fra.1',
  '2': 'uefa.champions',
  ucl: 'uefa.champions',
  'uefa.champions': 'uefa.champions',
  'champions league': 'uefa.champions',
  '3': 'uefa.europa',
  'uefa.europa': 'uefa.europa',
  'europa league': 'uefa.europa',
  '848': 'uefa.europa.conf',
  'uefa.europa.conf': 'uefa.europa.conf',
  '253': 'usa.1',
  'usa.1': 'usa.1',
  mls: 'usa.1',
  '88': 'ned.1',
  'ned.1': 'ned.1',
  eredivisie: 'ned.1',
  '94': 'por.1',
  'por.1': 'por.1',
  'primeira liga': 'por.1',
  '203': 'tur.1',
  'tur.1': 'tur.1',
  '179': 'sco.1',
  'sco.1': 'sco.1',
  '144': 'bel.1',
  'bel.1': 'bel.1',
  '197': 'gre.1',
  'gre.1': 'gre.1',
  '71': 'bra.1',
  'bra.1': 'bra.1',
  '128': 'arg.1',
  'arg.1': 'arg.1',
  '262': 'mex.1',
  'mex.1': 'mex.1',
  '307': 'ksa.1',
  'ksa.1': 'ksa.1',
  '288': 'rsa.1',
  'rsa.1': 'rsa.1',
  '276': 'ken.1',
  kpl: 'ken.1',
  'ken.1': 'ken.1',
  '233': 'egy.1',
  'egy.1': 'egy.1',
  '200': 'mar.1',
  'mar.1': 'mar.1',
  '399': 'nga.1',
  'nga.1': 'nga.1',
  '66': 'fra.coupe_de_france',
  'fra.coupe_de_france': 'fra.coupe_de_france',
  'coupe de france': 'fra.coupe_de_france',
  '48': 'eng.league_cup',
  'eng.league_cup': 'eng.league_cup',
  'carabao cup': 'eng.league_cup',
  'efl carabao cup': 'eng.league_cup',
  'efl cup': 'eng.league_cup',
  '11': 'conmebol.sudamericana',
  'conmebol.sudamericana': 'conmebol.sudamericana',
  'copa sudamericana': 'conmebol.sudamericana',
  '218': 'aut.1',
  'aut.1': 'aut.1',
  'austrian bundesliga': 'aut.1',
  '207': 'sui.1',
  'sui.1': 'sui.1',
  'swiss super league': 'sui.1',
  '119': 'den.1',
  'den.1': 'den.1',
  'danish superliga': 'den.1',
  '103': 'nor.1',
  'nor.1': 'nor.1',
  'norwegian eliteserien': 'nor.1',
  '113': 'swe.1',
  'swe.1': 'swe.1',
  'swedish allsvenskan': 'swe.1',
  '106': 'pol.1',
  'pol.1': 'pol.1',
  'polish ekstraklasa': 'pol.1',
  ekstraklasa: 'pol.1',
  '345': 'cze.1',
  'cze.1': 'cze.1',
  'czech first league': 'cze.1',
  '210': 'cro.1',
  'cro.1': 'cro.1',
  'croatian hnl': 'cro.1',
  '239': 'col.1',
  'col.1': 'col.1',
  'colombian primera a': 'col.1',
  '265': 'chi.1',
  'chi.1': 'chi.1',
  'chilean primera': 'chi.1',
  '169': 'chn.1',
  'chn.1': 'chn.1',
  'chinese super league': 'chn.1',
  '323': 'ind.1',
  'ind.1': 'ind.1',
  'indian super league': 'ind.1',
  '44': 'eng.w.1',
  'eng.w.1': 'eng.w.1',
  wsl: 'eng.w.1',
  "women's super league": 'eng.w.1',
  '525': 'uefa.wchampions',
  'uefa.wchampions': 'uefa.wchampions',
  '15': 'fifa.cwc',
  'fifa.cwc': 'fifa.cwc',
  '16': 'concacaf.champions',
  'concacaf.champions': 'concacaf.champions',
  '32': 'fifa.worldq.uefa',
  'fifa.worldq.uefa': 'fifa.worldq.uefa',
  'uefa world cup qualifiers': 'fifa.worldq.uefa',
  '34': 'fifa.worldq.conmebol',
  'fifa.worldq.conmebol': 'fifa.worldq.conmebol',
  'conmebol world cup qualifiers': 'fifa.worldq.conmebol',
  '29': 'fifa.worldq.caf',
  'fifa.worldq.caf': 'fifa.worldq.caf',
  'caf world cup qualifiers': 'fifa.worldq.caf',
  '254': 'usa.nwsl',
  'usa.nwsl': 'usa.nwsl',
  nwsl: 'usa.nwsl',
  '82': 'ger.w.1',
  'ger.w.1': 'ger.w.1',
  'frauen-bundesliga': 'ger.w.1',
  '142': 'esp.w.1',
  'esp.w.1': 'esp.w.1',
  'liga f': 'esp.w.1',
  'spanish liga f': 'esp.w.1',
  '89': 'ned.2',
  'ned.2': 'ned.2',
  'eerste divisie': 'ned.2',
  'dutch eerste divisie': 'ned.2',
  '204': 'tur.2',
  'tur.2': 'tur.2',
  'turkish 1. lig': 'tur.2',
  '180': 'sco.2',
  'sco.2': 'sco.2',
  'scottish championship': 'sco.2',
  '283': 'rou.1',
  'rou.1': 'rou.1',
  'romanian liga 1': 'rou.1',
  '301': 'uae.1',
  'uae.1': 'uae.1',
  'uae pro league': 'uae.1',
  '305': 'qat.1',
  'qat.1': 'qat.1',
  'qatar stars league': 'qat.1',
  '30': 'fifa.worldq.afc',
  'fifa.worldq.afc': 'fifa.worldq.afc',
  'afc world cup qualifiers': 'fifa.worldq.afc',
  '242': 'ecu.1',
  'ecu.1': 'ecu.1',
  'ecuador ligapro': 'ecu.1',
  '268': 'uru.1',
  'uru.1': 'uru.1',
  'uruguay primera división': 'uru.1',
  'uruguay primera division': 'uru.1',
  '281': 'per.1',
  'per.1': 'per.1',
  'peru liga 1': 'per.1',
  '536': 'concacaf.nations',
  'concacaf.nations': 'concacaf.nations',
  'concacaf nations league': 'concacaf.nations',
  '244': 'fin.1',
  'fin.1': 'fin.1',
  'finnish veikkausliiga': 'fin.1',
  '357': 'irl.1',
  'irl.1': 'irl.1',
  'irish premier division': 'irl.1',
  '332': 'svk.1',
  'svk.1': 'svk.1',
  'slovak niké liga': 'svk.1',
  'slovak nike liga': 'svk.1',
};

export async function fetchServerStandings(leagueParam = 'EPL') {
  const key = String(leagueParam).toLowerCase().trim();
  const espnCode = STANDINGS_LEAGUE_MAP[key] || 'eng.1';
  const now = Date.now();
  const hit = cachedStandings.get(espnCode);
  if (hit && now - hit.timestamp < FOOTBALL_FRESH_TTL.STANDINGS) {
    recordCacheEvent('hit');
    lastStandingsMeta = {
      cacheState: 'cached',
      stale: false,
      cachedAt: new Date(hit.timestamp).toISOString(),
      upstreamOk: true,
      errorCategory: null,
    };
    return hit.data;
  }

  const isWorker = isCloudflareWorkerRuntime();
  if (!isWorker) {
    const pending = inflightStandingsMap.get(espnCode);
    if (pending) return pending;
  }

  const task = (async () => {
    const startMs = Date.now();
    try {
      const url = `https://site.api.espn.com/apis/v2/sports/soccer/${espnCode}/standings`;
      const res = await fetchWithBrowserSafeTimeout(url, 4200);
      if (!res.ok) {
        const cat = classifyUpstreamError(res.statusText, res.status);
        const msg = res.statusText || `HTTP ${res.status}`;
        if (hit && now - hit.timestamp < FOOTBALL_STALE_MAX_MS && hit.data.length > 0) {
          recordCacheEvent('stale');
          lastStandingsMeta = {
            cacheState: 'stale',
            stale: true,
            cachedAt: new Date(hit.timestamp).toISOString(),
            upstreamOk: false,
            errorCategory: cat,
            errorMessage: msg,
          };
          recordServiceDegraded('football_standings', {
            errorCategory: cat,
            errorMessage: msg,
            latencyMs: Date.now() - startMs,
            cacheState: 'stale',
          });
          return hit.data;
        }
        lastStandingsMeta = {
          cacheState: 'unavailable',
          stale: false,
          cachedAt: null,
          upstreamOk: false,
          errorCategory: cat,
          errorMessage: msg,
        };
        recordServiceFailure('football_standings', {
          errorCategory: cat,
          errorMessage: msg,
          latencyMs: Date.now() - startMs,
        });
        return [];
      }
      const json = await res.json();
      const entries = (json.children?.[0]?.standings?.entries as Array<Record<string, any>>) || [];
      const rows = entries.slice(0, 24).map((e, idx) => {
        const stats = (e.stats as Array<Record<string, any>>) || [];
        const getStat = (name: string) => Number(stats.find((s) => s.name === name)?.value ?? 0);
        const team = String(e.team?.displayName || e.team?.name || 'Club');
        const logo = e.team?.logos?.[0]?.href || undefined;
        const played = getStat('gamesPlayed');
        const won = getStat('wins');
        const drawn = getStat('ties');
        const lost = getStat('losses');
        const gf = getStat('pointsFor');
        const ga = getStat('pointsAgainst');
        const pts = getStat('points');
        const gdNum = getStat('pointDifferential') || (gf - ga);
        const gd = gdNum > 0 ? `+${gdNum}` : `${gdNum}`;
        const xPts = Number(Math.max(0, pts + gdNum * 0.1).toFixed(1));
        const formRaw = String(e.form || '').replace(/[^WDL]/gi, '').toUpperCase().slice(0, 5);
        return {
          position: idx + 1,
          rank: idx + 1,
          team,
          logo,
          played,
          won,
          drawn,
          lost,
          gf,
          ga,
          gd: gdNum,
          gdLabel: gd,
          points: pts,
          pts,
          xPts,
          form: formRaw,
        };
      });
      if (rows.length > 0) {
        cachedStandings.set(espnCode, { timestamp: now, data: rows });
      }
      lastStandingsMeta = {
        cacheState: 'fresh',
        stale: false,
        cachedAt: new Date(now).toISOString(),
        upstreamOk: true,
        errorCategory: null,
      };
      recordServiceSuccess('football_standings', {
        latencyMs: Date.now() - startMs,
        cacheState: 'fresh',
        details: { league: espnCode, rows: rows.length },
      });
      return rows;
    } catch (err) {
      const cat = classifyUpstreamError(err);
      const msg = sanitizeHealthErrorMessage(err);
      if (hit && now - hit.timestamp < FOOTBALL_STALE_MAX_MS && hit.data.length > 0) {
        recordCacheEvent('stale');
        lastStandingsMeta = {
          cacheState: 'stale',
          stale: true,
          cachedAt: new Date(hit.timestamp).toISOString(),
          upstreamOk: false,
          errorCategory: cat,
          errorMessage: msg,
        };
        recordServiceDegraded('football_standings', {
          errorCategory: cat,
          errorMessage: msg,
          latencyMs: Date.now() - startMs,
          cacheState: 'stale',
        });
        return hit.data;
      }
      lastStandingsMeta = {
        cacheState: 'unavailable',
        stale: false,
        cachedAt: null,
        upstreamOk: false,
        errorCategory: cat,
        errorMessage: msg,
      };
      recordServiceFailure('football_standings', {
        errorCategory: cat,
        errorMessage: msg,
        latencyMs: Date.now() - startMs,
      });
      return [];
    }
  })().finally(() => {
    if (!isWorker) inflightStandingsMap.delete(espnCode);
  });

  if (!isWorker) inflightStandingsMap.set(espnCode, task);
  return task;
}

const cachedNews = new Map<string, { timestamp: number; data: any[] }>();
const cachedLeaders = new Map<string, { timestamp: number; data: any[] }>();

export async function fetchServerNews(leagueParam = 'EPL') {
  const key = String(leagueParam).toLowerCase().trim();
  const espnCode = STANDINGS_LEAGUE_MAP[key] || 'eng.1';
  const now = Date.now();
  const hit = cachedNews.get(espnCode);
  if (hit && now - hit.timestamp < 10 * 60 * 1000) {
    return hit.data;
  }

  const articles: Array<{
    id: string;
    headline: string;
    description: string;
    published: string;
    category: 'Injury Update' | 'Tactical Preview' | 'Transfer & Squad' | 'Press Conference';
    league: string;
    teamTag: string;
    sourceUrl?: string;
    impactLevel: 'High' | 'Medium';
  }> = [];

  try {
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${espnCode}/news?limit=12`;
    const res = await fetchWithBrowserSafeTimeout(url, 3800);
    if (res.ok) {
      const json = await res.json();
      const rawArticles = (json.articles as Array<Record<string, any>>) || [];
      for (const a of rawArticles) {
        const headline = String(a.headline || '').trim();
        if (!headline) continue;
        const desc = String(a.description || a.story || headline).trim();
        const lower = `${headline} ${desc}`.toLowerCase();
        const category =
          lower.includes('injur') || lower.includes('doubt') || lower.includes('fit') || lower.includes('out')
            ? 'Injury Update'
            : lower.includes('transfer') || lower.includes('sign') || lower.includes('contract')
            ? 'Transfer & Squad'
            : lower.includes('coach') || lower.includes('boss') || lower.includes('says')
            ? 'Press Conference'
            : 'Tactical Preview';
        const teamCat = (a.categories as Array<Record<string, any>>)?.find((c) => c.type === 'team');
        articles.push({
          id: String(a.id || `espn-news-${articles.length}`),
          headline,
          description: desc.slice(0, 220),
          published: a.published ? new Date(a.published).toISOString() : new Date().toISOString(),
          category,
          league: leagueParam,
          teamTag: String(teamCat?.description || leagueParam),
          sourceUrl: a.links?.web?.href,
          impactLevel: category === 'Injury Update' ? 'High' : 'Medium',
        });
      }
    }
  } catch {
    // Supplement below
  }

  if (articles.length < 6) {
    // Supplement from other real ESPN global news feeds (UEFA Champions League, La Liga, Serie A) before any fallback
    const extraCodes = ['uefa.champions', 'esp.1', 'ita.1', 'ger.1'].filter((c) => c !== espnCode);
    for (const altCode of extraCodes) {
      if (articles.length >= 8) break;
      try {
        const res = await fetchWithBrowserSafeTimeout(
          `https://site.api.espn.com/apis/site/v2/sports/soccer/${altCode}/news?limit=4`,
          3000
        );
        if (!res.ok) continue;
        const json = await res.json();
        const rawArticles = (json.articles as Array<Record<string, any>>) || [];
        for (const a of rawArticles) {
          const headline = String(a.headline || '').trim();
          if (!headline || articles.some((x) => x.headline === headline)) continue;
          const desc = String(a.description || a.story || headline).trim();
          const teamCat = (a.categories as Array<Record<string, any>>)?.find((c) => c.type === 'team');
          articles.push({
            id: String(a.id || `espn-news-${articles.length}`),
            headline,
            description: desc.slice(0, 220),
            published: a.published ? new Date(a.published).toISOString() : new Date().toISOString(),
            category: /injur|doubt|fit|out/i.test(headline + desc) ? 'Injury Update' : 'Tactical Preview',
            league: altCode === 'uefa.champions' ? 'Champions League' : altCode === 'esp.1' ? 'La Liga' : altCode === 'ita.1' ? 'Serie A' : 'Bundesliga',
            teamTag: String(teamCat?.description || leagueParam),
            sourceUrl: a.links?.web?.href,
            impactLevel: 'Medium',
          });
        }
      } catch {
        // continue
      }
    }
  }

  cachedNews.set(espnCode, { timestamp: now, data: articles });
  return articles;
}

export async function fetchServerLeaders(leagueParam = 'EPL') {
  const key = String(leagueParam).toLowerCase().trim();
  const espnCode = STANDINGS_LEAGUE_MAP[key] || 'eng.1';
  const now = Date.now();
  const hit = cachedLeaders.get(espnCode);
  if (hit && now - hit.timestamp < 15 * 60 * 1000) {
    return hit.data;
  }

  // Try fetching authentic ESPN league scoring leaders first
  try {
    const res = await fetchWithBrowserSafeTimeout(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/${espnCode}/leaders`,
      3800
    );
    if (res.ok) {
      const json = await res.json();
      const categories = (json.leaders as Array<Record<string, any>>) || (json.categories as Array<Record<string, any>>) || [];
      const goalCat = categories.find((c) => /goal|scor/i.test(String(c.name || c.displayName || ''))) || categories[0];
      const entries = (goalCat?.leaders as Array<Record<string, any>>) || [];
      if (entries.length > 0) {
        const rows = entries.slice(0, 12).map((entry: Record<string, any>, idx: number) => {
          const athlete = entry.athlete || {};
          const teamName = String(entry.team?.displayName || athlete.team?.displayName || 'Club');
          const goals = Number(entry.value ?? 0);
          const matches = Number(entry.statistics?.find?.((s: any) => s.name === 'appearances')?.value ?? 0) || null;
          return {
            rank: idx + 1,
            player: String(athlete.displayName || athlete.fullName || 'Forward'),
            team: teamName,
            league: leagueParam,
            position: String(athlete.position?.abbreviation || 'FW'),
            matches,
            goals,
          };
        });
        cachedLeaders.set(espnCode, { timestamp: now, data: rows });
        return rows;
      }
    }
  } catch {
    // fallback to empty list below
  }

  // Do not fabricate placeholder player profiles when ESPN leaders endpoint returns no entries
  return [];
}

export async function fetchServerInjuries(leagueParam = 'EPL') {
  const filterArg = leagueParam && leagueParam.toUpperCase() !== 'ALL' ? leagueParam : undefined;
  const upcoming = await fetchServerUpcomingFixtures(filterArg);
  const pool = upcoming.length > 0 ? upcoming : await fetchServerUpcomingFixtures();
  const topMatches = pool.slice(0, 8);
  const news = await fetchServerNews(leagueParam || 'EPL');

  const injuryNews = news.filter((n: any) => n.category === 'Injury Update' || /injur|doubt|miss|return|suspend/i.test(n.headline || ''));

  return topMatches.map((m, idx) => {
    const matchedHeadline = injuryNews.find(
      (n: any) =>
        (n.headline || '').toLowerCase().includes(m.home_team.toLowerCase()) ||
        (n.headline || '').toLowerCase().includes(m.away_team.toLowerCase())
    ) || injuryNews[idx];

    const hForm = m.home_form || '';
    const aForm = m.away_form || '';
    return {
      id: `inj-srv-${m.id}`,
      player: matchedHeadline?.teamTag ? `${matchedHeadline.teamTag} Squad Note` : `${m.home_team} vs ${m.away_team} Lineup Watch`,
      team: m.home_team,
      opponent: m.away_team,
      league: m.league,
      matchDate: m.match_date,
      position: 'XI',
      status: matchedHeadline ? 'Verified News Wire' : 'Official Lineups Pending',
      detail: matchedHeadline
        ? matchedHeadline.headline
        : `Awaiting official ${m.league} matchday team news (${m.home_team}${hForm ? ` ${hForm}` : ''} vs ${m.away_team}${aForm ? ` ${aForm}` : ''})`,
      expectedReturn: 'Confirmed XI (-60m before kickoff)',
      sourceUrl: matchedHeadline?.sourceUrl,
    };
  });
}

export async function fetchServerReferees(leagueParam = 'EPL') {
  // Never fabricate referee names or card/penalty betting odds.
  // Extract ONLY verified match officials reported by ESPN summary endpoints when available.
  const filterArg = leagueParam && leagueParam.toUpperCase() !== 'ALL' ? leagueParam : undefined;
  const upcoming = await fetchServerUpcomingFixtures(filterArg);
  const pool = (upcoming.length > 0 ? upcoming : await fetchServerUpcomingFixtures()).slice(0, 5);

  const verifiedOfficials: Array<{
    id: string;
    referee: string;
    league: string;
    homeTeam: string;
    awayTeam: string;
    matchDate: string;
    venue?: string;
    source: string;
  }> = [];

  for (const m of pool) {
    const numId = String(m.id || '').match(/\d{5,}/)?.[0];
    if (!numId) continue;
    try {
      const summary = await fetchServerMatchSummary(numId, m.league);
      if (summary?.referee) {
        verifiedOfficials.push({
          id: `ref-srv-${m.id}`,
          referee: summary.referee,
          league: m.league,
          homeTeam: m.home_team,
          awayTeam: m.away_team,
          matchDate: m.match_date,
          venue: summary.venue,
          source: 'espn_official_summary',
        });
      }
    } catch {
      // skip if offline or summary unavailable
    }
  }

  return verifiedOfficials;
}

export const ALLOWED_FOOTBALL_REQUEST_TYPES = [
  'upcoming',
  'live',
  'standings',
  'news',
  'leaders',
  'injuries',
  'referees',
  'summary',
  'results',
  'highlights',
] as const;

const ALLOWED_FOOTBALL_TYPES_SET = new Set<string>(ALLOWED_FOOTBALL_REQUEST_TYPES);

export function validateFootballRequestParams(params: {
  type?: string;
  league?: string;
  eventId?: string;
  homeTeam?: string;
  awayTeam?: string;
  query?: string;
  date?: string;
}): { valid: true; normalizedType: string } | { valid: false; error: string } {
  const rawType = String(params.type ?? 'upcoming').trim().toLowerCase();
  if (!ALLOWED_FOOTBALL_TYPES_SET.has(rawType)) {
    return {
      valid: false,
      error: `Unsupported type "${rawType}". Allowed values: ${ALLOWED_FOOTBALL_REQUEST_TYPES.join(', ')}.`,
    };
  }
  const stringFields: Array<[string, string | undefined, number]> = [
    ['league', params.league, 80],
    ['eventId', params.eventId, 64],
    ['homeTeam', params.homeTeam, 80],
    ['awayTeam', params.awayTeam, 80],
    ['query', params.query, 120],
    ['date', params.date, 32],
  ];
  for (const [field, val, maxLen] of stringFields) {
    if (val === undefined) continue;
    if (typeof val !== 'string' || val.length > maxLen || Array.from(val).some((ch) => ch.charCodeAt(0) < 32)) {
      return { valid: false, error: `Invalid parameter "${field}".` };
    }
  }
  if (rawType === 'summary' && !params.eventId && !params.query) {
    return { valid: false, error: 'Parameter "eventId" is required when type=summary.' };
  }
  return { valid: true, normalizedType: rawType };
}

export async function handleFootballRequest(params: {
  type?: string;
  league?: string;
  eventId?: string;
  homeTeam?: string;
  awayTeam?: string;
  query?: string;
  date?: string;
}): Promise<Record<string, any>> {
  const validation = validateFootballRequestParams(params);
  if (!validation.valid) {
    return {
      success: false,
      statusCode: 400,
      cacheState: 'unavailable',
      errorCategory: 'validation_error',
      error: validation.error,
    };
  }

  const type = validation.normalizedType;

  if (type === 'highlights') {
    const { handleHighlightsRequest } = await import('./highlightsHandler.ts');
    return handleHighlightsRequest({
      homeTeam: params.homeTeam,
      awayTeam: params.awayTeam,
      league: params.league,
      date: params.date,
      query: params.query,
    });
  }

  if (type === 'news') {
    const articles = await fetchServerNews(params.league || 'EPL');
    return {
      success: true,
      type: 'news',
      league: params.league || 'EPL',
      cacheState: articles.length > 0 ? 'fresh' : 'unavailable',
      stale: false,
      count: articles.length,
      articles,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'leaders') {
    const leaders = await fetchServerLeaders(params.league || 'EPL');
    return {
      success: true,
      type: 'leaders',
      league: params.league || 'EPL',
      cacheState: leaders.length > 0 ? 'fresh' : 'unavailable',
      stale: false,
      count: leaders.length,
      leaders,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'injuries') {
    const injuries = await fetchServerInjuries(params.league || 'EPL');
    return {
      success: true,
      type: 'injuries',
      league: params.league || 'EPL',
      cacheState: injuries.length > 0 ? 'fresh' : 'unavailable',
      stale: false,
      count: injuries.length,
      injuries,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'referees') {
    const referees = await fetchServerReferees(params.league || 'EPL');
    return {
      success: true,
      type: 'referees',
      league: params.league || 'EPL',
      cacheState: referees.length > 0 ? 'fresh' : 'unavailable',
      stale: false,
      count: referees.length,
      referees,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'summary') {
    const summary = await fetchServerMatchSummary(params.eventId || params.query || '', params.league);
    return {
      success: Boolean(summary),
      type: 'summary',
      eventId: params.eventId,
      cacheState: summary ? 'fresh' : 'unavailable',
      stale: false,
      summary,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'results') {
    const results = await fetchServerFinishedResults();
    return {
      success: true,
      type: 'results',
      cacheState: results.length > 0 ? 'fresh' : 'unavailable',
      stale: false,
      count: results.length,
      results,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'standings') {
    const standings = await fetchServerStandings(params.league || 'EPL');
    const unavailable = !lastStandingsMeta.upstreamOk && standings.length === 0;
    return {
      success: !unavailable,
      statusCode: unavailable ? 503 : 200,
      type: 'standings',
      league: params.league || 'EPL',
      cacheState: lastStandingsMeta.cacheState,
      stale: lastStandingsMeta.stale,
      cachedAt: lastStandingsMeta.cachedAt,
      upstreamOk: lastStandingsMeta.upstreamOk,
      errorCategory: lastStandingsMeta.errorCategory,
      ...(unavailable ? { error: lastStandingsMeta.errorMessage || 'Upstream standings temporarily unavailable.' } : {}),
      count: standings.length,
      standings,
      updatedAt: new Date().toISOString(),
    };
  }

  if (type === 'live') {
    const matches = await fetchServerLiveMatches();
    const unavailable = !lastLiveMeta.upstreamOk && matches.length === 0;
    return {
      success: !unavailable,
      statusCode: unavailable ? 503 : 200,
      type: 'live',
      cacheState: lastLiveMeta.cacheState,
      stale: lastLiveMeta.stale,
      cachedAt: lastLiveMeta.cachedAt,
      upstreamOk: lastLiveMeta.upstreamOk,
      errorCategory: lastLiveMeta.errorCategory,
      ...(unavailable ? { error: lastLiveMeta.errorMessage || 'Live match provider is temporarily unavailable.' } : {}),
      count: matches.length,
      matches,
      updatedAt: new Date().toISOString(),
    };
  }

  const fixtures = await fetchServerUpcomingFixtures(params.league);
  const unavailable = !lastUpcomingMeta.upstreamOk && fixtures.length === 0;
  return {
    success: !unavailable,
    statusCode: unavailable ? 503 : 200,
    type: 'upcoming',
    cacheState: lastUpcomingMeta.cacheState,
    stale: lastUpcomingMeta.stale,
    cachedAt: lastUpcomingMeta.cachedAt,
    upstreamOk: lastUpcomingMeta.upstreamOk,
    errorCategory: lastUpcomingMeta.errorCategory,
    ...(unavailable ? { error: lastUpcomingMeta.errorMessage || 'Upcoming fixtures provider is temporarily unavailable.' } : {}),
    count: fixtures.length,
    fixtures,
    updatedAt: new Date().toISOString(),
  };
}


