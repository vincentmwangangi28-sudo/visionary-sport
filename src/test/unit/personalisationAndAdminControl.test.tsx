import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type {
  AdminDataControlReport,
  CanonicalCompetition,
  CanonicalMatch,
  CanonicalPlayerProfile,
  CanonicalStandingsSummary,
  FootballEngineResponse,
} from '@/lib/footballEngineTypes';

// Mock layout & visual subcomponents cleanly
vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar">Navbar</nav>,
}));
vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));
vi.mock('@/components/ForecastCalibrationPortfolio', () => ({
  ForecastCalibrationPortfolio: () => <div data-testid="mock-calibration">Calibration Portfolio</div>,
}));
vi.mock('@/hooks/useUserPreferences', () => ({
  useUserPreferences: () => ({
    formatKickoff: (d: string) => d.slice(0, 10),
    getKickoffRelative: () => 'Soon',
    t: (k: string) => k,
  }),
}));

const mockUseAuth = vi.fn();
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
  useOptionalAuth: () => mockUseAuth(),
}));

const mockUpsert = vi.fn().mockResolvedValue({ error: null });
const mockMaybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: mockMaybeSingle,
        }),
      }),
      upsert: mockUpsert,
    }),
  },
}));

const mockGetCompetitions = vi.fn();
const mockGetFixtures = vi.fn();
const mockGetPlayers = vi.fn();
const mockGetStandings = vi.fn();
const mockGetDataControlReport = vi.fn();
const mockTriggerEngineSync = vi.fn();

vi.mock('@/services/footballDataEngine', () => ({
  footballDataEngine: {
    getCompetitions: (...args: unknown[]) => mockGetCompetitions(...args),
    getFixtures: (...args: unknown[]) => mockGetFixtures(...args),
    getPlayers: (...args: unknown[]) => mockGetPlayers(...args),
    getStandings: (...args: unknown[]) => mockGetStandings(...args),
    getDataControlReport: (...args: unknown[]) => mockGetDataControlReport(...args),
    triggerEngineSync: (...args: unknown[]) => mockTriggerEngineSync(...args),
  },
}));

vi.mock('@/hooks/usePredictions', () => ({
  usePredictions: () => ({
    predictions: [],
    data: { allPredictions: [] },
    loading: false,
  }),
}));

import PersonalizedDashboard from '@/pages/PersonalizedDashboard';
import AdminDataControl from '@/pages/AdminDataControl';
import { recordAnalyticsPageVisit } from '@/hooks/usePinnedFavorites';
import { verifyEngineAdminRequest } from '@/server/footballDataEngine';

function wrapResp<T>(data: T): FootballEngineResponse<T> {
  return {
    success: true,
    data,
    source: 'live_engine',
    cached: false,
    lastUpdated: '2026-12-06T19:00:00Z',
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
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  },
  {
    id: 'ken.1',
    espnCode: 'ken.1',
    apiFootballId: 276,
    name: 'Kenyan Premier League',
    country: 'Kenya',
    region: 'Kenya',
    tier: 'Top Tier',
    season: '2026/2027',
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500/276.png',
    flag: '🇰🇪',
    isKenyanCompetition: true,
  },
];

const sampleFixtures: CanonicalMatch[] = [
  {
    id: 'fx-ars-che',
    externalId: '7001',
    competitionId: 'eng.1',
    league: 'Premier League',
    country: 'England',
    season: '2026/2027',
    homeTeamId: 'arsenal',
    homeTeam: 'Arsenal',
    homeShortName: 'ARS',
    homeLogo: null,
    homeForm: 'WWDWW',
    awayTeamId: 'chelsea',
    awayTeam: 'Chelsea',
    awayShortName: 'CHE',
    awayLogo: null,
    awayForm: 'WDLWW',
    kickoffAt: '2026-12-12T15:00:00Z',
    status: 'upcoming',
    rawStatus: 'STATUS_SCHEDULED',
    minute: null,
    homeScore: null,
    awayScore: null,
    venue: 'Emirates Stadium',
    referee: null,
    stats: null,
    events: [],
    lineups: { home: [], away: [] },
    probabilities: {
      homeWinPct: 58,
      drawPct: 24,
      awayWinPct: 18,
      projectedOutcome: 'Home Win',
      confidencePct: 58,
      expectedGoals: { home: 1.85, away: 0.95 },
      modelVersion: 'poisson-baseline-v1',
      methodologyNote: 'Poisson test',
    },
    providerSource: 'espn_scoreboard_v2',
    dataQuality: 'complete',
    lastSyncedAt: '2026-12-06T19:00:00Z',
  },
];

const samplePlayers: CanonicalPlayerProfile[] = [
  {
    id: 'p-saka',
    slug: 'bukayo-saka',
    name: 'Bukayo Saka',
    team: 'Arsenal',
    league: 'Premier League',
    nationality: 'England',
    position: 'Forward',
    age: 25,
    jerseyNumber: 7,
    photoUrl: null,
    stats: {
      appearances: 14,
      minutes: 1200,
      goals: 7,
      assists: 6,
      yellowCards: 2,
      redCards: 0,
      shotsOnTarget: 18,
      rating: 7.8,
    },
    recentMatchEvents: [],
    source: 'live_match_events',
    isLiveStatsVerified: true,
    limitations: [],
  },
];

