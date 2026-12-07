import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CanonicalCompetition, CanonicalMatch, FootballEngineResponse } from '@/lib/footballEngineTypes';

// Mock heavy UI shells
vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar">Navbar</nav>,
}));
vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));
vi.mock('@/components/Breadcrumbs', () => ({
  Breadcrumbs: ({ currentTitle }: { currentTitle?: string }) => <div>{currentTitle || 'Breadcrumbs'}</div>,
}));

const mockUseEngineCompetitions = vi.fn();
const mockUseEngineFixtures = vi.fn();

vi.mock('@/hooks/useFootballEngine', () => ({
  useEngineCompetitions: (...args: unknown[]) => mockUseEngineCompetitions(...args),
  useEngineFixtures: (...args: unknown[]) => mockUseEngineFixtures(...args),
}));

// Mock server-side data dependencies used by geminiHandler.ts
const mockGetCompetitions = vi.fn();
const mockGetFixtures = vi.fn();
const mockGetStandings = vi.fn();
const mockGetTeamProfile = vi.fn();
const mockGetPlayers = vi.fn();

vi.mock('@/server/footballDataEngine.ts', () => ({
  getCompetitions: (...args: unknown[]) => mockGetCompetitions(...args),
  getFixtures: (...args: unknown[]) => mockGetFixtures(...args),
  getStandings: (...args: unknown[]) => mockGetStandings(...args),
  getTeamProfile: (...args: unknown[]) => mockGetTeamProfile(...args),
  getPlayers: (...args: unknown[]) => mockGetPlayers(...args),
}));

vi.mock('@/server/braveSearchHandler.ts', () => ({
  handleBraveSearchRequest: vi.fn().mockResolvedValue(null),
  fetchBraveMatchGrounding: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/server/footballHandler.ts', () => ({
  getCachedUpcomingFixturesSync: vi.fn().mockReturnValue([]),
  fetchServerUpcomingFixtures: vi.fn().mockResolvedValue([]),
}));

import { resolveFootballResearchContext, handleGeminiTask } from '@/server/geminiHandler';
import FootballAssistant from '@/pages/FootballAssistant';

function wrapResp<T>(data: T): FootballEngineResponse<T> {
  return {
    success: true,
    data,
    source: 'central-engine-test',
    cached: false,
    lastUpdated: new Date().toISOString(),
  };
}

const sampleCompetitions: CanonicalCompetition[] = [
  {
    id: 'ken.1',
    espnCode: 'ken.1',
    apiFootballId: 276,
    name: 'Kenyan Premier League',
    country: 'Kenya',
    region: 'Kenya',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: null,
    flag: '🇰🇪',
    isKenyanCompetition: true,
  },
];

const sampleFixtures: CanonicalMatch[] = [
  {
    id: 'ken-1',
    externalId: 'ken-1',
    competitionId: 'ken.1',
    league: 'Kenyan Premier League',
    country: 'Kenya',
    kickoffAt: '2026-12-08T15:00:00Z',
    status: 'upcoming',
    minute: null,
    homeTeamId: 'gor-mahia',
    awayTeamId: 'tusker',
    homeTeam: 'Gor Mahia',
    awayTeam: 'Tusker',
    homeLogo: null,
    awayLogo: null,
    homeScore: null,
    awayScore: null,
    venue: 'Nyayo Stadium',
    referee: null,
    events: [],
    stats: null,
    probabilities: {
      modelVersion: 'poisson-baseline-v1',
      homeWinPct: 54,
      drawPct: 26,
      awayWinPct: 20,
      projectedOutcome: 'Home Win',
      expectedHomeGoals: 1.65,
      expectedAwayGoals: 0.88,
      over25GoalsPct: 48,
      bttsPct: 44,
      uncertaintyNote: 'Derived from league table attack/defense goal rates.',
      inputsUsed: ['Verified league standings attack/defense goal rates'],
    },
    dataQuality: 'verified_schedule',
    providerSource: 'espn',
    lastSyncedAt: new Date().toISOString(),
  },
];

