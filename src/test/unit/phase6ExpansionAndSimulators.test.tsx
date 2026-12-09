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
  DEFAULT_CALIBRATION_LEDGER,
  computeCalibrationAudit,
  computeFixtureMultiMarketMatrix,
  computePoissonScoreMatrix,
  computeAhDutchingPlan,
  computeLineupShockDelta,
} from '@/utils/poissonMultiMarket';
import { handleCalibrationCritique } from '@/server/calibrationCritiqueHandler';
import { handleLineupShockAnalysis } from '@/server/lineupShockHandler';
import { resolveRouteSeoPayload } from '@/server/seoPrerenderService';
import {
  BLOG_POSTS_METADATA,
  CLUB_ANALYTICS_HUBS,
  getAllSitemapEntries,
} from '@/services/sitemapGenerator';
import { ELITE_PLAYER_DATABASE, formatPlayerProfileSlug } from '@/data/elitePlayers';
import { STRATEGY_POSTS } from '@/data/blogData';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import ClvCalibrationAuditorPage from '@/pages/ClvCalibrationAuditorPage';
import AhDutchingLabPage from '@/pages/AhDutchingLabPage';
import LineupShockAnalyzerPage from '@/pages/LineupShockAnalyzerPage';
import type { Prediction } from '@/types/prediction';

vi.mock('@/hooks/usePredictions', () => ({
  usePredictions: () => ({
    predictions: [
      {
        id: 'mock-cdb-1',
        home_team: 'Flamengo',
        away_team: 'Palmeiras',
        league: 'Copa do Brasil',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 2.02,
        draw_odds: 3.3,
        away_odds: 3.7,
        home_xg: 1.72,
        away_xg: 1.06,
        prediction: 'Flamengo AH -0.25',
        confidence: 75,
      },
      {
        id: 'mock-knvb-1',
        home_team: 'Feyenoord',
        away_team: 'AZ Alkmaar',
        league: 'KNVB Beker',
        match_date: new Date(Date.now() + 86400000).toISOString(),
        status: 'upcoming',
        home_odds: 1.76,
        draw_odds: 3.75,
        away_odds: 4.3,
        home_xg: 2.1,
        away_xg: 1.12,
        prediction: 'Over 2.5 Goals',
        confidence: 78,
      },
    ],
    isLoading: false,
    loading: false,
    error: null,
  }),
}));

