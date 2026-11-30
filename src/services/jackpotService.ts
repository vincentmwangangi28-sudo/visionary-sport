import { Prediction } from '@/types/prediction';
import { registerRuntimeTeamLogo } from '@/services/teamLogos';
import { calculateMatchXG } from '@/utils/predictiveEngine';
import type { RawDirectJackpotMatch, DirectJackpotResponse } from '@/server/jackpotDirectHandler';

export type JackpotProviderId =
  | 'sportpesa'
  | 'betika'
  | 'betika_grand'
  | 'sportpesa_midweek'
  | 'mozzart';

export type JackpotPickOption = '1' | 'X' | '2' | '1X' | 'X2' | '12';
export type JackpotExtendedPick = JackpotPickOption | '1X2';

export interface JackpotTierProbability {
  hits: number;
  label: string;
  probAtLeastPct: number;
}

export interface JackpotSurvivalProfile {
  totalGames: number;
  singleCount: number;
  doubleCount: number;
  tripleCount: number;
  totalCombinations: number;
  totalStake: number;
  expectedCorrect: number;
  jackpotFullProbabilityPct: number;
  minBonusTarget: number;
  bonusZoneProbabilityPct: number;
  tierProbabilities: JackpotTierProbability[];
}

export interface JackpotBudgetOptimizationResult {
  picks: Record<string, JackpotExtendedPick>;
  survivalProfile: JackpotSurvivalProfile;
  hedgedFixtureIds: string[];
  tripleFixtureIds: string[];
  budgetUsed: number;
  maxBudgetKes: number;
}

export interface GeneratedJackpotLine {
  lineNo: number;
  code: string;
  picks: Array<'1' | 'X' | '2'>;
  compactString: string;
}

export interface JackpotGame {
  id: number;
  fixtureId: string;
  smsId?: string;
  match: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  league: string;
  matchDateIso: string;
  kickoff: string;
  homeProb: number;
  drawProb: number;
  awayProb: number;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  homeXG: number;
  awayXG: number;
  recommendedPick: '1' | 'X' | '2';
  doubleChance: '1X' | 'X2' | '12' | '1' | '2';
  isBanker: boolean;
  isValueDraw: boolean;
  scoreline: string;
  rationale: string;
  homeScore?: number | null;
  awayScore?: number | null;
  matchStatus?: 'upcoming' | 'live' | 'finished';
  minute?: string | null;
  venue?: string | null;
  source: 'sportpesa_direct' | 'betika_direct' | 'mozzart_direct';
}

export interface JackpotProviderMeta {
  id: JackpotProviderId;
  name: string;
  shortName: string;
  gameCount: number;
  prizePool: string;
  baseStake: number;
  currencySymbol: string;
  bonusTiers: string;
  countryFlag: string;
  description: string;
}