describe('Phase F: AI Football Research Assistant & Server Entity Retrieval', () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseEngineCompetitions.mockReturnValue({
      data: wrapResp(sampleCompetitions),
      isLoading: false,
    });
    mockUseEngineFixtures.mockReturnValue({
      data: wrapResp(sampleFixtures),
      isLoading: false,
    });

    mockGetCompetitions.mockResolvedValue(wrapResp(sampleCompetitions));
    mockGetFixtures.mockResolvedValue(wrapResp(sampleFixtures));
    mockGetStandings.mockResolvedValue(
      wrapResp({
        competition: sampleCompetitions[0],
        season: '2026/2027',
        rows: [
          {
            position: 1,
            teamId: 'gor-mahia',
            team: 'Gor Mahia',
            logo: null,
            played: 24,
            won: 16,
            drawn: 5,
            lost: 3,
            gf: 39,
            ga: 14,
            gd: 25,
            points: 53,
            pointsPerGame: 2.21,
            goalsPerGame: 1.63,
            concededPerGame: 0.58,
            form: 'WWDWW',
          },
        ],
        teamCount: 1,
        totalMatchesPlayed: 24,
        totalGoalsScored: 53,
        avgGoalsPerMatch: 2.21,
        source: 'live_espn',
        lastSyncedAt: new Date().toISOString(),
      })
    );
    mockGetTeamProfile.mockResolvedValue(
      wrapResp({
        id: 'gor-mahia',
        slug: 'gor-mahia',
        name: 'Gor Mahia',
        competitionId: 'ken.1',
        league: 'Kenyan Premier League',
        country: 'Kenya',
        logoUrl: null,
        venue: 'Nyayo Stadium',
        standing: {
          position: 1,
          teamId: 'gor-mahia',
          team: 'Gor Mahia',
          logo: null,
          played: 24,
          won: 16,
          drawn: 5,
          lost: 3,
          gf: 39,
          ga: 14,
          gd: 25,
          points: 53,
          pointsPerGame: 2.21,
          goalsPerGame: 1.63,
          concededPerGame: 0.58,
          form: 'WWDWW',
        },
        recentMatches: [],
        upcomingMatches: sampleFixtures,
        liveMatches: [],
        derivedMetrics: {
          pointsPerGame: 2.21,
          goalsScoredPerMatch: 1.63,
          goalsConcededPerMatch: 0.58,
          cleanSheetsObserved: 2,
          winRatePct: 66.7,
          goalDifference: 25,
          recentForm: 'WWDWW',
        },
        dataSource: 'live_engine',
        limitations: ['Season-wide club xG unavailable in feed.'],
      })
    );
    mockGetPlayers.mockResolvedValue(
      wrapResp([
        {
          id: 'benson-omala',
          slug: 'benson-omala',
          name: 'Benson Omala',
          team: 'Gor Mahia',
          league: 'Kenyan Premier League',
          nationality: 'Kenya',
          position: 'Forward',
          age: 23,
          jerseyNumber: 9,
          photoUrl: null,
          stats: {
            appearances: 20,
            minutes: 1680,
            goals: 14,
            assists: 3,
            yellowCards: 2,
            redCards: 0,
            shotsOnTarget: 26,
            rating: 7.4,
          },
          recentMatchEvents: [],
          source: 'api_football',
          isLiveStatsVerified: true,
          limitations: [],
        },
      ])
    );
  });

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalGeminiKey;
    globalThis.fetch = originalFetch;
  });

  it('resolveFootballResearchContext retrieves entities, supportingMetrics, and limitations without fabricating missing data', async () => {
    const bundle = await resolveFootballResearchContext(
      'Compare Gor Mahia in Kenyan Premier League and Benson Omala scoring stats'
    );

    expect(bundle.retrievedEntities.competitions).toContain('Kenyan Premier League');
    expect(bundle.retrievedEntities.teams).toContain('Gor Mahia');
    expect(bundle.retrievedEntities.players).toContain('Benson Omala');
    expect(bundle.retrievedEntities.matches).toContain('Gor Mahia vs Tusker');
    expect(bundle.supportingMetrics.length).toBeGreaterThanOrEqual(3);
    expect(bundle.unavailableNotes.some((n) => n.includes('Gor Mahia'))).toBe(true);
  });

  it('handleGeminiTask returns honest unavailable narrative while retaining verified engine metrics when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;

    const response = await handleGeminiTask('ai_chat', {
      message: 'Compare Gor Mahia and Benson Omala in Kenyan Premier League',
    });

    expect(response.success).toBe(false);
    expect(response.unavailable).toBe(true);
    expect(response.result.reply).toMatch(/unavailable/i);
    expect(response.result.supportingMetrics.length).toBeGreaterThan(0);
    expect(response.result.retrievedEntities.teams).toContain('Gor Mahia');
  });

  it('FootballAssistant UI renders AI interpretation, verified supportingMetrics, Model Estimate badges, and unavailability disclosures', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      json: async () => ({
        success: true,
        result: {
          reply:
            'Gor Mahia have scored 39 goals across 24 matches in the 2026/2027 Kenyan Premier League season (1.63 GF/gm), while the Poisson baseline estimates 1.65 expected goals against Tusker with moderate finishing uncertainty.',
          interpretationLabel: 'AI Statistical Interpretation (PredictPro Research Assistant)',
          modelVersion: 'gemini-4-hydrogen',
          dataTimestamp: '2026-12-06T19:40:00.000Z',
          supportingMetrics: [
            {
              category: 'Team',
              title: 'Gor Mahia',
              subtitle: 'Kenyan Premier League · Kenya',
              season: '2026/2027',
              sampleSize: '24 matches',
              lastSyncedAt: '2026-12-06T19:40:00.000Z',
              source: 'Central Engine (Live)',
              metrics: [
                { label: 'League Position & Points', value: '#1 · 53 pts (24 MP)' },
                { label: 'Poisson Expected Goals', value: '1.65', isModelEstimate: true },
              ],
            },
          ],
          unavailableNotes: [
            'Gor Mahia vs Tusker: Live boxscore shots/possession telemetry is unavailable until match boxscore publishes.',
          ],
        },
        groundingMetadata: {
          sources: [{ title: 'PredictPro KPL Dossier', uri: 'https://www.predictpro.guru/kpl-predictions' }],
        },
      }),
    }) as any;

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter>
            <FootballAssistant />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    const input = screen.getByLabelText('Ask a football research question');
    fireEvent.change(input, { target: { value: 'Explain Gor Mahia statistical profile' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByTestId('assistant-supporting-metrics')).toBeInTheDocument();
    });

    expect(
      screen.getByText(/AI Statistical Interpretation \(PredictPro Research Assistant\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Model Estimate')).toBeInTheDocument();
    expect(screen.getByText('#1 · 53 pts (24 MP)')).toBeInTheDocument();
    expect(screen.getByText(/Live boxscore shots\/possession telemetry is unavailable/i)).toBeInTheDocument();
    expect(screen.getByText('PredictPro KPL Dossier')).toBeInTheDocument();
  });
});