const sampleStandings: CanonicalStandingsSummary = {
  competition: sampleCompetitions[0],
  rows: [
    {
      position: 1,
      teamId: 'arsenal',
      team: 'Arsenal',
      shortName: 'ARS',
      logo: null,
      played: 15,
      won: 11,
      drawn: 3,
      lost: 1,
      gf: 34,
      ga: 11,
      gd: 23,
      points: 36,
      form: 'WWDWW',
      pointsPerGame: 2.4,
      goalsPerGame: 2.27,
      concededPerGame: 0.73,
      cleanSheets: null,
    },
  ],
  leagueTotals: {
    teamsCount: 1,
    totalPlayedMatches: 15,
    totalGoals: 34,
    goalsPerMatch: 2.27,
    avgPointsTop4: 36,
  },
  lastUpdated: '2026-12-06T19:00:00Z',
  source: 'espn_standings_v2',
};

describe('Phase H: User Personalisation & Admin Data Control', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    mockGetCompetitions.mockResolvedValue(wrapResp(sampleCompetitions));
    mockGetFixtures.mockResolvedValue(wrapResp(sampleFixtures));
    mockGetPlayers.mockResolvedValue(wrapResp(samplePlayers));
    mockGetStandings.mockResolvedValue(wrapResp(sampleStandings));
  });

  it('renders PersonalizedDashboard with Engine data, zero gambling terminology, saved matches, recently viewed, and per-user Supabase sync', async () => {
    const memberId = 'member-uuid-123';
    mockUseAuth.mockReturnValue({
      user: {
        id: memberId,
        email: 'researcher@predictpro.guru',
        user_metadata: { full_name: 'Amara Ochieng' },
      },
      session: {
        access_token: 'member-jwt-token',
        user: { id: memberId, email: 'researcher@predictpro.guru' },
      },
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    recordAnalyticsPageVisit(
      { path: '/teams?team=Arsenal', label: 'Team Performance Analytics: Arsenal', category: 'team' },
      memberId,
      false
    );

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <HelmetProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter>
            <PersonalizedDashboard />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(screen.getByText(/Welcome back, Amara Ochieng/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText('Arsenal').length).toBeGreaterThan(0);
    });

    // Ensure zero betting/gambling/odds/slip copy remains
    const bodyText = container.textContent || '';
    expect(bodyText).not.toMatch(/Add to Slip|Add to Acca|Pro Bettor|Betting Odds/i);

    // Save a match and verify Supabase per-user upsert scoping
    const saveButtons = await screen.findAllByRole('button', { name: /Save Match/i });
    fireEvent.click(saveButtons[0]);

    await waitFor(() => {
      const calls = mockUpsert.mock.calls.map((c) => c[0]);
      const matched = calls.find(
        (c) =>
          c.user_id === memberId &&
          Array.isArray(c.saved_matches) &&
          c.saved_matches.some((m: any) => m.matchId === 'fx-ars-che')
      );
      expect(matched).toBeDefined();
    });

    // Toggle notification preference
    const kickoffSwitch = screen.getByRole('switch', { name: /Match Kickoff Alerts/i });
    fireEvent.click(kickoffSwitch);

    await waitFor(() => {
      const latestUpsert = mockUpsert.mock.calls[mockUpsert.mock.calls.length - 1][0];
      expect(latestUpsert.user_id).toBe(memberId);
      expect(latestUpsert.notification_preferences.matchKickoff).toBe(false);
    });

    // Check Recently Viewed tab displays the recorded team page
    const historyTab = screen.getByRole('tab', { name: /Recently Viewed/i });
    fireEvent.mouseDown(historyTab);
    fireEvent.click(historyTab);
    await waitFor(() => {
      expect(screen.getByText('Team Performance Analytics: Arsenal')).toBeInTheDocument();
    });
  });

  it('blocks unauthenticated and non-Vincent users from /admin/data-control without leaking telemetry', () => {
    // 1. Unauthenticated guest
    mockUseAuth.mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    const qc1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc1}>
          <MemoryRouter>
            <AdminDataControl />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(screen.getByText('Data Control Terminal Locked')).toBeInTheDocument();
    expect(mockGetDataControlReport).not.toHaveBeenCalled();

    // 2. Spoofed non-Vincent member attempting access
    mockUseAuth.mockReturnValue({
      user: {
        id: 'spoof-user',
        email: 'imposter@example.com',
        user_metadata: { full_name: 'Vincent Mwangangi' },
      },
      session: {
        access_token: 'spoof-jwt',
        user: { id: 'spoof-user', email: 'imposter@example.com' },
      },
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    const qc2 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc2}>
          <MemoryRouter>
            <AdminDataControl />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(screen.getAllByText('Data Control Terminal Locked').length).toBe(2);
    expect(mockGetDataControlReport).not.toHaveBeenCalled();

    const code = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/AdminDataControl.tsx'),
      'utf-8'
    );
    expect(code).not.toContain('handleUnlockPrimaryAdmin');
    expect(code).not.toContain('Unlock Admin Dashboard');
  });

  it('grants Vincent Mwangangi access to AdminDataControl and displays honest failed/success sync logs', async () => {
    mockUseAuth.mockReturnValue({
      user: {
        id: 'vincent-admin-id',
        email: 'vincentmwangangi28@gmail.com',
        user_metadata: { full_name: 'Vincent Mwangangi' },
      },
      session: {
        access_token: 'vincent-valid-jwt',
        user: { id: 'vincent-admin-id', email: 'vincentmwangangi28@gmail.com' },
      },
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    const mockReport: AdminDataControlReport = {
      engineStatus: {
        engineVersion: '2.0.0-intelligence',
        timestamp: '2026-12-06T19:30:00Z',
        providers: [
          {
            id: 'espn_scoreboard',
            name: 'ESPN Global Soccer API v2',
            configured: true,
            requiredEnvVars: [],
            status: 'operational',
            cooldownRemainingSec: 0,
            rateLimitNote: 'Public scoreboard & standings feed.',
          },
          {
            id: 'api_football',
            name: 'API-Football v3',
            configured: false,
            requiredEnvVars: ['API_FOOTBALL_KEY', 'RAPIDAPI_KEY'],
            status: 'unconfigured',
            cooldownRemainingSec: 0,
            rateLimitNote: '100 req/day on free plan.',
          },
        ],
        cache: { size: 4, inflight: 0, cooldowns: [] },
        supabasePersistence: {
          customConfigured: true,
          hasServiceRoleKey: true,
          normalizedSchemaReady: true,
        },
        lastSyncAt: '2026-12-06T19:15:00Z',
      },
      syncRuns: [
        {
          id: 'run-fail-1',
          jobName: 'engine_sync:ken.1',
          provider: 'espn_scoreboard_v2 -> supabase',
          status: 'failed',
          recordsSynced: 0,
          errorMessage: 'matches HTTP 500',
          metadata: { league: 'ken.1' },
          startedAt: '2026-12-06T19:20:00Z',
          finishedAt: '2026-12-06T19:20:02Z',
          source: 'supabase_db',
        },
        {
          id: 'run-ok-1',
          jobName: 'engine_sync:eng.1',
          provider: 'espn_scoreboard_v2 -> supabase',
          status: 'success',
          recordsSynced: 42,
          errorMessage: null,
          metadata: { league: 'eng.1' },
          startedAt: '2026-12-06T19:14:00Z',
          finishedAt: '2026-12-06T19:15:00Z',
          source: 'supabase_db',
        },
      ],
      dbRecordCounts: [
        { table: 'competitions', count: 14, status: 'ok' },
        { table: 'matches', count: 185, status: 'ok' },
      ],
      supportedCompetitionsCount: 14,
      lastSuccessfulSyncAt: '2026-12-06T19:15:00Z',
      failedSyncCount: 1,
      missingAssetsSummary: {
        competitionsMissingLogo: 0,
        totalCompetitions: 14,
      },
      cronDaemonStatus: {
        running: true,
        totalRuns: 6,
        totalFails: 1,
        startedAt: '2026-12-06T12:00:00Z',
      },
      generatedAt: '2026-12-06T19:30:00Z',
    };

    mockGetDataControlReport.mockResolvedValue(wrapResp(mockReport));

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter>
            <AdminDataControl />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(await screen.findByText('Football Engine Data Control')).toBeInTheDocument();
    await waitFor(() => {
      expect(mockGetDataControlReport).toHaveBeenCalledWith('vincent-valid-jwt');
    });

    expect(screen.getByText('ESPN Global Soccer API v2')).toBeInTheDocument();
    expect(screen.getByText(/Required env: API_FOOTBALL_KEY \/ RAPIDAPI_KEY/i)).toBeInTheDocument();
    expect(screen.getByText('185')).toBeInTheDocument();
    expect(screen.getByText('engine_sync:ken.1')).toBeInTheDocument();
    expect(screen.getByText('matches HTTP 500')).toBeInTheDocument();
    expect(screen.getByText('failed')).toBeInTheDocument();
    expect(screen.getByText('success')).toBeInTheDocument();
  });

  it('enforces server-side sole-admin & CRON_SECRET verification in verifyEngineAdminRequest', async () => {
    const anon = await verifyEngineAdminRequest({});
    expect(anon.authorized).toBe(false);
    expect(anon.status).toBe(401);

    const prevCron = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'test-super-secret';
    try {
      const badCron = await verifyEngineAdminRequest({ 'x-cron-secret': 'wrong-secret' });
      expect(badCron.authorized).toBe(false);

      const okCron = await verifyEngineAdminRequest({ 'x-cron-secret': 'test-super-secret' });
      expect(okCron.authorized).toBe(true);
      expect(okCron.status).toBe(200);
    } finally {
      if (prevCron === undefined) {
        delete process.env.CRON_SECRET;
      } else {
        process.env.CRON_SECRET = prevCron;
      }
    }
  });
});