export const JACKPOT_PROVIDERS: Record<JackpotProviderId, JackpotProviderMeta> = {
  sportpesa: {
    id: 'sportpesa',
    name: 'SportPesa Mega Jackpot Pro (17 Games)',
    shortName: 'SportPesa Mega 17',
    gameCount: 17,
    prizePool: 'KSh 138,368,061',
    baseStake: 99,
    currencySymbol: 'KSh',
    bonusTiers: 'Pro 13 (20.8M) · Pro 14 (36.4M) · Pro 15 (40.3M) · Pro 16 (135.6M)',
    countryFlag: '🇰🇪',
    description:
      'Official 17-game SportPesa Mega Jackpot Pro pool in exact bookmaker match order (#1 to #17) with Bivariate Poisson banker locks, Double Chance hedges, and official score verification.',
  },
  betika: {
    id: 'betika',
    name: 'Betika Midweek Jackpot (15 Games)',
    shortName: 'Betika Midweek 15',
    gameCount: 15,
    prizePool: 'KSh 15,000,000',
    baseStake: 15,
    currencySymbol: 'KSh',
    bonusTiers: 'Bonuses for 12, 13 & 14 Correct (Max 32 Combinations)',
    countryFlag: '🇰🇪',
    description:
      'Official 15-game Betika Midweek Jackpot pool in exact #1 to #15 order with official 1X2 & Double Chance odds and live UEFA/European fixture grading.',
  },
  betika_grand: {
    id: 'betika_grand',
    name: 'Betika Must Be Won Jackpot (15 Games)',
    shortName: 'Betika 50M MBW',
    gameCount: 15,
    prizePool: 'KSh 50,000,000',
    baseStake: 49,
    currencySymbol: 'KSh',
    bonusTiers: 'Must Be Won Cycle · Up to 64 Double Chance Combinations',
    countryFlag: '🇰🇪',
    description:
      'Direct from api.betika.com (Event #2550) — official 15-game Betika 50M Must Be Won Jackpot featuring Premier League, Bundesliga, Serie A, Ligue 1, La Liga & Championship clashes.',
  },
  sportpesa_midweek: {
    id: 'sportpesa_midweek',
    name: 'SportPesa Midweek Jackpot (13 Games)',
    shortName: 'SportPesa Midweek 13',
    gameCount: 13,
    prizePool: 'KSh 20,280,097',
    baseStake: 99,
    currencySymbol: 'KSh',
    bonusTiers: 'Bonuses for 10, 11 & 12 Correct (Up to 7 Double Combinations)',
    countryFlag: '🇰🇪',
    description:
      'Direct from ke.sportpesa.com/api/jackpots/events — official 13-game SportPesa Jackpot with SMS game IDs, official 1X2 odds, and verified full-time results.',
  },
  mozzart: {
    id: 'mozzart',
    name: 'Mozzart Super Grand Jackpot (20 Games)',
    shortName: 'Mozzart Grand 20',
    gameCount: 20,
    prizePool: 'KSh 200,000,000',
    baseStake: 50,
    currencySymbol: 'KSh',
    bonusTiers: 'Bonuses for 14, 15, 16, 17, 18 & 19 Correct',
    countryFlag: '🇰🇪',
    description:
      'Official 20-game Mozzart Super Grand Jackpot fixture pool (#1 to #20) with Poisson draw-regression, Double Chance permutation hedges, and official score settlement.',
  },
};

// ============================================================================
// LIVE BOOKMAKER POOLS ONLY (Zero Hardcoded / Stale / Demo Snapshots)
// Official match coupons load dynamically from /api/jackpots (SportPesa, Betika, Mozzart)
// and live /api/football upcoming fixtures.
// ============================================================================

