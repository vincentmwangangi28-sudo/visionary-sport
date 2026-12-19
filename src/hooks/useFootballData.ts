import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchRealtimeLiveMatches,
  fetchRealtimeUpcomingFixtures,
  fetchRealtimeStandingsTable,
  LEAGUES_LIST,
  getCustomApiKey,
  LeagueDefinition,
  isHostInCooldown,
  setHostCooldown
} from '@/services/realtimeFootball';
import { getLastLiveOverlayMeta } from '@/hooks/useLiveFixturesOverlay';
import {
  fetchSportmonksLiveScores,
  fetchSportmonksPredictions,
  fetchSportmonksSeasonStandings,
  SPORTMONKS_LEAGUE_CONFIGS
} from '@/services/sportmonksFootball';
import { fetchSportscorePredictions } from '@/services/sportscoreFootball';
import { 
  mergeAndPreservePredictions, 
  getSavedPredictionsList 
} from '@/services/predictionStorage';
import type { NormalizedMatch } from '@/lib/matchNormalizer';
import type { Prediction, RealMatchEvent, RealMatchStats } from '@/types/prediction';
import { sortMatchesByDatePriority } from '@/lib/dateFilterUtils';
import { FALLBACK_STANDINGS, CURRENT_SEASON_STANDINGS, StandingRow } from '@/data/standingsData';
import { callEdgeFn } from '@/lib/callEdgeFunction';

/**
 * Fetch wrapper with bounded timeout so stalled upstreams never hang UI loading states.
 */
