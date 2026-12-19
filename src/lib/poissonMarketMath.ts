import type { Prediction } from '@/types/prediction';

export interface Normalized1X2 {
  homeProb: number;
  drawProb: number;
  awayProb: number;
}

export interface ExpectedGoalsPair {
  homeXg: number;
  awayXg: number;
  totalXg: number;
  hasProviderXg: boolean;
}

export function poissonPmf(lambda: number, k: number): number {
  const safeLambda = Math.max(0.05, lambda);
  let fact = 1;
  for (let i = 2; i <= k; i += 1) fact *= i;
  return (Math.exp(-safeLambda) * Math.pow(safeLambda, k)) / fact;
}

export function poissonOverProbPct(lambda: number, thresholdGoals: number): number {
  // P(X > thresholdGoals) e.g. thresholdGoals = 2 => Over 2.5 (X >= 3)
  let cumulative = 0;
  for (let k = 0; k <= thresholdGoals; k += 1) {
    cumulative += poissonPmf(lambda, k);
  }
  return Math.min(97, Math.max(3, Math.round((1 - cumulative) * 100)));
}

export function fairDecimalOdds(probPct: number, min = 1.05, max = 12.0): number {
  const safeProb = Math.min(98, Math.max(1, probPct));
  return Number(Math.min(max, Math.max(min, 100 / safeProb)).toFixed(2));
}

export function extractNormalized1X2(match: Partial<Prediction>): Normalized1X2 {
  const rawHome = Number(match.home_win_probability ?? 0);
  const rawDraw = Number(match.draw_probability ?? 0);
  const rawAway = Number(match.away_win_probability ?? 0);

  if (rawHome > 0 && rawDraw > 0 && rawAway > 0) {
    const sum = rawHome + rawDraw + rawAway;
    const homeProb = Math.round((rawHome / sum) * 100);
    const drawProb = Math.round((rawDraw / sum) * 100);
    const awayProb = Math.max(1, 100 - homeProb - drawProb);
    return { homeProb, drawProb, awayProb };
  }

  const hOdds = Number(match.home_odds ?? match.odds?.home ?? 0);
  const dOdds = Number(match.draw_odds ?? match.odds?.draw ?? 0);
  const aOdds = Number(match.away_odds ?? match.odds?.away ?? 0);

  if (hOdds > 1.01 && aOdds > 1.01) {
    const safeDrawOdds = dOdds > 1.01 ? dOdds : 3.4;
    const invH = 1 / hOdds;
    const invD = 1 / safeDrawOdds;
    const invA = 1 / aOdds;
    const sum = invH + invD + invA;
    const homeProb = Math.round((invH / sum) * 100);
    const drawProb = Math.round((invD / sum) * 100);
    const awayProb = Math.max(1, 100 - homeProb - drawProb);
    return { homeProb, drawProb, awayProb };
  }

  return { homeProb: 44, drawProb: 27, awayProb: 29 };
}

export function extractMatchExpectedGoals(match: Partial<Prediction>): ExpectedGoalsPair {
  const rawHomeXg = Number(match.expected_home_goals ?? 0);
  const rawAwayXg = Number(match.expected_away_goals ?? 0);

  if (rawHomeXg > 0 && rawAwayXg > 0) {
    const homeXg = Number(rawHomeXg.toFixed(2));
    const awayXg = Number(rawAwayXg.toFixed(2));
    return {
      homeXg,
      awayXg,
      totalXg: Number((homeXg + awayXg).toFixed(2)),
      hasProviderXg: true,
    };
  }

  // Derive balanced goal expectations from real 1X2 probabilities when xG is absent
  const { homeProb, awayProb } = extractNormalized1X2(match);
  const edge = (homeProb - awayProb) / 100;
  const baselineTotal = 2.55;
  const homeXg = Number(Math.max(0.45, baselineTotal * 0.5 + edge * 1.15).toFixed(2));
  const awayXg = Number(Math.max(0.35, baselineTotal * 0.5 - edge * 1.05).toFixed(2));
  return {
    homeXg,
    awayXg,
    totalXg: Number((homeXg + awayXg).toFixed(2)),
    hasProviderXg: false,
  };
}

export function computeBttsProbPct(homeXg: number, awayXg: number): number {
  const pHomeScores = 1 - Math.exp(-Math.max(0.05, homeXg));
  const pAwayScores = 1 - Math.exp(-Math.max(0.05, awayXg));
  return Math.min(92, Math.max(8, Math.round(pHomeScores * pAwayScores * 100)));
}