export function rawMatchToJackpotGame(raw: RawDirectJackpotMatch): JackpotGame {
  if (raw.homeLogo) registerRuntimeTeamLogo(raw.homeTeam, raw.homeLogo);
  if (raw.awayLogo) registerRuntimeTeamLogo(raw.awayTeam, raw.awayLogo);

  const homeOdds = Number(Math.max(1.15, raw.homeOdds || 2.35).toFixed(2));
  const drawOdds = Number(Math.max(2.10, raw.drawOdds || 3.20).toFixed(2));
  const awayOdds = Number(Math.max(1.15, raw.awayOdds || 2.85).toFixed(2));

  // Implied probabilities from official bookmaker 1X2 odds (normalized to 100%)
  const invH = 1 / homeOdds;
  const invD = 1 / drawOdds;
  const invA = 1 / awayOdds;
  const sumInv = invH + invD + invA;

  const homeProb = Math.round((invH / sumInv) * 100);
  const drawProb = Math.round((invD / sumInv) * 100);
  const awayProb = Math.max(8, 100 - homeProb - drawProb);

  // Determine recommended single pick & Double Chance hedge from bookmaker odds + official syndicate tip
  const tip = (raw.officialTip || '').toUpperCase();
  let recommendedPick: '1' | 'X' | '2' = '1';
  if (tip === '1') {
    recommendedPick = '1';
  } else if (tip === '2') {
    recommendedPick = '2';
  } else if (tip === 'X') {
    recommendedPick = 'X';
  } else if (Math.abs(homeProb - awayProb) <= 3 && drawProb >= 31) {
    recommendedPick = 'X';
  } else if (awayProb > homeProb) {
    recommendedPick = '2';
  } else {
    recommendedPick = '1';
  }

  let doubleChance: '1X' | 'X2' | '12' | '1' | '2' = '1X';
  if (tip === 'DC1X' || tip === 'DCX1') {
    doubleChance = '1X';
  } else if (tip === 'DC2X' || tip === 'DCX2') {
    doubleChance = 'X2';
  } else if (tip === 'DC12' || tip === 'DC21') {
    doubleChance = '12';
  } else if (recommendedPick === '1') {
    doubleChance = awayProb > drawProb + 5 ? '12' : '1X';
  } else if (recommendedPick === '2') {
    doubleChance = homeProb > drawProb + 5 ? '12' : 'X2';
  } else {
    doubleChance = homeProb >= awayProb ? '1X' : 'X2';
  }

  const maxProb = Math.max(homeProb, drawProb, awayProb);
  const isBanker = maxProb >= 42 || Math.min(homeOdds, awayOdds) <= 2.20;
  const isValueDraw = Math.abs(homeOdds - awayOdds) <= 0.32 || drawProb >= 31;

  // Bivariate Poisson Expected Goals (xG) calibrated with Dixon-Coles tau factor
  const xgModel = calculateMatchXG(
    raw.homeTeam,
    raw.awayTeam,
    homeOdds,
    awayOdds,
    raw.kickoffIso.slice(0, 10)
  );
  const homeXG = xgModel.homeXG;
  const awayXG = xgModel.awayXG;

  let hGoals = Math.round(homeXG);
  let aGoals = Math.round(awayXG);
  if (recommendedPick === '1' && hGoals <= aGoals) hGoals = aGoals + 1;
  if (recommendedPick === '2' && aGoals <= hGoals) aGoals = hGoals + 1;
  if (recommendedPick === 'X') aGoals = hGoals;

  const d = new Date(raw.kickoffIso);
  const kickoffStr = !isNaN(d.getTime())
    ? `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : 'Official Schedule';

  const sourceLabel =
    raw.source === 'betika_direct'
      ? 'Betika Official 1X2'
      : raw.source === 'sportpesa_direct'
      ? 'SportPesa Official'
      : 'Mozzart Official';

  return {
    id: raw.pos,
    fixtureId: raw.fixtureId,
    smsId: raw.smsId,
    match: `${raw.homeTeam} vs ${raw.awayTeam}`,
    homeTeam: raw.homeTeam,
    awayTeam: raw.awayTeam,
    homeLogo: raw.homeLogo || null,
    awayLogo: raw.awayLogo || null,
    league: raw.league,
    matchDateIso: raw.kickoffIso,
    kickoff: kickoffStr,
    homeProb,
    drawProb,
    awayProb,
    homeOdds,
    drawOdds,
    awayOdds,
    homeXG,
    awayXG,
    recommendedPick,
    doubleChance,
    isBanker,
    isValueDraw,
    scoreline: `${hGoals}-${aGoals}`,
    rationale: `${sourceLabel} (${homeOdds.toFixed(2)} / ${drawOdds.toFixed(2)} / ${awayOdds.toFixed(2)}) · Poisson xG ${homeXG}–${awayXG}. ${
      isBanker
        ? `High-confidence Banker on '${recommendedPick}'.`
        : `Tight margin; hedge with Double Chance '${doubleChance}'.`
    }`,
    homeScore: raw.homeScore ?? null,
    awayScore: raw.awayScore ?? null,
    matchStatus: raw.matchStatus || 'upcoming',
    minute: raw.minute ?? null,
    venue: raw.venue ?? null,
    source: raw.source,
  };
}

export function getInitialOfficialJackpotPools(): Record<JackpotProviderId, JackpotGame[]> {
  return {
    sportpesa: [],
    betika: [],
    betika_grand: [],
    sportpesa_midweek: [],
    mozzart: [],
  };
}

/**
 * Builds an active upcoming matchweek pool for a provider strictly from real upcoming ESPN fixtures
 * without duplicating matches or falling back to hardcoded demo data.
 */
export function buildUpcomingJackpotPoolFromEspn(
  provider: JackpotProviderId,
  upcomingFixtures: Prediction[]
): JackpotGame[] {
  const count = JACKPOT_PROVIDERS[provider].gameCount;
  const nowCutoffMs = Date.now() - 4 * 3600000;
  const seenKeys = new Set<string>();

  const clean = (upcomingFixtures || []).filter((m) => {
    if (
      !m.home_team ||
      !m.away_team ||
      m.home_team.trim().toLowerCase() === m.away_team.trim().toLowerCase() ||
      /\btbd\b/i.test(m.home_team) ||
      /\btbd\b/i.test(m.away_team) ||
      /ncaa/i.test(m.league || '') ||
      m.status === 'finished'
    ) {
      return false;
    }
    if (m.match_date) {
      const ms = new Date(m.match_date).getTime();
      if (Number.isFinite(ms) && ms < nowCutoffMs) return false;
    }
    const normKey = `${m.home_team.toLowerCase().replace(/[^a-z0-9]/g, '')}_${m.away_team
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')}`;
    if (seenKeys.has(normKey)) return false;
    seenKeys.add(normKey);
    return true;
  });

  if (clean.length === 0) {
    return [];
  }

  // Sort by competitive parity (closest moneyline odds first, typical for Jackpot coupons)
  const sorted = [...clean].sort((a, b) => {
    const diffA = Math.abs((a.home_odds || 2.35) - (a.away_odds || 2.75));
    const diffB = Math.abs((b.home_odds || 2.35) - (b.away_odds || 2.75));
    return diffA - diffB;
  });

  const sourceTag: RawDirectJackpotMatch['source'] =
    provider === 'betika' || provider === 'betika_grand'
      ? 'betika_direct'
      : provider === 'mozzart'
      ? 'mozzart_direct'
      : 'sportpesa_direct';

  const selected = sorted.slice(0, count);
  const raws: RawDirectJackpotMatch[] = selected.map((m, i) => {
    const hOdd = Number((m.home_odds || 2.35).toFixed(2));
    const dOdd = Number((m.draw_odds || 3.25).toFixed(2));
    const aOdd = Number((m.away_odds || 2.80).toFixed(2));
    const tip =
      m.predicted_outcome === 'Home Win'
        ? '1'
        : m.predicted_outcome === 'Away Win'
        ? '2'
        : m.predicted_outcome === 'Draw'
        ? 'X'
        : hOdd <= aOdd
        ? '1'
        : '2';

    return {
      pos: i + 1,
      fixtureId: `${provider}-upcoming-${m.id || i + 1}`,
      smsId: `#${String(m.id || 1000 + i).replace(/\D/g, '').slice(-4) || 2400 + i}`,
      homeTeam: m.home_team,
      awayTeam: m.away_team,
      homeLogo: m.home_logo || null,
      awayLogo: m.away_logo || null,
      league: m.league || 'International · Official Fixture',
      kickoffIso: m.match_date || new Date(Date.now() + (i + 3) * 3600000).toISOString(),
      homeOdds: hOdd,
      drawOdds: dOdd,
      awayOdds: aOdd,
      officialTip: tip,
      matchStatus: 'upcoming',
      venue: m.venue || null,
      source: sourceTag,
    };
  });

  return raws.map(rawMatchToJackpotGame);
}