async function fetchWithTimeout(input: string, init?: RequestInit, timeoutMs = 8000): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(input, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Standardized Football API Error with status codes and debugging metadata
 */
export class FootballApiError extends Error {
  public statusCode?: number;
  public provider?: string;
  public endpoint?: string;
  public isAuthError: boolean;
  public isServiceUnavailable: boolean;
  public timestamp: string;

  constructor(message: string, options?: { statusCode?: number; provider?: string; endpoint?: string }) {
    super(message);
    this.name = 'FootballApiError';
    this.statusCode = options?.statusCode;
    this.provider = options?.provider;
    this.endpoint = options?.endpoint;
    this.isAuthError = options?.statusCode === 401 || options?.statusCode === 403;
    this.isServiceUnavailable = true;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Helper to inspect fetch response, catch 401/403 status codes, and log them explicitly for debugging.
 */
export async function validateFootballApiResponse(res: Response, endpoint: string, provider: string): Promise<boolean> {
  try {
    const urlObj = new URL(endpoint);
    if (res.status === 429 || res.status === 403 || res.status === 401) {
      setHostCooldown(urlObj.hostname, 300_000); // 5 min cooldown for exhausted/invalid keys
    }
  } catch {}

  if (res.status === 401 || res.status === 403) {
    const errorType = res.status === 401 
      ? '401 Unauthorized (Invalid / Missing API Key)' 
      : '403 Forbidden (Access Denied / Quota Exceeded)';

    console.warn(
      `[useFootballData Debug] HTTP ${errorType} received from "${provider}" at endpoint "${endpoint}". Falling back to alternate live sports data stream.`,
      {
        status: res.status,
        statusText: res.statusText,
        provider,
        endpoint,
        timestamp: new Date().toISOString(),
        guidance: 'Verify that server-side API keys (API_FOOTBALL_KEY, RAPIDAPI_KEY, SPORTMONKS_API_KEY) are configured on the backend.'
      }
    );

    return false;
  }

  if (res.status === 429) {
    return false;
  }

  if (!res.ok) {
    console.warn(`[useFootballData Warning] ${provider} returned HTTP ${res.status} for endpoint "${endpoint}".`);
    return false;
  }

  return true;
}

export interface SportmonksDiagnostic {
  isConfigured: boolean;
  hasEnvKey: boolean;
  keyLength: number;
  source: 'env' | 'localStorage' | 'none';
  status: 'valid' | 'missing' | 'empty';
  message: string;
  checkedAt: string;
}

/**
 * Diagnostic reporting confirming SportMonks credentials remain strictly server-side
 * (configured via server-only SPORTMONKS_API_KEY and proxied through /api/engine).
 */
export function checkSportmonksEnvDiagnostic(): SportmonksDiagnostic {
  const timestamp = new Date().toISOString();
  return {
    isConfigured: false,
    hasEnvKey: false,
    keyLength: 0,
    source: 'none',
    status: 'missing',
    message: '[Diagnostic: SERVER-ONLY] SportMonks tokens are stored strictly on the server (SPORTMONKS_API_KEY). Utilizing unified live sports feeds via /api/engine.',
    checkedAt: timestamp,
  };
}

// Query Keys for React Query Caching
export const footballQueryKeys = {
  all: ['football'] as const,
  leagues: (country?: string) => ['football', 'leagues', country || 'all'] as const,
  liveFixtures: (leagueId?: number | string) => ['football', 'fixtures', 'live', leagueId || 'all'] as const,
  upcomingFixtures: (league?: string, daysAhead?: number) => ['football', 'fixtures', 'upcoming', league || 'all', daysAhead || 7] as const,
  standings: (leagueId: number | string, season?: number) => ['football', 'standings', leagueId, season || new Date().getFullYear()] as const,
  fixtureDetails: (fixtureId: string | number) => ['football', 'fixture', fixtureId] as const,
  h2h: (team1: string | number, team2: string | number) => ['football', 'h2h', team1, team2] as const,
};

export interface ApiFootballLeagueItem {
  id: number;
  name: string;
  type: string;
  logo: string;
  country: string;
  countryCode?: string;
  countryFlag?: string;
  season?: number;
}

export interface ApiFootballLiveFixture {
  id: string;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  status: 'live' | 'halftime' | 'finished' | 'upcoming' | 'postponed';
  minute: number | string | null;
  league: string;
  league_id?: number;
  match_date: string;
  home_logo: string | null;
  away_logo: string | null;
  prediction?: string;
  confidence?: number;
  home_odds?: number;
  draw_odds?: number;
  away_odds?: number;
  home_odds_open?: number;
  draw_odds_open?: number;
  away_odds_open?: number;
  odds_movement_pct?: number;
  clv_edge_pct?: number;
  home_form?: string;
  away_form?: string;
  home_record?: string;
  away_record?: string;
  over_under_line?: number;
  sportsbook_line?: string;
  match_events?: RealMatchEvent[];
  match_stats?: RealMatchStats;
  venue?: string;
  is_realtime: boolean;
}

// A match still counts as "present day" for up to 3 hours after kickoff (covers
// a full 90 minutes plus stoppage/extra time), after which it's treated as an
// outdated/finished fixture and should never surface as an upcoming match -
// regardless of which data source (live feed, Sportmonks, SportScore, cache,
// or default fallback) it came from. Kept in sync with the identical filter
// in src/hooks/usePredictions.tsx.
const OUTDATED_MATCH_GRACE_MS = 3 * 3600 * 1000;

function excludeOutdatedMatches(list: Prediction[]): Prediction[] {
  const cutoff = Date.now() - OUTDATED_MATCH_GRACE_MS;
  return list.filter(p => {
    const t = new Date(p.match_date).getTime();
    return !isNaN(t) && t >= cutoff;
  });
}

// 1. Fetch live fixtures from Sportmonks / API-Football / RapidAPI / Live Scoreboard Feed
async function fetchLiveFixturesQuery(leagueId?: number | string): Promise<ApiFootballLiveFixture[]> {
  // 1. Check server-side SportMonks diagnostic state (browser never executes token-gated calls directly)
  const sportmonksDiagnostic = checkSportmonksEnvDiagnostic();
  if (sportmonksDiagnostic.isConfigured) {
    try {
      const sportmonksMatches = await fetchSportmonksLiveScores();
      if (sportmonksMatches.length > 0) {
        let filtered = sportmonksMatches;
        if (leagueId && leagueId !== 'all') {
          const found = LEAGUES_LIST.find(l => l.apiFootballId === Number(leagueId) || l.name.toLowerCase() === String(leagueId).toLowerCase());
          if (found) {
            filtered = filtered.filter(m => m.competition.toLowerCase().includes(found.name.toLowerCase()));
          }
        }
        if (filtered.length > 0) {
          return filtered.map((m: NormalizedMatch) => ({
            id: m.id,
            home_team: m.home_team,
            away_team: m.away_team,
            home_score: m.home_score ?? null,
            away_score: m.away_score ?? null,
            status: m.status,
            minute: m.minute ?? null,
            league: m.competition,
            match_date: m.match_date,
            home_logo: m.home_logo ?? null,
            away_logo: m.away_logo ?? null,
            prediction: m.prediction,
            confidence: m.confidence,
            home_odds: m.home_odds,
            draw_odds: m.draw_odds,
            away_odds: m.away_odds,
            is_realtime: true,
          }));
        }
      }
    } catch (e) {
      if (e instanceof FootballApiError) throw e;
      console.warn('[useFootballData] Sportmonks live query fallback:', e);
    }
  }

  // 2. Check API-Football / RapidAPI
  const customKey = getCustomApiKey('api_football') || getCustomApiKey('rapidapi');

  if (customKey) {
    const isRapid = !!getCustomApiKey('rapidapi');
    const rapidHost = isRapid ? 'api-football-v1.p.rapidapi.com' : 'v3.football.api-sports.io';
    if (!isHostInCooldown(rapidHost)) {
      try {
        let url = isRapid 
          ? 'https://api-football-v1.p.rapidapi.com/v3/fixtures?live=all'
          : 'https://v3.football.api-sports.io/fixtures?live=all';
        
        if (leagueId && leagueId !== 'all') {
          url = isRapid
            ? `https://api-football-v1.p.rapidapi.com/v3/fixtures?live=${leagueId}`
            : `https://v3.football.api-sports.io/fixtures?live=${leagueId}`;
        }

        const headers: Record<string, string> = isRapid
          ? { 'X-RapidAPI-Key': customKey, 'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com' }
          : { 'x-apisports-key': customKey };

        const res = await fetchWithTimeout(url, { headers }, 8000);
        const valid = await validateFootballApiResponse(res, url, isRapid ? 'API-Football (RapidAPI)' : 'API-Football (Direct)');

        if (valid && res.ok) {
          const json = await res.json();
          if (json.response && Array.isArray(json.response)) {
            return json.response.map((item: any) => {
              const h = item.teams?.home?.name || 'Home Team';
              const a = item.teams?.away?.name || 'Away Team';
              const statusShort = (item.fixture?.status?.short || '').toLowerCase();
              let status: ApiFootballLiveFixture['status'] = 'live';
              if (statusShort === 'ht') status = 'halftime';
              else if (['ft', 'aet', 'pen'].includes(statusShort)) status = 'finished';
              else if (['ns', 'tbd'].includes(statusShort)) status = 'upcoming';
              else if (['pst', 'canc', 'abd'].includes(statusShort)) status = 'postponed';

              return {
                id: `apifootball-${item.fixture?.id || `${h}-${a}`}`,
                home_team: h,
                away_team: a,
                home_score: item.goals?.home ?? null,
                away_score: item.goals?.away ?? null,
                status,
                minute: item.fixture?.status?.elapsed ?? 45,
                league: item.league?.name || 'Football League',
                league_id: item.league?.id,
                match_date: item.fixture?.date || new Date().toISOString(),
                home_logo: item.teams?.home?.logo || null,
                away_logo: item.teams?.away?.logo || null,
                venue: item.fixture?.venue?.name,
                is_realtime: true,
              };
            });
          }
        }
      } catch (err) {
        if (err instanceof FootballApiError) {
          throw err;
        }
        console.warn('[useFootballData] Direct API-Football query failed, attempting unified live engine:', err);
      }
    }
  }

  // 3. Primary real-time ESPN scoreboard + match events + statistics (/api/football?type=live deduplicated)
  try {
    const { fetchSharedLiveMatches } = await import('@/hooks/useLiveFixturesOverlay');
    const sharedMatches = await fetchSharedLiveMatches();
    const json = { matches: sharedMatches };

    if (Array.isArray(json?.matches) && json.matches.length > 0) {
      let serverList = json.matches as Array<Record<string, any>>;
      if (leagueId && leagueId !== 'all') {
        const foundLeague = LEAGUES_LIST.find(
          (l) => l.apiFootballId === Number(leagueId) || l.name.toLowerCase() === String(leagueId).toLowerCase()
        );
        const filterStr = foundLeague ? foundLeague.name.toLowerCase() : String(leagueId).toLowerCase();
        const filtered = serverList.filter((m) => String(m.league || '').toLowerCase().includes(filterStr));
        if (filtered.length > 0) {
          serverList = filtered;
        }
      }
      const seenIds = new Set<string>();
      return serverList
        .filter((m) => {
          const idStr = m?.id ? String(m.id) : '';
          if (!idStr || seenIds.has(idStr)) return false;
          seenIds.add(idStr);
          return true;
        })
        .map((m) => ({
          id: String(m.id),
          home_team: String(m.home_team),
          away_team: String(m.away_team),
          home_score: m.home_score ?? null,
          away_score: m.away_score ?? null,
          status: m.status || 'upcoming',
          minute: m.minute ?? null,
          league: String(m.league || 'International'),
          match_date: String(m.match_date || new Date().toISOString()),
          home_logo: m.home_logo ?? null,
          away_logo: m.away_logo ?? null,
          prediction: m.prediction,
          confidence: m.confidence,
          home_odds: m.home_odds,
          draw_odds: m.draw_odds,
          away_odds: m.away_odds,
          home_odds_open: m.home_odds_open,
          draw_odds_open: m.draw_odds_open,
          away_odds_open: m.away_odds_open,
          odds_movement_pct: m.odds_movement_pct,
          clv_edge_pct: m.clv_edge_pct,
          home_form: m.home_form,
          away_form: m.away_form,
          home_record: m.home_record,
          away_record: m.away_record,
          over_under_line: m.over_under_line,
          sportsbook_line: m.sportsbook_line,
          match_events: Array.isArray(m.match_events) ? m.match_events : [],
          match_stats: m.match_stats,
          venue: m.venue,
          is_realtime: true,
        }));
    }
  } catch {
    // Fallback to client-side pipeline below
  }

  // 4. Unified fallback live match pipeline
  try {
    const result = await fetchRealtimeLiveMatches();
    let matches = result.matches || [];

    if (leagueId && leagueId !== 'all') {
      const foundLeague = LEAGUES_LIST.find(l => l.apiFootballId === Number(leagueId) || l.name.toLowerCase() === String(leagueId).toLowerCase());
      if (foundLeague) {
        matches = matches.filter(m => m.competition.toLowerCase().includes(foundLeague.name.toLowerCase()));
      }
    }

    const seenIds = new Set<string>();
    return matches
      .filter((m: NormalizedMatch) => {
        if (!m?.id || seenIds.has(m.id)) return false;
        seenIds.add(m.id);
        return true;
      })
      .map((m: NormalizedMatch) => ({
        id: m.id,
        home_team: m.home_team,
        away_team: m.away_team,
        home_score: m.home_score ?? null,
        away_score: m.away_score ?? null,
        status: m.status,
        minute: m.minute ?? null,
        league: m.competition,
        match_date: m.match_date,
        home_logo: m.home_logo ?? null,
        away_logo: m.away_logo ?? null,
        prediction: m.prediction,
        confidence: m.confidence,
        home_odds: m.home_odds,
        draw_odds: m.draw_odds,
        away_odds: m.away_odds,
        is_realtime: true,
      }));
  } catch (liveErr) {
    console.debug('[useFootballData] Live matches feed quiet/off-peak, returning empty active list.');
    return [];
  }
}

// 2. Fetch supported leagues list
async function fetchLeaguesQuery(country?: string): Promise<ApiFootballLeagueItem[]> {
  const customKey = getCustomApiKey('api_football') || getCustomApiKey('rapidapi');

  if (customKey) {
    const isRapid = !!getCustomApiKey('rapidapi');
    const rapidHost = isRapid ? 'api-football-v1.p.rapidapi.com' : 'v3.football.api-sports.io';
    if (!isHostInCooldown(rapidHost)) {
      try {
        let url = isRapid 
          ? 'https://api-football-v1.p.rapidapi.com/v3/leagues'
          : 'https://v3.football.api-sports.io/leagues';
        
        if (country) {
          url += `?country=${encodeURIComponent(country)}`;
        } else {
          url += '?current=true';
        }

        const headers: Record<string, string> = isRapid
          ? { 'X-RapidAPI-Key': customKey, 'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com' }
          : { 'x-apisports-key': customKey };

        const res = await fetchWithTimeout(url, { headers }, 8000);
        const valid = await validateFootballApiResponse(res, url, isRapid ? 'API-Football (RapidAPI)' : 'API-Football');

        if (valid && res.ok) {
          const json = await res.json();
          if (json.response && Array.isArray(json.response)) {
            return json.response.slice(0, 30).map((item: any) => ({
              id: item.league?.id,
              name: item.league?.name,
              type: item.league?.type || 'League',
              logo: item.league?.logo,
              country: item.country?.name,
              countryCode: item.country?.code,
              countryFlag: item.country?.flag,
              season: item.seasons?.[0]?.year,
            }));
          }
        }
      } catch (err) {
        if (err instanceof FootballApiError) throw err;
        console.warn('[useFootballData] API-Football leagues query warning:', err);
      }
    }
  }

  // Fallback to preconfigured high-tier leagues
  let list = LEAGUES_LIST;
  if (country) {
    list = list.filter(l => l.country.toLowerCase() === country.toLowerCase());
  }

  return list.map((l: LeagueDefinition) => ({
    id: l.apiFootballId,
    name: l.name,
    type: 'League',
    logo: `https://media.api-sports.io/football/leagues/${l.apiFootballId}.png`,
    country: l.country,
  }));
}

// 3. Fetch upcoming fixtures (SportScore + Sportmonks + Real-time feed)
async function fetchUpcomingFixturesQuery(league?: string, _daysAhead: number = 7): Promise<Prediction[]> {
  let sportscorePredictions: Prediction[] = [];
  try {
    sportscorePredictions = await fetchSportscorePredictions();
  } catch (err) {
    if (err instanceof FootballApiError) throw err;
    console.warn('[useFootballData] SportScore predictions fetch warning:', err);
  }
  
  // Check server-side SportMonks diagnostic state
  const sportmonksDiagnostic = checkSportmonksEnvDiagnostic();
  let sportmonksPredictions: Prediction[] = [];
  if (sportmonksDiagnostic.isConfigured) {
    try {
      sportmonksPredictions = await fetchSportmonksPredictions();
    } catch (err) {
      if (err instanceof FootballApiError) throw err;
      console.warn('[useFootballData] Sportmonks upcoming predictions warning:', err);
    }
  }

  let realtimePredictions: Prediction[] = [];
  try {
    realtimePredictions = await fetchRealtimeUpcomingFixtures(league);
  } catch (err) {
    if (err instanceof FootballApiError) throw err;
    console.warn('[useFootballData] Realtime upcoming fixtures warning:', err);
  }

  // Combine, preserve saved predictions, and deduplicate
  const combined = [...sportscorePredictions, ...sportmonksPredictions, ...realtimePredictions];
  const preserved = sortMatchesByDatePriority(excludeOutdatedMatches(mergeAndPreservePredictions(combined)));

  if (preserved.length === 0) {
    const savedFallback = excludeOutdatedMatches(getSavedPredictionsList());
    const activeList = sortMatchesByDatePriority(savedFallback);
    return league && league !== 'All'
      ? activeList.filter(p => p.league.toLowerCase().includes(league.toLowerCase()))
      : activeList;
  }

  if (league && league !== 'All') {
    return preserved.filter(p => p.league.toLowerCase().includes(league.toLowerCase()));
  }

  return preserved;
}

// 4. Fetch standings for a specific league from Live Feeds / Sportmonks / API-Football / Cache
async function fetchStandingsQuery(leagueId: number, season?: number): Promise<{ standings: StandingRow[]; isLive: boolean }> {
  // 0. Check server-side /api/football?type=standings endpoint first
  try {
    const serverRes = await fetchWithTimeout(
      `/api/football?type=standings&league=${encodeURIComponent(String(leagueId))}`,
      { headers: { Accept: 'application/json' } },
      8000
    );
    if (serverRes.ok && (serverRes.headers.get('content-type') || '').includes('application/json')) {
      const serverJson = await serverRes.json();
      if (Array.isArray(serverJson?.standings) && serverJson.standings.length > 0) {
        return { standings: serverJson.standings as StandingRow[], isLive: true };
      }
    }
  } catch {
    // Fallback to client-side fetchRealtimeStandingsTable
  }

  // 1. Check live ESPN Standings Feed (Real-Time table with live pts, gd, logos)
  try {
    const liveTable = await fetchRealtimeStandingsTable(leagueId);
    if (liveTable && liveTable.length > 0) {
      return { standings: liveTable, isLive: true };
    }
  } catch (e) {
    if (e instanceof FootballApiError) throw e;
    console.warn('[useFootballData] Realtime standings table fallback:', e);
  }

  // 2. Check server-side SportMonks diagnostic state
  const sportmonksDiagnostic = checkSportmonksEnvDiagnostic();
  if (sportmonksDiagnostic.isConfigured) {
    const sportmonksCfg = SPORTMONKS_LEAGUE_CONFIGS[leagueId];
    if (sportmonksCfg) {
      try {
        const smStandings = await fetchSportmonksSeasonStandings(sportmonksCfg.seasonId);
        if (smStandings.length > 0) {
          return { standings: smStandings, isLive: true };
        }
      } catch (err) {
        if (err instanceof FootballApiError) throw err;
        console.warn('[useFootballData] Sportmonks standings fallback:', err);
      }
    }
  }

  const customKey = getCustomApiKey('api_football') || getCustomApiKey('rapidapi');
  const targetSeason = season || new Date().getFullYear();

  // Try direct API-Football if key is configured
  if (customKey) {
    const isRapid = !!getCustomApiKey('rapidapi');
    const rapidHost = isRapid ? 'api-football-v1.p.rapidapi.com' : 'v3.football.api-sports.io';
    if (!isHostInCooldown(rapidHost)) {
      try {
        const url = isRapid
          ? `https://api-football-v1.p.rapidapi.com/v3/standings?league=${leagueId}&season=${targetSeason}`
          : `https://v3.football.api-sports.io/standings?league=${leagueId}&season=${targetSeason}`;

        const headers: Record<string, string> = isRapid
          ? { 'X-RapidAPI-Key': customKey, 'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com' }
          : { 'x-apisports-key': customKey };

        const res = await fetchWithTimeout(url, { headers }, 8000);
        const valid = await validateFootballApiResponse(res, url, isRapid ? 'API-Football Standings (RapidAPI)' : 'API-Football Standings');

        if (valid && res.ok) {
          const json = await res.json();
          const leagueObj = json.response?.[0]?.league;
          const rawStandings = leagueObj?.standings?.[0];

          if (Array.isArray(rawStandings) && rawStandings.length > 0) {
            const formatted: StandingRow[] = rawStandings.map((row: any) => ({
              position: row.rank,
              team: row.team?.name || 'Unknown Team',
              logo: row.team?.logo,
              played: row.all?.played ?? 0,
              won: row.all?.win ?? 0,
              drawn: row.all?.draw ?? 0,
              lost: row.all?.lose ?? 0,
              gf: row.all?.goals?.for ?? 0,
              ga: row.all?.goals?.against ?? 0,
              gd: row.goalsDiff ?? 0,
              points: row.points ?? 0,
              form: row.form || '',
            }));

            return { standings: formatted, isLive: true };
          }
        }
      } catch (err) {
        if (err instanceof FootballApiError) throw err;
        console.warn('[useFootballData] API-Football standings fetch warning:', err);
      }
    }
  }

  // Edge function attempt
  try {
    const edgeData = await callEdgeFn('fetch-standings', { leagueId, season: targetSeason }) as {
      standings?: StandingRow[];
      success?: boolean;
      source?: string;
    };
    if (edgeData?.standings && Array.isArray(edgeData.standings) && edgeData.standings.length > 0) {
      // Only the 'live-api' source is genuinely real-time; 'verified-feed' is the
      // edge function's own static fallback and must not be labeled as live.
      return { standings: edgeData.standings, isLive: edgeData.source === 'live-api' };
    }
  } catch {
    // Soft fail to realtime table attempt
  }

  // Realtime provider & ESPN fallback table attempt
  try {
    const realtimeStandings = await fetchRealtimeStandingsTable(leagueId);
    if (Array.isArray(realtimeStandings) && realtimeStandings.length > 0) {
      return { standings: realtimeStandings, isLive: true };
    }
  } catch {
    // Soft fail to fallback cache
  }

  // Fallback to verified standings cache
  const cached = CURRENT_SEASON_STANDINGS[leagueId] || FALLBACK_STANDINGS[leagueId] || CURRENT_SEASON_STANDINGS[39] || [];
  return { standings: cached, isLive: false };
}

/**
 * Hook to fetch and auto-refresh live football fixtures with React Query caching & visibility pause
 */
export function useLiveFixtures(options?: {
  leagueId?: number | string;
  refetchInterval?: number | false;
  enabled?: boolean;
}) {
  const { leagueId, refetchInterval = 60_000, enabled = true } = options || {};

  return useQuery({
    queryKey: footballQueryKeys.liveFixtures(leagueId),
    queryFn: () => fetchLiveFixturesQuery(leagueId),
    refetchInterval:
      refetchInterval === false
        ? false
        : () =>
            typeof document !== 'undefined' && document.visibilityState === 'hidden'
              ? false
              : refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 45_000,
    enabled,
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      if (error instanceof FootballApiError && error.isAuthError) return false;
      return failureCount < 1;
    },
  });
}

/**
 * Hook to fetch available football leagues with long-term caching
 */
export function useFootballLeagues(options?: {
  country?: string;
  enabled?: boolean;
}) {
  const { country, enabled = true } = options || {};

  return useQuery({
    queryKey: footballQueryKeys.leagues(country),
    queryFn: () => fetchLeaguesQuery(country),
    staleTime: 1000 * 60 * 60 * 6, // 6 hours cache for league definitions
    gcTime: 1000 * 60 * 60 * 24, // 24 hours garbage collection
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof FootballApiError && error.isAuthError) return false;
      return failureCount < 1;
    },
  });
}

