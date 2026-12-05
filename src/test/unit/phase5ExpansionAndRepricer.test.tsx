import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/hooks/useAuth';
import { UserPreferencesProvider } from '@/hooks/useUserPreferences';
import { GeoRegionProvider } from '@/hooks/useGeoRegion';
import { CurrencyProvider } from '@/hooks/useCurrency';
import { UnifiedSearchProvider } from '@/hooks/useUnifiedSearch';
import { BetSlipProvider } from '@/hooks/useBetSlip';
import { matchesLeagueFilter } from '@/services/realtimeFootball';
import {
  computeFixtureMultiMarketMatrix,
  computeInPlayReprice,
} from '@/utils/poissonMultiMarket';
import {
  buildDeterministicPortfolioCandidates,
  handlePortfolioDigest,
} from '@/server/portfolioDigestHandler';
import { buildTelegramAlertHtml } from '@/server/telegramHandler';
import { getCronSchedulerStatus } from '@/server/cronScheduler';
import { handleCronTask } from '@/server/cronApiHandler';
import { CLUB_ANALYTICS_HUBS } from '@/services/sitemapGenerator';
import { PortfolioDigestPanel } from '@/components/PortfolioDigestPanel';
import type { Prediction } from '@/types/prediction';

vi.mock('@/hooks/usePredictions', () => ({
  usePredictions: () => ({
    predictions: [
      {
        id: 'mock-uae-1',
        home_team: 'Al-Ain',
        away_team: 'Shabab Al-Ahli',
        league: 'UAE Pro League',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.95,
        draw_odds: 3.55,
        away_odds: 3.6,
        home_xg: 1.92,
        away_xg: 1.28,
        prediction: 'Al-Ain Win',
        confidence: 76,
      },
      {
        id: 'mock-ecu-1',
        home_team: 'Independiente del Valle',
        away_team: 'Barcelona SC',
        league: 'Ecuador LigaPro',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.78,
        draw_odds: 3.45,
        away_odds: 4.5,
        home_xg: 2.04,
        away_xg: 0.96,
        prediction: 'Independiente del Valle Win',
        confidence: 79,
      },
      {
        id: 'mock-fin-1',
        home_team: 'HJK Helsinki',
        away_team: 'KuPS',
        league: 'Finnish Veikkausliiga',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.88,
        draw_odds: 3.4,
        away_odds: 3.9,
        home_xg: 1.84,
        away_xg: 1.18,
        prediction: 'Over 2.5 Goals',
        confidence: 74,
      },
    ],
    isLoading: false,
    loading: false,
    error: null,
  }),
}));

function TestWrapper({
  children,
  initialPath = '/in-play-repricer',
}: {
  children: React.ReactNode;
  initialPath?: string;
}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false } },
  });
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialPath]}>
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

const SAMPLE_FIXTURES: Prediction[] = [
  {
    id: 'fx-1',
    home_team: 'Arsenal',
    away_team: 'Chelsea',
    league: 'Premier League',
    match_date: '2026-12-05T15:00:00Z',
    status: 'upcoming',
    home_odds: 1.72,
    draw_odds: 3.8,
    away_odds: 4.6,
    home_xg: 2.05,
    away_xg: 1.05,
    prediction: 'Arsenal Win',
    confidence: 78,
  } as Prediction,
  {
    id: 'fx-2',
    home_team: 'Al-Sadd',
    away_team: 'Al-Duhail',
    league: 'Qatar Stars League',
    match_date: '2026-12-05T17:00:00Z',
    status: 'upcoming',
    home_odds: 1.85,
    draw_odds: 3.7,
    away_odds: 3.9,
    home_xg: 2.15,
    away_xg: 1.35,
    prediction: 'Over 2.5 Goals',
    confidence: 75,
  } as Prediction,
  {
    id: 'fx-3',
    home_team: 'Slovan Bratislava',
    away_team: 'Spartak Trnava',
    league: 'Slovak Niké Liga',
    match_date: '2026-12-05T18:30:00Z',
    status: 'upcoming',
    home_odds: 1.68,
    draw_odds: 3.65,
    away_odds: 4.9,
    home_xg: 1.98,
    away_xg: 0.92,
    prediction: 'Slovan Bratislava Win',
    confidence: 80,
  } as Prediction,
  {
    id: 'fx-4',
    home_team: 'Shamrock Rovers',
    away_team: 'Shelbourne',
    league: 'Irish Premier Division',
    match_date: '2026-12-05T19:45:00Z',
    status: 'upcoming',
    home_odds: 2.1,
    draw_odds: 3.2,
    away_odds: 3.6,
    home_xg: 1.48,
    away_xg: 0.98,
    prediction: '1X',
    confidence: 77,
  } as Prediction,
];

