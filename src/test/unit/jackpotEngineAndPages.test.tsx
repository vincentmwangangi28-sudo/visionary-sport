import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from '@/hooks/useAuth';
import { UserPreferencesProvider } from '@/hooks/useUserPreferences';
import { GeoRegionProvider } from '@/hooks/useGeoRegion';
import { CurrencyProvider } from '@/hooks/useCurrency';
import { UnifiedSearchProvider } from '@/hooks/useUnifiedSearch';
import { BetSlipProvider } from '@/hooks/useBetSlip';
import {
  getInitialOfficialJackpotPools,
  buildUpcomingJackpotPoolFromEspn,
  fetchLiveJackpotPools,
  computeJackpotSurvivalProfile,
  optimizeJackpotPicksForBudget,
  generatePlayableSingleLines,
  formatJackpotSmsText,
  JACKPOT_PROVIDERS,
  JackpotExtendedPick,
} from '@/services/jackpotService';
import {
  settleJackpotPool,
  getHistoricalJackpotEditions,
  archiveSettledJackpotEdition,
} from '@/services/jackpotResultsService';
import { Prediction } from '@/types/prediction';
import JackpotPredictions from '@/pages/JackpotPredictions';
import JackpotGeneratorPage from '@/pages/JackpotGeneratorPage';
import MidweekJackpotPredictions from '@/pages/MidweekJackpotPredictions';

