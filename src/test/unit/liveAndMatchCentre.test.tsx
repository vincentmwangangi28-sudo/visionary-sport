import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type {
  CanonicalCompetition,
  CanonicalMatch,
  CanonicalMatchCentrePayload,
  FootballEngineResponse,
} from '@/lib/footballEngineTypes';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Mock layout & infra wrappers so tests isolate LiveScores & MatchCentre intelligence logic
vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar">Navbar</nav>,
}));
vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));
vi.mock('@/components/Breadcrumbs', () => ({
  Breadcrumbs: ({ currentTitle }: { currentTitle: string }) => <div>{currentTitle}</div>,
}));
vi.mock('@/hooks/useGeoRegion', () => ({
  useGeoRegion: () => ({
    regionId: 'east_africa',
    prioritizedLeagues: [
      { id: 'ken.1', name: 'Kenyan Premier League' },
      { id: 'eng.1', name: 'Premier League' },
    ],
    sortLiveFixtures: <T,>(arr: T[]) => arr,
    getLeagueBadge: () => ({ badgeLabel: 'Featured' }),
  }),
}));
vi.mock('@/hooks/useUserPreferences', () => ({
  useUserPreferences: () => ({
    formatKickoff: (d: Date | string) => {
      const dt = typeof d === 'string' ? new Date(d) : d;
      return isNaN(dt.getTime()) ? '15:00' : '15:00';
    },
  }),
}));
vi.mock('@/hooks/useTelegramAlerts', () => ({
  useTelegramAlerts: () => ({
    autoAlertsEnabled: false,
    setAutoAlertsEnabled: vi.fn(),
    isSending: false,
    sendLiveScoreAlert: vi.fn(),
    autoDispatchLiveScoreChanges: vi.fn(),
    chatId: 'test-chat',
  }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: () => ({
      on: function () {
        return this;
      },
      subscribe: () => ({}),
    }),
    removeChannel: vi.fn(),
  },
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
const mockUseEngineFixtures = vi.fn();
const mockUseEngineLiveMatches = vi.fn();
const mockUseEngineMatchCentre = vi.fn();

vi.mock('@/hooks/useFootballEngine', () => ({
  useEngineCompetitions: (...args: unknown[]) => mockUseEngineCompetitions(...args),
  useEngineFixtures: (...args: unknown[]) => mockUseEngineFixtures(...args),
  useEngineLiveMatches: (...args: unknown[]) => mockUseEngineLiveMatches(...args),
  useEngineMatchCentre: (...args: unknown[]) => mockUseEngineMatchCentre(...args),
}));

import LiveScores from '@/pages/LiveScores';
import MatchCentre from '@/pages/MatchCentre';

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
];

const kplLiveMatch: CanonicalMatch = {
  id: 'ken-777',
  externalId: 'ken-777',
  competitionId: 'ken.1',
  league: 'Kenyan Premier League',
  country: 'Kenya',
  kickoffAt: new Date().toISOString(),
  status: 'live',
  minute: 64,
  homeTeamId: 'gor',
  awayTeamId: 'afc',
  homeTeam: 'Gor Mahia',
  awayTeam: 'AFC Leopards',
  homeLogo: null,
  awayLogo: null,
  homeScore: 2,
  awayScore: 1,
  venue: 'Nyayo National Stadium',
  events: [
    {
      minute: "31'",
      type: 'goal',
      team: 'home',
      teamName: 'Gor Mahia',
      player: 'Benson Omala',
      detailText: 'Goal by Benson Omala',
    },
  ],
  stats: null, // Explicitly unavailable from provider — must NOT be fabricated
  probabilities: {
    modelVersion: 'poisson-bivariate-v2',
    homeWinPct: 58,
    drawPct: 24,
    awayWinPct: 18,
    projectedOutcome: 'Home Win',
    expectedHomeGoals: 1.85,
    expectedAwayGoals: 0.92,
    over25GoalsPct: 56,
    bttsPct: 49,
    uncertaintyNote: 'Standings-calibrated Poisson estimate.',
    inputsUsed: ['ken.1 standings'],
  },
  dataQuality: 'verified_live',
  providerSource: 'espn_scoreboard',
  lastSyncedAt: new Date().toISOString(),
};

const eplUpcomingMatch: CanonicalMatch = {
  id: 'epl-101',
  externalId: 'epl-101',
  competitionId: 'eng.1',
  league: 'Premier League',
  country: 'England',
  kickoffAt: new Date(Date.now() + 86_400_000).toISOString(),
  status: 'upcoming',
  minute: null,
  homeTeamId: 'ars',
  awayTeamId: 'che',
  homeTeam: 'Arsenal',
  awayTeam: 'Chelsea',
  homeLogo: null,
  awayLogo: null,
  homeScore: null,
  awayScore: null,
  venue: 'Emirates Stadium',
  events: [],
  stats: null,
  probabilities: {
    modelVersion: 'poisson-bivariate-v2',
    homeWinPct: 52,
    drawPct: 26,
    awayWinPct: 22,
    projectedOutcome: 'Home Win',
    expectedHomeGoals: 1.72,
    expectedAwayGoals: 1.05,
    over25GoalsPct: 54,
    bttsPct: 51,
    uncertaintyNote: 'Standings-calibrated Poisson estimate.',
    inputsUsed: ['eng.1 standings'],
  },
  dataQuality: 'verified_schedule',
  providerSource: 'espn_scoreboard',
  lastSyncedAt: new Date().toISOString(),
};

const sampleMatchCentreDossier: CanonicalMatchCentrePayload = {
  match: kplLiveMatch,
  venue: 'Nyayo National Stadium',
  city: 'Nairobi',
  attendance: 18500,
  referee: 'Peter Waweru',
  homeRoster: {
    teamName: 'Gor Mahia',
    formation: '4-2-3-1',
    starters: [
      { id: 'p1', name: 'Benson Omala', jersey: '9', position: 'ST', starter: true },
      { id: 'p2', name: 'Austin Odhiambo', jersey: '10', position: 'CAM', starter: true },
    ],
    substitutes: [{ id: 'p3', name: 'Kevin Juma', jersey: '18', position: 'CM', starter: false }],
  },
  awayRoster: {
    teamName: 'AFC Leopards',
    formation: '4-3-3',
    starters: [{ id: 'p4', name: 'Victor Omune', jersey: '7', position: 'RW', starter: true }],
    substitutes: [],
  },
  commentary: [{ minute: "62'", text: 'Gor Mahia sustain high pressing pressure in midfield.', type: 'play' }],
  headToHead: [
    {
      id: 'h2h-1',
      date: '2026-04-12',
      competition: 'Kenyan Premier League',
      homeTeam: 'AFC Leopards',
      awayTeam: 'Gor Mahia',
      homeScore: 0,
      awayScore: 2,
      source: 'espn',
    },
  ],
  homeStanding: {
    position: 1,
    teamId: 'gor',
    team: 'Gor Mahia',
    logo: null,
    played: 24,
    won: 16,
    drawn: 5,
    lost: 3,
    gf: 41,
    ga: 15,
    gd: 26,
    points: 53,
    pointsPerGame: 2.21,
    goalsPerGame: 1.71,
    concededPerGame: 0.63,
    form: 'WWDWW',
  },
  awayStanding: {
    position: 5,
    teamId: 'afc',
    team: 'AFC Leopards',
    logo: null,
    played: 24,
    won: 10,
    drawn: 8,
    lost: 6,
    gf: 28,
    ga: 21,
    gd: 7,
    points: 38,
    pointsPerGame: 1.58,
    goalsPerGame: 1.17,
    concededPerGame: 0.88,
    form: 'DLWDW',
  },
  newsContext: [
    {
      id: 'news-1',
      headline: 'Mashemeji Derby headlines Kenyan Premier League weekend',
      description: 'Gor Mahia and AFC Leopards meet at Nyayo National Stadium.',
      published: '2026-12-06',
      category: 'Kenyan Premier League',
    },
  ],
  limitations: ['Provider boxscore telemetry (possession, shots, xG) was not supplied for this fixture.'],
};

function wrapResp<T>(data: T): FootballEngineResponse<T> {
  return {
    data,
    meta: {
      source: 'central-engine-test',
      timestamp: new Date().toISOString(),
      cached: false,
      providers: ['espn_scoreboard'],
    },
  };
}

function renderWithProviders(ui: React.ReactElement, initialRoute = '/live-centre') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Phase C: Live Football Centre & Advanced Match Analytics Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseEngineCompetitions.mockReturnValue({ data: wrapResp(sampleCompetitions), isLoading: false });
    mockUseEngineMatchCentre.mockReturnValue({ data: wrapResp(sampleMatchCentreDossier), isLoading: false });
  });

  it('renders Live Football Centre with Central Engine matches and honest unavailable boxscore state', () => {
    mockUseEngineLiveMatches.mockReturnValue({
      data: wrapResp([kplLiveMatch]),
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockUseEngineFixtures.mockReturnValue({
      data: wrapResp([kplLiveMatch, eplUpcomingMatch]),
      isLoading: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderWithProviders(<LiveScores />, '/live-centre');

    expect(screen.getByText(/Live Football Centre & Matchday Telemetry/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Gor Mahia/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/AFC Leopards/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Arsenal/i).length).toBeGreaterThan(0);

    // Switch Inspector to Boxscore tab -> must NOT fabricate charCodeAt stats
    fireEvent.click(screen.getByRole('button', { name: /Boxscore/i }));
    expect(screen.getByText(/Boxscore Telemetry Unavailable/i)).toBeInTheDocument();

    // Switch Inspector to 2D Pitch tab -> must disclose telemetry unavailability honestly
    fireEvent.click(screen.getByRole('button', { name: /2D Pitch/i }));
    expect(screen.getByText(/2D Shot Map & Possession Telemetry Unavailable/i)).toBeInTheDocument();

    // Filter by Live Now status tab -> keeps Gor Mahia live match
    fireEvent.click(screen.getByTestId('status-tab-live'));
    expect(screen.getAllByText(/Gor Mahia/i).length).toBeGreaterThan(0);
  });

  it('displays an honest non-live status notice when 0 matches are live in-play', () => {
    mockUseEngineLiveMatches.mockReturnValue({
      data: wrapResp([]),
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockUseEngineFixtures.mockReturnValue({
      data: wrapResp([eplUpcomingMatch]),
      isLoading: false,
      isFetching: false,
      refetch: vi.fn(),
    });

    renderWithProviders(<LiveScores />, '/live-centre');

    expect(screen.getByText(/No live matches currently in-play\./i)).toBeInTheDocument();
    expect(screen.queryByTestId('live-momentum-radar')).not.toBeInTheDocument();
  });

  it('renders Match Intelligence Centre with starting lineups, referee, H2H, news, and limitations disclosure', () => {
    mockUseEngineLiveMatches.mockReturnValue({
      data: wrapResp([kplLiveMatch]),
      isLoading: false,
    });
    mockUseEngineFixtures.mockReturnValue({
      data: wrapResp([kplLiveMatch, eplUpcomingMatch]),
      isLoading: false,
    });

    renderWithProviders(<MatchCentre />, '/match-centre?id=ken-777');

    expect(screen.getByText(/Match Intelligence Workbench/i)).toBeInTheDocument();
    expect(screen.getByText(/Nyayo National Stadium, Nairobi/i)).toBeInTheDocument();
    expect(screen.getByText(/Ref: Peter Waweru/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Benson Omala/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Austin Odhiambo/i)).toBeInTheDocument();
    expect(screen.getByText(/Mashemeji Derby headlines Kenyan Premier League weekend/i)).toBeInTheDocument();
    expect(screen.getByTestId('match-limitations-panel')).toBeInTheDocument();
    expect(screen.getAllByText(/^Unavailable$/i).length).toBeGreaterThanOrEqual(4);
  });
});
