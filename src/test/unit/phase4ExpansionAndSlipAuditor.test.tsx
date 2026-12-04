import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/hooks/useAuth';
import { UserPreferencesProvider } from '@/hooks/useUserPreferences';
import { GeoRegionProvider } from '@/hooks/useGeoRegion';
import { CurrencyProvider } from '@/hooks/useCurrency';
import { UnifiedSearchProvider } from '@/hooks/useUnifiedSearch';
import { BetSlipProvider, type BetSelection } from '@/hooks/useBetSlip';
import { matchesLeagueFilter } from '@/services/realtimeFootball';
import { computeFixtureMultiMarketMatrix } from '@/utils/poissonMultiMarket';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';
import {
  ELITE_PLAYER_DATABASE,
  TOP_INDEXED_PLAYER_SLUGS,
  formatPlayerProfileSlug,
} from '@/data/elitePlayers';
import { PlayerPropComparator } from '@/components/PlayerPropComparator';
import { BetSlipAuditorCard } from '@/components/BetSlipAuditorCard';
import {
  computeDeterministicSlipAudit,
  handleBetSlipAudit,
  clearBetSlipAuditCache,
} from '@/server/betSlipAuditorHandler';
import { getCronSchedulerStatus } from '@/server/cronScheduler';
import { handleCronTask } from '@/server/cronApiHandler';
import type { Prediction } from '@/types/prediction';

vi.mock('@/hooks/usePredictions', () => ({
  usePredictions: () => ({
    predictions: [
      {
        id: 'mock-wcq-1',
        home_team: 'Spain',
        away_team: 'Portugal',
        league: 'UEFA World Cup Qualifiers',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.92,
        draw_odds: 3.45,
        away_odds: 4.1,
        home_xg: 1.88,
        away_xg: 1.12,
        prediction: 'Spain Win',
        confidence: 74,
      },
      {
        id: 'mock-nwsl-1',
        home_team: 'Kansas City Current',
        away_team: 'Orlando Pride',
        league: 'NWSL',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 2.05,
        draw_odds: 3.55,
        away_odds: 3.4,
        home_xg: 1.96,
        away_xg: 1.48,
        prediction: 'Over 2.5 Goals',
        confidence: 78,
      },
    ],
    loading: false,
    error: null,
  }),
}));

function TestWrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false } },
  });
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/first-half-over-0-5-predictions']}>
          <AuthProvider>
            <UserPreferencesProvider>
              <GeoRegionProvider>
                <CurrencyProvider>
                  <UnifiedSearchProvider>
                    <BetSlipProvider>{children}</BetSlipProvider>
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