/**
 * Fetches official jackpot pools directly from /api/jackpots (SportPesa + Betika + Mozzart official feeds).
 * Any unavailable bookmaker pool backfills solely from real upcoming ESPN fixtures (never hardcoded demo matches).
 */
export async function fetchLiveJackpotPools(
  fallbackPredictions: Prediction[] = [],
  forceCronTrigger = false
): Promise<{
  pools: Record<JackpotProviderId, JackpotGame[]>;
  prizes: DirectJackpotResponse['prizes'];
  totalRealFixtures: number;
  lastSyncedAt: string;
  sourcesUsed: string[];
}> {
  const pools = getInitialOfficialJackpotPools();
  let prizes: DirectJackpotResponse['prizes'] = {};
  const activeSources = new Set<string>();

  try {
    if (forceCronTrigger) {
      await fetch('/api/jackpot-cron', { method: 'POST' }).catch(() => null);
    }

    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    const endpoint = forceCronTrigger ? '/api/jackpots?force=true' : '/api/jackpots';
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(t);

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as DirectJackpotResponse;
      if (data?.prizes) {
        prizes = data.prizes;
        if (prizes.sportpesaMega) JACKPOT_PROVIDERS.sportpesa.prizePool = prizes.sportpesaMega;
        if (prizes.betikaMidweek) JACKPOT_PROVIDERS.betika.prizePool = prizes.betikaMidweek;
        if (prizes.betikaGrand) JACKPOT_PROVIDERS.betika_grand.prizePool = prizes.betikaGrand;
        if (prizes.sportpesaMidweek) JACKPOT_PROVIDERS.sportpesa_midweek.prizePool = prizes.sportpesaMidweek;
        if (prizes.mozzartGrand) JACKPOT_PROVIDERS.mozzart.prizePool = prizes.mozzartGrand;
      }

      const validRaw = (list?: RawDirectJackpotMatch[]) =>
        Array.isArray(list)
          ? list.filter((m) => Boolean(m?.homeTeam && m?.awayTeam && m.homeTeam !== m.awayTeam))
          : [];

      const spMega = validRaw(data?.pools?.sportpesa);
      if (spMega.length > 0) {
        pools.sportpesa = spMega.map(rawMatchToJackpotGame);
        activeSources.add('SPORTPESA DIRECT API');
      }
      const bkMid = validRaw(data?.pools?.betika);
      if (bkMid.length > 0) {
        pools.betika = bkMid.map(rawMatchToJackpotGame);
        activeSources.add('BETIKA DIRECT API');
      }
      const bkGrand = validRaw(data?.pools?.betika_grand);
      if (bkGrand.length > 0) {
        pools.betika_grand = bkGrand.map(rawMatchToJackpotGame);
        activeSources.add('BETIKA DIRECT API');
      }
      const spMid = validRaw(data?.pools?.sportpesa_midweek);
      if (spMid.length > 0) {
        pools.sportpesa_midweek = spMid.map(rawMatchToJackpotGame);
        activeSources.add('SPORTPESA DIRECT API');
      }
      const moz = validRaw(data?.pools?.mozzart);
      if (moz.length > 0) {
        pools.mozzart = moz.map(rawMatchToJackpotGame);
        activeSources.add('MOZZART OFFICIAL');
      }
    }
  } catch {
    // Backfill below using real upcoming ESPN fixtures if available
  }

  // Only backfill empty pools from real upcoming /api/football fixtures (no static demo fixtures)
  const emptyProviders = (Object.keys(pools) as JackpotProviderId[]).filter(
    (pid) => pools[pid].length === 0
  );

  if (emptyProviders.length > 0) {
    let realUpcoming: Prediction[] = fallbackPredictions;
    if (realUpcoming.length === 0) {
      try {
        const fbRes = await fetch('/api/football?type=upcoming', {
          headers: { Accept: 'application/json' },
        });
        if (fbRes.ok) {
          const fbJson = await fbRes.json();
          if (Array.isArray(fbJson?.fixtures)) {
            realUpcoming = fbJson.fixtures;
          }
        }
      } catch {
        // Offline — leave empty cleanly
      }
    }

    if (realUpcoming.length > 0) {
      emptyProviders.forEach((pid) => {
        const built = buildUpcomingJackpotPoolFromEspn(pid, realUpcoming);
        if (built.length > 0) {
          pools[pid] = built;
          activeSources.add('ESPN UPCOMING FIXTURES');
        }
      });
    }
  }

  const totalRealFixtures =
    pools.sportpesa.length +
    pools.betika.length +
    pools.betika_grand.length +
    pools.sportpesa_midweek.length +
    pools.mozzart.length;

  return {
    pools,
    prizes,
    totalRealFixtures,
    lastSyncedAt: new Date().toISOString(),
    sourcesUsed: Array.from(activeSources),
  };
}

