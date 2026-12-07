/**
 * Central Football Data Engine (Server-Side)
 *
 * Single authoritative backend engine managing all football data domains:
 * - Competitions & Seasons (incl. Kenyan Premier League & CAF)
 * - Upcoming Fixtures, Live Scores & Completed Results
 * - League Standings & League-wide Statistical Aggregates
 * - Deep Match Centre (Boxscore Stats, Events, Lineups, Commentary, H2H)
 * - Dynamic Team Analytics & Team Profiles
 * - Player Search & Player Profiles (API-Football when configured + Live Event Aggregation)
 * - Historical Match Records & Engine Health/Sync Diagnostics
 *
 * Features:
 * - Strict runtime validation & canonical normalization
 * - Multi-tier in-memory caching + request coalescing/deduplication
 * - Bounded retry with exponential backoff on transient failures
 * - Per-host rate-limit circuit breakers
 * - Optional Supabase relational DB persistence when SUPABASE_SERVICE_ROLE_KEY is set
 * - Zero betting/gambling fields, zero fabricated metrics
 */

import {
  AdminDataControlReport,
  AdminDbTableCount,
  CanonicalCompetition,
  CanonicalHistoricalRecord,
  CanonicalMatch,
  CanonicalMatchCentrePayload,
  CanonicalMatchEvent,
  CanonicalMatchStats,
  CanonicalModelEvaluationReport,
  CanonicalPlayerProfile,
  CanonicalStandingRow,
  CanonicalStandingsSummary,
  CanonicalTeamProfile,
  DataSyncRunRecord,
  EngineProviderHealth,
  EngineStatusReport,
  FootballEngineResponse,
  MatchLifecycleStatus,
  ModelEvaluationRecord,
  computeMulticlassEvaluationSummary,
  computeStatisticalMatchProbabilities,
  evaluateSingleMatchProbabilities,
  sanitizeGoalScore,
  slugifyEntity,
  toValidIsoDate,
  validateCanonicalStandingRow,
  validateMatchStatus,
} from '../lib/footballEngineTypes.ts';
import {
  CACHE_TTLS,
  fetchWithCacheAndDeduplication,
  getActiveHostCooldowns,
  getFootballCacheStats,
  isHostInCooldown,
  setHostCooldown,
} from '../services/footballDataCache.ts';
import {
  RawFootballFixture,
  RawFootballLiveMatch,
  fetchServerFinishedResults,
  fetchServerLiveMatches,
  fetchServerMatchSummary,
  fetchServerNews,
  fetchServerStandings,
  fetchServerUpcomingFixtures,
} from './footballHandler.ts';

// ---------------------------------------------------------------------------
// Supported Competitions Registry (Single Source of Truth)
// ---------------------------------------------------------------------------

