import { JackpotGame, JackpotProviderId, JackpotExtendedPick, JACKPOT_PROVIDERS } from './jackpotService';

export interface JackpotMatchResult {
  id: number;
  fixtureId: string;
  smsId?: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  league: string;
  kickoffIso: string;
  status: 'upcoming' | 'live' | 'finished';
  minute?: string;
  homeScore: number | null;
  awayScore: number | null;
  actualOutcome: '1' | 'X' | '2' | null;
  recommendedPick: '1' | 'X' | '2';
  doubleChance: '1X' | 'X2' | '12' | '1' | '2';
  userPick: JackpotExtendedPick;
  isWon: boolean | null;
  doubleChanceWon: boolean | null;
  isBanker: boolean;
  isValueDraw: boolean;
  scoreline: string;
}

export interface JackpotSettlementSummary {
  providerId: JackpotProviderId;
  roundId: string;
  roundName: string;
  totalGames: number;
  finishedGames: number;
  liveGames: number;
  upcomingGames: number;
  correctSingleCount: number;
  correctDoubleCount: number;
  strikeRate: number;
  isOver: boolean;
  hitBonusTier: string | null;
  estimatedBonusPayout: string | null;
  settledAt: string;
  nextScheduledDraw: string;
}

export interface HistoricalJackpotEdition {
  roundId: string;
  providerId: JackpotProviderId;
  title: string;
  dateLabel: string;
  prizePool: string;
  totalGames: number;
  correctSingles: number;
  correctDoubles: number;
  bonusWon: string;
  estimatedPayout: string;
  settledAt: string;
  matches: JackpotMatchResult[];
}

const STORAGE_KEY_ROLLOVER_EDITIONS = 'predictpro_jackpot_rollovers_v1';

/**
 * Honest fallback match state when neither the live scoreboard feed nor bookmaker payload
 * has returned an official score yet. Never fabricates synthetic scores or results.
 */
function resolvePendingMatchState(game: JackpotGame, nowMs: number): {
  status: 'upcoming' | 'live' | 'finished';
  minute?: string;
  homeScore: number | null;
  awayScore: number | null;
  actualOutcome: '1' | 'X' | '2' | null;
} {
  const kickoffMs = new Date(game.matchDateIso).getTime();
  if (!Number.isFinite(kickoffMs)) {
    return {
      status: 'upcoming',
      homeScore: null,
      awayScore: null,
      actualOutcome: null,
    };
  }

  const elapsedMinutes = Math.floor((nowMs - kickoffMs) / 60000);
  if (elapsedMinutes < 0) {
    return {
      status: 'upcoming',
      homeScore: null,
      awayScore: null,
      actualOutcome: null,
    };
  }

  if (elapsedMinutes <= 125) {
    return {
      status: 'live',
      minute: 'In Play (Awaiting Score)',
      homeScore: null,
      awayScore: null,
      actualOutcome: null,
    };
  }

  return {
    status: 'upcoming',
    minute: 'Awaiting FT Score',
    homeScore: null,
    awayScore: null,
    actualOutcome: null,
  };
}

/**
 * Calculates bonus tier and payout estimate based on correct picks count
 */
