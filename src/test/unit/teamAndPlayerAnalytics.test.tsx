import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type {
  CanonicalCompetition,
  CanonicalMatch,
  CanonicalPlayerProfile,
  CanonicalStandingsSummary,
  CanonicalTeamProfile,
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
  LineChart: ({ children }: { children: React.ReactNode }) => <div data-testid="mock-linechart">{children}</div>,
  Bar: () => <div />,
  Line: () => <div />,
  CartesianGrid: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  Tooltip: () => <div />,
  Legend: () => <div />,
}));

const mockUseEngineCompetitions = vi.fn();
const mockUseEngineStandings = vi.fn();
const mockUseEngineTeamProfile = vi.fn();
const mockUseEnginePlayers = vi.fn();
const mockUseEnginePlayerProfile = vi.fn();
const mockUseEngineFixtures = vi.fn();

vi.mock('@/hooks/useFootballEngine', () => ({
  useEngineCompetitions: (...args: unknown[]) => mockUseEngineCompetitions(...args),
  useEngineStandings: (...args: unknown[]) => mockUseEngineStandings(...args),
  useEngineTeamProfile: (...args: unknown[]) => mockUseEngineTeamProfile(...args),
  useEnginePlayers: (...args: unknown[]) => mockUseEnginePlayers(...args),
  useEnginePlayerProfile: (...args: unknown[]) => mockUseEnginePlayerProfile(...args),
  useEngineFixtures: (...args: unknown[]) => mockUseEngineFixtures(...args),
}));

import TeamAnalyticsHub from '@/pages/TeamAnalyticsHub';
import PlayerSearch from '@/pages/PlayerSearch';
import PlayerProfilePage from '@/pages/PlayerProfilePage';

