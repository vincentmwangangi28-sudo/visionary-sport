import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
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
  buildTargetOddsAccaLegs,
} from '@/utils/poissonMultiMarket';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { DERBY_PRESETS } from '@/data/h2hTeamsData';
import H2HComparisonPage from '@/pages/H2HComparisonPage';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';
import { DailyMatchdayBriefingCard } from '@/components/DailyMatchdayBriefingCard';
import {
  handleDailyBriefing,
  clearDailyBriefingCache,
  evaluateSharpAlertsSnapshot,
} from '@/server/dailyBriefingHandler';
import { getCronSchedulerStatus } from '@/server/cronScheduler';
import { handleCronTask } from '@/server/cronApiHandler';
import type { Prediction } from '@/types/prediction';

vi.mock('@/hooks/usePredictions', () => ({
  usePredictions: () => ({
    predictions: [
      {
        id: 'p3-fixture-1',
        home_team: 'Chelsea Women',
        away_team: 'Arsenal Women',
        league: "Women's Super League",
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.78,
        draw_odds: 3.6,
        away_odds: 4.1,
        home_xg: 2.08,
        away_xg: 1.15,
        prediction: 'Chelsea Women Win',
        confidence: 76,
      },
      {
        id: 'p3-fixture-2',
        home_team: 'Slavia Prague',
        away_team: 'Sparta Prague',
        league: 'Czech First League',
        match_date: new Date(Date.now() + 90000000).toISOString(),
        status: 'upcoming',
        home_odds: 1.92,
        draw_odds: 3.55,
        away_odds: 3.85,
        home_xg: 1.88,
        away_xg: 1.12,
        prediction: 'Slavia Prague Win',
        confidence: 72,
      },
      {
        id: 'p3-fixture-3',
        home_team: 'Dinamo Zagreb',
        away_team: 'Hajduk Split',
        league: 'Croatian HNL',
        match_date: new Date(Date.now() + 95000000).toISOString(),
        status: 'upcoming',
        home_odds: 1.72,
        draw_odds: 3.65,
        away_odds: 4.6,
        home_xg: 1.95,
        away_xg: 0.92,
        prediction: 'Dinamo Zagreb Win',
        confidence: 75,
      },
      {
        id: 'p3-fixture-4',
        home_team: 'Lech Poznan',
        away_team: 'Legia Warsaw',
        league: 'Ekstraklasa',
        match_date: new Date(Date.now() + 98000000).toISOString(),
        status: 'upcoming',
        home_odds: 2.05,
        draw_odds: 3.4,
        away_odds: 3.45,
        home_xg: 1.76,
        away_xg: 1.24,
        prediction: 'Over 2.5 Goals',
        confidence: 69,
      },
      {
        id: 'p3-fixture-5',
        home_team: 'Atletico Nacional',
        away_team: 'Millonarios',
        league: 'Colombian Primera A',
        match_date: new Date(Date.now() + 102000000).toISOString(),
        status: 'upcoming',
        home_odds: 2.15,
        draw_odds: 3.15,
        away_odds: 3.45,
        home_xg: 1.48,
        away_xg: 0.98,
        prediction: 'Under 2.5 Goals',
        confidence: 68,
      },
    ],
    loading: false,
    error: null,
  }),
}));