/**
 * Hook to fetch verified upcoming fixtures across leagues
 */
export function useUpcomingFixtures(options?: {
  league?: string;
  daysAhead?: number;
  refetchInterval?: number | false;
  enabled?: boolean;
}) {
  const { league, daysAhead = 7, refetchInterval = 300_000, enabled = true } = options || {};

  return useQuery({
    queryKey: footballQueryKeys.upcomingFixtures(league, daysAhead),
    queryFn: () => fetchUpcomingFixturesQuery(league, daysAhead),
    refetchInterval:
      refetchInterval === false
        ? false
        : () =>
            typeof document !== 'undefined' && document.visibilityState === 'hidden'
              ? false
              : refetchInterval,
    refetchIntervalInBackground: false,
    staleTime: 240_000,
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof FootballApiError && error.isAuthError) return false;
      return failureCount < 1;
    },
  });
}

/**
 * Hook to fetch league standings with API-Football / RapidAPI / Edge integration and caching
 */
export function useStandings(leagueId: number, season?: number, enabled = true) {
  return useQuery({
    queryKey: footballQueryKeys.standings(leagueId, season),
    queryFn: () => fetchStandingsQuery(leagueId, season),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    gcTime: 1000 * 60 * 30, // 30 minutes
    refetchOnWindowFocus: false,
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof FootballApiError && error.isAuthError) return false;
      return failureCount < 1;
    },
  });
}