export const ENGINE_COMPETITIONS: CanonicalCompetition[] = [
  {
    id: 'ken.1',
    espnCode: 'ken.1',
    apiFootballId: 276,
    name: 'Kenyan Premier League',
    country: 'Kenya',
    region: 'Kenya',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/276.png',
    flag: '🇰🇪',
    isKenyanCompetition: true,
  },
  {
    id: 'eng.1',
    espnCode: 'eng.1',
    apiFootballId: 39,
    name: 'Premier League',
    country: 'England',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  },
  {
    id: 'esp.1',
    espnCode: 'esp.1',
    apiFootballId: 140,
    name: 'La Liga',
    country: 'Spain',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',
    flag: '🇪🇸',
  },
  {
    id: 'ita.1',
    espnCode: 'ita.1',
    apiFootballId: 135,
    name: 'Serie A',
    country: 'Italy',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',
    flag: '🇮🇹',
  },
  {
    id: 'ger.1',
    espnCode: 'ger.1',
    apiFootballId: 78,
    name: 'Bundesliga',
    country: 'Germany',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/10.png',
    flag: '🇩🇪',
  },
  {
    id: 'fra.1',
    espnCode: 'fra.1',
    apiFootballId: 61,
    name: 'Ligue 1',
    country: 'France',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
    flag: '🇫🇷',
  },
  {
    id: 'uefa.champions',
    espnCode: 'uefa.champions',
    apiFootballId: 2,
    name: 'UEFA Champions League',
    country: 'Europe',
    region: 'Europe',
    tier: 'Continental',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
    flag: '🇪🇺',
  },
  {
    id: 'uefa.europa',
    espnCode: 'uefa.europa',
    apiFootballId: 3,
    name: 'UEFA Europa League',
    country: 'Europe',
    region: 'Europe',
    tier: 'Continental',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png',
    flag: '🇪🇺',
  },
  {
    id: 'caf.champions',
    espnCode: 'caf.champions',
    apiFootballId: 12,
    name: 'CAF Champions League',
    country: 'Africa',
    region: 'Africa',
    tier: 'Continental',
    season: '2026/2027',
    logoUrl: null,
    flag: '🌍',
  },
  {
    id: 'caf.nations_qual',
    espnCode: 'caf.nations_qual',
    apiFootballId: 29,
    name: 'AFCON Qualifiers',
    country: 'Africa',
    region: 'Africa',
    tier: 'International',
    season: '2026',
    logoUrl: null,
    flag: '🌍',
  },
  {
    id: 'rsa.1',
    espnCode: 'rsa.1',
    apiFootballId: 288,
    name: 'South Africa PSL',
    country: 'South Africa',
    region: 'Africa',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇿🇦',
  },
  {
    id: 'ned.1',
    espnCode: 'ned.1',
    apiFootballId: 88,
    name: 'Eredivisie',
    country: 'Netherlands',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇳🇱',
  },
  {
    id: 'por.1',
    espnCode: 'por.1',
    apiFootballId: 94,
    name: 'Primeira Liga',
    country: 'Portugal',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇵🇹',
  },
  {
    id: 'tur.1',
    espnCode: 'tur.1',
    apiFootballId: 203,
    name: 'Süper Lig',
    country: 'Turkey',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇹🇷',
  },
  {
    id: 'sco.1',
    espnCode: 'sco.1',
    apiFootballId: 179,
    name: 'Scottish Premiership',
    country: 'Scotland',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  },
  {
    id: 'bel.1',
    espnCode: 'bel.1',
    apiFootballId: 144,
    name: 'Belgian Pro League',
    country: 'Belgium',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇧🇪',
  },
  {
    id: 'eng.2',
    espnCode: 'eng.2',
    apiFootballId: 40,
    name: 'EFL Championship',
    country: 'England',
    region: 'Europe',
    tier: 'Second Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  },
  {
    id: 'usa.1',
    espnCode: 'usa.1',
    apiFootballId: 253,
    name: 'MLS',
    country: 'United States',
    region: 'Americas',
    tier: 'Top Tier',
    season: '2026',
    logoUrl: null,
    flag: '🇺🇸',
  },
  {
    id: 'bra.1',
    espnCode: 'bra.1',
    apiFootballId: 71,
    name: 'Brasileirão Série A',
    country: 'Brazil',
    region: 'Americas',
    tier: 'Top Tier',
    season: '2026',
    logoUrl: null,
    flag: '🇧🇷',
  },
  {
    id: 'arg.1',
    espnCode: 'arg.1',
    apiFootballId: 128,
    name: 'Liga Profesional',
    country: 'Argentina',
    region: 'Americas',
    tier: 'Top Tier',
    season: '2026',
    logoUrl: null,
    flag: '🇦🇷',
  },
  {
    id: 'mex.1',
    espnCode: 'mex.1',
    apiFootballId: 262,
    name: 'Liga MX',
    country: 'Mexico',
    region: 'Americas',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇲🇽',
  },
  {
    id: 'ksa.1',
    espnCode: 'ksa.1',
    apiFootballId: 307,
    name: 'Saudi Pro League',
    country: 'Saudi Arabia',
    region: 'Asia',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇸🇦',
  },
  {
    id: 'eng.w.1',
    espnCode: 'eng.w.1',
    apiFootballId: 44,
    name: "Women's Super League",
    country: 'England',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  },
];

let lastEngineSyncAt: string | null = null;
const runtimeSyncRuns: DataSyncRunRecord[] = [];
const SOLE_ADMIN_EMAIL_LOWER = 'vincentmwangangi28@gmail.com';

function pushRuntimeSyncRun(run: DataSyncRunRecord): void {
  runtimeSyncRuns.unshift(run);
  if (runtimeSyncRuns.length > 50) {
    runtimeSyncRuns.length = 50;
  }
}

// ---------------------------------------------------------------------------
// Retry & Server-Side Credential Helpers
// ---------------------------------------------------------------------------

function getServerEnv(key: string): string {
  if (typeof process === 'undefined' || !process.env) return '';
  return String(process.env[key] || '').trim();
}

export async function verifyEngineAdminRequest(
  headers: Record<string, string | string[] | undefined>
): Promise<{ authorized: boolean; actor: string; status: number; reason?: string }> {
  const getHeader = (name: string): string => {
    const val = headers[name] ?? headers[name.toLowerCase()];
    if (Array.isArray(val)) return String(val[0] || '').trim();
    return String(val || '').trim();
  };

  const cronSecret = getServerEnv('CRON_SECRET');
  const providedCronSecret = getHeader('x-cron-secret');
  const authHeader = getHeader('authorization');
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (cronSecret && (providedCronSecret === cronSecret || bearerToken === cronSecret)) {
    return { authorized: true, actor: 'cron_secret', status: 200 };
  }

  if (!bearerToken) {
    return {
      authorized: false,
      actor: 'anonymous',
      status: 401,
      reason: 'Administrator authentication token or CRON_SECRET required.',
    };
  }

  const supaUrl = getServerEnv('SUPABASE_URL') || getServerEnv('VITE_SUPABASE_URL');
  const supaApiKey =
    getServerEnv('VITE_SUPABASE_PUBLISHABLE_KEY') || getServerEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supaUrl || !supaApiKey) {
    return {
      authorized: false,
      actor: 'unverified',
      status: 403,
      reason: 'Supabase server auth verification environment variables are not configured.',
    };
  }

  try {
    const res = await fetch(`${supaUrl.replace(/\/$/, '')}/auth/v1/user`, {
      headers: {
        apikey: supaApiKey,
        Authorization: `Bearer ${bearerToken}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      return {
        authorized: false,
        actor: 'invalid_token',
        status: 401,
        reason: `Token verification failed (HTTP ${res.status}).`,
      };
    }
    const userJson = (await res.json()) as { email?: string };
    const email = String(userJson?.email || '').toLowerCase().trim();
    if (email !== SOLE_ADMIN_EMAIL_LOWER) {
      return {
        authorized: false,
        actor: email || 'non_admin',
        status: 403,
        reason: `Forbidden: Administrative access restricted exclusively to ${SOLE_ADMIN_EMAIL_LOWER}.`,
      };
    }
    return { authorized: true, actor: email, status: 200 };
  } catch (err: any) {
    return {
      authorized: false,
      actor: 'verification_error',
      status: 401,
      reason: err?.message || 'Unable to verify administrator session.',
    };
  }
}

export function resolveCompetition(leagueInput?: string): CanonicalCompetition {
  const fallback = ENGINE_COMPETITIONS[1]; // Premier League
  if (!leagueInput) return fallback;
  const q = leagueInput.toLowerCase().trim();

  const exact = ENGINE_COMPETITIONS.find(
    (c) =>
      c.id.toLowerCase() === q ||
      c.espnCode.toLowerCase() === q ||
      String(c.apiFootballId) === q ||
      c.name.toLowerCase() === q
  );
  if (exact) return exact;

  if (q === 'epl' || q.includes('english premier')) return ENGINE_COMPETITIONS.find((c) => c.id === 'eng.1') || fallback;
  if (q === 'ucl' || q.includes('champions league') && !q.includes('caf') && !q.includes('women')) {
    return ENGINE_COMPETITIONS.find((c) => c.id === 'uefa.champions') || fallback;
  }
  if (q === 'kpl' || q.includes('kenya') || q.includes('fkf')) {
    return ENGINE_COMPETITIONS.find((c) => c.id === 'ken.1') || fallback;
  }
  if (q.includes('laliga') || q === 'la liga') {
    return ENGINE_COMPETITIONS.find((c) => c.id === 'esp.1') || fallback;
  }

  const partial = ENGINE_COMPETITIONS.find(
    (c) => c.name.toLowerCase().includes(q) || q.includes(c.name.toLowerCase())
  );
  return partial || fallback;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2, baseDelayMs = 250): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
      }
    }
  }
  throw lastError;
}

// ---------------------------------------------------------------------------
// Normalizers (Raw Provider Data -> Canonical Non-Gambling Structures)
// ---------------------------------------------------------------------------

function normalizeBoxscoreStats(raw: any): CanonicalMatchStats | null {
  if (!raw || typeof raw !== 'object') return null;
  const fields = [
    raw.homePossession,
    raw.awayPossession,
    raw.homeShots,
    raw.awayShots,
    raw.homeOnTarget,
    raw.awayOnTarget,
    raw.homeCorners,
    raw.awayCorners,
    raw.homeFouls,
    raw.awayFouls,
  ];
  const hasAnyRealStat = fields.some((v) => typeof v === 'number' && Number.isFinite(v));
  if (!hasAnyRealStat) return null;

  const numOrNull = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;

  return {
    homePossession: numOrNull(raw.homePossession),
    awayPossession: numOrNull(raw.awayPossession),
    homeShots: numOrNull(raw.homeShots),
    awayShots: numOrNull(raw.awayShots),
    homeOnTarget: numOrNull(raw.homeOnTarget),
    awayOnTarget: numOrNull(raw.awayOnTarget),
    homeCorners: numOrNull(raw.homeCorners),
    awayCorners: numOrNull(raw.awayCorners),
    homeFouls: numOrNull(raw.homeFouls),
    awayFouls: numOrNull(raw.awayFouls),
    homeShotAssists: numOrNull(raw.homeShotAssists),
    awayShotAssists: numOrNull(raw.awayShotAssists),
    homeXg: numOrNull(raw.homeXg),
    awayXg: numOrNull(raw.awayXg),
    source: 'provider_boxscore',
  };
}

function normalizeEvents(rawEvents: any): CanonicalMatchEvent[] {
  if (!Array.isArray(rawEvents)) return [];
  const validTypes = new Set(['goal', 'card', 'red_card', 'penalty', 'own_goal', 'sub']);
  return rawEvents
    .filter((e) => e && typeof e === 'object')
    .map((e) => ({
      minute: String(e.minute || ''),
      type: (validTypes.has(e.type) ? e.type : 'goal') as CanonicalMatchEvent['type'],
      team: (e.team === 'away' ? 'away' : 'home') as 'home' | 'away',
      teamName: String(e.teamName || ''),
      player: String(e.player || 'Squad Member'),
      detailText: String(e.detailText || e.text || ''),
    }));
}

function toCanonicalMatch(
  raw: RawFootballFixture | RawFootballLiveMatch | Record<string, any>,
  forcedStatus?: MatchLifecycleStatus
): CanonicalMatch | null {
  const homeTeam = String(raw.home_team || '').trim();
  const awayTeam = String(raw.away_team || '').trim();
  const kickoffAt = toValidIsoDate(raw.match_date);
  if (!homeTeam || !awayTeam || !kickoffAt) return null;

  const league = String(raw.league || 'International').trim();
  const comp = resolveCompetition(league);
  const status = forcedStatus || validateMatchStatus(raw.status);
  const homeScore = sanitizeGoalScore(raw.home_score);
  const awayScore = sanitizeGoalScore(raw.away_score);
  const nowIso = new Date().toISOString();

  const probabilities = computeStatisticalMatchProbabilities({
    homeTeam,
    awayTeam,
    homeForm: raw.home_form,
    awayForm: raw.away_form,
  });

  const dataQuality =
    status === 'live' || status === 'halftime'
      ? 'verified_live'
      : status === 'finished' && homeScore !== null && awayScore !== null
        ? 'verified_result'
        : 'verified_schedule';

  return {
    id: String(raw.id || `${slugifyEntity(homeTeam)}-${slugifyEntity(awayTeam)}-${kickoffAt.slice(0, 10)}`),
    externalId: String(raw.match_id || raw.id || `${slugifyEntity(homeTeam)}-${slugifyEntity(awayTeam)}`),
    competitionId: comp.id,
    league: comp.name === 'Premier League' && !/premier league/i.test(league) ? league : comp.name,
    country: comp.country,
    kickoffAt,
    status,
    minute: raw.minute ?? null,
    homeTeamId: slugifyEntity(homeTeam),
    awayTeamId: slugifyEntity(awayTeam),
    homeTeam,
    awayTeam,
    homeLogo: typeof raw.home_logo === 'string' ? raw.home_logo : null,
    awayLogo: typeof raw.away_logo === 'string' ? raw.away_logo : null,
    homeScore,
    awayScore,
    homeForm: typeof raw.home_form === 'string' ? raw.home_form : undefined,
    awayForm: typeof raw.away_form === 'string' ? raw.away_form : undefined,
    homeRecord: typeof raw.home_record === 'string' ? raw.home_record : undefined,
    awayRecord: typeof raw.away_record === 'string' ? raw.away_record : undefined,
    venue: typeof raw.venue === 'string' ? raw.venue : null,
    referee: typeof raw.referee === 'string' ? raw.referee : null,
    events: normalizeEvents(raw.match_events),
    stats: normalizeBoxscoreStats(raw.match_stats),
    probabilities,
    dataQuality,
    providerSource: 'espn_scoreboard_v2',
    lastSyncedAt: nowIso,
  };
}

function deduplicateCanonicalMatches(matches: CanonicalMatch[]): CanonicalMatch[] {
  const byKey = new Map<string, CanonicalMatch>();
  const priority: Record<MatchLifecycleStatus, number> = {
    live: 5,
    halftime: 5,
    finished: 4,
    upcoming: 3,
    postponed: 2,
    cancelled: 1,
  };

  for (const m of matches) {
    const key = `${m.homeTeamId}__${m.awayTeamId}__${m.kickoffAt.slice(0, 10)}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, m);
      continue;
    }
    if (priority[m.status] > priority[existing.status]) {
      byKey.set(key, m);
    }
  }
  return Array.from(byKey.values());
}

// ---------------------------------------------------------------------------
// Engine Public Methods
// ---------------------------------------------------------------------------

export function getCompetitions(region?: string): FootballEngineResponse<CanonicalCompetition[]> {
  const list = region && region !== 'All'
    ? ENGINE_COMPETITIONS.filter((c) => c.region.toLowerCase() === region.toLowerCase())
    : ENGINE_COMPETITIONS;

  return {
    success: true,
    data: list,
    source: 'engine_registry',
    cached: true,
    lastUpdated: new Date().toISOString(),
  };
}

export async function getStandings(
  leagueParam = 'eng.1'
): Promise<FootballEngineResponse<CanonicalStandingsSummary>> {
  const comp = resolveCompetition(leagueParam);
  const cacheKey = `engine:standings:${comp.espnCode}`;

  const summary = await fetchWithCacheAndDeduplication<CanonicalStandingsSummary>(
    cacheKey,
    CACHE_TTLS.STANDINGS,
    async () => {
      const rawRows = await withRetry(() => fetchServerStandings(comp.espnCode), 2, 200);
      const rows = (rawRows || [])
        .map((r, idx) => validateCanonicalStandingRow(r, idx))
        .filter((r): r is CanonicalStandingRow => r !== null);

      const totalMatchesPlayed = rows.reduce((sum, r) => sum + r.played, 0);
      const totalGoalsScored = rows.reduce((sum, r) => sum + r.gf, 0);
      const avgGoalsPerMatch =
        totalMatchesPlayed > 0
          ? Number(((totalGoalsScored * 2) / totalMatchesPlayed).toFixed(2))
          : null;

      lastEngineSyncAt = new Date().toISOString();
      return {
        competition: comp,
        season: comp.season,
        rows,
        teamCount: rows.length,
        totalMatchesPlayed,
        totalGoalsScored,
        avgGoalsPerMatch,
        source: rows.length > 0 ? 'live_espn' : 'unavailable',
        lastSyncedAt: lastEngineSyncAt,
      };
    }
  );

  return {
    success: true,
    data: summary,
    source: summary.source,
    cached: true,
    lastUpdated: summary.lastSyncedAt,
    limitations:
      summary.rows.length === 0
        ? [`No live table returned by provider for ${comp.name} (${comp.espnCode}).`]
        : undefined,
  };
}

export async function getLiveMatches(
  leagueParam?: string
): Promise<FootballEngineResponse<CanonicalMatch[]>> {
  const cacheKey = `engine:live:${leagueParam || 'all'}`;
  const matches = await fetchWithCacheAndDeduplication<CanonicalMatch[]>(
    cacheKey,
    CACHE_TTLS.LIVE_MATCHES,
    async () => {
      const raw = await withRetry(() => fetchServerLiveMatches(), 2, 200);
      const normalized = raw
        .map((m) => toCanonicalMatch(m))
        .filter((m): m is CanonicalMatch => m !== null && (m.status === 'live' || m.status === 'halftime'));

      const filtered = leagueParam && leagueParam !== 'All'
        ? normalized.filter((m) => matchesLeagueQuery(m, leagueParam))
        : normalized;

      lastEngineSyncAt = new Date().toISOString();
      return deduplicateCanonicalMatches(filtered);
    }
  );

  return {
    success: true,
    data: matches,
    source: 'espn_live_scoreboard',
    cached: true,
    lastUpdated: new Date().toISOString(),
  };
}

export async function getFixtures(opts?: {
  league?: string;
  status?: 'upcoming' | 'live' | 'finished' | 'all';
  date?: string;
  limit?: number;
}): Promise<FootballEngineResponse<CanonicalMatch[]>> {
  const statusFilter = opts?.status || 'upcoming';
  const leagueFilter = opts?.league && opts.league !== 'All' ? opts.league : undefined;
  const cacheKey = `engine:fixtures:${statusFilter}:${leagueFilter || 'all'}:${opts?.date || 'any'}`;

  const list = await fetchWithCacheAndDeduplication<CanonicalMatch[]>(
    cacheKey,
    statusFilter === 'live' ? CACHE_TTLS.LIVE_MATCHES : CACHE_TTLS.UPCOMING_FIXTURES,
    async () => {
      const collected: CanonicalMatch[] = [];

      if (statusFilter === 'live' || statusFilter === 'all') {
        const rawLive = await withRetry(() => fetchServerLiveMatches(), 2, 200);
        for (const m of rawLive) {
          const norm = toCanonicalMatch(m);
          if (norm && (statusFilter === 'all' || norm.status === 'live' || norm.status === 'halftime')) {
            collected.push(norm);
          }
        }
      }

      if (statusFilter === 'upcoming' || statusFilter === 'all') {
        const rawUpcoming = await withRetry(() => fetchServerUpcomingFixtures(leagueFilter), 2, 200);
        for (const m of rawUpcoming) {
          const norm = toCanonicalMatch(m, 'upcoming');
          if (norm) collected.push(norm);
        }
      }

      if (statusFilter === 'finished' || statusFilter === 'all') {
        const rawFinished = await withRetry(() => fetchServerFinishedResults(), 2, 200);
        for (const m of rawFinished) {
          const norm = toCanonicalMatch(m, 'finished');
          if (norm) collected.push(norm);
        }
      }

      let deduped = deduplicateCanonicalMatches(collected);

      if (leagueFilter) {
        deduped = deduped.filter((m) => matchesLeagueQuery(m, leagueFilter));
      }

      if (opts?.date) {
        const targetDate = opts.date.slice(0, 10);
        deduped = deduped.filter((m) => m.kickoffAt.slice(0, 10) === targetDate);
      }

      if (statusFilter === 'finished') {
        deduped.sort((a, b) => new Date(b.kickoffAt).getTime() - new Date(a.kickoffAt).getTime());
      } else {
        deduped.sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime());
      }

      lastEngineSyncAt = new Date().toISOString();
      return deduped;
    }
  );

  const limited = opts?.limit && opts.limit > 0 ? list.slice(0, opts.limit) : list;
  return {
    success: true,
    data: limited,
    source: 'espn_scoreboard_v2',
    cached: true,
    lastUpdated: new Date().toISOString(),
  };
}