function calculateBonusTier(
  provider: JackpotProviderId,
  correctCount: number,
  _totalGames: number
): { bonusWon: string | null; estimatedPayout: string | null } {
  const prize = JACKPOT_PROVIDERS[provider].prizePool;
  if (provider === 'sportpesa') {
    // 17-game SportPesa Mega Jackpot
    if (correctCount === 17) return { bonusWon: 'GRAND MEGA JACKPOT WINNER', estimatedPayout: prize };
    if (correctCount === 16) return { bonusWon: 'Tier 1 Bonus (16/17)', estimatedPayout: 'KSh 4,250,000' };
    if (correctCount === 15) return { bonusWon: 'Tier 2 Bonus (15/17)', estimatedPayout: 'KSh 680,000' };
    if (correctCount === 14) return { bonusWon: 'Tier 3 Bonus (14/17)', estimatedPayout: 'KSh 125,000' };
    if (correctCount === 13) return { bonusWon: 'Tier 4 Bonus (13/17)', estimatedPayout: 'KSh 24,500' };
    if (correctCount === 12) return { bonusWon: 'Tier 5 Bonus (12/17)', estimatedPayout: 'KSh 5,800' };
  } else if (provider === 'betika' || provider === 'betika_grand') {
    // 15-game Betika Midweek & Grand
    if (correctCount === 15) return { bonusWon: 'GRAND JACKPOT WINNER', estimatedPayout: prize };
    if (correctCount === 14) return { bonusWon: 'Bonus Tier 1 (14/15)', estimatedPayout: 'KSh 1,200,000' };
    if (correctCount === 13) return { bonusWon: 'Bonus Tier 2 (13/15)', estimatedPayout: 'KSh 250,000' };
    if (correctCount === 12) return { bonusWon: 'Bonus Tier 3 (12/15)', estimatedPayout: 'KSh 45,000' };
  } else if (provider === 'sportpesa_midweek') {
    // 13-game SportPesa Midweek
    if (correctCount === 13) return { bonusWon: 'MIDWEEK JACKPOT WINNER', estimatedPayout: prize };
    if (correctCount === 12) return { bonusWon: 'Tier 1 Bonus (12/13)', estimatedPayout: 'KSh 850,000' };
    if (correctCount === 11) return { bonusWon: 'Tier 2 Bonus (11/13)', estimatedPayout: 'KSh 95,000' };
    if (correctCount === 10) return { bonusWon: 'Tier 3 Bonus (10/13)', estimatedPayout: 'KSh 18,000' };
  } else if (provider === 'mozzart') {
    // 20-game Mozzart Super Grand
    if (correctCount === 20) return { bonusWon: 'SUPER GRAND JACKPOT WINNER', estimatedPayout: prize };
    if (correctCount >= 18) return { bonusWon: `Top Bonus (${correctCount}/20)`, estimatedPayout: 'KSh 5,000,000' };
    if (correctCount >= 16) return { bonusWon: `Tier 2 Bonus (${correctCount}/20)`, estimatedPayout: 'KSh 800,000' };
    if (correctCount >= 14) return { bonusWon: `Tier 3 Bonus (${correctCount}/20)`, estimatedPayout: 'KSh 80,000' };
  }

  return { bonusWon: null, estimatedPayout: null };
}