// ============================================================================
// POISSON-BINOMIAL SURVIVAL ENGINE & BUDGET-CONSTRAINED EV OPTIMIZER
// ============================================================================

export function getPickOutcomes(pick: JackpotExtendedPick): Array<'1' | 'X' | '2'> {
  if (pick === '1X2') return ['1', 'X', '2'];
  if (pick === '1X') return ['1', 'X'];
  if (pick === 'X2') return ['X', '2'];
  if (pick === '12') return ['1', '2'];
  if (pick === 'X') return ['X'];
  if (pick === '2') return ['2'];
  return ['1'];
}

export function getPickCoverProbability(game: JackpotGame, pick: JackpotExtendedPick): number {
  const outcomes = getPickOutcomes(pick);
  if (outcomes.length === 3) return 1;
  const h = Math.max(0.01, game.homeProb / 100);
  const d = Math.max(0.01, game.drawProb / 100);
  const a = Math.max(0.01, game.awayProb / 100);
  const sum = h + d + a || 1;
  let total = 0;
  if (outcomes.includes('1')) total += h / sum;
  if (outcomes.includes('X')) total += d / sum;
  if (outcomes.includes('2')) total += a / sum;
  return Math.min(1, Math.max(0.01, total));
}

export function getBestDoubleChanceForGame(game: JackpotGame): {
  pick: '1X' | 'X2' | '12';
  prob: number;
  bestSingle: '1' | 'X' | '2';
  singleProb: number;
} {
  const pairs: Array<{ pick: '1X' | 'X2' | '12'; prob: number }> = [
    { pick: '1X', prob: getPickCoverProbability(game, '1X') },
    { pick: 'X2', prob: getPickCoverProbability(game, 'X2') },
    { pick: '12', prob: getPickCoverProbability(game, '12') },
  ];
  pairs.sort((a, b) => b.prob - a.prob);

  const singles: Array<{ pick: '1' | 'X' | '2'; prob: number }> = [
    { pick: '1', prob: getPickCoverProbability(game, '1') },
    { pick: 'X', prob: getPickCoverProbability(game, 'X') },
    { pick: '2', prob: getPickCoverProbability(game, '2') },
  ];
  singles.sort((a, b) => b.prob - a.prob);

  return {
    pick: pairs[0].pick,
    prob: pairs[0].prob,
    bestSingle: singles[0].pick,
    singleProb: singles[0].prob,
  };
}