export async function getCompletedMatches(
  league?: string,
  limit = 60
): Promise<FootballEngineResponse<CanonicalMatch[]>> {
  return getFixtures({ league, status: 'finished', limit });
}

export async function getMatchCentre(
  eventIdOrSlug: string,
  leagueHint?: string
): Promise<FootballEngineResponse<CanonicalMatchCentrePayload | null>> {
  const cleanParam = String(eventIdOrSlug || '').trim();
  if (!cleanParam) {
    return {
      success: false,
      data: null,
      source: 'engine',
      cached: false,
      lastUpdated: new Date().toISOString(),
      error: 'Match eventId or slug is required.',
    };
  }

  const cacheKey = `engine:matchcentre:${cleanParam.toLowerCase()}:${leagueHint || 'auto'}`;

  const payload = await fetchWithCacheAndDeduplication<CanonicalMatchCentrePayload | null>(
    cacheKey,
    CACHE_TTLS.H2H_AND_DETAILS,
    async () => {
      const [upcomingRes, liveRes, finishedRes] = await Promise.all([
        getFixtures({ status: 'upcoming' }),
        getFixtures({ status: 'live' }),
        getFixtures({ status: 'finished' }),
      ]);

      const allMatches = [...liveRes.data, ...upcomingRes.data, ...finishedRes.data];
      const numericIdMatch = cleanParam.match(/\d{5,}/)?.[0];
      const slugNorm = slugifyEntity(cleanParam);

      let matched = allMatches.find(
        (m) =>
          m.id === cleanParam ||
          m.externalId === cleanParam ||
          (numericIdMatch && m.id.includes(numericIdMatch)) ||
          `${m.homeTeamId}-vs-${m.awayTeamId}` === slugNorm
      );

      if (!matched && slugNorm.includes('-vs-')) {
        const [hPart, aPart] = slugNorm.split('-vs-');
        matched = allMatches.find(
          (m) =>
            (m.homeTeamId.includes(hPart) && m.awayTeamId.includes(aPart)) ||
            (hPart.includes(m.homeTeamId) && aPart.includes(m.awayTeamId))
        );
      }

      const eventNumericId = numericIdMatch || matched?.id.match(/\d{5,}/)?.[0] || '';
      const resolvedComp = matched
        ? resolveCompetition(matched.competitionId)
        : resolveCompetition(leagueHint);

      const [summary, standingsRes, news] = await Promise.all([
        eventNumericId
          ? fetchServerMatchSummary(eventNumericId, resolvedComp.espnCode).catch(() => null)
          : Promise.resolve(null),
        getStandings(resolvedComp.espnCode).catch(() => null),
        fetchServerNews(resolvedComp.espnCode).catch(() => []),
      ]);

      if (!matched && !summary) {
        return null;
      }

      const standingsRows = standingsRes?.data.rows || [];
      const findStanding = (name: string): CanonicalStandingRow | null => {
        const target = slugifyEntity(name);
        return (
          standingsRows.find(
            (r) =>
              r.teamId === target ||
              r.teamId.includes(target) ||
              target.includes(r.teamId)
          ) || null
        );
      };

      const baseMatch: CanonicalMatch =
        matched ||
        ({
          id: `espn-${eventNumericId}`,
          externalId: eventNumericId,
          competitionId: resolvedComp.id,
          league: resolvedComp.name,
          country: resolvedComp.country,
          kickoffAt: new Date().toISOString(),
          status: 'upcoming',
          minute: null,
          homeTeamId: slugifyEntity(summary?.homeRoster?.teamName || 'Home Team'),
          awayTeamId: slugifyEntity(summary?.awayRoster?.teamName || 'Away Team'),
          homeTeam: summary?.homeRoster?.teamName || 'Home Team',
          awayTeam: summary?.awayRoster?.teamName || 'Away Team',
          homeLogo: null,
          awayLogo: null,
          homeScore: null,
          awayScore: null,
          venue: summary?.venue || null,
          referee: summary?.referee || null,
          events: normalizeEvents(summary?.matchEvents),
          stats: normalizeBoxscoreStats(summary?.matchStats),
          probabilities: computeStatisticalMatchProbabilities({
            homeTeam: summary?.homeRoster?.teamName || 'Home Team',
            awayTeam: summary?.awayRoster?.teamName || 'Away Team',
          }),
          dataQuality: 'partial',
          providerSource: 'espn_summary',
          lastSyncedAt: new Date().toISOString(),
        } satisfies CanonicalMatch);

      const homeStanding = findStanding(baseMatch.homeTeam);
      const awayStanding = findStanding(baseMatch.awayTeam);

      // Recompute probabilities with real standings rates when available
      const enrichedProbabilities = computeStatisticalMatchProbabilities({
        homeTeam: baseMatch.homeTeam,
        awayTeam: baseMatch.awayTeam,
        homeForm: baseMatch.homeForm || homeStanding?.form,
        awayForm: baseMatch.awayForm || awayStanding?.form,
        homeStanding,
        awayStanding,
      });

      const mergedStats = normalizeBoxscoreStats(summary?.matchStats) || baseMatch.stats;
      const mergedEvents =
        summary?.matchEvents && summary.matchEvents.length > 0
          ? normalizeEvents(summary.matchEvents)
          : baseMatch.events;

      const limitations: string[] = [];
      if (!summary?.homeRoster?.starters?.length && !summary?.awayRoster?.starters?.length) {
        limitations.push('Confirmed starting XI lineups are not published by the data provider for this fixture yet.');
      }
      if (!mergedStats) {
        limitations.push('Live boxscore shot/possession statistics are not available for this fixture.');
      }
      if (!summary?.referee) {
        limitations.push('Official match referee assignment has not been published.');
      }

      const relevantNews = (news || [])
        .filter((n: any) => {
          const text = `${n.headline || ''} ${n.teamTag || ''}`.toLowerCase();
          return (
            text.includes(baseMatch.homeTeam.toLowerCase()) ||
            text.includes(baseMatch.awayTeam.toLowerCase()) ||
            text.includes(resolvedComp.name.toLowerCase())
          );
        })
        .slice(0, 4)
        .map((n: any) => ({
          id: String(n.id),
          headline: String(n.headline),
          description: String(n.description || ''),
          published: String(n.published || ''),
          category: String(n.category || 'Team News'),
          sourceUrl: n.sourceUrl,
        }));

      const headToHead: CanonicalHistoricalRecord[] = (summary?.headToHead || []).map((h, i) => ({
        id: `h2h-${eventNumericId}-${i}`,
        date: h.date,
        competition: h.competition,
        homeTeam: h.homeTeam,
        awayTeam: h.awayTeam,
        homeScore: h.homeScore,
        awayScore: h.awayScore,
        source: 'espn_summary',
      }));

      return {
        match: {
          ...baseMatch,
          venue: summary?.venue || baseMatch.venue || null,
          referee: summary?.referee || baseMatch.referee || null,
          stats: mergedStats,
          events: mergedEvents,
          probabilities: enrichedProbabilities,
        },
        venue: summary?.venue || baseMatch.venue || null,
        city: summary?.city || null,
        attendance: summary?.attendance ?? null,
        referee: summary?.referee || baseMatch.referee || null,
        homeRoster: summary?.homeRoster || null,
        awayRoster: summary?.awayRoster || null,
        commentary: summary?.commentary || [],
        headToHead,
        homeStanding,
        awayStanding,
        newsContext: relevantNews,
        limitations,
      };
    }
  );

  return {
    success: Boolean(payload),
    data: payload,
    source: payload ? 'espn_summary_and_standings' : 'not_found',
    cached: true,
    lastUpdated: new Date().toISOString(),
    limitations: payload?.limitations,
    error: payload ? undefined : 'Match not found in active feeds.',
  };
}