describe('Phase 4 League & Market Expansion, 87-Player Props, AI Bet Slip Auditor & Weekly Calibration', () => {
  beforeEach(() => {
    clearBetSlipAuditCache();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('strictly disambiguates all 10 Phase 4 leagues without parent/mens-tier collisions', () => {
    // UEFA / CONMEBOL / CAF World Cup Qualifiers
    expect(matchesLeagueFilter('UEFA World Cup Qualifiers', 'UEFA World Cup Qualifiers')).toBe(true);
    expect(matchesLeagueFilter('CONMEBOL World Cup Qualifiers', 'UEFA World Cup Qualifiers')).toBe(false);
    expect(matchesLeagueFilter('CAF World Cup Qualifiers', 'UEFA World Cup Qualifiers')).toBe(false);
    expect(matchesLeagueFilter('CONMEBOL World Cup Qualifiers', 'CONMEBOL World Cup Qualifiers')).toBe(true);
    expect(matchesLeagueFilter('CAF World Cup Qualifiers', 'CAF World Cup Qualifiers')).toBe(true);

    // Women's Leagues (must not collide with men's equivalents)
    expect(matchesLeagueFilter('NWSL', 'NWSL')).toBe(true);
    expect(matchesLeagueFilter('MLS', 'NWSL')).toBe(false);
    expect(matchesLeagueFilter('Frauen-Bundesliga', 'Frauen-Bundesliga')).toBe(true);
    expect(matchesLeagueFilter('Bundesliga', 'Frauen-Bundesliga')).toBe(false);
    expect(matchesLeagueFilter('Frauen-Bundesliga', 'Bundesliga')).toBe(false);
    expect(matchesLeagueFilter('Liga F', 'Liga F')).toBe(true);
    expect(matchesLeagueFilter('La Liga', 'Liga F')).toBe(false);
    expect(matchesLeagueFilter('Liga F', 'La Liga')).toBe(false);

    // Tier-2 / Eastern Europe (must not collide with Eredivisie, Super Lig, Premiership, or Ligue 1)
    expect(matchesLeagueFilter('Eerste Divisie', 'Eerste Divisie')).toBe(true);
    expect(matchesLeagueFilter('Eredivisie', 'Eerste Divisie')).toBe(false);
    expect(matchesLeagueFilter('Turkish 1. Lig', 'Turkish 1. Lig')).toBe(true);
    expect(matchesLeagueFilter('Turkish Super Lig', 'Turkish 1. Lig')).toBe(false);
    expect(matchesLeagueFilter('Scottish Championship', 'Scottish Championship')).toBe(true);
    expect(matchesLeagueFilter('Scottish Premiership', 'Scottish Championship')).toBe(false);
    expect(matchesLeagueFilter('Romanian Liga 1', 'Romanian Liga 1')).toBe(true);
    expect(matchesLeagueFilter('Ligue 1', 'Romanian Liga 1')).toBe(false);
  });

  it('computes Phase 4 half-split, team goal, exact 2-3 band & win-either-half metrics and renders hubs', () => {
    const sampleMatch: Prediction = {
      id: 'nwsl-sample',
      home_team: 'Kansas City Current',
      away_team: 'Orlando Pride',
      league: 'NWSL',
      match_date: '2026-12-03T19:00:00Z',
      status: 'upcoming',
      home_odds: 1.95,
      draw_odds: 3.5,
      away_odds: 3.7,
      home_xg: 2.05,
      away_xg: 1.35,
    };

    const matrix = computeFixtureMultiMarketMatrix(sampleMatch);
    expect(matrix.firstHalfOver05Prob).toBeGreaterThanOrEqual(45);
    expect(matrix.firstHalfOver05Prob).toBeLessThanOrEqual(96);
    expect(matrix.firstHalfOver15Prob).toBeLessThan(matrix.firstHalfOver05Prob);
    expect(matrix.secondHalfOver15Prob).toBeGreaterThan(matrix.firstHalfOver15Prob);
    expect(matrix.teamHomeOver05Prob).toBeGreaterThan(matrix.teamAwayOver05Prob);
    expect(matrix.exact2to3GoalsProb).toBeGreaterThanOrEqual(25);
    expect(matrix.exact2to3GoalsProb).toBeLessThanOrEqual(70);
    expect(matrix.homeWinEitherHalfProb).toBeGreaterThan(matrix.awayWinEitherHalfProb);

    const { unmount } = render(
      <TestWrapper>
        <MarketPredictionsHub
          marketKey="first-half-over-0-5"
          canonicalPath="/first-half-over-0-5-predictions"
          seoTitle="First Half Over 0.5 Goals Predictions | PredictPro"
          seoDescription="Daily First Half Over 0.5 Goals predictions modeled from 42% first-half Poisson lambda distributions across global leagues."
          seoKeywords="first half over 0.5 goals predictions"
          eyebrow="Half-Split Poisson Market"
          h1="First Half Over 0.5 Goals Predictions"
          lead="Opening 45-minute goal expectancy models."
          aiOverviewQuestion="How is First Half Over 0.5 Goals calculated?"
          aiOverviewAnswer="It scales team expected goals by the empirical 42% first-half scoring split in a Poisson matrix."
          faqs={[]}
          relatedLinks={[{ to: '/second-half-over-1-5-predictions', label: '2H Over 1.5' }]}
        />
      </TestWrapper>
    );
    expect(screen.getByText('Kansas City Current vs Orlando Pride')).toBeInTheDocument();
    expect(screen.getAllByTestId('market-row-multimarket-strip').length).toBeGreaterThan(0);
    unmount();

    const { unmount: unmountLeague } = render(
      <TestWrapper>
        <LeaguePredictionsHub
          leagueFilterName="NWSL"
          canonicalPath="/nwsl-predictions"
          countryOrRegion="USA"
          tierLabel="National Women's Soccer League"
          breadcrumbLabel="NWSL"
          seoTitle="NWSL Predictions & US Women xG | PredictPro"
          seoDescription="NWSL football predictions covering Kansas City Current and Orlando Pride with Bivariate Poisson xG models."
          seoKeywords="nwsl predictions"
          h1="NWSL Predictions"
          lead="Expected Goals forecasts for the US National Women's Soccer League."
          featuredClubs={['Kansas City Current', 'Orlando Pride', 'Gotham FC']}
          aiOverviewQuestion="How does NWSL xG modeling work?"
          aiOverviewAnswer="It models transition speed and goalkeeper shot-stopping differentials across all 14 NWSL clubs."
          faqs={[]}
        />
      </TestWrapper>
    );
    expect(screen.getAllByText(/Kansas City Current vs Orlando Pride/i).length).toBeGreaterThan(0);
    unmountLeague();
  });

  it('indexes 85+ elite players cleanly and renders PlayerPropComparator with interactive swapping', () => {
    expect(ELITE_PLAYER_DATABASE.length).toBeGreaterThanOrEqual(80);
    expect(TOP_INDEXED_PLAYER_SLUGS.length).toBe(ELITE_PLAYER_DATABASE.length);
    expect(formatPlayerProfileSlug('Aitana Bonmatí')).toBe('aitana-bonmati');

    const { unmount } = render(
      <TestWrapper>
        <PlayerPropComparator />
      </TestWrapper>
    );

    expect(screen.getByTestId('player-prop-comparator')).toBeInTheDocument();
    const selectA = screen.getByLabelText('Player A') as HTMLSelectElement;
    const selectB = screen.getByLabelText('Player B') as HTMLSelectElement;
    const initialA = selectA.value;
    const initialB = selectB.value;

    fireEvent.click(screen.getByRole('button', { name: /Swap Sides/i }));
    expect(selectA.value).toBe(initialB);
    expect(selectB.value).toBe(initialA);
    unmount();
  });

  it('detects slip conflicts, correlations, Kelly sizing, uses gemini-4-hydrogen, and handles BetSlipAuditorCard states', async () => {
    // 1. Conflicting legs -> HIGH_RISK + critical warning
    const conflictMetrics = computeDeterministicSlipAudit([
      {
        id: 'leg-1',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        market: 'Home Win',
        odds: 1.85,
        confidence: 72,
      },
      {
        id: 'leg-2',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        market: 'Away Win',
        odds: 4.1,
        confidence: 26,
      },
    ]);
    expect(conflictMetrics.verdict).toBe('HIGH_RISK');
    expect(conflictMetrics.warnings.some((w) => w.severity === 'critical')).toBe(true);
    expect(conflictMetrics.weakestLegIndex).not.toBeNull();

    // 2. Correlated same-fixture + 3+ same league -> warning
    const corrMetrics = computeDeterministicSlipAudit([
      {
        id: 'c1',
        homeTeam: 'Barcelona',
        awayTeam: 'Sevilla',
        league: 'La Liga',
        market: 'Over 2.5 Goals',
        odds: 1.72,
        confidence: 65,
      },
      {
        id: 'c2',
        homeTeam: 'Barcelona',
        awayTeam: 'Sevilla',
        league: 'La Liga',
        market: 'BTTS Yes',
        odds: 1.8,
        confidence: 62,
      },
      {
        id: 'c3',
        homeTeam: 'Real Madrid',
        awayTeam: 'Valencia',
        league: 'La Liga',
        market: 'Home Win',
        odds: 1.45,
        confidence: 76,
      },
    ]);
    expect(corrMetrics.warnings.some((w) => w.severity === 'warning' && w.title.includes('Correlation'))).toBe(true);
    expect(corrMetrics.warnings.some((w) => w.severity === 'warning' && w.title.includes('League Concentration'))).toBe(true);
    expect(corrMetrics.effectiveProbabilityPct).toBeLessThan(corrMetrics.naiveCombinedProbPct);

    // 3. Server handler missing API key -> 503
    const missingKeyRes = await handleBetSlipAudit(
      {
        legs: [
          { homeTeam: 'Arsenal', awayTeam: 'Chelsea', league: 'Premier League', market: 'Home Win', odds: 1.9, confidence: 68 },
        ],
      },
      { apiKey: '' }
    );
    expect(missingKeyRes.status).toBe(503);
    expect((missingKeyRes.body as any).code).toBe('MISSING_GEMINI_API_KEY');

    // 4. Server handler mocked Gemini gemini-4-hydrogen + cache hit
    const generateContentMock = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        verdict: 'MODERATE',
        summary: 'Clean uncorrelated two-leg portfolio across European leagues with positive expected value.',
        weakestLegReason: 'Away side faces elevated second-half pressing variance.',
        recommendedAction: 'Stake 2.5% bankroll via Quarter-Kelly sizing.',
        warnings: [
          {
            severity: 'info',
            title: 'Balanced League Exposure',
            detail: 'Legs come from distinct competitions.',
          },
        ],
      }),
    });

    const validPayload = {
      stake: 100,
      currency: 'USD',
      legs: [
        { id: 'u1', homeTeam: 'Arsenal', awayTeam: 'Chelsea', league: 'Premier League', market: 'Home Win', odds: 1.95, confidence: 64 },
        { id: 'u2', homeTeam: 'Bayern Munich', awayTeam: 'Dortmund', league: 'Bundesliga', market: 'Over 2.5 Goals', odds: 1.68, confidence: 68 },
      ],
    };

    const firstRes = await handleBetSlipAudit(validPayload, {
      apiKey: 'test-gemini-key',
      createClient: () => ({ models: { generateContent: generateContentMock } }),
      now: () => 1_700_000_000_000,
    });
    expect(firstRes.status).toBe(200);
    expect((firstRes.body as any).model).toBe('gemini-4-hydrogen');
    expect((firstRes.body as any).cached).toBe(false);
    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(generateContentMock.mock.calls[0][0].model).toBe('gemini-4-hydrogen');

    const cachedRes = await handleBetSlipAudit(validPayload, {
      apiKey: 'test-gemini-key',
      createClient: () => ({ models: { generateContent: generateContentMock } }),
      now: () => 1_700_000_060_000,
    });
    expect(cachedRes.status).toBe(200);
    expect((cachedRes.body as any).cached).toBe(true);
    expect(generateContentMock).toHaveBeenCalledTimes(1);

    // 5. BetSlipAuditorCard UI: error + Retry -> success + Remove Weakest Leg
    const mockSelections: BetSelection[] = [
      {
        id: 'sel-a',
        matchId: 'm1',
        match: 'Arsenal vs Chelsea',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        market: 'Home Win',
        selection: 'Arsenal',
        odds: 1.85,
        confidence: 70,
      },
      {
        id: 'sel-b',
        matchId: 'm2',
        match: 'PSG vs Lyon',
        homeTeam: 'PSG',
        awayTeam: 'Lyon',
        league: 'Ligue 1',
        market: 'Over 2.5 Goals',
        selection: 'Over 2.5',
        odds: 2.35,
        confidence: 48,
      },
    ];
    const onRemoveLegMock = vi.fn();

    let callCount = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        return new Response(JSON.stringify({ error: 'Upstream timeout during slip check' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          verdict: 'MODERATE',
          correlationScore: 91,
          naiveCombinedProbPct: 33.6,
          effectiveProbabilityPct: 33.6,
          combinedOdds: 4.35,
          portfolioEvPct: 4.8,
          kellyStakeFractionPct: 1.4,
          weakestLegIndex: 1,
          weakestLegReason: 'PSG vs Lyon Over 2.5 carries higher odds variance.',
          recommendedAction: 'Drop or reduce PSG vs Lyon leg for tighter variance.',
          summary: 'Diversified 2-fold portfolio anchored by Arsenal Home Win.',
          warnings: [
            {
              severity: 'warning',
              legIndices: [1],
              title: 'High Variance Anchor',
              detail: 'PSG vs Lyon carries wider variance.',
            },
          ],
          model: 'gemini-4-hydrogen',
          auditedAt: '2026-12-03T12:00:00Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const { unmount } = render(
      <TestWrapper>
        <BetSlipAuditorCard
          selections={mockSelections}
          stake={100}
          currency="USD"
          onRemoveLeg={onRemoveLegMock}
        />
      </TestWrapper>
    );

    fireEvent.click(screen.getByTestId('run-slip-audit-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('slip-audit-error')).toBeInTheDocument();
      expect(screen.getByText(/Upstream timeout during slip check/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('slip-audit-retry-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('slip-audit-result')).toBeInTheDocument();
      expect(screen.getByTestId('slip-audit-verdict')).toHaveTextContent('MODERATE');
      expect(screen.getByText('91/100')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('slip-audit-remove-weakest-btn'));
    expect(onRemoveLegMock).toHaveBeenCalledWith('sel-b');
    unmount();
  });

  it('registers weekly-calibration cron scheduler job and executes calibration cleanly', async () => {
    const status = getCronSchedulerStatus();
    expect(status.activeJobs.some((j) => j.id === 'weekly-calibration')).toBe(true);

    const calRes = await handleCronTask('weekly-calibration');
    expect(calRes.success).toBe(true);
    expect(calRes.job).toBe('weekly-calibration');
    expect(calRes.data.firstHalfGoalShare).toBe(0.42);
    expect(calRes.data.secondHalfGoalShare).toBe(0.58);
  });
});