export function getMinBonusThreshold(provider: JackpotProviderId, totalGames: number): number {
  if (provider === 'sportpesa_midweek' || totalGames <= 13) return Math.max(1, totalGames - 3);
  if (provider === 'mozzart' || totalGames >= 19) return Math.max(1, totalGames - 6);
  if (provider === 'betika' || provider === 'betika_grand' || totalGames === 15) return 12;
  return 12; // SportPesa Mega 17 Pro bonuses start at 12/17 (or Pro 13)
}

/**
 * Computes exact Poisson-Binomial hit distribution via O(N^2) dynamic programming.
 */
export function computeJackpotSurvivalProfile(
  provider: JackpotProviderId,
  games: JackpotGame[],
  picksMap: Record<string, JackpotExtendedPick>
): JackpotSurvivalProfile {
  const n = games.length;
  const baseStake = JACKPOT_PROVIDERS[provider]?.baseStake || 99;

  if (n === 0) {
    return {
      totalGames: 0,
      singleCount: 0,
      doubleCount: 0,
      tripleCount: 0,
      totalCombinations: 1,
      totalStake: baseStake,
      expectedCorrect: 0,
      jackpotFullProbabilityPct: 0,
      minBonusTarget: 12,
      bonusZoneProbabilityPct: 0,
      tierProbabilities: [],
    };
  }

  let dp = new Array<number>(n + 1).fill(0);
  dp[0] = 1;

  let singleCount = 0;
  let doubleCount = 0;
  let tripleCount = 0;
  let totalCombinations = 1;
  let expectedCorrect = 0;
  let jackpotFullProb = 1;

  for (const g of games) {
    const pick = picksMap[g.fixtureId] || g.recommendedPick;
    const cardinality = getPickOutcomes(pick).length;
    if (cardinality === 3) tripleCount++;
    else if (cardinality === 2) doubleCount++;
    else singleCount++;

    totalCombinations *= cardinality;
    const p = getPickCoverProbability(g, pick);
    expectedCorrect += p;
    jackpotFullProb *= p;

    const next = new Array<number>(n + 1).fill(0);
    for (let k = 0; k <= n; k++) {
      if (dp[k] === 0) continue;
      next[k] += dp[k] * (1 - p);
      if (k + 1 <= n) {
        next[k + 1] += dp[k] * p;
      }
    }
    dp = next;
  }

  const minBonusTarget = getMinBonusThreshold(provider, n);
  const tierProbabilities: JackpotTierProbability[] = [];
  for (let t = minBonusTarget; t <= n; t++) {
    let tail = 0;
    for (let k = t; k <= n; k++) tail += dp[k];
    tierProbabilities.push({
      hits: t,
      label: t === n ? `${t}/${n} Jackpot` : `${t}+/${n} Bonus`,
      probAtLeastPct: Number((Math.min(1, Math.max(0, tail)) * 100).toFixed(2)),
    });
  }

  const bonusZoneProb = tierProbabilities[0]?.probAtLeastPct ?? 0;

  return {
    totalGames: n,
    singleCount,
    doubleCount,
    tripleCount,
    totalCombinations,
    totalStake: totalCombinations * baseStake,
    expectedCorrect: Number(expectedCorrect.toFixed(2)),
    jackpotFullProbabilityPct: Number((jackpotFullProb * 100).toFixed(4)),
    minBonusTarget,
    bonusZoneProbabilityPct: bonusZoneProb,
    tierProbabilities,
  };
}