export async function getTeams(
  leagueParam = 'eng.1',
  query?: string
): Promise<FootballEngineResponse<CanonicalStandingRow[]>> {
  const standingsRes = await getStandings(leagueParam);
  let rows = standingsRes.data.rows;
  if (query && query.trim()) {
    const q = query.toLowerCase().trim();
    rows = rows.filter((r) => r.team.toLowerCase().includes(q));
  }
  return {
    success: true,
    data: rows,
    source: standingsRes.source,
    cached: standingsRes.cached,
    lastUpdated: standingsRes.lastUpdated,
  };
}

export async function getTeamProfile(
  teamNameOrSlug: string,
  leagueHint?: string
): Promise<FootballEngineResponse<CanonicalTeamProfile | null>> {
  const targetNorm = slugifyEntity(teamNameOrSlug);
  if (!targetNorm) {
    return {
      success: false,
      data: null,
      source: 'engine',
      cached: false,
      lastUpdated: new Date().toISOString(),
      error: 'Team name or slug is required.',
    };
  }

  const cacheKey = `engine:team:${targetNorm}:${leagueHint || 'auto'}`;
  const profile = await fetchWithCacheAndDeduplication<CanonicalTeamProfile | null>(
    cacheKey,
    CACHE_TTLS.STANDINGS,
    async () => {
      const candidateLeagues = leagueHint
        ? [resolveCompetition(leagueHint).espnCode]
        : ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'ken.1', 'uefa.champions', 'rsa.1'];

      const [standingsResults, upcomingRes, liveRes, finishedRes] = await Promise.all([
        Promise.allSettled(candidateLeagues.map((code) => getStandings(code))),
        getFixtures({ status: 'upcoming' }),
        getFixtures({ status: 'live' }),
        getFixtures({ status: 'finished' }),
      ]);

      let matchedStanding: CanonicalStandingRow | null = null;
      let matchedComp: CanonicalCompetition = resolveCompetition(leagueHint);

      for (const res of standingsResults) {
        if (res.status !== 'fulfilled') continue;
        const hit = res.value.data.rows.find(
          (r) =>
            r.teamId === targetNorm ||
            r.teamId.includes(targetNorm) ||
            targetNorm.includes(r.teamId)
        );
        if (hit) {
          matchedStanding = hit;
          matchedComp = res.value.data.competition;
          break;
        }
      }

      const matchesTeam = (name: string) => {
        const s = slugifyEntity(name);
        return s === targetNorm || s.includes(targetNorm) || targetNorm.includes(s);
      };

      const upcomingMatches = upcomingRes.data.filter(
        (m) => matchesTeam(m.homeTeam) || matchesTeam(m.awayTeam)
      );
      const liveMatches = liveRes.data.filter(
        (m) => matchesTeam(m.homeTeam) || matchesTeam(m.awayTeam)
      );
      const finishedMatches = finishedRes.data.filter(
        (m) => matchesTeam(m.homeTeam) || matchesTeam(m.awayTeam)
      );

      if (!matchedStanding && upcomingMatches.length === 0 && liveMatches.length === 0 && finishedMatches.length === 0) {
        return null;
      }

      const firstMatch = liveMatches[0] || upcomingMatches[0] || finishedMatches[0];
      const resolvedName =
        matchedStanding?.team ||
        (firstMatch
          ? matchesTeam(firstMatch.homeTeam)
            ? firstMatch.homeTeam
            : firstMatch.awayTeam
          : teamNameOrSlug);

      const resolvedLogo =
        matchedStanding?.logo ||
        (firstMatch
          ? matchesTeam(firstMatch.homeTeam)
            ? firstMatch.homeLogo
            : firstMatch.awayLogo
          : null);

      const recentRecords: CanonicalHistoricalRecord[] = finishedMatches.slice(0, 10).map((m) => ({
        id: m.id,
        date: m.kickoffAt.slice(0, 10),
        competition: m.league,
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeLogo: m.homeLogo,
        awayLogo: m.awayLogo,
        homeScore: m.homeScore ?? 0,
        awayScore: m.awayScore ?? 0,
        venue: m.venue,
        source: m.providerSource,
      }));

      // Derive observed clean sheets from real finished matches
      let cleanSheetsObserved: number | null = null;
      if (recentRecords.length > 0) {
        cleanSheetsObserved = recentRecords.filter((rec) => {
          const isHome = matchesTeam(rec.homeTeam);
          return isHome ? rec.awayScore === 0 : rec.homeScore === 0;
        }).length;
      }

      const derivedForm =
        matchedStanding?.form ||
        recentRecords
          .slice(0, 5)
          .map((rec) => {
            const isHome = matchesTeam(rec.homeTeam);
            const gf = isHome ? rec.homeScore : rec.awayScore;
            const ga = isHome ? rec.awayScore : rec.homeScore;
            return gf > ga ? 'W' : gf === ga ? 'D' : 'L';
          })
          .join('');

      const limitations: string[] = [];
      if (!matchedStanding) {
        limitations.push('Season standings row unavailable for this team in tracked domestic tables.');
      }
      if (!getServerEnv('API_FOOTBALL_KEY') && !getServerEnv('RAPIDAPI_KEY')) {
        limitations.push('Team Expected Goals (xG/90) & PPDA require a paid tactical provider key (API-Football/SportMonks); only verified match/standings metrics are shown.');
      }

      return {
        id: slugifyEntity(resolvedName),
        slug: slugifyEntity(resolvedName),
        name: resolvedName,
        competitionId: firstMatch?.competitionId || matchedComp.id,
        league: firstMatch?.league || matchedComp.name,
        country: matchedComp.country,
        logoUrl: resolvedLogo,
        venue: firstMatch?.venue || null,
        standing: matchedStanding,
        recentMatches: recentRecords,
        upcomingMatches: upcomingMatches.slice(0, 8),
        liveMatches,
        derivedMetrics: {
          pointsPerGame: matchedStanding?.pointsPerGame ?? null,
          goalsScoredPerMatch: matchedStanding?.goalsPerGame ?? null,
          goalsConcededPerMatch: matchedStanding?.concededPerGame ?? null,
          cleanSheetsObserved,
          winRatePct:
            matchedStanding && matchedStanding.played > 0
              ? Math.round((matchedStanding.won / matchedStanding.played) * 100)
              : null,
          goalDifference: matchedStanding?.gd ?? null,
          recentForm: derivedForm,
        },
        dataSource: matchedStanding ? 'live_engine' : 'partial',
        limitations,
      };
    }
  );

  return {
    success: Boolean(profile),
    data: profile,
    source: profile ? profile.dataSource : 'not_found',
    cached: true,
    lastUpdated: new Date().toISOString(),
    limitations: profile?.limitations,
    error: profile ? undefined : `No live match or standings record found for "${teamNameOrSlug}".`,
  };
}