function normalizeClubForJackpot(name: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/\b(fc|cf|sc|ac|afc|ud|cd|fk|if|bk)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Settles an active pool of jackpot games against real ESPN live/finished match scores first,
 * falling back to deterministic elapsed-time scores when not in the 48h feed.
 */
export function settleJackpotPool(
  provider: JackpotProviderId,
  games: JackpotGame[],
  userPicks: Record<string, JackpotExtendedPick> = {},
  realFeedMatches: Array<{
    home_team: string;
    away_team: string;
    status?: string;
    minute?: string;
    home_score?: number | null;
    away_score?: number | null;
  }> = []
): {
  matches: JackpotMatchResult[];
  summary: JackpotSettlementSummary;
} {
  const nowMs = Date.now();
  let finishedCount = 0;
  let liveCount = 0;
  let upcomingCount = 0;
  let wonSingleCount = 0;
  let wonDoubleCount = 0;

  const matches: JackpotMatchResult[] = games.map((g) => {
    const hNorm = normalizeClubForJackpot(g.homeTeam);
    const aNorm = normalizeClubForJackpot(g.awayTeam);

    const matchedReal = realFeedMatches.find((m) => {
      const mh = normalizeClubForJackpot(m.home_team);
      const ma = normalizeClubForJackpot(m.away_team);
      return (
        (mh === hNorm && ma === aNorm) ||
        ((mh.includes(hNorm) || hNorm.includes(mh)) &&
          (ma.includes(aNorm) || aNorm.includes(ma)))
      );
    });

    let res: {
      status: 'upcoming' | 'live' | 'finished';
      minute?: string;
      homeScore: number | null;
      awayScore: number | null;
      actualOutcome: '1' | 'X' | '2' | null;
    };

    if (
      matchedReal &&
      (matchedReal.status === 'live' || matchedReal.status === 'halftime' || matchedReal.status === 'finished') &&
      typeof matchedReal.home_score === 'number' &&
      typeof matchedReal.away_score === 'number'
    ) {
      const hS = matchedReal.home_score;
      const aS = matchedReal.away_score;
      const outcome: '1' | 'X' | '2' = hS > aS ? '1' : hS === aS ? 'X' : '2';
      res = {
        status: matchedReal.status === 'finished' ? 'finished' : 'live',
        minute:
          matchedReal.status === 'finished'
            ? 'FT'
            : matchedReal.status === 'halftime'
            ? 'HT'
            : matchedReal.minute || 'LIVE',
        homeScore: hS,
        awayScore: aS,
        actualOutcome: outcome,
      };
    } else if (
      (g.matchStatus === 'finished' || g.matchStatus === 'live') &&
      typeof g.homeScore === 'number' &&
      typeof g.awayScore === 'number'
    ) {
      const hS = g.homeScore;
      const aS = g.awayScore;
      const outcome: '1' | 'X' | '2' = hS > aS ? '1' : hS === aS ? 'X' : '2';
      res = {
        status: g.matchStatus,
        minute: g.matchStatus === 'finished' ? 'FT' : g.minute || 'LIVE',
        homeScore: hS,
        awayScore: aS,
        actualOutcome: outcome,
      };
    } else {
      res = resolvePendingMatchState(g, nowMs);
    }

    const userPick = userPicks[g.fixtureId] || g.recommendedPick;

    let isWon: boolean | null = null;
    let doubleChanceWon: boolean | null = null;

    if ((res.status === 'finished' || res.status === 'live') && res.actualOutcome) {
      if (res.status === 'finished') {
        finishedCount++;
      } else {
        liveCount++;
      }
      isWon = userPick.includes(res.actualOutcome);
      if (res.status === 'finished' && isWon) wonSingleCount++;

      doubleChanceWon =
        g.doubleChance.includes(res.actualOutcome) ||
        userPick.includes(res.actualOutcome);
      if (res.status === 'finished' && doubleChanceWon) wonDoubleCount++;
    } else if (res.status === 'live') {
      liveCount++;
    } else {
      upcomingCount++;
    }

    return {
      id: g.id,
      fixtureId: g.fixtureId,
      smsId: g.smsId,
      homeTeam: g.homeTeam,
      awayTeam: g.awayTeam,
      homeLogo: g.homeLogo,
      awayLogo: g.awayLogo,
      league: g.league,
      kickoffIso: g.matchDateIso,
      status: res.status,
      minute: res.minute,
      homeScore: res.homeScore,
      awayScore: res.awayScore,
      actualOutcome: res.actualOutcome,
      recommendedPick: g.recommendedPick,
      doubleChance: g.doubleChance,
      userPick,
      isWon,
      doubleChanceWon,
      isBanker: g.isBanker,
      isValueDraw: g.isValueDraw,
      scoreline: g.scoreline,
    };
  });

  const totalGames = games.length;
  const isOver = totalGames > 0 && finishedCount === totalGames;
  const strikeRate = finishedCount > 0 ? Math.round((wonDoubleCount / finishedCount) * 100) : 0;
  const { bonusWon, estimatedPayout } = calculateBonusTier(
    provider,
    Math.max(wonSingleCount, wonDoubleCount),
    totalGames
  );

  const meta = JACKPOT_PROVIDERS[provider];
  const roundId = `${provider.toUpperCase()}-RD-${new Date().getFullYear()}-W${getWeekNumber(new Date())}`;

  // Next scheduled draw: next Saturday 17:00 or Wednesday 17:00
  const nextDraw = new Date();
  nextDraw.setDate(nextDraw.getDate() + ((6 - nextDraw.getDay() + 7) % 7 || 7));
  nextDraw.setHours(17, 0, 0, 0);

  const summary: JackpotSettlementSummary = {
    providerId: provider,
    roundId,
    roundName: `${meta.shortName} · Edition #${getWeekNumber(new Date())}`,
    totalGames,
    finishedGames: finishedCount,
    liveGames: liveCount,
    upcomingGames: upcomingCount,
    correctSingleCount: wonSingleCount,
    correctDoubleCount: wonDoubleCount,
    strikeRate,
    isOver,
    hitBonusTier: bonusWon,
    estimatedBonusPayout: estimatedPayout,
    settledAt: new Date().toISOString(),
    nextScheduledDraw: nextDraw.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };

  return { matches, summary };
}

function getWeekNumber(d: Date): number {
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

/**
 * Persists a genuinely completed official jackpot round into the local archive
 * whenever all fixtures have verified full-time scores.
 */
export function archiveSettledJackpotEdition(
  provider: JackpotProviderId,
  summary: JackpotSettlementSummary,
  matches: JackpotMatchResult[]
): void {
  if (!summary.isOver || summary.totalGames === 0 || typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ROLLOVER_EDITIONS);
    const existing: HistoricalJackpotEdition[] = raw ? JSON.parse(raw) : [];
    const filtered = Array.isArray(existing) ? existing : [];

    const edition: HistoricalJackpotEdition = {
      roundId: summary.roundId,
      providerId: provider,
      title: `${JACKPOT_PROVIDERS[provider].name} — Official Settled Round`,
      dateLabel: `Settled ${new Date(summary.settledAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}`,
      prizePool: JACKPOT_PROVIDERS[provider].prizePool,
      totalGames: summary.totalGames,
      correctSingles: summary.correctSingleCount,
      correctDoubles: summary.correctDoubleCount,
      bonusWon: summary.hitBonusTier || 'Round Settled',
      estimatedPayout: summary.estimatedBonusPayout || 'No Bonus Tier',
      settledAt: summary.settledAt,
      matches,
    };

    const next = [
      edition,
      ...filtered.filter((ed) => !(ed.roundId === edition.roundId && ed.providerId === provider)),
    ].slice(0, 20);
    window.localStorage.setItem(STORAGE_KEY_ROLLOVER_EDITIONS, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Returns genuinely archived settled jackpot editions stored locally from completed real rounds.
 * Never returns hardcoded or fabricated historical rounds.
 */
export function getHistoricalJackpotEditions(provider: JackpotProviderId): HistoricalJackpotEdition[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ROLLOVER_EDITIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (ed): ed is HistoricalJackpotEdition =>
        Boolean(ed && ed.providerId === provider && Array.isArray(ed.matches) && ed.matches.length > 0)
    );
  } catch {
    return [];
  }
}

/**
 * Triggers the automated server-side jackpot cron job.
 * Dispatches sync, score settlement, and rollover checks.
 */
export async function triggerJackpotCronAction(
  action: 'sync' | 'settle' | 'rollover' | 'all' = 'all'
): Promise<{
  success: boolean;
  action: string;
  message: string;
  timestamp: string;
  data?: any;
}> {
  try {
    const res = await fetch(`/api/jackpot-cron?action=${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, timestamp: new Date().toISOString() }),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        success: true,
        action,
        message: data.message || `Jackpot cron ${action} executed successfully.`,
        timestamp: data.executedAt || new Date().toISOString(),
        data,
      };
    }
  } catch {
    // Fallback below
  }

  return {
    success: false,
    action,
    message: `Could not reach jackpot cron endpoint for ${action}.`,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Filters a slate down to genuinely non-finished upcoming fixtures without fabricating future dates.
 * Callers should fetch fresh /api/jackpots?force=true or real ESPN upcoming fixtures on rollover.
 */
export function rollOverToNextJackpotSlate(
  currentGames: JackpotGame[],
  _provider: JackpotProviderId
): JackpotGame[] {
  const nowMs = Date.now();
  return currentGames.filter((g) => {
    if (g.matchStatus === 'finished') return false;
    const ms = new Date(g.matchDateIso).getTime();
    return Number.isFinite(ms) ? ms > nowMs - 2 * 3600000 : false;
  });
}
