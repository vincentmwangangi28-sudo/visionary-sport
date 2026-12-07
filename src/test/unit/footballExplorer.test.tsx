import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type {
  CanonicalCompetition,
  CanonicalMatch,
  CanonicalStandingsSummary,
  FootballEngineResponse,
} from '@/lib/footballEngineTypes';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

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
  BarChart: ({ children }: { children: React.ReactNode }) => <div data-testid="mock-barchart">{children}</div>,
  Bar: () => <div />,
  CartesianGrid: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
}));

const mockUseEngineCompetitions = vi.fn();
const mockUseEngineStandings = vi.fn();
const mockUseEngineFixtures = vi.fn();

vi.mock('@/hooks/useFootballEngine', () => ({
  useEngineCompetitions: (...args: unknown[]) => mockUseEngineCompetitions(...args),
  useEngineStandings: (...args: unknown[]) => mockUseEngineStandings(...args),
  useEngineFixtures: (...args: unknown[]) => mockUseEngineFixtures(...args),
}));

import FootballExplorer from '@/pages/FootballExplorer';
import KPLPredictions from '@/pages/KPLPredictions';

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
  {
    id: 'eng.fa',
    espnCode: 'eng.fa',
    apiFootballId: 45,
    name: 'FA Cup',
    country: 'England Cups',
    region: 'Europe',
    tier: 'Domestic Cup',
    season: '2026/2027',
    logoUrl: null,
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  },
];

const kplStandings: CanonicalStandingsSummary = {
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
    {
      position: 2,
      teamId: 'tusker',
      team: 'Tusker',
      logo: null,
      played: 24,
      won: 14,
      drawn: 6,
      lost: 4,
      gf: 31,
      ga: 17,
      gd: 14,
      points: 48,
      pointsPerGame: 2.0,
      goalsPerGame: 1.29,
      concededPerGame: 0.71,
      form: 'WDWWL',
    },
  ],
  teamCount: 2,
  totalMatchesPlayed: 24,
  totalGoalsScored: 70,
  avgGoalsPerMatch: 2.92,
  source: 'live_espn',
  lastSyncedAt: new Date().toISOString(),
};

const engStandings: CanonicalStandingsSummary = {
  competition: sampleCompetitions[1],
  season: '2026/2027',
  rows: [
    {
      position: 1,
      teamId: 'arsenal',
      team: 'Arsenal',
      logo: null,
      played: 28,
      won: 20,
      drawn: 5,
      lost: 3,
      gf: 62,
      ga: 21,
      gd: 41,
      points: 65,
      pointsPerGame: 2.32,
      goalsPerGame: 2.21,
      concededPerGame: 0.75,
      form: 'WWWDW',
    },
  ],
  teamCount: 1,
  totalMatchesPlayed: 14,
  totalGoalsScored: 40,
  avgGoalsPerMatch: 2.86,
  source: 'live_espn',
  lastSyncedAt: new Date().toISOString(),
};

const sampleKplFixtures: CanonicalMatch[] = [
  {
    id: 'ken-match-1',
    externalId: 'ken-match-1',
    competitionId: 'ken.1',
    league: 'Kenyan Premier League',
    country: 'Kenya',
    kickoffAt: new Date().toISOString(),
    status: 'live',
    minute: 64,
    homeTeamId: 'gor-mahia',
    awayTeamId: 'afc-leopards',
    homeTeam: 'Gor Mahia',
    awayTeam: 'AFC Leopards',
    homeLogo: null,
    awayLogo: null,
    homeScore: 2,
    awayScore: 1,
    venue: 'Nyayo National Stadium',
    referee: null,
    events: [],
    stats: null,
    probabilities: {
      modelVersion: 'poisson-baseline-v1',
      homeWinPct: 58,
      drawPct: 24,
      awayWinPct: 18,
      projectedOutcome: 'Home Win',
      expectedHomeGoals: 1.78,
      expectedAwayGoals: 0.85,
      over25GoalsPct: 51,
      bttsPct: 46,
      uncertaintyNote: 'Derived from league table goal rates.',
      inputsUsed: ['Verified league standings attack/defense goal rates'],
    },
    dataQuality: 'verified_live',
    providerSource: 'espn',
    lastSyncedAt: new Date().toISOString(),
  },
];

function renderWithProviders(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/football-explorer" element={<FootballExplorer />} />
            <Route path="/kpl-predictions" element={<KPLPredictions />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Phase E: Football Explorer & Kenyan Premier League Hub', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseEngineCompetitions.mockReturnValue({
      data: wrapResp(sampleCompetitions),
      isLoading: false,
    });
    mockUseEngineStandings.mockImplementation((league?: string) => {
      if (league === 'ken.1') {
        return { data: wrapResp(kplStandings), isLoading: false };
      }
      if (league === 'eng.fa') {
        return {
          data: wrapResp({
            competition: sampleCompetitions[2],
            season: '2026/2027',
            rows: [],
            teamCount: 0,
            totalMatchesPlayed: 0,
            totalGoalsScored: 0,
            avgGoalsPerMatch: null,
            source: 'unavailable',
            lastSyncedAt: new Date().toISOString(),
          }),
          isLoading: false,
        };
      }
      return { data: wrapResp(engStandings), isLoading: false };
    });
    mockUseEngineFixtures.mockImplementation((opts?: { league?: string }) => {
      if (opts?.league === 'ken.1') {
        return { data: wrapResp(sampleKplFixtures), isLoading: false };
      }
      return { data: wrapResp([]), isLoading: false };
    });
  });

  it('renders dedicated Kenyan Premier League analytics spotlight and full KPL standings when ?league=ken.1', () => {
    renderWithProviders('/football-explorer?league=ken.1');

    expect(screen.getByTestId('kenyan-premier-league-section')).toBeInTheDocument();
    expect(screen.getAllByText('Kenyan Premier League').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Gor Mahia').length).toBeGreaterThan(0);
    expect(screen.getAllByText('AFC Leopards').length).toBeGreaterThan(0);
    expect(screen.getByText(/Live Engine \(ESPN\)/i)).toBeInTheDocument();
    expect(screen.getByTestId('mock-barchart')).toBeInTheDocument();
  });

  it('filters competitions by country, filters clubs by team search, and discloses missing cup standings', () => {
    renderWithProviders('/football-explorer');

    expect(screen.getByText('Arsenal')).toBeInTheDocument();

    const teamSearch = screen.getByLabelText('Team Search');
    fireEvent.change(teamSearch, { target: { value: 'nonexistentclub' } });
    expect(screen.getByText(/Standings rows are unavailable for Premier League/i)).toBeInTheDocument();

    fireEvent.change(teamSearch, { target: { value: '' } });

    const countrySelect = screen.getByLabelText('Country / Region');
    fireEvent.change(countrySelect, { target: { value: 'England Cups' } });

    expect(
      screen.getByText(/Standings rows are unavailable for FA Cup/i)
    ).toBeInTheDocument();
  });

  it('renders /kpl-predictions as a non-gambling Kenyan Premier League Analytics Hub', () => {
    renderWithProviders('/kpl-predictions');

    expect(screen.getByText(/Kenyan Premier League \(FKF Premier League\) Analytics Hub/i)).toBeInTheDocument();
    expect(screen.getAllByText('Gor Mahia').length).toBeGreaterThan(0);
    expect(screen.getAllByText('AFC Leopards').length).toBeGreaterThan(0);
    expect(screen.queryByText(/jackpot/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sportpesa/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/banker tips/i)).not.toBeInTheDocument();
  });
});
