import { getPrediction, type Prediction } from '@/types/prediction';

export interface NestedMarketOdds {
  home?: number | null;
  draw?: number | null;
  away?: number | null;
}

export type PickOddsInput = Omit<Partial<Prediction>, 'odds'> & {
  odds?: number | NestedMarketOdds | null;
};

/**
 * Resolves the decimal odds matching the model's projected 1X2 outcome
 * (away_odds for Away Win, draw_odds for Draw, home_odds for Home Win).
 * Also supports feeds that nest odds under `odds: { home, draw, away }`.
 */
export function resolvePickOdds(
  pred?: PickOddsInput | null,
  fallback = 1.85,
  outcomeOverride?: string | null
): number {
  if (!pred) return fallback;
  const nested =
    pred.odds && typeof pred.odds === 'object' ? pred.odds : undefined;
  const homeOdds =
    typeof pred.home_odds === 'number' && pred.home_odds > 1
      ? pred.home_odds
      : typeof nested?.home === 'number' && nested.home > 1
      ? nested.home
      : undefined;
  const drawOdds =
    typeof pred.draw_odds === 'number' && pred.draw_odds > 1
      ? pred.draw_odds
      : typeof nested?.draw === 'number' && nested.draw > 1
      ? nested.draw
      : undefined;
  const awayOdds =
    typeof pred.away_odds === 'number' && pred.away_odds > 1
      ? pred.away_odds
      : typeof nested?.away === 'number' && nested.away > 1
      ? nested.away
      : undefined;

  const outcome = (outcomeOverride ?? getPrediction(pred as Prediction) ?? '').toLowerCase();
  if (outcome.includes('away') && awayOdds !== undefined) {
    return awayOdds;
  }
  if (outcome.includes('draw') && drawOdds !== undefined) {
    return drawOdds;
  }
  if (homeOdds !== undefined) {
    return homeOdds;
  }
  return fallback;
}