function buildSampleUpcomingFixtures(count = 20): Prediction[] {
  const clubs = [
    ['Arsenal', 'Chelsea'],
    ['Liverpool', 'Manchester City'],
    ['Real Madrid', 'Barcelona'],
    ['Bayern Munich', 'Borussia Dortmund'],
    ['Inter Milan', 'Juventus'],
    ['PSG', 'Marseille'],
    ['AC Milan', 'Napoli'],
    ['Atletico Madrid', 'Sevilla'],
    ['Tottenham', 'Newcastle'],
    ['Aston Villa', 'West Ham'],
    ['Bayer Leverkusen', 'RB Leipzig'],
    ['Atalanta', 'Lazio'],
    ['Benfica', 'Porto'],
    ['Ajax', 'Feyenoord'],
    ['Celtic', 'Rangers'],
    ['Galatasaray', 'Fenerbahce'],
    ['Brighton', 'Fulham'],
    ['Real Sociedad', 'Athletic Club'],
    ['Monaco', 'Lille'],
    ['Roma', 'Fiorentina'],
  ];
  const baseTime = Date.now() + 24 * 3600 * 1000;
  return Array.from({ length: count }).map((_, i) => {
    const [home, away] = clubs[i % clubs.length];
    return {
      id: `espn-${i + 1}`,
      match_id: `espn-${i + 1}`,
      home_team: home,
      away_team: away,
      league: 'Premier League',
      match_date: new Date(baseTime + i * 3600 * 1000).toISOString(),
      prediction: i % 3 === 0 ? 'Home Win' : i % 3 === 1 ? 'Draw' : 'Away Win',
      predicted_outcome: i % 3 === 0 ? 'Home Win' : i % 3 === 1 ? 'Draw' : 'Away Win',
      confidence: 70 + (i % 15),
      confidence_score: 70 + (i % 15),
      home_odds: Number((1.9 + (i % 5) * 0.25).toFixed(2)),
      draw_odds: 3.35,
      away_odds: Number((2.9 - (i % 4) * 0.2).toFixed(2)),
      status: 'pending',
      analysis: 'Live fixture feed',
      reasoning: 'Live fixture feed',
      is_premium: false,
      created_at: new Date().toISOString(),
      ai_model: 'PredictPro Bivariate Poisson',
    };
  });
}

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }

  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as any;
  }

  if (!window.IntersectionObserver) {
    window.IntersectionObserver = class IntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as any;
  }

  window.scrollTo = () => {};
});

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderWithProviders(ui: React.ReactElement, initialPath = '/jackpot-predictions') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, enabled: false },
    },
  });

  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialPath]}>
          <AuthProvider>
            <UserPreferencesProvider>
              <GeoRegionProvider>
                <CurrencyProvider>
                  <UnifiedSearchProvider>
                    <BetSlipProvider>{ui}</BetSlipProvider>
                  </UnifiedSearchProvider>
                </CurrencyProvider>
              </GeoRegionProvider>
            </UserPreferencesProvider>
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Jackpot Mathematical Survival Engine & Live Pages', () => {
  it('starts with empty initial pools and zero hardcoded demo/stale matches', () => {
    const pools = getInitialOfficialJackpotPools();
    expect(pools.sportpesa).toEqual([]);
    expect(pools.betika).toEqual([]);
    expect(pools.betika_grand).toEqual([]);
    expect(pools.sportpesa_midweek).toEqual([]);
    expect(pools.mozzart).toEqual([]);
  });

  it('builds deduplicated upcoming jackpot pools from real fixtures without repeating games', () => {
    const fixtures = buildSampleUpcomingFixtures(20);
    const megaPool = buildUpcomingJackpotPoolFromEspn('sportpesa', fixtures);
    expect(megaPool).toHaveLength(17);

    for (const g of megaPool) {
      expect(g.homeXG).toBeGreaterThan(0.5);
      expect(g.awayXG).toBeGreaterThan(0.4);
      expect(g.homeProb + g.drawProb + g.awayProb).toBeGreaterThanOrEqual(98);
      expect(g.homeProb + g.drawProb + g.awayProb).toBeLessThanOrEqual(102);
    }

    // When fewer fixtures exist than the coupon size, never duplicate matches
    const shortPool = buildUpcomingJackpotPoolFromEspn('sportpesa', fixtures.slice(0, 5));
    expect(shortPool).toHaveLength(5);
    const uniqueMatchNames = new Set(shortPool.map((g) => g.match));
    expect(uniqueMatchNames.size).toBe(5);

    // Empty input stays empty cleanly
    expect(buildUpcomingJackpotPoolFromEspn('sportpesa', [])).toEqual([]);
  });

  it('computes exact Poisson-Binomial survival probabilities and monotonic bonus tiers', () => {
    const games = buildUpcomingJackpotPoolFromEspn('sportpesa', buildSampleUpcomingFixtures(20));

    const singlePicks: Record<string, JackpotExtendedPick> = {};
    games.forEach((g) => {
      singlePicks[g.fixtureId] = g.recommendedPick;
    });

    const baseline = computeJackpotSurvivalProfile('sportpesa', games, singlePicks);
    expect(baseline.totalCombinations).toBe(1);
    expect(baseline.totalStake).toBe(JACKPOT_PROVIDERS.sportpesa.baseStake);
    expect(baseline.minBonusTarget).toBe(12);
    expect(baseline.tierProbabilities.length).toBe(6);

    for (let i = 1; i < baseline.tierProbabilities.length; i++) {
      expect(baseline.tierProbabilities[i].probAtLeastPct).toBeLessThanOrEqual(
        baseline.tierProbabilities[i - 1].probAtLeastPct
      );
    }

    const optimized = optimizeJackpotPicksForBudget('sportpesa', games, 1600, false);
    expect(optimized.budgetUsed).toBeLessThanOrEqual(1600);
    expect(optimized.survivalProfile.doubleCount).toBe(4);
    expect(optimized.survivalProfile.totalCombinations).toBe(16);
    expect(optimized.survivalProfile.bonusZoneProbabilityPct).toBeGreaterThan(
      baseline.bonusZoneProbabilityPct
    );
  });

  it('supports Triple Chances (1X2) when budget allows and generates exact Cartesian single lines', () => {
    const games = buildUpcomingJackpotPoolFromEspn('sportpesa_midweek', buildSampleUpcomingFixtures(20));

    const opt = optimizeJackpotPicksForBudget('sportpesa_midweek', games, 2400, true);
    expect(opt.budgetUsed).toBeLessThanOrEqual(2400);

    const customPicks: Record<string, JackpotExtendedPick> = {};
    games.forEach((g, idx) => {
      if (idx === 0) customPicks[g.fixtureId] = '1X2';
      else if (idx === 1) customPicks[g.fixtureId] = '1X';
      else customPicks[g.fixtureId] = g.recommendedPick;
    });

    const generated = generatePlayableSingleLines(games, customPicks, 'SPMW', 64);
    expect(generated.totalPossible).toBe(6);
    expect(generated.lines).toHaveLength(6);
    expect(generated.truncated).toBe(false);
    expect(generated.lines[0].picks).toHaveLength(13);

    const sms = formatJackpotSmsText(JACKPOT_PROVIDERS.sportpesa_midweek, games, customPicks);
    expect(sms).toContain('1:1X2');
    expect(sms).toContain('2:1X');
  });

  it('never fabricates synthetic scores or fake historical editions in jackpotResultsService', () => {
    const pastGames = buildUpcomingJackpotPoolFromEspn('sportpesa', buildSampleUpcomingFixtures(17)).map(
      (g) => ({
        ...g,
        matchDateIso: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        homeScore: null,
        awayScore: null,
        matchStatus: 'upcoming' as const,
      })
    );

    // Without live/finished scores in realFeedMatches or bookmaker payload, no fake scores are invented
    const settledWithoutFeed = settleJackpotPool('sportpesa', pastGames, {}, []);
    expect(settledWithoutFeed.summary.finishedGames).toBe(0);
    expect(settledWithoutFeed.summary.correctSingleCount).toBe(0);
    for (const m of settledWithoutFeed.matches) {
      expect(m.homeScore).toBeNull();
      expect(m.awayScore).toBeNull();
      expect(m.actualOutcome).toBeNull();
    }

    // Historical archive starts empty with zero hardcoded fake rounds
    expect(getHistoricalJackpotEditions('sportpesa')).toEqual([]);
    expect(getHistoricalJackpotEditions('betika')).toEqual([]);

    // Archiving a genuinely completed round stores it accurately
    const finishedGames = pastGames.map((g) => ({
      ...g,
      matchStatus: 'finished' as const,
      homeScore: 2,
      awayScore: 1,
    }));
    const settledFinished = settleJackpotPool('sportpesa', finishedGames, {}, []);
    expect(settledFinished.summary.isOver).toBe(true);
    archiveSettledJackpotEdition('sportpesa', settledFinished.summary, settledFinished.matches);
    const archived = getHistoricalJackpotEditions('sportpesa');
    expect(archived).toHaveLength(1);
    expect(archived[0].totalGames).toBe(17);
  });

  it('hydrates live pools from /api/jackpots without showing demo data on network failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));
    const offlineResult = await fetchLiveJackpotPools([], false);
    expect(offlineResult.totalRealFixtures).toBe(0);
    expect(offlineResult.pools.sportpesa).toEqual([]);
    expect(offlineResult.sourcesUsed).toEqual([]);
  });

  it('renders JackpotPredictions hub cleanly and shows honest empty state when offline', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    const { container } = renderWithProviders(<JackpotPredictions />, '/jackpot-predictions');
    expect(screen.getByText(/SportPesa Mega Jackpot Prediction/i)).toBeTruthy();
    expect(screen.getByText(/Double Chance Permutation & Budget EV Optimizer/i)).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText(/Live SportPesa Mega 17 Pool Unavailable Right Now/i)).toBeTruthy();
    });
    expect(container.textContent).not.toContain('Aberdeen');
    expect(container.textContent).not.toContain('Wigan');
    expect(container.textContent).not.toContain('undefined ');
  });

  it('renders JackpotGeneratorPage with all 5 provider selectors and clean empty state when offline', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    const { container } = renderWithProviders(<JackpotGeneratorPage />, '/jackpot-generator');
    expect(screen.getByText(/Mega & Midweek Jackpot Combination Generator/i)).toBeTruthy();
    expect(screen.getByText(/Mozzart Grand 20/i)).toBeTruthy();
    expect(container.textContent).not.toContain('17-GameSababisha');

    fireEvent.click(screen.getByText(/Mozzart Grand 20/i));
    await waitFor(() => {
      expect(screen.getByText(/No Live Fixtures Loaded for Mozzart Grand 20/i)).toBeTruthy();
    });
  });

  it('renders MidweekJackpotPredictions with 13-game & 15-game pool switcher and zero stale demo games', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    const { container } = renderWithProviders(<MidweekJackpotPredictions />, '/midweek-jackpot-predictions');
    expect(screen.getByText(/SportPesa Midweek Jackpot \(13 Games\) — Match Breakdown/i)).toBeTruthy();

    fireEvent.click(screen.getByText(/Betika Midweek 15/i));
    expect(screen.getByText(/Betika Midweek Jackpot \(15 Games\) — Match Breakdown/i)).toBeTruthy();
    expect(container.textContent).not.toContain('FC Porto');
    expect(container.textContent).not.toContain('Galatasaray');

    await waitFor(() => {
      expect(screen.getByText(/Live Betika Midweek 15 Pool Unavailable/i)).toBeTruthy();
    });
  });
});