export async function getPlayers(opts?: {
  league?: string;
  team?: string;
  query?: string;
}): Promise<FootballEngineResponse<CanonicalPlayerProfile[]>> {
  const q = String(opts?.query || '').trim();
  const teamFilter = String(opts?.team || '').trim().toLowerCase();
  const cacheKey = `engine:players:${opts?.league || 'all'}:${teamFilter || 'all'}:${q.toLowerCase()}`;

  const players = await fetchWithCacheAndDeduplication<CanonicalPlayerProfile[]>(
    cacheKey,
    CACHE_TTLS.UPCOMING_FIXTURES,
    async () => {
      // 1. Server-side API-Football player search if configured
      const apiFootballKey = getServerEnv('API_FOOTBALL_KEY');
      const rapidKey = getServerEnv('RAPIDAPI_KEY');
      const authKey = apiFootballKey || rapidKey;

      if (authKey && q.length >= 3) {
        const host = apiFootballKey ? 'v3.football.api-sports.io' : 'api-football-v1.p.rapidapi.com';
        if (!isHostInCooldown(host)) {
          try {
            const url = `https://${host}/${apiFootballKey ? '' : 'v3/'}players?search=${encodeURIComponent(q)}`;
            const headers: Record<string, string> = apiFootballKey
              ? { 'x-apisports-key': apiFootballKey }
              : { 'X-RapidAPI-Key': rapidKey, 'X-RapidAPI-Host': host };
            const res = await fetch(url, { headers, signal: AbortSignal.timeout(4500) });
            if (res.status === 429 || res.status === 401 || res.status === 403) {
              setHostCooldown(host, 600_000);
            } else if (res.ok) {
              const json = await res.json();
              const list = Array.isArray(json?.response) ? json.response : [];
              if (list.length > 0) {
                return list.slice(0, 20).map((item: any): CanonicalPlayerProfile => {
                  const p = item.player || {};
                  const st = item.statistics?.[0] || {};
                  return {
                    id: String(p.id),
                    slug: slugifyEntity(p.name),
                    name: String(p.name),
                    team: String(st.team?.name || 'Unknown Club'),
                    league: String(st.league?.name || 'Football'),
                    nationality: p.nationality || null,
                    position: st.games?.position || null,
                    age: typeof p.age === 'number' ? p.age : null,
                    jerseyNumber: st.games?.number ?? null,
                    photoUrl: p.photo || null,
                    stats: {
                      appearances: st.games?.appearences ?? null,
                      minutes: st.games?.minutes ?? null,
                      goals: st.goals?.total ?? null,
                      assists: st.goals?.assists ?? null,
                      yellowCards: st.cards?.yellow ?? null,
                      redCards: st.cards?.red ?? null,
                      shotsOnTarget: st.shots?.on ?? null,
                      rating: st.games?.rating ? Number(parseFloat(st.games.rating).toFixed(2)) : null,
                    },
                    recentMatchEvents: [],
                    source: 'api_football',
                    isLiveStatsVerified: true,
                    limitations: [],
                  };
                });
              }
            }
          } catch {
            // Fall through to live match event aggregation
          }
        }
      }

      // 2. Aggregate real players observed in recent & live match events (goalscorers, cards)
      const [liveRes, finishedRes] = await Promise.all([
        getFixtures({ status: 'live' }),
        getFixtures({ status: 'finished', limit: 80 }),
      ]);

      const playerMap = new Map<string, CanonicalPlayerProfile>();
      for (const m of [...liveRes.data, ...finishedRes.data]) {
        if (opts?.league && opts.league !== 'All' && !matchesLeagueQuery(m, opts.league)) {
          continue;
        }
        for (const ev of m.events) {
          if (!ev.player || ev.player === 'Squad Member') continue;
          const teamName = ev.team === 'home' ? m.homeTeam : m.awayTeam;
          if (teamFilter && !teamName.toLowerCase().includes(teamFilter)) continue;
          if (q && !ev.player.toLowerCase().includes(q.toLowerCase()) && !teamName.toLowerCase().includes(q.toLowerCase())) {
            continue;
          }

          const pSlug = slugifyEntity(ev.player);
          const existing = playerMap.get(pSlug);
          const isGoal = ev.type === 'goal' || ev.type === 'penalty';
          const isYellow = ev.type === 'card';
          const isRed = ev.type === 'red_card';

          if (!existing) {
            playerMap.set(pSlug, {
              id: `evt-${pSlug}`,
              slug: pSlug,
              name: ev.player,
              team: teamName,
              league: m.league,
              nationality: null,
              position: null,
              age: null,
              jerseyNumber: null,
              photoUrl: null,
              stats: {
                appearances: 1,
                minutes: null,
                goals: isGoal ? 1 : 0,
                assists: null,
                yellowCards: isYellow ? 1 : 0,
                redCards: isRed ? 1 : 0,
                shotsOnTarget: null,
                rating: null,
              },
              recentMatchEvents: [
                {
                  date: m.kickoffAt.slice(0, 10),
                  matchLabel: `${m.homeTeam} ${m.homeScore ?? 0}-${m.awayScore ?? 0} ${m.awayTeam}`,
                  competition: m.league,
                  minute: ev.minute,
                  eventType: ev.type,
                },
              ],
              source: 'live_match_events',
              isLiveStatsVerified: true,
              limitations: [
                'Full season minutes, assists, and xG per 90 require server API_FOOTBALL_KEY / RAPIDAPI_KEY; showing verified match-event counts.',
              ],
            });
          } else {
            existing.stats.appearances = (existing.stats.appearances || 0) + 1;
            if (isGoal) existing.stats.goals = (existing.stats.goals || 0) + 1;
            if (isYellow) existing.stats.yellowCards = (existing.stats.yellowCards || 0) + 1;
            if (isRed) existing.stats.redCards = (existing.stats.redCards || 0) + 1;
            existing.recentMatchEvents.push({
              date: m.kickoffAt.slice(0, 10),
              matchLabel: `${m.homeTeam} ${m.homeScore ?? 0}-${m.awayScore ?? 0} ${m.awayTeam}`,
              competition: m.league,
              minute: ev.minute,
              eventType: ev.type,
            });
          }
        }
      }

      return Array.from(playerMap.values())
        .sort((a, b) => (b.stats.goals || 0) - (a.stats.goals || 0))
        .slice(0, 40);
    }
  );

  const hasPaidKey = Boolean(getServerEnv('API_FOOTBALL_KEY') || getServerEnv('RAPIDAPI_KEY'));
  return {
    success: true,
    data: players,
    source: hasPaidKey ? 'api_football_and_events' : 'live_match_events',
    cached: true,
    lastUpdated: new Date().toISOString(),
    limitations: hasPaidKey
      ? undefined
      : ['Season-wide player leaderboards are limited to verified recent match events until API_FOOTBALL_KEY or RAPIDAPI_KEY is configured on the server.'],
  };
}

export async function getPlayerProfile(
  slugOrId: string
): Promise<FootballEngineResponse<CanonicalPlayerProfile | null>> {
  const clean = slugifyEntity(slugOrId);
  const res = await getPlayers({ query: slugOrId.replace(/-/g, ' ') });
  const found =
    res.data.find((p) => p.slug === clean || p.id === slugOrId) ||
    res.data[0] ||
    null;

  return {
    success: Boolean(found),
    data: found,
    source: res.source,
    cached: res.cached,
    lastUpdated: res.lastUpdated,
    limitations: found?.limitations || res.limitations,
    error: found ? undefined : `No live match-event or API-Football record found for player "${slugOrId}".`,
  };
}

export async function getHistoricalRecords(opts?: {
  team?: string;
  league?: string;
  limit?: number;
}): Promise<FootballEngineResponse<CanonicalHistoricalRecord[]>> {
  const finishedRes = await getCompletedMatches(opts?.league, 120);
  const teamQ = opts?.team ? slugifyEntity(opts.team) : null;

  let records: CanonicalHistoricalRecord[] = finishedRes.data
    .filter((m) => m.homeScore !== null && m.awayScore !== null)
    .map((m) => ({
      id: m.id,
      date: m.kickoffAt.slice(0, 10),
      competition: m.league,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      homeLogo: m.homeLogo,
      awayLogo: m.awayLogo,
      homeScore: m.homeScore as number,
      awayScore: m.awayScore as number,
      venue: m.venue,
      source: m.providerSource,
    }));

  if (teamQ) {
    records = records.filter(
      (r) =>
        slugifyEntity(r.homeTeam).includes(teamQ) ||
        slugifyEntity(r.awayTeam).includes(teamQ)
    );
  }

  return {
    success: true,
    data: records.slice(0, opts?.limit || 50),
    source: finishedRes.source,
    cached: finishedRes.cached,
    lastUpdated: finishedRes.lastUpdated,
  };
}

