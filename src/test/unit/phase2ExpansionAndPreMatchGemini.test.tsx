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
import { BetSlipProvider } from '@/hooks/useBetSlip';
import { matchesLeagueFilter } from '@/services/realtimeFootball';
import { computeFixtureMultiMarketMatrix } from '@/utils/poissonMultiMarket';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';
import { PreMatchGeminiPreview } from '@/components/PreMatchGeminiPreview';
import { handlePreMatchPreview, clearPreMatchPreviewCache } from '@/server/preMatchPreviewHandler';
import { getCronSchedulerStatus } from '@/server/cronScheduler';
import { handleCronTask } from '@/server/cronApiHandler';
import type { Prediction } from '@/types/prediction';

vi.mock('@/hooks/usePredictions', () => ({
  usePredictions: () => ({
    predictions: [
      {
        id: 'mock-epl-1',
        home_team: 'Arsenal',
        away_team: 'Liverpool',
        league: 'Premier League',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 2.15,
        draw_odds: 3.4,
        away_odds: 3.25,
        home_xg: 1.92,
        away_xg: 1.44,
        prediction: 'Arsenal Win',
        confidence: 76,
      },
      {
        id: 'mock-aut-1',
        home_team: 'RB Salzburg',
        away_team: 'Sturm Graz',
        league: 'Austrian Bundesliga',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.85,
        draw_odds: 3.7,
        away_odds: 3.9,
        home_xg: 2.18,
        away_xg: 1.32,
        prediction: 'RB Salzburg Win',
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
        <MemoryRouter initialEntries={['/win-and-over-2-5-predictions']}>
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

describe('Phase 2 Expansion, Multi-Market Poisson Matrix & Gemini Pre-Match Preview', () => {
  beforeEach(() => {
    clearPreMatchPreviewCache();
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('strictly disambiguates Austrian Bundesliga, EFL Carabao Cup, Coupe de France & Nordic leagues', () => {
    expect(matchesLeagueFilter('Austrian Bundesliga', 'Austrian Bundesliga')).toBe(true);
    expect(matchesLeagueFilter('Austrian Bundesliga', 'Bundesliga')).toBe(false);
    expect(matchesLeagueFilter('Austrian Bundesliga', '2. Bundesliga')).toBe(false);
    expect(matchesLeagueFilter('Bundesliga', 'Austrian Bundesliga')).toBe(false);
    expect(matchesLeagueFilter('German Bundesliga', 'Bundesliga')).toBe(true);

    expect(matchesLeagueFilter('EFL Carabao Cup', 'EFL Carabao Cup')).toBe(true);
    expect(matchesLeagueFilter('EFL Cup', 'EFL Carabao Cup')).toBe(true);
    expect(matchesLeagueFilter('FA Cup', 'EFL Carabao Cup')).toBe(false);

    expect(matchesLeagueFilter('Coupe de France', 'Coupe de France')).toBe(true);
    expect(matchesLeagueFilter('Ligue 1', 'Coupe de France')).toBe(false);

    expect(matchesLeagueFilter('Copa Sudamericana', 'Copa Sudamericana')).toBe(true);
    expect(matchesLeagueFilter('Copa Libertadores', 'Copa Sudamericana')).toBe(false);

    expect(matchesLeagueFilter('Swiss Super League', 'Swiss Super League')).toBe(true);
    expect(matchesLeagueFilter('Danish Superliga', 'Danish Superliga')).toBe(true);
    expect(matchesLeagueFilter('Norwegian Eliteserien', 'Norwegian Eliteserien')).toBe(true);
    expect(matchesLeagueFilter('Swedish Allsvenskan', 'Swedish Allsvenskan')).toBe(true);
  });

  it('computes accurate Bivariate Poisson Multi-Market Matrix and renders inline matrices on Hubs', () => {
    const sampleMatch: Prediction = {
      id: 'aut-sample',
      home_team: 'RB Salzburg',
      away_team: 'Sturm Graz',
      league: 'Austrian Bundesliga',
      match_date: '2026-12-03T18:30:00Z',
      status: 'upcoming',
      home_odds: 1.85,
      draw_odds: 3.7,
      away_odds: 3.9,
      home_xg: 2.15,
      away_xg: 1.25,
    };

    const matrix = computeFixtureMultiMarketMatrix(sampleMatch);
    expect(matrix.homeWinProb + matrix.drawProb + matrix.awayWinProb).toBe(100);
    expect(matrix.over25Prob + matrix.under25Prob).toBe(100);
    expect(matrix.bttsYesProb + matrix.bttsNoProb).toBe(100);
    expect(matrix.totalXg).toBeCloseTo(3.4, 1);
    expect(matrix.bestEvPick.marketOdds).toBeGreaterThan(1.1);

    const { unmount } = render(
      <TestWrapper>
        <MarketPredictionsHub
          marketKey="win-and-over-2-5"
          canonicalPath="/win-and-over-2-5-predictions"
          seoTitle="Win & Over 2.5 Goals Combo Predictions | PredictPro"
          seoDescription="Daily Match Winner and Over 2.5 Goals combo predictions computed via Bivariate Poisson score matrices across global football leagues."
          seoKeywords="win and over 2.5 predictions"
          eyebrow="Combo Market Hub"
          h1="Win & Over 2.5 Goals Predictions"
          lead="Bivariate Poisson Match Winner and Over 2.5 Goals forecasts."
          aiOverviewQuestion="How does Win & Over 2.5 Poisson pricing work?"
          aiOverviewAnswer="It sums Bivariate Poisson scoreline cells where the winner scores more goals and combined goals equal at least 3."
          faqs={[]}
          relatedLinks={[{ to: '/btts', label: 'BTTS Predictions' }]}
        />
      </TestWrapper>
    );
    expect(screen.getByText('Arsenal vs Liverpool')).toBeInTheDocument();
    expect(screen.getAllByTestId('market-row-multimarket-strip').length).toBeGreaterThan(0);
    unmount();

    const { unmount: unmountLeague } = render(
      <TestWrapper>
        <LeaguePredictionsHub
          leagueFilterName="Austrian Bundesliga"
          canonicalPath="/austrian-bundesliga-predictions"
          countryOrRegion="Austria"
          tierLabel="Admiral Bundesliga"
          breadcrumbLabel="Austrian Bundesliga"
          seoTitle="Austrian Bundesliga Predictions & xG | PredictPro"
          seoDescription="Austrian Bundesliga predictions covering RB Salzburg and Sturm Graz with Bivariate Poisson 1X2, Over 2.5 and BTTS models."
          seoKeywords="austrian bundesliga predictions"
          h1="Austrian Bundesliga Predictions"
          lead="Expected Goals and Bivariate Poisson forecasts for Austrian Bundesliga."
          featuredClubs={['RB Salzburg', 'Sturm Graz', 'Rapid Wien']}
          aiOverviewQuestion="How does Austrian Bundesliga xG modeling work?"
          aiOverviewAnswer="It models Admiral Bundesliga pressing tempo and championship split expected goals across all 12 clubs."
          faqs={[]}
        />
      </TestWrapper>
    );
    expect(screen.getByText(/Multi-Market Poisson Matrix/i)).toBeInTheDocument();
    expect(screen.getAllByText(/RB Salzburg vs Sturm Graz/i).length).toBeGreaterThan(0);
    unmountLeague();
  });

  it('enforces server pre-match Gemini validation, schema generation via gemini-4-hydrogen & cache hit', async () => {
    const missingKeyRes = await handlePreMatchPreview(
      { homeTeam: 'Arsenal', awayTeam: 'Chelsea', status: 'upcoming' },
      { apiKey: '' }
    );
    expect(missingKeyRes.status).toBe(503);
    expect((missingKeyRes.body as any).code).toBe('MISSING_GEMINI_API_KEY');

    const concludedRes = await handlePreMatchPreview(
      { homeTeam: 'Arsenal', awayTeam: 'Chelsea', status: 'finished' },
      { apiKey: 'test-key' }
    );
    expect(concludedRes.status).toBe(409);
    expect((concludedRes.body as any).code).toBe('MATCH_ALREADY_CONCLUDED');

    const generateContentSpy = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        headline: 'Arsenal High Press Targets Chelsea Transition Channels',
        tacticalOutlook: [
          'Paragraph 1: Arsenal lock midfield half-spaces with aggressive counter-pressing while Chelsea look to exploit wide channels on early vertical releases.',
          'Paragraph 2: Expected Goals projections of 1.94 xG vs 1.18 xG underline Arsenal box-shot superiority, creating slight value on Home & Over 1.5 Goals.',
        ],
        keyBattles: [
          {
            area: 'Half-Space Pressing',
            homeEdge: 'Aggressive 4-4-2 high block traps',
            awayEdge: 'Fast wide wingers stretching recovery runs',
            verdict: 'Arsenal Slight Edge',
          },
        ],
        xgProjectionFactors: [
          {
            factor: 'Set-Piece Box Dominance',
            impact: '+0.34 xG corner conversion differential',
            direction: 'home',
          },
        ],
        invalidationTrigger: 'If Arsenal’s primary deep-lying playmaker is ruled out before kickoff, build-up xG drops sharply.',
        homeXgUsed: 1.94,
        awayXgUsed: 1.18,
      }),
    });

    const firstRes = await handlePreMatchPreview(
      {
        matchId: 'test-pre-1',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        status: 'upcoming',
        matchDate: '2026-12-03T19:45:00Z',
        homeXg: 1.94,
        awayXg: 1.18,
      },
      {
        apiKey: 'mock-gemini-key',
        createClient: () => ({ models: { generateContent: generateContentSpy } }),
      }
    );

    expect(firstRes.status).toBe(200);
    expect(generateContentSpy).toHaveBeenCalledTimes(1);
    expect(generateContentSpy.mock.calls[0][0].model).toBe('gemini-4-hydrogen');
    expect((firstRes.body as any).tacticalOutlook).toHaveLength(2);
    expect((firstRes.body as any).cached).toBe(false);

    const cachedRes = await handlePreMatchPreview(
      {
        matchId: 'test-pre-1',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        status: 'upcoming',
        matchDate: '2026-12-03T19:45:00Z',
      },
      {
        apiKey: 'mock-gemini-key',
        createClient: () => ({ models: { generateContent: generateContentSpy } }),
      }
    );
    expect(cachedRes.status).toBe(200);
    expect((cachedRes.body as any).cached).toBe(true);
    expect(generateContentSpy).toHaveBeenCalledTimes(1);
  });

  it('renders PreMatchGeminiPreview for upcoming matches, hides on finished matches, and supports Retry on error', async () => {
    const { container: finishedContainer } = render(
      <PreMatchGeminiPreview
        matchId="fin-1"
        homeTeam="Arsenal"
        awayTeam="Chelsea"
        status="finished"
      />
    );
    expect(finishedContainer.firstChild).toBeNull();

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Upstream Gemini unavailable' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            headline: 'RB Salzburg Tempo Edges Sturm Graz Pressing Duel',
            tacticalOutlook: [
              'Salzburg sustain heavy final-third territorial control against Sturm Graz’s aggressive diamond.',
              'Projected xG favors home side box entries and BTTS conversion.',
            ],
            keyBattles: [
              {
                area: 'Central Progression',
                homeEdge: 'Rapid vertical combinations',
                awayEdge: 'Compact central press',
                verdict: 'Home Edge',
              },
            ],
            xgProjectionFactors: [
              {
                factor: 'Transition xG/90',
                impact: '+0.41 xG home transition delta',
                direction: 'home',
              },
            ],
            invalidationTrigger: 'Early central midfielder suspension or heavy snow slows pitch speed.',
            homeXgUsed: 2.1,
            awayXgUsed: 1.3,
            model: 'gemini-4-hydrogen',
            generatedAt: '2026-12-02T12:00:00Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <PreMatchGeminiPreview
        matchId="up-1"
        homeTeam="RB Salzburg"
        awayTeam="Sturm Graz"
        league="Austrian Bundesliga"
        status="upcoming"
        homeXg={2.1}
        awayXg={1.3}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('pre-match-preview-error')).toBeInTheDocument();
    });
    expect(screen.getByText(/Upstream Gemini unavailable/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('pre-match-retry-btn'));

    await waitFor(() => {
      expect(screen.getByText(/RB Salzburg Tempo Edges Sturm Graz Pressing Duel/i)).toBeInTheDocument();
    });
    expect(screen.getAllByTestId('pre-match-paragraph')).toHaveLength(2);
    expect(screen.getByTestId('pre-match-key-battles')).toBeInTheDocument();
    expect(screen.getByTestId('pre-match-xg-factors')).toBeInTheDocument();
    expect(screen.getByTestId('pre-match-invalidation-trigger')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('registers gemini-prewarm in cronScheduler and executes handleCronTask safely without GEMINI_API_KEY', async () => {
    const status = getCronSchedulerStatus();
    expect(status.activeJobs.some((j) => j.id === 'gemini-prewarm')).toBe(true);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await handleCronTask('gemini-prewarm');
      expect(result.success).toBe(true);
      expect(result.job).toBe('gemini-prewarm');
      expect(result.status).toBe('skipped_missing_gemini_api_key');
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});
