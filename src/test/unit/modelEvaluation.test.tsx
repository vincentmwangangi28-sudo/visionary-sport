import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  computeMulticlassEvaluationSummary,
  evaluateSingleMatchProbabilities,
  type CanonicalCompetition,
  type CanonicalModelEvaluationReport,
  type FootballEngineResponse,
  type ModelEvaluationRecord,
} from '@/lib/footballEngineTypes';

vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar">Navbar</nav>,
}));
vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));
vi.mock('@/components/Breadcrumbs', () => ({
  Breadcrumbs: ({ currentTitle }: { currentTitle?: string }) => <div>{currentTitle || 'Breadcrumbs'}</div>,
}));
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  LineChart: ({ children }: { children: React.ReactNode }) => <div data-testid="mock-linechart">{children}</div>,
  Line: () => <div />,
  CartesianGrid: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
  ReferenceLine: () => <div />,
}));

const mockSelect = vi.fn();
const mockSupabaseFrom = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => mockSupabaseFrom(table),
  },
}));

const mockUseEngineCompetitions = vi.fn();
const mockUseEngineModelEvaluation = vi.fn();

vi.mock('@/hooks/useFootballEngine', () => ({
  useEngineCompetitions: (...args: unknown[]) => mockUseEngineCompetitions(...args),
  useEngineModelEvaluation: (...args: unknown[]) => mockUseEngineModelEvaluation(...args),
}));

import ModelTransparency from '@/pages/ModelTransparency';

function wrapResp<T>(data: T): FootballEngineResponse<T> {
  return {
    success: true,
    data,
    source: 'hybrid',
    cached: false,
    lastUpdated: new Date().toISOString(),
  };
}

const sampleCompetitions: CanonicalCompetition[] = [
  {
    id: 'eng.1',
    espnCode: 'eng.1',
    apiFootballId: 39,
    name: 'Premier League',
    country: 'England',
    region: 'Europe',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  },
];