describe('Phase 5 Global Leagues, Time-of-Goal Markets, In-Play Re-Pricer, Portfolio Digest & 215+ Team Hubs', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('strictly disambiguates all 10 Phase 5 leagues without cross-league collisions', () => {
    expect(matchesLeagueFilter('UAE Pro League', 'UAE Pro League')).toBe(true);
    expect(matchesLeagueFilter('Saudi Pro League', 'UAE Pro League')).toBe(false);

    expect(matchesLeagueFilter('Qatar Stars League', 'Qatar Stars League')).toBe(true);
    expect(matchesLeagueFilter('UAE Pro League', 'Qatar Stars League')).toBe(false);

    expect(matchesLeagueFilter('AFC World Cup Qualifiers', 'AFC World Cup Qualifiers')).toBe(true);
    expect(matchesLeagueFilter('AFC Champions League', 'AFC World Cup Qualifiers')).toBe(false);
    expect(matchesLeagueFilter('UEFA World Cup Qualifiers', 'AFC World Cup Qualifiers')).toBe(false);

    expect(matchesLeagueFilter('Ecuador LigaPro', 'Ecuador LigaPro')).toBe(true);
    expect(matchesLeagueFilter('Colombia Primera A', 'Ecuador LigaPro')).toBe(false);

    expect(matchesLeagueFilter('Uruguay Primera División', 'Uruguay Primera')).toBe(true);
    expect(matchesLeagueFilter('Argentina Primera División', 'Uruguay Primera')).toBe(false);

    expect(matchesLeagueFilter('Peru Liga 1', 'Peru Liga 1')).toBe(true);
    expect(matchesLeagueFilter('Romanian Liga 1', 'Peru Liga 1')).toBe(false);
    expect(matchesLeagueFilter('Peru Liga 1', 'Romanian Liga 1')).toBe(false);

    expect(matchesLeagueFilter('CONCACAF Nations League', 'CONCACAF Nations League')).toBe(true);
    expect(matchesLeagueFilter('CONCACAF Champions Cup', 'CONCACAF Nations League')).toBe(false);
    expect(matchesLeagueFilter('CONCACAF Nations League', 'CONCACAF Champions Cup')).toBe(false);
    expect(matchesLeagueFilter('UEFA Nations League', 'CONCACAF Nations League')).toBe(false);

    expect(matchesLeagueFilter('Finnish Veikkausliiga', 'Finnish Veikkausliiga')).toBe(true);
    expect(matchesLeagueFilter('Swedish Allsvenskan', 'Finnish Veikkausliiga')).toBe(false);

    expect(matchesLeagueFilter('Irish Premier Division', 'Irish Premier Division')).toBe(true);
    expect(matchesLeagueFilter('Premier League', 'Irish Premier Division')).toBe(false);
    expect(matchesLeagueFilter('Irish Premier Division', 'Premier League')).toBe(false);

    expect(matchesLeagueFilter('Slovak Niké Liga', 'Slovak Nike Liga')).toBe(true);
    expect(matchesLeagueFilter('Czech First League', 'Slovak Nike Liga')).toBe(false);
  });

  it('computes all 6 Phase 5 time-of-goal and half-comparison market probabilities with strict invariants', () => {
    const row = computeFixtureMultiMarketMatrix(SAMPLE_FIXTURES[0]);

    expect(row.firstTeamHomeProb).toBeGreaterThan(0);
    expect(row.firstTeamAwayProb).toBeGreaterThan(0);
    expect(row.noGoalProb).toBeGreaterThan(0);
    expect(row.firstTeamHomeProb + row.firstTeamAwayProb + row.noGoalProb).toBeGreaterThanOrEqual(99);
    expect(row.firstTeamHomeProb + row.firstTeamAwayProb + row.noGoalProb).toBeLessThanOrEqual(101);

    expect(row.secondHalfHighestProb).toBeGreaterThan(row.firstHalfHighestProb);
    expect(row.firstHalfHighestProb + row.secondHalfHighestProb + row.halvesTieProb).toBe(100);

    expect(row.goalFirst15Prob).toBeGreaterThan(10);
    expect(row.goalFirst15Prob).toBeLessThan(65);
    expect(row.goalLast15Prob).toBeGreaterThan(row.goalFirst15Prob);
    expect(row.goalBothHalvesProb).toBeGreaterThan(35);

    expect(row.oddGoalsProb).toBeGreaterThan(30);
    expect(row.evenGoalsProb).toBeGreaterThan(30);
    expect(row.oddGoalsProb + row.evenGoalsProb).toBe(100);
  });

  it('computes conditional In-Play Re-Pricer time decay, red-card asymmetry & cash-out actions', () => {
    const earlyClean = computeInPlayReprice({
      baseLambdaH: 1.7,
      baseLambdaA: 1.2,
      minute: 15,
      homeScore: 0,
      awayScore: 0,
      redCardState: 'NONE',
    });

    const lateClean = computeInPlayReprice({
      baseLambdaH: 1.7,
      baseLambdaA: 1.2,
      minute: 75,
      homeScore: 0,
      awayScore: 0,
      redCardState: 'NONE',
    });

    expect(lateClean.remLambdaH).toBeLessThan(earlyClean.remLambdaH);
    expect(lateClean.remLambdaA).toBeLessThan(earlyClean.remLambdaA);
    expect(lateClean.drawProb).toBeGreaterThan(earlyClean.drawProb);

    const homeRed = computeInPlayReprice({
      baseLambdaH: 1.7,
      baseLambdaA: 1.2,
      minute: 45,
      homeScore: 0,
      awayScore: 0,
      redCardState: 'HOME_RED',
    });

    const awayRed = computeInPlayReprice({
      baseLambdaH: 1.7,
      baseLambdaA: 1.2,
      minute: 45,
      homeScore: 0,
      awayScore: 0,
      redCardState: 'AWAY_RED',
    });

    expect(homeRed.homeWinProb).toBeLessThan(awayRed.homeWinProb);
    expect(homeRed.awayWinProb).toBeGreaterThan(awayRed.awayWinProb);
    expect(awayRed.nextGoalHomeProb).toBeGreaterThan(homeRed.nextGoalHomeProb);

    const takeCashOut = computeInPlayReprice({
      baseLambdaH: 1.7,
      baseLambdaA: 1.2,
      minute: 60,
      homeScore: 1,
      awayScore: 0,
      redCardState: 'NONE',
      backedSide: 'HOME',
      stake: 100,
      entryOdds: 2.0,
      cashOutOffer: 195,
    });
    expect(takeCashOut.cashOutAction).toBe('TAKE_CASHOUT');

    const holdEv = computeInPlayReprice({
      baseLambdaH: 1.7,
      baseLambdaA: 1.2,
      minute: 60,
      homeScore: 2,
      awayScore: 0,
      redCardState: 'NONE',
      backedSide: 'HOME',
      stake: 100,
      entryOdds: 2.0,
      cashOutOffer: 110,
    });
    expect(holdEv.cashOutAction).toBe('HOLD_FOR_EV');
  });

  it('builds unique per-fixture portfolio candidates and synthesizes 3-tier gemini-4-hydrogen digest + Telegram HTML', async () => {
    const duplicated = [...SAMPLE_FIXTURES, SAMPLE_FIXTURES[0], SAMPLE_FIXTURES[1]];
    const candidates = buildDeterministicPortfolioCandidates(duplicated);
    expect(candidates).toHaveLength(4);
    expect(new Set(candidates.map((c) => c.match)).size).toBe(4);

    const missingKey = await handlePortfolioDigest({ candidates }, { apiKey: '' });
    expect(missingKey.status).toBe(503);

    const mockGenerate = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        headline: 'Uncorrelated Cross-League Kelly Matchday Portfolio',
        slateRiskLevel: 'LOW',
        bankerTier: {
          title: 'Tier 1 · Low-Correlation Banker Lock',
          combinedOdds: 2.15,
          estimatedHitProb: 68.4,
          kellyStakeUnits: 2.25,
          legs: [
            {
              match: 'Arsenal vs Chelsea',
              league: 'Premier League',
              market: 'Double Chance (1X)',
              odds: 1.25,
              probability: 79.0,
              evPct: 5.4,
              rationale: 'Strong home non-penalty xG differential.',
            },
            {
              match: 'Slovan Bratislava vs Spartak Trnava',
              league: 'Slovak Niké Liga',
              market: 'Home Win (1)',
              odds: 1.68,
              probability: 74.0,
              evPct: 8.1,
              rationale: 'Host dominance in domestic attacking output.',
            },
          ],
        },
        balancedDoubleTier: {
          title: 'Tier 2 · Balanced Value Treble',
          combinedOdds: 3.65,
          estimatedHitProb: 38.2,
          kellyStakeUnits: 1.4,
          legs: [
            {
              match: 'Al-Sadd vs Al-Duhail',
              league: 'Qatar Stars League',
              market: 'Over 2.5 Goals',
              odds: 1.85,
              probability: 64.0,
              evPct: 7.8,
              rationale: 'Combined xG projects open match tempo.',
            },
            {
              match: 'Shamrock Rovers vs Shelbourne',
              league: 'Irish Premier Division',
              market: 'Double Chance (1X)',
              odds: 1.32,
              probability: 77.5,
              evPct: 4.5,
              rationale: 'Low-conceding home defensive profile.',
            },
          ],
        },
        valueLongshotTier: {
          title: 'Tier 3 · Asymmetric +EV Longshot',
          combinedOdds: 6.45,
          estimatedHitProb: 22.1,
          kellyStakeUnits: 0.75,
          legs: [
            {
              match: 'Al-Sadd vs Al-Duhail',
              league: 'Qatar Stars League',
              market: 'BTTS Yes',
              odds: 1.74,
              probability: 66.0,
              evPct: 6.2,
              rationale: 'High transition quality across both forward lines.',
            },
          ],
        },
        recommendedKellyUnits: 4.4,
        telegramFormattedHtml: '<b>PredictPro Portfolio</b> · Low Correlation Slate',
        riskWatchNote: 'Never stake more than 5% total daily bankroll across correlated kickoffs.',
      }),
    });

    const digestRes = await handlePortfolioDigest(
      { candidates, bankroll: 1000, slateDate: '2026-12-05' },
      {
        apiKey: 'test-key',
        createClient: () => ({ models: { generateContent: mockGenerate } }),
      }
    );

    expect(digestRes.status).toBe(200);
    expect(mockGenerate).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'gemini-4-hydrogen' })
    );
    if ('bankerTier' in digestRes.body) {
      expect(digestRes.body.bankerTier.legs).toHaveLength(2);
      const html = buildTelegramAlertHtml({
        action: 'send_portfolio_digest',
        portfolioDigest: digestRes.body as unknown as Record<string, any>,
      });
      expect(html).toContain('UNCORRELATED CROSS-LEAGUE KELLY MATCHDAY PORTFOLIO');
      expect(html).toContain('Arsenal vs Chelsea');
      expect(html).toContain('Slovan Bratislava vs Spartak Trnava');
    }
  });

  it('registers portfolio-digest cron job and executes cleanly when GEMINI_API_KEY is unset in CI', async () => {
    const status = getCronSchedulerStatus();
    expect(status.activeJobs.some((j) => j.id === 'portfolio-digest')).toBe(true);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const cronRes = await handleCronTask('portfolio-digest');
      expect(cronRes.success).toBe(true);
      expect(cronRes.job).toBe('portfolio-digest');
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('scales canonical Club & National Team Analytics Hubs to 215+ unique profiles', () => {
    expect(CLUB_ANALYTICS_HUBS.length).toBeGreaterThanOrEqual(215);
    const uniqueSlugs = new Set(CLUB_ANALYTICS_HUBS.map((c) => c.slug));
    expect(uniqueSlugs.size).toBe(CLUB_ANALYTICS_HUBS.length);
  });

  it('renders PortfolioDigestPanel and responds to interactive updates', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        headline: 'Disciplined Cross-League Kelly Slate',
        slateRiskLevel: 'LOW',
        bankerTier: {
          title: 'Tier 1 · Banker Lock',
          combinedOdds: 2.1,
          estimatedHitProb: 70,
          kellyStakeUnits: 2.0,
          legs: [
            {
              match: 'Arsenal vs Chelsea',
              league: 'Premier League',
              market: '1X',
              odds: 1.25,
              probability: 80,
              evPct: 4.5,
              rationale: 'Home xG dominance.',
            },
          ],
        },
        balancedDoubleTier: {
          title: 'Tier 2 · Balanced Value',
          combinedOdds: 3.1,
          estimatedHitProb: 45,
          kellyStakeUnits: 1.25,
          legs: [
            {
              match: 'Al-Sadd vs Al-Duhail',
              league: 'Qatar Stars League',
              market: 'Over 2.5',
              odds: 1.85,
              probability: 64,
              evPct: 7.2,
              rationale: 'Open attacking metrics.',
            },
          ],
        },
        valueLongshotTier: {
          title: 'Tier 3 · Longshot',
          combinedOdds: 5.5,
          estimatedHitProb: 22,
          kellyStakeUnits: 0.75,
          legs: [
            {
              match: 'Slovan Bratislava vs Spartak Trnava',
              league: 'Slovak Niké Liga',
              market: 'Home Win',
              odds: 1.68,
              probability: 72,
              evPct: 6.1,
              rationale: 'Strong home table lead.',
            },
          ],
        },
        recommendedKellyUnits: 4.0,
        riskWatchNote: 'Maintain max 1 leg per fixture.',
        candidatesEvaluated: 4,
        model: 'gemini-4-hydrogen',
        generatedAt: '2026-12-04T12:00:00Z',
      }),
    } as any);

    render(
      <TestWrapper initialPath="/value-bets">
        <PortfolioDigestPanel fixtures={SAMPLE_FIXTURES} />
      </TestWrapper>
    );

    const genBtn = screen.getByRole('button', { name: /Generate 3-Tier Portfolio/i });
    fireEvent.click(genBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/portfolio-digest', expect.any(Object));
      expect(screen.getByText(/Disciplined Cross-League Kelly Slate/i)).toBeTruthy();
    });
  });
});