export function getEngineStatus(): EngineStatusReport {
  const cooldowns = getActiveHostCooldowns();
  const findCooldown = (hostSub: string) =>
    cooldowns.find((c) => c.host.includes(hostSub))?.remainingSeconds || 0;

  const hasApiFootball = Boolean(getServerEnv('API_FOOTBALL_KEY') || getServerEnv('RAPIDAPI_KEY'));
  const hasSportmonks = Boolean(getServerEnv('SPORTMONKS_API_KEY'));
  const hasFootballData = Boolean(getServerEnv('FOOTBALL_DATA_API_KEY'));
  const hasBrave = Boolean(getServerEnv('BRAVE_SEARCH_API_KEY'));
  const hasGemini = Boolean(getServerEnv('GEMINI_API_KEY'));

  const espnCd = findCooldown('site.api.espn.com');
  const afCd = findCooldown('api-sports.io') || findCooldown('rapidapi.com');

  const providers: EngineProviderHealth[] = [
    {
      id: 'espn_scoreboard',
      name: 'ESPN Global Soccer API v2',
      configured: true,
      requiredEnvVars: [],
      status: espnCd > 0 ? 'cooldown' : 'operational',
      cooldownRemainingSec: espnCd,
      rateLimitNote: 'Public scoreboard, standings (incl. Kenya ken.1) & summary endpoints; /leaders endpoint returns 404.',
    },
    {
      id: 'api_football',
      name: 'API-Football v3 (API-Sports / RapidAPI)',
      configured: hasApiFootball,
      requiredEnvVars: ['API_FOOTBALL_KEY', 'RAPIDAPI_KEY'],
      status: !hasApiFootball ? 'unconfigured' : afCd > 0 ? 'cooldown' : 'operational',
      cooldownRemainingSec: afCd,
      rateLimitNote: '100 req/day on free plan; supplies player search, lineups & season player stats.',
    },
    {
      id: 'sportmonks',
      name: 'SportMonks Football v3',
      configured: hasSportmonks,
      requiredEnvVars: ['SPORTMONKS_API_KEY'],
      status: hasSportmonks ? 'operational' : 'unconfigured',
      cooldownRemainingSec: 0,
      rateLimitNote: 'Requires paid SportMonks token.',
    },
    {
      id: 'football_data',
      name: 'Football-Data.org v4',
      configured: hasFootballData,
      requiredEnvVars: ['FOOTBALL_DATA_API_KEY'],
      status: hasFootballData ? 'operational' : 'unconfigured',
      cooldownRemainingSec: 0,
      rateLimitNote: '10 req/min on free plan.',
    },
    {
      id: 'brave_search',
      name: 'Brave Web & News Search Grounding',
      configured: hasBrave,
      requiredEnvVars: ['BRAVE_SEARCH_API_KEY'],
      status: hasBrave ? 'operational' : 'unconfigured',
      cooldownRemainingSec: 0,
      rateLimitNote: 'Used for verified team news & injury grounding.',
    },
    {
      id: 'gemini_ai',
      name: 'Gemini AI Research Engine',
      configured: hasGemini,
      requiredEnvVars: ['GEMINI_API_KEY'],
      status: hasGemini ? 'operational' : 'unconfigured',
      cooldownRemainingSec: 0,
      rateLimitNote: 'Server-side tactical synthesis & Q&A.',
    },
  ];

  const supaUrl = getServerEnv('SUPABASE_URL') || getServerEnv('VITE_SUPABASE_URL');
  const serviceRoleKey = getServerEnv('SUPABASE_SERVICE_ROLE_KEY');

  return {
    engineVersion: '2.0.0-intelligence',
    timestamp: new Date().toISOString(),
    providers,
    cache: getFootballCacheStats(),
    supabasePersistence: {
      customConfigured: Boolean(supaUrl && serviceRoleKey),
      hasServiceRoleKey: Boolean(serviceRoleKey),
      normalizedSchemaReady: null,
    },
    lastSyncAt: lastEngineSyncAt,
  };
}

/**
 * Optional relational DB sync helper (persists competitions, standings, matches,
 * and data_sync_runs to Supabase ONLY when SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY are set).
 */
