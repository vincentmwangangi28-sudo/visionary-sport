import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolvePickOdds } from '@/utils/predictionOdds';
import {
  getUserWatchlist,
  toggleWatchlistFixture,
  type WatchlistFixtureItem,
} from '@/services/socialCardPngGenerator';

describe('resolvePickOdds', () => {
  it('returns away_odds for away win predictions', () => {
    expect(
      resolvePickOdds({
        predicted_outcome: 'Away Win',
        home_odds: 2.9,
        draw_odds: 3.3,
        away_odds: 2.1,
      })
    ).toBe(2.1);
  });

  it('returns draw_odds for draw predictions (case-insensitive)', () => {
    expect(
      resolvePickOdds({
        prediction: 'Likely DRAW (X)',
        home_odds: 2.4,
        draw_odds: 3.15,
        away_odds: 2.8,
      })
    ).toBe(3.15);
  });

  it('returns home_odds for home predictions and supports nested odds objects', () => {
    expect(
      resolvePickOdds({
        prediction: 'Home Win',
        odds: { home: 1.72, draw: 3.5, away: 4.4 },
      })
    ).toBe(1.72);
    expect(
      resolvePickOdds(
        { odds: { home: 1.72, draw: 3.5, away: 4.4 } },
        1.85,
        'Away Win'
      )
    ).toBe(4.4);
  });

  it('ignores invalid odds <= 1 and falls back cleanly', () => {
    expect(
      resolvePickOdds(
        {
          predicted_outcome: 'Away Win',
          home_odds: 0.9,
          away_odds: 1,
        },
        1.99
      )
    ).toBe(1.99);
    expect(resolvePickOdds(null, 2.05)).toBe(2.05);
  });
});

describe('unified Watchlist writer in socialCardPngGenerator', () => {
  const sampleFixture: WatchlistFixtureItem = {
    matchId: 'match-test-42',
    homeTeam: 'Arsenal',
    awayTeam: 'Chelsea',
    league: 'Premier League',
    matchDate: '2026-12-26T15:00:00Z',
    pick: 'Home Win',
    confidence: 76,
    addedAt: '2026-12-24T12:00:00Z',
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('writes to predictpro_pinned_dashboard_guest and never writes legacy predictpro_user_watchlist', () => {
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    const added = toggleWatchlistFixture(sampleFixture);
    expect(added.added).toBe(true);
    expect(added.list).toHaveLength(1);
    expect(added.list[0].matchId).toBe('match-test-42');
    expect(localStorage.getItem('predictpro_user_watchlist')).toBeNull();

    const stored = JSON.parse(localStorage.getItem('predictpro_pinned_dashboard_guest') || '{}');
    expect(Array.isArray(stored.savedMatches)).toBe(true);
    expect(stored.savedMatches[0].matchId).toBe('match-test-42');
    expect(dispatchSpy).toHaveBeenCalled();

    const removed = toggleWatchlistFixture(sampleFixture);
    expect(removed.added).toBe(false);
    expect(getUserWatchlist()).toHaveLength(0);
    dispatchSpy.mockRestore();
  });
});