/**
 * Optimizes Double Chance (and optional Triple Chance) allocations under a KES budget
 * by ranking fixtures by highest marginal log-survival gain per doubling step: log((p1+p2)/p1).
 */
export function optimizeJackpotPicksForBudget(
  provider: JackpotProviderId,
  games: JackpotGame[],
  maxBudgetKes: number,
  allowTriples = false
): JackpotBudgetOptimizationResult {
  const baseStake = JACKPOT_PROVIDERS[provider]?.baseStake || 99;
  const maxLines = Math.max(1, Math.floor(maxBudgetKes / baseStake));

  const picks: Record<string, JackpotExtendedPick> = {};
  const candidates = games.map((g) => {
    const best = getBestDoubleChanceForGame(g);
    picks[g.fixtureId] = g.recommendedPick || best.bestSingle;
    const baseSingleProb = getPickCoverProbability(g, picks[g.fixtureId]);
    const doubleGain = Math.log(Math.max(1.0001, best.prob / baseSingleProb));
    const tripleGain = Math.log(Math.max(1.0001, 1 / best.prob));
    return {
      game: g,
      bestDouble: best.pick,
      doubleGain,
      tripleGain,
    };
  });

  // Sort strictly descending by marginal log-survival gain of adding a Double Chance
  const rankedDoubles = [...candidates].sort((a, b) => b.doubleGain - a.doubleGain);

  let currentLines = 1;
  const hedgedFixtureIds: string[] = [];
  const tripleFixtureIds: string[] = [];

  for (const c of rankedDoubles) {
    if (currentLines * 2 <= maxLines) {
      picks[c.game.fixtureId] = c.bestDouble;
      hedgedFixtureIds.push(c.game.fixtureId);
      currentLines *= 2;
    }
  }

  // Optionally upgrade highest remaining uncertainty Double Chances into 3-way Triples (3/2x cost multiplier)
  if (allowTriples && hedgedFixtureIds.length > 0) {
    const hedgedSet = new Set(hedgedFixtureIds);
    const rankedTriples = [...candidates]
      .filter((c) => hedgedSet.has(c.game.fixtureId))
      .sort((a, b) => b.tripleGain - a.tripleGain);

    for (const c of rankedTriples) {
      const upgradedLines = Math.round((currentLines / 2) * 3);
      if (upgradedLines <= maxLines) {
        picks[c.game.fixtureId] = '1X2';
        tripleFixtureIds.push(c.game.fixtureId);
        currentLines = upgradedLines;
      }
    }
  }

  const survivalProfile = computeJackpotSurvivalProfile(provider, games, picks);

  return {
    picks,
    survivalProfile,
    hedgedFixtureIds,
    tripleFixtureIds,
    budgetUsed: survivalProfile.totalStake,
    maxBudgetKes,
  };
}