function wrapResp<T>(data: T, limitations?: string[]): FootballEngineResponse<T> {
  return {
    success: true,
    data,
    source: 'central-engine-test',
    cached: false,
    lastUpdated: new Date().toISOString(),
    limitations,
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
];

const gorMahiaProfile: CanonicalTeamProfile = {
  id: 'gor-mahia',
  slug: 'gor-mahia',
  name: 'Gor Mahia',
  competitionId: 'ken.1',
  league: 'Kenyan Premier League',
  country: 'Kenya',
  logoUrl: null,
  venue: 'Nyayo National Stadium',
  standing: {
    position: 1,
    teamId: 'gor-mahia',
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
  recentMatches: [
    {
      id: 'kpl-1',
      date: '2026-11-30',
      competition: 'Kenyan Premier League',
      homeTeam: 'Gor Mahia',
      awayTeam: 'Tusker FC',
      homeScore: 2,
      awayScore: 0,
      source: 'espn',
    },
    {
      id: 'kpl-2',
      date: '2026-11-23',
      competition: 'Kenyan Premier League',
      homeTeam: 'AFC Leopards',
      awayTeam: 'Gor Mahia',
      homeScore: 1,
      awayScore: 2,
      source: 'espn',
    },
  ],
  upcomingMatches: [
    {
      id: 'kpl-up-1',
      externalId: 'kpl-up-1',
      competitionId: 'ken.1',
      league: 'Kenyan Premier League',
      country: 'Kenya',
      kickoffAt: '2026-12-10T15:00:00Z',
      status: 'upcoming',
      minute: null,
      homeTeamId: 'gor-mahia',
      awayTeamId: 'bandari',
      homeTeam: 'Gor Mahia',
      awayTeam: 'Bandari FC',
      homeLogo: null,
      awayLogo: null,
      homeScore: null,
      awayScore: null,
      events: [],
      stats: null,
      probabilities: {
        modelVersion: 'poisson-bivariate-v2',
        homeWinPct: 62,
        drawPct: 22,
        awayWinPct: 16,
        projectedOutcome: 'Home Win',
        expectedHomeGoals: 1.92,
        expectedAwayGoals: 0.78,
        over25GoalsPct: 54,
        bttsPct: 43,
        uncertaintyNote: 'Calibrated from ken.1 table.',
        inputsUsed: ['ken.1 standings'],
      },
      dataQuality: 'verified_schedule',
      providerSource: 'espn_scoreboard',
      lastSyncedAt: new Date().toISOString(),
    },
  ],
  liveMatches: [],
  derivedMetrics: {
    pointsPerGame: 2.21,
    goalsScoredPerMatch: 1.71,
    goalsConcededPerMatch: 0.63,
    cleanSheetsObserved: 1,
    winRatePct: 67,
    goalDifference: 26,
    recentForm: 'WWDWW',
  },
  dataSource: 'live_engine',
  limitations: ['Team Expected Goals (xG/90) & PPDA require a paid tactical provider key; only verified match/standings metrics are shown.'],
};

const kplStandings: CanonicalStandingsSummary = {
  competition: sampleCompetitions[0],
  season: '2026/2027',
  rows: [
    gorMahiaProfile.standing!,
    {
      position: 2,
      teamId: 'tusker-fc',
      team: 'Tusker FC',
      logo: null,
      played: 24,
      won: 14,
      drawn: 6,
      lost: 4,
      gf: 34,
      ga: 18,
      gd: 16,
      points: 48,
      pointsPerGame: 2.0,
      goalsPerGame: 1.42,
      concededPerGame: 0.75,
      form: 'WDWLW',
    },
  ],
  teamCount: 2,
  totalMatchesPlayed: 24,
  totalGoalsScored: 75,
  avgGoalsPerMatch: 2.45,
  source: 'live_espn',
  lastSyncedAt: new Date().toISOString(),
};

const bensonOmalaEnginePlayer: CanonicalPlayerProfile = {
  id: 'evt-benson-omala',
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
    appearances: 3,
    minutes: null,
    goals: 4,
    assists: null,
    yellowCards: 1,
    redCards: 0,
    shotsOnTarget: null,
    rating: null,
  },
  recentMatchEvents: [
    {
      date: '2026-11-30',
      matchLabel: 'Gor Mahia 2-0 Tusker FC',
      competition: 'Kenyan Premier League',
      minute: "34'",
      eventType: 'goal',
    },
  ],
  source: 'live_match_events',
  isLiveStatsVerified: true,
  limitations: ['Full season minutes, assists, and xG per 90 require API_FOOTBALL_KEY; showing verified match-event counts.'],
};

const sampleKplFixture: CanonicalMatch = {
  id: 'kpl-1',
  externalId: 'kpl-1',
  competitionId: 'ken.1',
  league: 'Kenyan Premier League',
  country: 'Kenya',
  kickoffAt: '2026-11-30T15:00:00Z',
  status: 'finished',
  minute: 90,
  homeTeamId: 'gor-mahia',
  awayTeamId: 'tusker-fc',
  homeTeam: 'Gor Mahia',
  awayTeam: 'Tusker FC',
  homeLogo: null,
  awayLogo: null,
  homeScore: 2,
  awayScore: 0,
  events: [
    {
      minute: "34'",
      type: 'goal',
      team: 'home',
      teamName: 'Gor Mahia',
      player: 'Benson Omala',
      detailText: 'Goal by Benson Omala',
    },
  ],
  stats: null,
  probabilities: gorMahiaProfile.upcomingMatches[0].probabilities,
  dataQuality: 'verified_result',
  providerSource: 'espn_scoreboard',
  lastSyncedAt: new Date().toISOString(),
};

function renderRoute(ui: React.ReactElement, route: string, pathPattern: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path={pathPattern} element={ui} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Phase D: Team Performance Analytics & Player Performance Analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseEngineCompetitions.mockReturnValue({ data: wrapResp(sampleCompetitions), isLoading: false });
    mockUseEngineStandings.mockReturnValue({ data: wrapResp(kplStandings), isLoading: false });
    mockUseEngineTeamProfile.mockReturnValue({ data: wrapResp(gorMahiaProfile), isLoading: false });
    mockUseEnginePlayers.mockReturnValue({
      data: wrapResp([bensonOmalaEnginePlayer], ['Season-wide leaderboards require API_FOOTBALL_KEY.']),
      isLoading: false,
    });
    mockUseEnginePlayerProfile.mockReturnValue({
      data: wrapResp(bensonOmalaEnginePlayer),
      isLoading: false,
    });
    mockUseEngineFixtures.mockReturnValue({
      data: wrapResp([sampleKplFixture]),
      isLoading: false,
    });
  });

  it('renders TeamAnalyticsHub with Central Engine standings, venue splits, squad players, and limitations banner', () => {
    renderRoute(<TeamAnalyticsHub />, '/teams/gor-mahia', '/teams/:teamSlug');

    expect(screen.getAllByText(/Gor Mahia/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Nyayo National Stadium/i).length).toBeGreaterThan(0);
    expect(screen.getByTestId('team-limitations-banner')).toBeInTheDocument();
    expect(screen.getByText(/Bandari FC/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Benson Omala/i).length).toBeGreaterThan(0);

    // Toggle Home Only split filter
    fireEvent.click(screen.getByTestId('venue-filter-home'));
    expect(screen.getByText(/HOME GF \/ Match/i)).toBeInTheDocument();
  });

  it('renders PlayerSearch with Engine matchday scorers, club crests, and honest unavailable per-90 notices', () => {
    renderRoute(<PlayerSearch />, '/player-centre', '/player-centre');

    expect(screen.getByText(/Player Performance Analytics & Scouting Radar/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Benson Omala/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Erling Haaland/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Unavailable in feed/i).length).toBeGreaterThan(0);

    // Toggle H2H radar compare drawer
    fireEvent.click(screen.getByTestId('toggle-player-compare-btn'));
    expect(screen.getByTestId('player-comparison-drawer')).toBeInTheDocument();
  });

  it('renders PlayerProfilePage for Engine-resolved player with matchday events and unavailable xG disclosure', () => {
    renderRoute(<PlayerProfilePage />, '/players/benson-omala', '/players/:playerSlug');

    expect(screen.getAllByText(/Benson Omala/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Gor Mahia 2-0 Tusker FC/i)).toBeInTheDocument();
    expect(screen.getByText(/Extended Season Telemetry Unavailable for Benson Omala/i)).toBeInTheDocument();
  });
});