function TestWrapper({
  children,
  initialPath = '/clean-sheet-predictions',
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

describe('Phase 3 Growth, Global Competitions, Prop Markets, Derby H2H & AI Daily Briefings', () => {
  beforeEach(() => {
    clearDailyBriefingCache();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('strictly disambiguates all 11 Phase 3 global, women, cup, Asian & Eastern European competitions', () => {
    expect(matchesLeagueFilter('Ekstraklasa', 'Ekstraklasa')).toBe(true);
    expect(matchesLeagueFilter('Polish Ekstraklasa', 'Ekstraklasa')).toBe(true);
    expect(matchesLeagueFilter('Czech First League', 'Ekstraklasa')).toBe(false);

    expect(matchesLeagueFilter('Czech First League', 'Czech First League')).toBe(true);
    expect(matchesLeagueFilter('Czech Chance Liga', 'Czech First League')).toBe(true);
    expect(matchesLeagueFilter('Bundesliga', 'Czech First League')).toBe(false);

    expect(matchesLeagueFilter('Croatian HNL', 'Croatian HNL')).toBe(true);
    expect(matchesLeagueFilter('SuperSport HNL', 'Croatian HNL')).toBe(true);

    expect(matchesLeagueFilter('Colombian Primera A', 'Colombian Primera A')).toBe(true);
    expect(matchesLeagueFilter('Liga BetPlay', 'Colombian Primera A')).toBe(true);
    expect(matchesLeagueFilter('Argentine Primera', 'Colombian Primera A')).toBe(false);

    expect(matchesLeagueFilter('Chilean Primera', 'Chilean Primera')).toBe(true);
    expect(matchesLeagueFilter('Chilean Primera División', 'Chilean Primera')).toBe(true);
    expect(matchesLeagueFilter('Argentine Primera', 'Chilean Primera')).toBe(false);

    expect(matchesLeagueFilter('Chinese Super League', 'Chinese Super League')).toBe(true);
    expect(matchesLeagueFilter('Swiss Super League', 'Chinese Super League')).toBe(false);

    expect(matchesLeagueFilter('Indian Super League', 'Indian Super League')).toBe(true);
    expect(matchesLeagueFilter('Swiss Super League', 'Indian Super League')).toBe(false);

    // Women's competitions vs Men's competitions
    expect(matchesLeagueFilter("English Women's Super League", 'WSL')).toBe(true);
    expect(matchesLeagueFilter("Women's Super League", 'WSL')).toBe(true);
    expect(matchesLeagueFilter('English Premier League', 'WSL')).toBe(false);
    expect(matchesLeagueFilter("English Women's Super League", 'Premier League')).toBe(false);

    expect(matchesLeagueFilter("UEFA Women's Champions League", "UEFA Women's Champions League")).toBe(true);
    expect(matchesLeagueFilter('UEFA Champions League', "UEFA Women's Champions League")).toBe(false);
    expect(matchesLeagueFilter("UEFA Women's Champions League", 'Champions League')).toBe(false);

    // Club World Cup vs World Cup & CONCACAF vs UEFA/AFC
    expect(matchesLeagueFilter('FIFA Club World Cup', 'FIFA Club World Cup')).toBe(true);
    expect(matchesLeagueFilter('FIFA World Cup', 'FIFA Club World Cup')).toBe(false);
    expect(matchesLeagueFilter('FIFA Club World Cup', 'World Cup')).toBe(false);

    expect(matchesLeagueFilter('CONCACAF Champions Cup', 'CONCACAF Champions Cup')).toBe(true);
    expect(matchesLeagueFilter('UEFA Champions League', 'CONCACAF Champions Cup')).toBe(false);
    expect(matchesLeagueFilter('AFC Champions League', 'CONCACAF Champions Cup')).toBe(false);
  });

  it('computes Phase 3 Poisson props, Asian goal lines, and builds deduplicated target-odds accumulators', () => {
    const sample: Prediction = {
      id: 'phase3-sample',
      home_team: 'Slavia Prague',
      away_team: 'Sparta Prague',
      league: 'Czech First League',
      match_date: '2026-12-03T18:00:00Z',
      status: 'upcoming',
      home_odds: 1.88,
      draw_odds: 3.55,
      away_odds: 3.9,
      home_xg: 2.05,
      away_xg: 1.05,
    };

    const matrix = computeFixtureMultiMarketMatrix(sample);
    expect(matrix.cleanSheetHomeProb).toBeGreaterThanOrEqual(14);
    expect(matrix.cleanSheetAwayProb).toBeGreaterThanOrEqual(10);
    expect(matrix.firstHalfBttsProb).toBeGreaterThanOrEqual(8);
    expect(matrix.scoreDrawProb).toBeGreaterThanOrEqual(7);
    expect(matrix.winMargin1Prob).toBeGreaterThanOrEqual(22);
    expect(matrix.winMargin2PlusProb).toBeGreaterThanOrEqual(16);
    expect(matrix.asianOver225Prob).toBeGreaterThanOrEqual(22);
    expect(matrix.asianUnder275Prob).toBeGreaterThanOrEqual(20);
    expect(matrix.totalExpectedSot).toBeCloseTo(matrix.expectedHomeSot + matrix.expectedAwaySot, 1);

    const mockFixtures: Prediction[] = [
      sample,
      {
        id: 'p3-a2',
        home_team: 'Chelsea Women',
        away_team: 'Arsenal Women',
        league: 'WSL',
        match_date: '2026-12-03T19:00:00Z',
        status: 'upcoming',
        home_odds: 1.75,
        draw_odds: 3.6,
        away_odds: 4.2,
        home_xg: 2.1,
        away_xg: 1.1,
      },
      {
        id: 'p3-a3',
        home_team: 'Dinamo Zagreb',
        away_team: 'Hajduk Split',
        league: 'Croatian HNL',
        match_date: '2026-12-03T20:00:00Z',
        status: 'upcoming',
        home_odds: 1.72,
        draw_odds: 3.6,
        away_odds: 4.5,
        home_xg: 1.98,
        away_xg: 0.9,
      },
      {
        id: 'p3-a4',
        home_team: 'Lech Poznan',
        away_team: 'Legia Warsaw',
        league: 'Ekstraklasa',
        match_date: '2026-12-03T21:00:00Z',
        status: 'upcoming',
        home_odds: 2.02,
        draw_odds: 3.4,
        away_odds: 3.45,
        home_xg: 1.82,
        away_xg: 1.28,
      },
    ];

    for (const tier of ['safe', 'balanced', 'high-odds'] as const) {
      const acca = buildTargetOddsAccaLegs(mockFixtures, tier === 'safe' ? 2 : tier === 'balanced' ? 5 : 10, tier);
      expect(acca.legs.length).toBeGreaterThanOrEqual(2);
      const uniqueMatches = new Set(acca.legs.map((l) => l.match));
      expect(uniqueMatches.size).toBe(acca.legs.length);
      expect(acca.combinedOdds).toBeGreaterThan(1.2);
      expect(acca.avgConfidence).toBeGreaterThanOrEqual(20);
    }
  });

  it('provides 107 club profiles, 13 derby H2H presets, canonical /h2h/:derbySlug page & Clean Sheet hub', () => {
    expect(FEATURED_CLUB_PROFILES.length).toBeGreaterThanOrEqual(105);
    expect(FEATURED_CLUB_PROFILES.some((c) => c.slug === 'slavia-prague')).toBe(true);
    expect(FEATURED_CLUB_PROFILES.some((c) => c.slug === 'chelsea-women')).toBe(true);
    expect(FEATURED_CLUB_PROFILES.some((c) => c.slug === 'barcelona-femeni')).toBe(true);
    expect(FEATURED_CLUB_PROFILES.some((c) => c.slug === 'dinamo-zagreb')).toBe(true);

    expect(DERBY_PRESETS.length).toBe(13);
    expect(DERBY_PRESETS.every((d) => Boolean(d.slug && d.slug.length > 5))).toBe(true);

    const { unmount: unmountH2H } = render(
      <TestWrapper initialPath="/h2h/el-clasico-real-madrid-vs-barcelona">
        <Routes>
          <Route path="/h2h/:derbySlug" element={<H2HComparisonPage />} />
        </Routes>
      </TestWrapper>
    );
    expect(screen.getAllByText(/El Cl[aá]sico/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Real Madrid/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Barcelona/i).length).toBeGreaterThan(0);
    unmountH2H();

    const { unmount: unmountHub } = render(
      <TestWrapper initialPath="/clean-sheet-predictions">
        <MarketPredictionsHub
          marketKey="clean-sheet"
          canonicalPath="/clean-sheet-predictions"
          seoTitle="Clean Sheet Predictions Today | PredictPro"
          seoDescription="Daily Clean Sheet and Win to Nil predictions modeled from Poisson xGA shutout probabilities across global football leagues."
          seoKeywords="clean sheet predictions"
          eyebrow="Defensive xGA Market"
          h1="Clean Sheet Predictions"
          lead="Bivariate Poisson shutout projections across global leagues."
          aiOverviewQuestion="How are Clean Sheet probabilities calculated?"
          aiOverviewAnswer="Poisson shutout probabilities evaluate exp(-opponentLambda) alongside opposing transition xG."
          faqs={[]}
          relatedLinks={[{ to: '/shots-on-target-predictions', label: 'Shots on Target' }]}
        />
      </TestWrapper>
    );
    expect(screen.getByText('Chelsea Women vs Arsenal Women')).toBeInTheDocument();
    expect(screen.getAllByTestId('market-row-multimarket-strip').length).toBeGreaterThan(0);
    unmountHub();
  });

  it('validates daily AI briefing handler, sharp alert detector, DailyMatchdayBriefingCard & cron registration', async () => {
    const sharp = evaluateSharpAlertsSnapshot([
      {
        homeTeam: 'Dinamo Zagreb',
        awayTeam: 'Hajduk Split',
        league: 'Croatian HNL',
        homeOdds: 1.24,
        drawOdds: 5.5,
        awayOdds: 11.0,
        confidence: 84,
      },
      {
        homeTeam: 'Chelsea Women',
        awayTeam: 'Arsenal Women',
        league: 'WSL',
        homeOdds: 1.82,
        openingOdds: 2.08,
        drawOdds: 3.5,
        awayOdds: 4.1,
        confidence: 74,
      },
    ]);
    expect(sharp.bankerAlerts.some((a) => a.match === 'Dinamo Zagreb vs Hajduk Split' && a.confidencePct >= 80)).toBe(
      true
    );
    expect(
      sharp.sharpSteamAlerts.some(
        (a) => a.match === 'Chelsea Women vs Arsenal Women' && (a.steamDropPct || 0) > 8
      )
    ).toBe(true);

    const missingKeyRes = await handleDailyBriefing({ mode: 'morning' }, { apiKey: '' });
    expect(missingKeyRes.status).toBe(503);
    expect((missingKeyRes.body as any).code).toBe('MISSING_GEMINI_API_KEY');

    const generateContentSpy = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        headline: 'WSL London Derby & Prague Clash Headline Matchday Edge Slate',
        executiveSummary: [
          'Bivariate Poisson calibrations isolate strong home pressing advantages in West London and Prague.',
          'Sharp capital shortened Chelsea Women by over 12% while Slavia Prague home xG edges Sparta.',
        ],
        keyFixtures: [
          {
            match: 'Chelsea Women vs Arsenal Women',
            league: "Women's Super League",
            slug: 'chelsea-women-vs-arsenal-women',
            recommendedAngle: 'Chelsea Women Win & Over 1.5',
            modelConfidencePct: 76,
            xGProjection: '2.08 - 1.15 xG',
            rationale: 'Superior box shot volume and early sharp line contraction.',
          },
        ],
        recapHighlights: [
          'Over 2.5 Goals hit rate reached 64% across Czech & Polish matchday fixtures.',
          'Clean sheet models flagged Dinamo Zagreb shutout value.',
        ],
        riskWatch: 'Monitor late WSL squad rotation news 60 minutes pre-kickoff.',
      }),
    });

    const firstRes = await handleDailyBriefing(
      { mode: 'morning' },
      {
        apiKey: 'mock-gemini-key',
        createClient: () => ({ models: { generateContent: generateContentSpy } }),
        fetchFootballData: async (type) =>
          type === 'upcoming'
            ? {
                fixtures: [
                  {
                    homeTeam: 'Chelsea Women',
                    awayTeam: 'Arsenal Women',
                    league: "Women's Super League",
                    homeOdds: 1.82,
                    openingOdds: 2.08,
                    drawOdds: 3.5,
                    awayOdds: 4.1,
                    confidence: 82,
                  },
                ],
              }
            : {
                results: [
                  {
                    homeTeam: 'Slavia Prague',
                    awayTeam: 'Banik Ostrava',
                    homeScore: 2,
                    awayScore: 0,
                    league: 'Czech First League',
                  },
                ],
              },
        now: () => Date.UTC(2026, 11, 3, 7, 0, 0),
      }
    );

    expect(firstRes.status).toBe(200);
    expect(generateContentSpy).toHaveBeenCalledTimes(1);
    expect(generateContentSpy.mock.calls[0][0].model).toBe('gemini-4-hydrogen');
    expect((firstRes.body as any).cached).toBe(false);
    expect((firstRes.body as any).sharpAlerts.length).toBeGreaterThan(0);

    // 6-hour cache hit
    const cachedRes = await handleDailyBriefing(
      { mode: 'morning' },
      {
        apiKey: 'mock-gemini-key',
        createClient: () => ({ models: { generateContent: generateContentSpy } }),
        fetchFootballData: async () => ({ fixtures: [], results: [] }),
        now: () => Date.UTC(2026, 11, 3, 9, 0, 0),
      }
    );
    expect(cachedRes.status).toBe(200);
    expect((cachedRes.body as any).cached).toBe(true);
    expect(generateContentSpy).toHaveBeenCalledTimes(1);

    // Component loading -> error -> retry -> rendered briefing
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Briefing temporarily offline' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(firstRes.body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    render(
      <TestWrapper initialPath="/best-bets">
        <DailyMatchdayBriefingCard />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText(/Daily Briefing Unavailable/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Retry Briefing/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/WSL London Derby & Prague Clash Headline Matchday Edge Slate/i)
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Cron registration & safe execution when key is missing
    const cronStatus = getCronSchedulerStatus();
    expect(cronStatus.activeJobs.some((j) => j.id === 'daily-briefing')).toBe(true);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const cronRes = await handleCronTask('daily-briefing');
      expect(cronRes.success).toBe(true);
      expect(cronRes.job).toBe('daily-briefing');
      expect(cronRes.status).toBe('alerts_evaluated_missing_gemini_api_key');
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