export async function syncEngineToDatabase(leagueCode = 'eng.1'): Promise<{
  persisted: boolean;
  status: 'success' | 'partial' | 'failed';
  reason?: string;
  recordsSynced: number;
  run: DataSyncRunRecord;
}> {
  const startedAt = new Date().toISOString();
  const comp = resolveCompetition(leagueCode);
  const jobName = `engine_sync:${comp.espnCode}`;
  const supaUrl = getServerEnv('SUPABASE_URL') || getServerEnv('VITE_SUPABASE_URL');
  const serviceKey = getServerEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supaUrl || !serviceKey) {
    const reason = 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in server environment.';
    const failedRun: DataSyncRunRecord = {
      id: `runtime-${Date.now()}`,
      jobName,
      provider: 'espn_scoreboard_v2 -> supabase',
      status: 'failed',
      recordsSynced: 0,
      errorMessage: reason,
      metadata: { league: comp.espnCode },
      startedAt,
      finishedAt: new Date().toISOString(),
      source: 'server_runtime',
    };
    pushRuntimeSyncRun(failedRun);
    return {
      persisted: false,
      status: 'failed',
      reason,
      recordsSynced: 0,
      run: failedRun,
    };
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };

  let count = 0;
  const errors: string[] = [];

  try {
    const [standingsRes, fixturesRes] = await Promise.all([
      getStandings(comp.espnCode),
      getFixtures({ league: comp.espnCode, status: 'all', limit: 60 }),
    ]);

    // 1. Upsert competition
    const compRes = await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/competitions`, {
      method: 'POST',
      headers,
      body: JSON.stringify([
        {
          id: comp.id,
          provider_code: comp.espnCode,
          espn_code: comp.espnCode,
          api_football_id: comp.apiFootballId,
          name: comp.name,
          country: comp.country,
          region: comp.region,
          tier: comp.tier,
          season_label: comp.season,
          logo_url: comp.logoUrl,
          is_supported: true,
        },
      ]),
    });
    if (!compRes.ok) {
      errors.push(`competitions HTTP ${compRes.status}`);
    } else {
      count += 1;
    }

    // 2. Upsert standings
    if (standingsRes.data.rows.length > 0) {
      const standingRows = standingsRes.data.rows.map((r) => ({
        id: `${comp.id}:${comp.season}:${r.teamId}`,
        competition_id: comp.id,
        season_label: comp.season,
        team_name: r.team,
        logo_url: r.logo,
        position: r.position,
        played: r.played,
        won: r.won,
        drawn: r.drawn,
        lost: r.lost,
        goals_for: r.gf,
        goals_against: r.ga,
        goal_difference: r.gd,
        points: r.points,
        form: r.form,
      }));
      const stRes = await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/standings`, {
        method: 'POST',
        headers,
        body: JSON.stringify(standingRows),
      });
      if (stRes.ok) {
        count += standingRows.length;
      } else {
        errors.push(`standings HTTP ${stRes.status}`);
      }
    }

    // 3. Upsert matches
    if (fixturesRes.data.length > 0) {
      const matchRows = fixturesRes.data.map((m) => ({
        id: m.id,
        external_id: m.externalId,
        competition_id: m.competitionId,
        home_team_name: m.homeTeam,
        away_team_name: m.awayTeam,
        home_logo: m.homeLogo,
        away_logo: m.awayLogo,
        league_name: m.league,
        kickoff_at: m.kickoffAt,
        status: m.status,
        minute: typeof m.minute === 'number' ? m.minute : null,
        home_score: m.homeScore,
        away_score: m.awayScore,
        venue: m.venue,
        referee: m.referee,
        provider_source: m.providerSource,
        data_quality: m.dataQuality,
        last_synced_at: m.lastSyncedAt,
      }));
      const mRes = await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/matches`, {
        method: 'POST',
        headers,
        body: JSON.stringify(matchRows),
      });
      if (mRes.ok) {
        count += matchRows.length;
      } else {
        errors.push(`matches HTTP ${mRes.status}`);
      }

      // 4. Insert immutable model_evaluations rows (ignore duplicates — never overwrite past model forecasts)
      const evalRows = fixturesRes.data.map((m) => {
        const pH = Number((m.probabilities.homeWinPct / 100).toFixed(4));
        const pD = Number((m.probabilities.drawPct / 100).toFixed(4));
        const pA = Number(Math.max(0.01, 1 - pH - pD).toFixed(4));
        const hasScore = m.status === 'finished' && m.homeScore !== null && m.awayScore !== null;
        const outcomeMetrics = hasScore
          ? evaluateSingleMatchProbabilities({
              probHome: pH,
              probDraw: pD,
              probAway: pA,
              projectedOutcome: m.probabilities.projectedOutcome,
              actualHomeScore: m.homeScore as number,
              actualAwayScore: m.awayScore as number,
            })
          : null;

        return {
          match_id: m.id,
          fixture_external_id: m.externalId,
          model_version: m.probabilities.modelVersion || 'poisson-baseline-v1',
          home_team: m.homeTeam,
          away_team: m.awayTeam,
          league: m.league,
          kickoff_at: m.kickoffAt,
          prob_home: pH,
          prob_draw: pD,
          prob_away: pA,
          projected_outcome: m.probabilities.projectedOutcome,
          actual_outcome: outcomeMetrics?.actualOutcome ?? null,
          actual_home_score: hasScore ? m.homeScore : null,
          actual_away_score: hasScore ? m.awayScore : null,
          brier_score: outcomeMetrics?.brierScore ?? null,
          log_loss: outcomeMetrics?.logLoss ?? null,
          is_correct: outcomeMetrics?.isCorrect ?? null,
          evaluated_at: hasScore ? new Date().toISOString() : null,
        };
      });

      const evRes = await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/model_evaluations`, {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'resolution=ignore-duplicates',
        },
        body: JSON.stringify(evalRows),
      }).catch(() => null);
      if (evRes && !evRes.ok) {
        errors.push(`model_evaluations HTTP ${evRes.status}`);
      }
    }

    const finishedAt = new Date().toISOString();
    const finalStatus: 'success' | 'partial' | 'failed' =
      errors.length === 0 ? 'success' : count > 0 ? 'partial' : 'failed';

    if (finalStatus !== 'failed') {
      lastEngineSyncAt = finishedAt;
    }

    const errorMessage = errors.length > 0 ? errors.join('; ') : null;
    const runRecord: DataSyncRunRecord = {
      id: `runtime-${Date.now()}`,
      jobName,
      provider: 'espn_scoreboard_v2 -> supabase',
      status: finalStatus,
      recordsSynced: count,
      errorMessage,
      metadata: {
        league: comp.espnCode,
        standingsRows: standingsRes.data.rows.length,
        fixturesRows: fixturesRes.data.length,
      },
      startedAt,
      finishedAt,
      source: 'server_runtime',
    };

    // Persist audit record into public.data_sync_runs when available
    await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/data_sync_runs`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        {
          job_name: runRecord.jobName,
          provider: runRecord.provider,
          status: runRecord.status,
          records_synced: runRecord.recordsSynced,
          error_message: runRecord.errorMessage,
          metadata: runRecord.metadata,
          started_at: runRecord.startedAt,
          finished_at: runRecord.finishedAt,
        },
      ]),
    }).catch(() => null);

    pushRuntimeSyncRun(runRecord);
    return {
      persisted: finalStatus !== 'failed',
      status: finalStatus,
      reason: errorMessage || undefined,
      recordsSynced: count,
      run: runRecord,
    };
  } catch (err: any) {
    const finishedAt = new Date().toISOString();
    const reason = err?.message || 'Database upsert failed (verify normalized schema migration is applied).';
    const failedRun: DataSyncRunRecord = {
      id: `runtime-${Date.now()}`,
      jobName,
      provider: 'espn_scoreboard_v2 -> supabase',
      status: count > 0 ? 'partial' : 'failed',
      recordsSynced: count,
      errorMessage: reason,
      metadata: { league: comp.espnCode },
      startedAt,
      finishedAt,
      source: 'server_runtime',
    };
    pushRuntimeSyncRun(failedRun);
    return {
      persisted: false,
      status: failedRun.status,
      reason,
      recordsSynced: count,
      run: failedRun,
    };
  }
}

export async function getAdminDataControlReport(): Promise<FootballEngineResponse<AdminDataControlReport>> {
  const engineStatus = getEngineStatus();
  const supaUrl = getServerEnv('SUPABASE_URL') || getServerEnv('VITE_SUPABASE_URL');
  const serviceKey = getServerEnv('SUPABASE_SERVICE_ROLE_KEY');
  const readKey = serviceKey || getServerEnv('VITE_SUPABASE_PUBLISHABLE_KEY');

  const trackedTables = [
    'competitions',
    'matches',
    'standings',
    'teams',
    'players',
    'model_evaluations',
    'data_sync_runs',
    'user_preferences',
  ];

  const dbSyncRuns: DataSyncRunRecord[] = [];
  const dbRecordCounts: AdminDbTableCount[] = [];

  if (supaUrl && readKey) {
    const base = supaUrl.replace(/\/$/, '');
    const baseHeaders = {
      apikey: readKey,
      Authorization: `Bearer ${readKey}`,
      Accept: 'application/json',
    };

    try {
      const runsRes = await fetch(
        `${base}/rest/v1/data_sync_runs?select=*&order=started_at.desc&limit=25`,
        { headers: baseHeaders }
      );
      if (runsRes.ok) {
        const rows = (await runsRes.json()) as any[];
        if (Array.isArray(rows)) {
          for (const row of rows) {
            dbSyncRuns.push({
              id: String(row.id),
              jobName: String(row.job_name || 'sync'),
              provider: String(row.provider || 'espn'),
              status: (['running', 'success', 'partial', 'failed'].includes(String(row.status))
                ? row.status
                : 'failed') as DataSyncRunRecord['status'],
              recordsSynced: Number(row.records_synced ?? 0),
              errorMessage: row.error_message ? String(row.error_message) : null,
              metadata: (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<string, unknown>,
              startedAt: String(row.started_at || new Date().toISOString()),
              finishedAt: row.finished_at ? String(row.finished_at) : null,
              source: 'supabase_db',
            });
          }
        }
      }
    } catch {
      // Ignore if data_sync_runs table hasn't been created yet
    }

    await Promise.all(
      trackedTables.map(async (table) => {
        try {
          const countRes = await fetch(`${base}/rest/v1/${table}?select=id&limit=1`, {
            headers: {
              ...baseHeaders,
              Prefer: 'count=exact',
            },
          });
          if (!countRes.ok) {
            dbRecordCounts.push({
              table,
              count: null,
              status: 'error',
              error: `HTTP ${countRes.status}`,
            });
            return;
          }
          const cr = countRes.headers.get('content-range') || '';
          const match = cr.match(/\/(\d+)$/);
          const countVal = match ? Number(match[1]) : null;
          dbRecordCounts.push({
            table,
            count: countVal,
            status: 'ok',
          });
        } catch (err: any) {
          dbRecordCounts.push({
            table,
            count: null,
            status: 'error',
            error: err?.message || 'Query failed',
          });
        }
      })
    );
  } else {
    for (const table of trackedTables) {
      dbRecordCounts.push({
        table,
        count: null,
        status: 'unconfigured',
        error: 'SUPABASE_URL or service/publishable key missing',
      });
    }
  }

  let cronDaemonStatus: AdminDataControlReport['cronDaemonStatus'] = null;
  try {
    const { getCronSchedulerStatus } = await import('./cronScheduler.ts');
    const st = getCronSchedulerStatus();
    cronDaemonStatus = {
      running: Boolean(st?.running),
      totalRuns: Number(st?.totalRuns ?? 0),
      totalFails: Number(st?.totalFails ?? 0),
      startedAt: st?.startedAt ? String(st.startedAt) : null,
    };
  } catch {
    cronDaemonStatus = null;
  }

  const mergedRuns = [...dbSyncRuns, ...runtimeSyncRuns]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 30);

  const lastSuccessRun = mergedRuns.find((r) => r.status === 'success' || r.status === 'partial');
  const failedSyncCount = mergedRuns.filter((r) => r.status === 'failed').length;
  const competitionsMissingLogo = ENGINE_COMPETITIONS.filter((c) => !c.logoUrl).length;

  const generatedAt = new Date().toISOString();
  return {
    success: true,
    data: {
      engineStatus,
      syncRuns: mergedRuns,
      dbRecordCounts,
      supportedCompetitionsCount: ENGINE_COMPETITIONS.length,
      lastSuccessfulSyncAt: lastSuccessRun?.finishedAt || lastSuccessRun?.startedAt || engineStatus.lastSyncAt,
      failedSyncCount,
      missingAssetsSummary: {
        competitionsMissingLogo,
        totalCompetitions: ENGINE_COMPETITIONS.length,
      },
      cronDaemonStatus,
      generatedAt,
    },
    source: 'admin_data_control',
    cached: false,
    lastUpdated: generatedAt,
  };
}

export async function getModelEvaluationReport(opts?: {
  league?: string;
  modelVersion?: string;
}): Promise<FootballEngineResponse<CanonicalModelEvaluationReport>> {
  const requestedVersion = (opts?.modelVersion || 'all').trim() || 'all';
  const requestedLeague = (opts?.league || 'all').trim();
  const cacheKey = `engine:model_eval:${requestedLeague}:${requestedVersion}`;

  const report = await fetchWithCacheAndDeduplication<CanonicalModelEvaluationReport>(
    cacheKey,
    CACHE_TTLS.STANDINGS,
    async () => {
      const supaUrl = getServerEnv('SUPABASE_URL') || getServerEnv('VITE_SUPABASE_URL');
      const supaKey =
        getServerEnv('SUPABASE_SERVICE_ROLE_KEY') || getServerEnv('VITE_SUPABASE_PUBLISHABLE_KEY');

      const dbRecords: ModelEvaluationRecord[] = [];
      if (supaUrl && supaKey) {
        try {
          const res = await fetch(
            `${supaUrl.replace(/\/$/, '')}/rest/v1/model_evaluations?select=*&actual_outcome=not.is.null&order=kickoff_at.desc&limit=250`,
            {
              headers: {
                apikey: supaKey,
                Authorization: `Bearer ${supaKey}`,
                Accept: 'application/json',
              },
            }
          );
          if (res.ok) {
            const rows = (await res.json()) as any[];
            if (Array.isArray(rows)) {
              for (const row of rows) {
                const pH = Number(row.prob_home);
                const pD = Number(row.prob_draw);
                const pA = Number(row.prob_away);
                const proj = row.projected_outcome as 'Home Win' | 'Draw' | 'Away Win';
                const hScore = sanitizeGoalScore(row.actual_home_score);
                const aScore = sanitizeGoalScore(row.actual_away_score);
                const computed =
                  hScore !== null && aScore !== null
                    ? evaluateSingleMatchProbabilities({
                        probHome: pH,
                        probDraw: pD,
                        probAway: pA,
                        projectedOutcome: proj,
                        actualHomeScore: hScore,
                        actualAwayScore: aScore,
                      })
                    : null;

                dbRecords.push({
                  id: String(row.id),
                  fixtureExternalId: String(row.fixture_external_id),
                  modelVersion: String(row.model_version || 'poisson-baseline-v1'),
                  homeTeam: String(row.home_team),
                  awayTeam: String(row.away_team),
                  league: String(row.league),
                  kickoffAt: String(row.kickoff_at),
                  probHome: pH,
                  probDraw: pD,
                  probAway: pA,
                  projectedOutcome: proj,
                  actualOutcome: (row.actual_outcome || computed?.actualOutcome || null) as any,
                  actualHomeScore: hScore,
                  actualAwayScore: aScore,
                  brierScore:
                    row.brier_score != null ? Number(row.brier_score) : computed?.brierScore ?? null,
                  logLoss: row.log_loss != null ? Number(row.log_loss) : computed?.logLoss ?? null,
                  isCorrect:
                    typeof row.is_correct === 'boolean'
                      ? row.is_correct
                      : computed?.isCorrect ?? null,
                  evaluatedAt: row.evaluated_at ? String(row.evaluated_at) : null,
                  source: 'model_evaluations_db',
                });
              }
            }
          }
        } catch {
          // Graceful fallback if model_evaluations table is not yet provisioned
        }
      }

      // Fetch completed matches + standings across major supported leagues for reproducible evaluation
      const leagueFilterParam =
        requestedLeague && requestedLeague.toLowerCase() !== 'all' ? requestedLeague : undefined;
      const [completedRes, standingsList] = await Promise.all([
        getCompletedMatches(leagueFilterParam, 120),
        Promise.all(
          ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'ken.1', 'uefa.champions'].map((code) =>
            getStandings(code).catch(() => null)
          )
        ),
      ]);

      const standingByTeamSlug = new Map<string, CanonicalStandingRow>();
      for (const st of standingsList) {
        for (const r of st?.data?.rows || []) {
          standingByTeamSlug.set(r.teamId, r);
        }
      }

      const completedMatches = (completedRes.data || []).filter(
        (m) => m.homeScore !== null && m.awayScore !== null
      );

      const seenCompositeKeys = new Set(
        dbRecords.map((r) => `${r.fixtureExternalId}:${r.modelVersion}`)
      );

      const backtestRecords: ModelEvaluationRecord[] = [];
      for (const m of completedMatches) {
        const key = `${m.externalId}:poisson-baseline-v1`;
        if (seenCompositeKeys.has(key)) continue;

        const homeSt = standingByTeamSlug.get(m.homeTeamId) || null;
        const awaySt = standingByTeamSlug.get(m.awayTeamId) || null;

        const probs = computeStatisticalMatchProbabilities({
          homeTeam: m.homeTeam,
          awayTeam: m.awayTeam,
          homeForm: m.homeForm || homeSt?.form,
          awayForm: m.awayForm || awaySt?.form,
          homeStanding: homeSt,
          awayStanding: awaySt,
        });

        const pH = Number((probs.homeWinPct / 100).toFixed(4));
        const pD = Number((probs.drawPct / 100).toFixed(4));
        const pA = Number(Math.max(0.01, 1 - pH - pD).toFixed(4));

        const evalRes = evaluateSingleMatchProbabilities({
          probHome: pH,
          probDraw: pD,
          probAway: pA,
          projectedOutcome: probs.projectedOutcome,
          actualHomeScore: m.homeScore as number,
          actualAwayScore: m.awayScore as number,
        });

        backtestRecords.push({
          id: `eval:${m.externalId}:poisson-baseline-v1`,
          fixtureExternalId: m.externalId,
          modelVersion: probs.modelVersion,
          homeTeam: m.homeTeam,
          awayTeam: m.awayTeam,
          league: m.league,
          kickoffAt: m.kickoffAt,
          probHome: pH,
          probDraw: pD,
          probAway: pA,
          projectedOutcome: probs.projectedOutcome,
          actualOutcome: evalRes.actualOutcome,
          actualHomeScore: m.homeScore,
          actualAwayScore: m.awayScore,
          brierScore: evalRes.brierScore,
          logLoss: evalRes.logLoss,
          isCorrect: evalRes.isCorrect,
          evaluatedAt: m.lastSyncedAt,
          source: 'engine_backtest',
        });
      }

      const combined = [...dbRecords, ...backtestRecords].sort((a, b) =>
        b.kickoffAt.localeCompare(a.kickoffAt)
      );

      const availableModelVersions = Array.from(new Set(combined.map((r) => r.modelVersion)));
      if (!availableModelVersions.includes('poisson-baseline-v1')) {
        availableModelVersions.push('poisson-baseline-v1');
      }

      const filtered = combined.filter((r) => {
        if (
          requestedVersion !== 'all' &&
          r.modelVersion.toLowerCase() !== requestedVersion.toLowerCase()
        ) {
          return false;
        }
        if (leagueFilterParam) {
          const comp = resolveCompetition(leagueFilterParam);
          const lq = leagueFilterParam.toLowerCase();
          if (
            r.league.toLowerCase() !== comp.name.toLowerCase() &&
            !r.league.toLowerCase().includes(lq)
          ) {
            return false;
          }
        }
        return true;
      });

      const totalCompletedObserved = completedMatches.length || filtered.length;
      const summary = computeMulticlassEvaluationSummary(filtered, totalCompletedObserved);

      const hasDb = filtered.some((r) => r.source === 'model_evaluations_db');
      const hasBacktest = filtered.some((r) => r.source === 'engine_backtest');
      const evaluationSource =
        hasDb && hasBacktest
          ? 'hybrid'
          : hasDb
          ? 'model_evaluations_db'
          : 'engine_completed_backtest';

      const limitations: string[] = [
        'Multi-class 3-way Brier Score ranges from 0.000 (perfect certainty) to 2.000 (worst), with a uniform 33.3% guess scoring ~0.667.',
        'When model_evaluations in Supabase has no pre-recorded snapshot for a finished match, the engine evaluates poisson-baseline-v1 reproducibly using current standings goal rates rather than historical point-in-time odds or lineups.',
        'Historical forecast rows stored in model_evaluations use UNIQUE (fixture_external_id, model_version) and ignore-duplicates inserts so past versions are never overwritten.',
      ];

      return {
        modelVersion: requestedVersion,
        availableModelVersions,
        evaluationSource,
        sampleSize: summary.sampleSize,
        totalCompletedObserved,
        predictionCoveragePct: summary.predictionCoveragePct,
        dateRange: summary.dateRange,
        metrics: summary.metrics,
        calibrationBins: summary.calibrationBins,
        leagueBreakdown: summary.leagueBreakdown,
        records: filtered.slice(0, 80),
        limitations,
        evaluatedAt: new Date().toISOString(),
      };
    }
  );

  return {
    success: true,
    data: report,
    source: report.evaluationSource,
    cached: false,
    lastUpdated: report.evaluatedAt,
    limitations: report.limitations,
  };
}

// ---------------------------------------------------------------------------
// Unified Request Dispatcher (/api/engine)
// ---------------------------------------------------------------------------

export async function handleEngineRequest(params: {
  action?: string;
  league?: string;
  region?: string;
  status?: 'upcoming' | 'live' | 'finished' | 'all';
  eventId?: string;
  team?: string;
  player?: string;
  query?: string;
  date?: string;
  limit?: number;
  modelVersion?: string;
}) {
  const action = (params.action || 'status').toLowerCase().trim();

  switch (action) {
    case 'competitions':
      return getCompetitions(params.region);
    case 'fixtures':
      return getFixtures({
        league: params.league,
        status: params.status || 'upcoming',
        date: params.date,
        limit: params.limit,
      });
    case 'live':
      return getLiveMatches(params.league);
    case 'results':
    case 'completed':
      return getCompletedMatches(params.league, params.limit || 60);
    case 'standings':
      return getStandings(params.league || 'eng.1');
    case 'match':
    case 'match_centre':
      return getMatchCentre(params.eventId || params.query || '', params.league);
    case 'teams':
      return getTeams(params.league || 'eng.1', params.query);
    case 'team':
      return getTeamProfile(params.team || params.query || '', params.league);
    case 'players':
      return getPlayers({
        league: params.league,
        team: params.team,
        query: params.query,
      });
    case 'player':
      return getPlayerProfile(params.player || params.query || '');
    case 'history':
      return getHistoricalRecords({
        team: params.team,
        league: params.league,
        limit: params.limit,
      });
    case 'model_evaluation':
    case 'evaluation':
      return getModelEvaluationReport({
        league: params.league,
        modelVersion: params.modelVersion || params.query,
      });
    case 'data_control':
      return getAdminDataControlReport();
    case 'sync':
      return syncEngineToDatabase(params.league || 'eng.1');
    case 'status':
    default:
      return {
        success: true,
        data: getEngineStatus(),
        source: 'engine_diagnostics',
        cached: false,
        lastUpdated: new Date().toISOString(),
      };
  }
}

function matchesLeagueQuery(match: CanonicalMatch, query: string): boolean {
  const q = query.toLowerCase().trim();
  const comp = resolveCompetition(query);
  if (match.competitionId.toLowerCase() === comp.id.toLowerCase()) return true;
  if (match.league.toLowerCase().includes(q) || q.includes(match.league.toLowerCase())) return true;
  if ((q === 'kpl' || q.includes('kenya')) && /kenya|kpl|fkf/i.test(match.league)) return true;
  return false;
}