function TestWrapper({
  children,
  initialPath = '/clv-calibration-auditor',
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

const SAMPLE_FIXTURE: Prediction = {
  id: 'fx-p6-1',
  home_team: 'Arsenal',
  away_team: 'Chelsea',
  league: 'Premier League',
  match_date: '2026-12-06T15:00:00Z',
  status: 'upcoming',
  home_odds: 1.65,
  draw_odds: 3.9,
  away_odds: 5.1,
  home_xg: 2.24,
  away_xg: 0.88,
  prediction: 'Arsenal AH -0.75',
  confidence: 81,
} as Prediction;

describe('Phase 6 Global Cups, Quarter-Ball AH Markets, Calibration Auditor, Dutching Lab, Lineup Shock & 300/152 Scaling', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('strictly disambiguates all 10 Phase 6 global cups & tier-2 leagues without collisions', () => {
    expect(matchesLeagueFilter('Copa do Brasil', 'Copa do Brasil')).toBe(true);
    expect(matchesLeagueFilter('Brazilian Serie A', 'Copa do Brasil')).toBe(false);

    expect(matchesLeagueFilter('KNVB Beker', 'KNVB Beker')).toBe(true);
    expect(matchesLeagueFilter('Eredivisie', 'KNVB Beker')).toBe(false);

    expect(matchesLeagueFilter('Taça de Portugal', 'Taça de Portugal')).toBe(true);
    expect(matchesLeagueFilter('Primeira Liga', 'Taça de Portugal')).toBe(false);

    expect(matchesLeagueFilter('Copa Argentina', 'Copa Argentina')).toBe(true);
    expect(matchesLeagueFilter('Argentine Liga Profesional', 'Copa Argentina')).toBe(false);

    expect(matchesLeagueFilter('CAF Confederation Cup', 'CAF Confederation Cup')).toBe(true);
    expect(matchesLeagueFilter('CAF Champions League', 'CAF Confederation Cup')).toBe(false);

    expect(matchesLeagueFilter('Liga Portugal 2', 'Liga Portugal 2')).toBe(true);
    expect(matchesLeagueFilter('Primeira Liga', 'Liga Portugal 2')).toBe(false);

    expect(matchesLeagueFilter('Belgian Challenger Pro League', 'Belgian Challenger Pro League')).toBe(true);
    expect(matchesLeagueFilter('Belgian Pro League', 'Belgian Challenger Pro League')).toBe(false);

    expect(matchesLeagueFilter('Japan J2 League', 'Japan J2 League')).toBe(true);
    expect(matchesLeagueFilter('J1 League', 'Japan J2 League')).toBe(false);

    expect(matchesLeagueFilter('Scottish League Cup', 'Scottish League Cup')).toBe(true);
    expect(matchesLeagueFilter('Scottish Premiership', 'Scottish League Cup')).toBe(false);
    expect(matchesLeagueFilter('Scottish League Cup', 'Scottish Premiership')).toBe(false);

    expect(matchesLeagueFilter('Paraguay Primera División', 'Paraguay Primera División')).toBe(true);
    expect(matchesLeagueFilter('Uruguay Primera División', 'Paraguay Primera División')).toBe(false);
  });

  it('computes all 6 Phase 6 Quarter-Ball AH, Team Goals & Margin probabilities with mathematical invariants', () => {
    const row = computeFixtureMultiMarketMatrix(SAMPLE_FIXTURE);

    expect(row.ahMinus025HomeProb).toBeGreaterThan(0);
    expect(row.ahMinus025HomeProb).toBeLessThanOrEqual(99);
    expect(row.ahMinus075HomeProb).toBeLessThanOrEqual(row.ahMinus025HomeProb);
    expect(row.ahPlus025AwayProb).toBeLessThanOrEqual(99);
    expect(row.ahMinus025HomeProb + row.ahPlus025AwayProb).toBeGreaterThanOrEqual(98);
    expect(row.ahMinus025HomeProb + row.ahPlus025AwayProb).toBeLessThanOrEqual(102);

    expect(row.homeOver25Prob).toBeGreaterThan(15);
    expect(row.homeOver25Prob).toBeLessThan(85);
    expect(row.awayUnder05Prob).toBeGreaterThan(20);
    expect(row.awayUnder05Prob).toBeLessThanOrEqual(85);

    expect(row.winMargin1HomeProb).toBeGreaterThan(10);
    expect(row.winMargin1AwayProb).toBeGreaterThanOrEqual(4);
    expect(row.winMargin1HomeProb).toBeGreaterThan(row.winMargin1AwayProb);
  });

  it('computes Historical CLV, Brier Skill Score, decile buckets & bankroll curves cleanly', () => {
    const summary = computeCalibrationAudit(DEFAULT_CALIBRATION_LEDGER, 0.25);

    expect(summary.totalEntries).toBe(16);
    expect(summary.overallAccuracyPct).toBeGreaterThan(60);
    expect(summary.modelBrierScore).toBeGreaterThan(0.05);
    expect(summary.modelBrierScore).toBeLessThan(summary.baselineImpliedBrier);
    expect(summary.brierSkillScorePct).toBeGreaterThan(0);
    expect(summary.clvBeatRatePct).toBeGreaterThan(75);
    expect(summary.avgClvPct).toBeGreaterThan(0);
    expect(summary.flatBankrollCurve).toHaveLength(17);
    expect(summary.kellyBankrollCurve).toHaveLength(17);
    expect(summary.decileBuckets.length).toBeGreaterThanOrEqual(3);

    const empty = computeCalibrationAudit([], 0.25);
    expect(empty.totalEntries).toBe(0);
    expect(empty.flatBankrollCurve).toEqual([100]);
  });

  it('computes 5x5 Poisson Score Matrix and AH + Score Dutching hedge scenarios', () => {
    const cells = computePoissonScoreMatrix(1.85, 1.05);
    expect(cells).toHaveLength(25);
    expect(cells[0].label).toBe('0-0');
    expect(cells[cells.length - 1].label).toBe('4-4');

    const plan = computeAhDutchingPlan({
      lambdaH: 1.85,
      lambdaA: 1.05,
      totalStake: 100,
      selectedScores: ['1-0', '2-0', '2-1'],
      hedgeType: 'AH_MINUS_025',
      hedgeMarketOdds: 1.88,
      hedgeSharePct: 25,
    });

    expect(plan.scoreLegs).toHaveLength(3);
    expect(plan.hedgeStake).toBe(25);
    expect(plan.scoreBankStake).toBe(75);
    expect(plan.combinedCoverageProbPct).toBeGreaterThan(15);
    const returns = plan.scoreLegs.map((l) => l.grossReturnOnHit);
    expect(Math.max(...returns) - Math.min(...returns)).toBeLessThan(1.5);

    const scenario10 = plan.scenarios.find((s) => s.scoreLabel === '1-0');
    const scenario00 = plan.scenarios.find((s) => s.scoreLabel === '0-0');
    expect(scenario10?.status).toBe('FULL WIN');
    expect(scenario00?.hedgeNet).toBe(-12.5); // -0.25 half-loss on 0-0 draw

    const plan075 = computeAhDutchingPlan({
      lambdaH: 2.1,
      lambdaA: 0.9,
      totalStake: 100,
      selectedScores: ['2-0', '2-1'],
      hedgeType: 'AH_MINUS_075',
      hedgeMarketOdds: 2.0,
      hedgeSharePct: 30,
    });
    expect(plan075.scenarios.find((s) => s.scoreLabel === '2-1')?.hedgeNet).toBe(15); // half-win on +1 margin
    expect(plan075.scenarios.find((s) => s.scoreLabel === '2-0')?.hedgeNet).toBe(30); // full-win on +2 margin

    const planPlus025 = computeAhDutchingPlan({
      lambdaH: 1.4,
      lambdaA: 1.25,
      totalStake: 100,
      selectedScores: ['1-1'],
      hedgeType: 'AH_PLUS_025',
      hedgeMarketOdds: 2.0,
      hedgeSharePct: 20,
    });
    expect(planPlus025.scenarios.find((s) => s.scoreLabel === '1-1')?.hedgeNet).toBe(10); // half-win on draw

    const planOver225 = computeAhDutchingPlan({
      lambdaH: 1.9,
      lambdaA: 1.3,
      totalStake: 100,
      selectedScores: ['2-1', '3-1'],
      hedgeType: 'OVER_225',
      hedgeMarketOdds: 1.85,
      hedgeSharePct: 20,
    });
    expect(planOver225.scenarios.find((s) => s.scoreLabel === '1-1')?.hedgeNet).toBe(-10); // half-loss on 2 goals
  });

  it('computes Lineup Shock xG & quarter-ball AH probability deltas accurately', () => {
    const strikerOut = computeLineupShockDelta({
      baseLambdaH: 1.85,
      baseLambdaA: 1.05,
      absences: [{ team: 'HOME', playerName: 'Starting #9', role: 'STRIKER', status: 'OUT' }],
      formationShift: 'NONE',
    });

    expect(strikerOut.postShock.lambdaH).toBeLessThan(strikerOut.preMatch.lambdaH);
    expect(strikerOut.postShock.ahMinus025HomeProb).toBeLessThan(strikerOut.preMatch.ahMinus025HomeProb);
    expect(strikerOut.deltas.netXgSwing).toBeLessThan(0);

    const lowBlockShift = computeLineupShockDelta({
      baseLambdaH: 1.85,
      baseLambdaA: 1.05,
      absences: [],
      formationShift: 'AWAY_LOW_BLOCK',
    });

    expect(lowBlockShift.postShock.lambdaH + lowBlockShift.postShock.lambdaA).toBeLessThan(
      lowBlockShift.preMatch.lambdaH + lowBlockShift.preMatch.lambdaA
    );
    expect(lowBlockShift.postShock.over25Prob).toBeLessThan(lowBlockShift.preMatch.over25Prob);
  });

  it('handles /api/calibration-critique and /api/lineup-shock validation, missing key (503) & mocked 200 responses', async () => {
    const badCal = await handleCalibrationCritique({ totalEntries: 0 } as any, { apiKey: 'k' });
    expect(badCal.status).toBe(400);

    const missingCal = await handleCalibrationCritique(
      {
        totalEntries: 16,
        overallAccuracyPct: 75,
        modelBrierScore: 0.16,
        baselineImpliedBrier: 0.19,
        brierSkillScorePct: 15.8,
        avgLogLoss: 0.49,
        clvBeatRatePct: 87.5,
        avgClvPct: 4.8,
        flatRoiPct: 18.4,
        kellyRoiPct: 24.2,
        decileSummary: [],
      },
      { apiKey: '' }
    );
    expect(missingCal.status).toBe(503);

    const mockCalGen = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        verdictHeadline: 'Strongly Calibrated Positive CLV Forecasting Edge',
        calibrationDiagnosis: 'Model Brier Score outperforms bookmaker implied baseline across mid-confidence deciles.',
        sharpMarketEdge: 'Positive 87.5% no-vig CLV beat rate confirms persistent closing line capture.',
        stakingRecommendation: 'Maintain 0.25x fractional Kelly sizing to balance compounding vs variance.',
      }),
    });

    const okCal = await handleCalibrationCritique(
      {
        totalEntries: 16,
        overallAccuracyPct: 75,
        modelBrierScore: 0.16,
        baselineImpliedBrier: 0.19,
        brierSkillScorePct: 15.8,
        avgLogLoss: 0.49,
        clvBeatRatePct: 87.5,
        avgClvPct: 4.8,
        flatRoiPct: 18.4,
        kellyRoiPct: 24.2,
        decileSummary: [
          { rangeLabel: '60%–69%', count: 6, avgPredictedPct: 64.2, actualWinPct: 66.7, calibrationGapPct: 2.5 },
        ],
      },
      {
        apiKey: 'test-key',
        createClient: () => ({ models: { generateContent: mockCalGen } }),
        now: () => Date.UTC(2026, 11, 4, 10, 0, 0),
      }
    );
    expect(okCal.status).toBe(200);
    expect(mockCalGen).toHaveBeenCalledWith(expect.objectContaining({ model: 'gemini-4-hydrogen' }));
    if ('verdictHeadline' in okCal.body) {
      expect(okCal.body.verdictHeadline).toContain('Calibrated');
    }

    const badShock = await handleLineupShockAnalysis({ homeTeam: '', awayTeam: '' } as any, { apiKey: 'k' });
    expect(badShock.status).toBe(400);

    const missingShock = await handleLineupShockAnalysis(
      {
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        absences: [],
        preLambdaH: 1.8,
        preLambdaA: 1.1,
        postLambdaH: 1.52,
        postLambdaA: 1.13,
        deltaHomeProb: -8,
        deltaAhMinus025Prob: -7,
        deltaOver25Prob: -5,
        netXgSwing: -0.31,
      },
      { apiKey: '' }
    );
    expect(missingShock.status).toBe(503);

    const mockShockGen = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        headline: 'Primary Striker Absence Compressed Home Box Threat',
        tacticalBreakdown: 'Missing the focal #9 drops central penalty-area shots and compresses total xG.',
        vulnerableZones: 'Transition recovery slows along the inside-right corridor.',
        repricedMarketAngles: 'Shift away from AH -0.75 toward conservative Under 2.5 or Away +0.25.',
      }),
    });

    const okShock = await handleLineupShockAnalysis(
      {
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        formationShift: 'NONE',
        absences: [{ team: 'HOME', playerName: 'Starting #9', role: 'STRIKER', status: 'OUT' }],
        preLambdaH: 1.8,
        preLambdaA: 1.1,
        postLambdaH: 1.52,
        postLambdaA: 1.13,
        deltaHomeProb: -8,
        deltaAhMinus025Prob: -7,
        deltaOver25Prob: -5,
        netXgSwing: -0.31,
      },
      {
        apiKey: 'test-key',
        createClient: () => ({ models: { generateContent: mockShockGen } }),
      }
    );
    expect(okShock.status).toBe(200);
    expect(mockShockGen).toHaveBeenCalledWith(expect.objectContaining({ model: 'gemini-4-hydrogen' }));
    if ('headline' in okShock.body) {
      expect(okShock.body.headline).toContain('Striker Absence');
    }
  });

  it('scales canonical Players (152), Clubs (300) & Guides (51) with zero duplicate slugs', () => {
    expect(ELITE_PLAYER_DATABASE.length).toBeGreaterThanOrEqual(150);
    expect(ELITE_PLAYER_DATABASE.length).toBe(152);
    const playerSlugs = ELITE_PLAYER_DATABASE.map((p) => formatPlayerProfileSlug(p.name));
    expect(new Set(playerSlugs).size).toBe(ELITE_PLAYER_DATABASE.length);

    expect(CLUB_ANALYTICS_HUBS.length).toBe(300);
    expect(new Set(CLUB_ANALYTICS_HUBS.map((c) => c.slug)).size).toBe(300);

    expect(FEATURED_CLUB_PROFILES.length).toBe(300);
    expect(new Set(FEATURED_CLUB_PROFILES.map((c) => c.slug)).size).toBe(300);

    expect(STRATEGY_POSTS.length).toBe(50);
    expect(new Set(STRATEGY_POSTS.map((p) => p.slug)).size).toBe(50);

    expect(BLOG_POSTS_METADATA.length).toBe(58);
    expect(new Set(BLOG_POSTS_METADATA.map((p) => p.slug)).size).toBe(58);
  });

  it('validates SEO compliance, sitemap presence, and zero _redirects collisions across all 24 Phase 6 routes', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');

    const phase6Routes = [
      // 10 League Hubs
      '/copa-do-brasil-predictions',
      '/knvb-beker-predictions',
      '/taca-de-portugal-predictions',
      '/copa-argentina-predictions',
      '/caf-confederation-cup-predictions',
      '/liga-portugal-2-predictions',
      '/belgian-challenger-pro-league-predictions',
      '/japanese-j2-league-predictions',
      '/scottish-league-cup-predictions',
      '/paraguayan-primera-division-predictions',
      // 6 Market Hubs
      '/asian-handicap-minus-0-25-predictions',
      '/asian-handicap-minus-0-75-predictions',
      '/asian-handicap-plus-0-25-predictions',
      '/home-over-2-5-goals-predictions',
      '/winning-margin-1-goal-predictions',
      '/away-under-0-5-goals-predictions',
      // 3 Simulators
      '/clv-calibration-auditor',
      '/ah-dutching-lab',
      '/lineup-shock-analyzer',
      // 5 Strategy Guides
      '/blog/quarter-ball-asian-handicap-minus-025-075-math',
      '/blog/brier-score-and-clv-calibration-auditing-guide',
      '/blog/correct-score-dutching-with-asian-handicap-hedge',
      '/blog/starting-xi-lineup-shock-and-ppda-tactical-deltas',
      '/blog/global-cup-knockouts-and-emerging-tier2-xg-guide',
    ];

    const sitemapPaths = new Set(getAllSitemapEntries('https://www.predictpro.guru').map((e) => e.path));
    const redirectsRaw = fs.readFileSync(path.resolve(process.cwd(), 'public/_redirects'), 'utf-8');
    const redirectSources = new Set(
      redirectsRaw
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => line.split(/\s+/)[0])
    );

    for (const route of phase6Routes) {
      expect(sitemapPaths.has(route)).toBe(true);
      expect(redirectSources.has(route)).toBe(false);

      const payload = await resolveRouteSeoPayload(route, 'https://www.predictpro.guru');
      expect(payload.title.length).toBeGreaterThanOrEqual(20);
      expect(payload.title.length).toBeLessThanOrEqual(70);
      expect(payload.description.length).toBeGreaterThanOrEqual(90);
      expect(payload.description.length).toBeLessThanOrEqual(155);
      expect(payload.canonicalUrl).toBe(`https://www.predictpro.guru${route}`);
      expect(payload.jsonLdSchemas.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('renders Phase 6 simulator pages and executes interactive state & AI handlers cleanly', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/calibration-critique')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            verdictHeadline: 'Validated Positive CLV & Brier Edge',
            calibrationDiagnosis: 'Reliability deciles track within +/-3% across sample.',
            sharpMarketEdge: 'Strong closing price capture on quarter-ball Asian Handicaps.',
            stakingRecommendation: 'Quarter-Kelly compounding outperforms flat staking.',
            model: 'gemini-4-hydrogen',
            generatedAt: '2026-12-04T12:00:00Z',
          }),
        } as any;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          headline: 'Striker Absence Tightens Home AH Edge',
          tacticalBreakdown: 'Lower central box conversion shifts fair odds toward Draw.',
          vulnerableZones: 'Half-space progression relies heavily on inverted full-backs.',
          repricedMarketAngles: 'Favor Away +0.25 or Under 2.5 Goals.',
          model: 'gemini-4-hydrogen',
          generatedAt: '2026-12-04T12:00:00Z',
        }),
      } as any;
    });

    // 1. ClvCalibrationAuditorPage
    const { unmount: unmountClv } = render(
      <TestWrapper initialPath="/clv-calibration-auditor">
        <ClvCalibrationAuditorPage />
      </TestWrapper>
    );
    expect(
      screen.getByRole('heading', { name: /Historical CLV & Brier Score Calibration Auditor/i })
    ).toBeTruthy();
    fireEvent.click(screen.getByTestId('tier-filter-Top 5'));
    fireEvent.click(screen.getByTestId('fetch-calibration-critique-btn'));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/calibration-critique', expect.any(Object));
      expect(screen.getByText(/Validated Positive CLV & Brier Edge/i)).toBeTruthy();
    });
    unmountClv();

    // 2. AhDutchingLabPage
    const { unmount: unmountDutch } = render(
      <TestWrapper initialPath="/ah-dutching-lab">
        <AhDutchingLabPage />
      </TestWrapper>
    );
    expect(
      screen.getByRole('heading', { name: /Interactive Asian Handicap & Score Dutching Lab/i })
    ).toBeTruthy();
    fireEvent.click(screen.getByTestId('dutch-export-slip-btn'));
    unmountDutch();

    // 3. LineupShockAnalyzerPage
    render(
      <TestWrapper initialPath="/lineup-shock-analyzer">
        <LineupShockAnalyzerPage />
      </TestWrapper>
    );
    expect(
      screen.getByRole('heading', { name: /AI Lineup Shock & Tactical Delta Analyzer/i })
    ).toBeTruthy();
    fireEvent.click(screen.getByTestId('fetch-lineup-briefing-btn'));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/lineup-shock', expect.any(Object));
      expect(screen.getByText(/Striker Absence Tightens Home AH Edge/i)).toBeTruthy();
    });
  });
});