describe('Phase G: Reproducible Model Evaluation & ModelTransparency', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockSelect.mockImplementation((cols: string) => {
      expect(cols).not.toContain('home_score');
      expect(cols).not.toContain('away_score');
      expect(cols).not.toContain('status');
      return {
        not: () => ({
          not: () => ({
            limit: async () => ({
              data: [
                {
                  id: 'pred-1',
                  league: 'Premier League',
                  confidence: 70,
                  prediction: 'Home Win',
                  result: 'won',
                  ai_model: 'poisson-baseline-v1',
                },
              ],
              error: null,
            }),
          }),
        }),
      };
    });

    mockSupabaseFrom.mockImplementation(() => ({
      select: mockSelect,
    }));

    mockUseEngineCompetitions.mockReturnValue({
      data: wrapResp(sampleCompetitions),
      isLoading: false,
    });
  });

  it('computes reproducible 3-way Brier Score, Log Loss, Coverage, and Calibration Bins', () => {
    const r1 = evaluateSingleMatchProbabilities({
      probHome: 0.7,
      probDraw: 0.2,
      probAway: 0.1,
      projectedOutcome: 'Home Win',
      actualHomeScore: 2,
      actualAwayScore: 0,
    });

    expect(r1.actualOutcome).toBe('Home Win');
    expect(r1.isCorrect).toBe(true);
    // (0.7-1)^2 + (0.2-0)^2 + (0.1-0)^2 = 0.09 + 0.04 + 0.01 = 0.14
    expect(r1.brierScore).toBeCloseTo(0.14, 3);
    expect(r1.logLoss).toBeCloseTo(-Math.log(0.7), 3);

    const records: ModelEvaluationRecord[] = Array.from({ length: 6 }, (_, idx) => ({
      id: `eval-${idx}`,
      fixtureExternalId: `fix-${idx}`,
      modelVersion: idx % 2 === 0 ? 'poisson-baseline-v1' : 'poisson-dixon-coles-v2',
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      league: 'Premier League',
      kickoffAt: `2026-11-0${idx + 1}T15:00:00Z`,
      probHome: idx < 3 ? 0.6 : 0.7,
      probDraw: 0.2,
      probAway: idx < 3 ? 0.2 : 0.1,
      projectedOutcome: 'Home Win',
      actualOutcome: idx < 5 ? 'Home Win' : 'Draw',
      actualHomeScore: idx < 5 ? 2 : 1,
      actualAwayScore: 1,
      brierScore: idx < 5 ? 0.14 : 0.86,
      logLoss: idx < 5 ? 0.3567 : 1.6094,
      isCorrect: idx < 5,
      evaluatedAt: '2026-12-06T12:00:00Z',
      source: 'model_evaluations_db',
    }));

    const summary = computeMulticlassEvaluationSummary(records, 8);
    expect(summary.sampleSize).toBe(6);
    expect(summary.predictionCoveragePct).toBe(75);
    expect(summary.dateRange.from).toBe('2026-11-01');
    expect(summary.dateRange.to).toBe('2026-11-06');
    expect(summary.calibrationBins.length).toBeGreaterThanOrEqual(2);
    expect(summary.leagueBreakdown[0].league).toBe('Premier League');
  });

  it('renders ModelTransparency with engine Brier/LogLoss/Coverage, immutable model versions, and valid predictions query', async () => {
    const mockReport: CanonicalModelEvaluationReport = {
      modelVersion: 'all',
      availableModelVersions: ['poisson-baseline-v1', 'poisson-dixon-coles-v2'],
      evaluationSource: 'hybrid',
      sampleSize: 10,
      totalCompletedObserved: 12,
      predictionCoveragePct: 83.3,
      dateRange: { from: '2026-11-01', to: '2026-12-05' },
      metrics: {
        brierScore3Way: 0.4125,
        logLoss: 0.7842,
        topPickAccuracyPct: 60.0,
        meanProjectedProbPct: 58.0,
        observedProjectedHitPct: 60.0,
      },
      calibrationBins: [
        { binLabel: '45–55%', expectedPct: 51, observedPct: 50, count: 5 },
        { binLabel: '65–75%', expectedPct: 69, observedPct: 70, count: 5 },
      ],
      leagueBreakdown: [
        {
          league: 'Premier League',
          sampleSize: 10,
          brierScore3Way: 0.4125,
          logLoss: 0.7842,
          accuracyPct: 60.0,
        },
      ],
      records: [
        {
          id: 'eval-1',
          fixtureExternalId: 'fx-1',
          modelVersion: 'poisson-baseline-v1',
          homeTeam: 'Arsenal',
          awayTeam: 'Chelsea',
          league: 'Premier League',
          kickoffAt: '2026-12-01T15:00:00Z',
          probHome: 0.62,
          probDraw: 0.22,
          probAway: 0.16,
          projectedOutcome: 'Home Win',
          actualOutcome: 'Home Win',
          actualHomeScore: 2,
          actualAwayScore: 0,
          brierScore: 0.2184,
          logLoss: 0.478,
          isCorrect: true,
          evaluatedAt: '2026-12-01T17:00:00Z',
          source: 'model_evaluations_db',
        },
        {
          id: 'eval-2',
          fixtureExternalId: 'fx-2',
          modelVersion: 'poisson-dixon-coles-v2',
          homeTeam: 'Gor Mahia',
          awayTeam: 'Tusker',
          league: 'Kenyan Premier League',
          kickoffAt: '2026-12-02T13:00:00Z',
          probHome: 0.55,
          probDraw: 0.27,
          probAway: 0.18,
          projectedOutcome: 'Home Win',
          actualOutcome: 'Draw',
          actualHomeScore: 1,
          actualAwayScore: 1,
          brierScore: 0.8678,
          logLoss: 1.3093,
          isCorrect: false,
          evaluatedAt: '2026-12-02T15:00:00Z',
          source: 'engine_backtest',
        },
      ],
      limitations: ['Single-match outcomes carry irreducible variance.'],
      evaluatedAt: '2026-12-06T19:44:00Z',
    };

    mockUseEngineModelEvaluation.mockReturnValue({
      data: wrapResp(mockReport),
      isLoading: false,
      isError: false,
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter>
            <ModelTransparency />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(screen.getByText('0.4125')).toBeInTheDocument();
    expect(screen.getByText('0.7842')).toBeInTheDocument();
    expect(screen.getByText('83.3%')).toBeInTheDocument();
    expect(screen.getByText(/2026-11-01 → 2026-12-05/i)).toBeInTheDocument();
    expect(screen.getByTestId('mock-linechart')).toBeInTheDocument();
    expect(screen.getByText('Arsenal vs Chelsea')).toBeInTheDocument();
    expect(screen.getByText('Gor Mahia vs Tusker')).toBeInTheDocument();
    expect(screen.getAllByText('poisson-dixon-coles-v2').length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(mockSupabaseFrom).toHaveBeenCalledWith('predictions');
      expect(mockSelect).toHaveBeenCalled();
    });
  });
});
