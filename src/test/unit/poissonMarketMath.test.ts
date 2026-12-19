import { describe, it, expect } from 'vitest';
import {
  computeBttsProbPct,
  extractMatchExpectedGoals,
  extractNormalized1X2,
  fairDecimalOdds,
  poissonOverProbPct,
} from '@/lib/poissonMarketMath';

describe('poissonMarketMath', () => {
  it('computes exact Poisson Over/Under and BTTS probabilities independent of team names', () => {
    const a = extractMatchExpectedGoals({
      home_team: 'Alpha FC',
      away_team: 'Beta United',
      expected_home_goals: 1.8,
      expected_away_goals: 1.2,
    });
    const b = extractMatchExpectedGoals({
      home_team: 'Zulu Athletic',
      away_team: 'Omega City',
      expected_home_goals: 1.8,
      expected_away_goals: 1.2,
    });

    expect(a).toEqual(b);
    expect(a.hasProviderXg).toBe(true);
    expect(a.totalXg).toBe(3.0);

    const over15 = poissonOverProbPct(3.0, 1);
    const over25 = poissonOverProbPct(3.0, 2);
    const over35 = poissonOverProbPct(3.0, 3);
    expect(over15).toBeGreaterThan(over25);
    expect(over25).toBeGreaterThan(over35);
    expect(over25).toBe(58); // 1 - e^-3 * (1 + 3 + 4.5) ≈ 57.68%

    expect(computeBttsProbPct(1.8, 1.2)).toBe(58);
  });

  it('normalizes 1X2 probabilities to sum to 100 and derives fair decimal odds', () => {
    const probs = extractNormalized1X2({
      home_win_probability: 50,
      draw_probability: 25,
      away_win_probability: 25,
    });
    expect(probs.homeProb + probs.drawProb + probs.awayProb).toBe(100);
    expect(fairDecimalOdds(50)).toBe(2.0);

    const fromOdds = extractNormalized1X2({
      home_odds: 2.0,
      draw_odds: 3.5,
      away_odds: 4.0,
    });
    expect(fromOdds.homeProb + fromOdds.drawProb + fromOdds.awayProb).toBe(100);
    expect(fromOdds.homeProb).toBeGreaterThan(fromOdds.awayProb);
  });
});