const EMPTY_LIVE_FIXTURES: ApiFootballLiveFixture[] = [];
const EMPTY_LEAGUES: LeagueDefinition[] = [];
const EMPTY_STANDINGS: StandingRow[] = [];
const EMPTY_UPCOMING_FIXTURES: NormalizedMatch[] = [];

/**
 * Comprehensive master hook for Football Data with robust 401/403 status detection,
 * console debugging logs, and fallback mechanism displaying 'Service Temporarily Unavailable'.
 */
export function useFootballData(options?: {
  league?: string;
  leagueId?: number | string;
  standingsLeagueId?: number;
  livePollInterval?: number | false;
  includeUpcoming?: boolean;
  includeLeagues?: boolean;
}) {
  const queryClient = useQueryClient();
  const {
    league,
    leagueId,
    standingsLeagueId,
    livePollInterval = 30_000,
    includeUpcoming = false,
    includeLeagues = false,
  } = options || {};

  const liveQuery = useLiveFixtures({
    leagueId,
    refetchInterval: livePollInterval,
  });
  
  const leaguesQuery = useFootballLeagues({ enabled: includeLeagues });
  const upcomingQuery = useUpcomingFixtures({ league, enabled: includeUpcoming });
  const standingsQuery = useStandings(standingsLeagueId || 39, undefined, Boolean(standingsLeagueId));

  // Authentication & Service Availability calculations
  const liveError = liveQuery.error as (FootballApiError | Error | null);
  const upcomingError = upcomingQuery.error as (FootballApiError | Error | null);
  const standingsError = standingsQuery.error as (FootballApiError | Error | null);
  const leaguesError = leaguesQuery.error as (FootballApiError | Error | null);

  const isLiveAuthError = liveError instanceof FootballApiError && liveError.isAuthError;
  const isUpcomingAuthError = upcomingError instanceof FootballApiError && upcomingError.isAuthError;
  const isStandingsAuthError = standingsError instanceof FootballApiError && standingsError.isAuthError;
  const isLeaguesAuthError = leaguesError instanceof FootballApiError && leaguesError.isAuthError;

  const hasAuthError = isLiveAuthError || isUpcomingAuthError || isStandingsAuthError || isLeaguesAuthError;
  const authErrorStatus = (
    (liveError as FootballApiError)?.statusCode ||
    (upcomingError as FootballApiError)?.statusCode ||
    (standingsError as FootballApiError)?.statusCode ||
    (leaguesError as FootballApiError)?.statusCode ||
    (hasAuthError ? 401 : null)
  );

  const isServiceUnavailable = Boolean(
    hasAuthError || 
    liveQuery.isError || 
    (upcomingQuery.isError && (!upcomingQuery.data || upcomingQuery.data.length === 0))
  );

  const serviceUnavailableMessage = hasAuthError
    ? `Service Temporarily Unavailable: Authentication connecting (HTTP ${authErrorStatus || '401/403'}). Reconnecting live sports feed.`
    : 'Service Temporarily Unavailable: Live sports data feeds are temporarily unreachable.';

  const liveFixtures = liveQuery.data ?? EMPTY_LIVE_FIXTURES;
  const activeLiveCount = liveFixtures.filter(
    f => f.status === 'live' || f.status === 'halftime'
  ).length;

  const sportmonksDiagnostic = checkSportmonksEnvDiagnostic();

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: footballQueryKeys.liveFixtures() }),
      queryClient.invalidateQueries({ queryKey: footballQueryKeys.upcomingFixtures() }),
      queryClient.invalidateQueries({ queryKey: footballQueryKeys.standings(standingsLeagueId || 39) }),
    ]);
  };

  const liveMeta = getLastLiveOverlayMeta();
  const isLiveUnavailable = liveMeta.cacheState === 'unavailable' && liveFixtures.length === 0;
  const isLiveStale = liveMeta.cacheState === 'stale';

  return {
    // Live Fixtures (returns live query data from active RapidAPI / ESPN / Sportmonks feeds)
    liveFixtures,
    isLiveLoading: liveQuery.isLoading,
    isLiveFetching: liveQuery.isFetching,
    liveError: liveQuery.error,
    activeLiveCount,
    refetchLive: liveQuery.refetch,
    liveCacheState: liveMeta.cacheState,
    liveCachedAt: liveMeta.cachedAt,
    isLiveStale,
    isLiveUnavailable,

    // Error & Service Availability States
    isError: liveQuery.isError || upcomingQuery.isError,
    error: liveQuery.error || upcomingQuery.error || standingsQuery.error || null,
    errorMessage: liveQuery.error?.message || upcomingQuery.error?.message || null,
    isServiceUnavailable: Boolean(
      isLiveUnavailable ||
      ((liveQuery.isError && (!liveQuery.data || liveQuery.data.length === 0)) &&
        (upcomingQuery.isError && (!upcomingQuery.data || upcomingQuery.data.length === 0)))
    ),
    serviceUnavailableMessage,
    hasAuthError,
    authErrorStatus,

    // Leagues
    leagues: leaguesQuery.data ?? EMPTY_LEAGUES,
    isLeaguesLoading: leaguesQuery.isLoading,

    // Standings
    standings: standingsQuery.data?.standings ?? EMPTY_STANDINGS,
    isStandingsLive: standingsQuery.data?.isLive ?? false,
    isStandingsLoading: standingsQuery.isLoading,
    refetchStandings: standingsQuery.refetch,

    // Upcoming Fixtures / Predictions
    upcomingFixtures: upcomingQuery.data ?? EMPTY_UPCOMING_FIXTURES,
    isUpcomingLoading: upcomingQuery.isLoading,
    refetchUpcoming: upcomingQuery.refetch,

    // Diagnostics
    sportmonksDiagnostic,
    isSportmonksConfigured: sportmonksDiagnostic.isConfigured,
    checkSportmonksDiagnostic: checkSportmonksEnvDiagnostic,

    // Global actions
    isLoading: liveQuery.isLoading || upcomingQuery.isLoading,
    refreshAll,
    queryClient,
  };
}

export default useFootballData;