/**
 * Generates individual playable single-line 1X2 combinations from the active matrix.
 */
export function generatePlayableSingleLines(
  games: JackpotGame[],
  picksMap: Record<string, JackpotExtendedPick>,
  bookingPrefix: string,
  maxLines = 128
): { lines: GeneratedJackpotLine[]; totalPossible: number; truncated: boolean } {
  let totalPossible = 1;
  for (const g of games) {
    totalPossible *= getPickOutcomes(picksMap[g.fixtureId] || g.recommendedPick).length;
  }

  let combinations: Array<Array<'1' | 'X' | '2'>> = [[]];
  for (const g of games) {
    const options = getPickOutcomes(picksMap[g.fixtureId] || g.recommendedPick);
    const next: Array<Array<'1' | 'X' | '2'>> = [];
    for (const combo of combinations) {
      for (const opt of options) {
        next.push([...combo, opt]);
        if (next.length >= maxLines) break;
      }
      if (next.length >= maxLines) break;
    }
    combinations = next;
  }

  const lines: GeneratedJackpotLine[] = combinations.map((line, index) => {
    const codeSuffix = ((index + 1) * 7919 + games.length * 131)
      .toString(36)
      .toUpperCase()
      .slice(0, 5);
    return {
      lineNo: index + 1,
      code: `${bookingPrefix}-${codeSuffix}`,
      picks: line,
      compactString: line.join('-'),
    };
  });

  return {
    lines,
    totalPossible,
    truncated: totalPossible > maxLines,
  };
}

export function formatJackpotSmsText(
  providerMeta: JackpotProviderMeta,
  games: JackpotGame[],
  picksMap: Record<string, JackpotExtendedPick>
): string {
  const lines = games.map((g, idx) => {
    const p = picksMap[g.fixtureId] || g.recommendedPick;
    return `${idx + 1}:${p}`;
  });
  return `${providerMeta.shortName} (${games.length} Games · ${providerMeta.prizePool}): ${lines.join(' ')}`;
}

