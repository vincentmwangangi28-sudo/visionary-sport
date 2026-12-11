import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LiveMatches } from '@/components/LiveMatches';

const stablePrefs = {
  formatKickoff: () => '19:45',
};

vi.mock('@/hooks/useUserPreferences', () => ({
  useUserPreferences: () => stablePrefs,
}));

const duplicateFixture = {
  id: 'espn-401882773',
  home_team: 'Arsenal',
  away_team: 'Chelsea',
  home_score: 1,
  away_score: 0,
  status: 'live' as const,
  minute: 62,
  league: 'Premier League',
  match_date: '2026-12-10T19:45:00.000Z',
  home_logo: null,
  away_logo: null,
  is_realtime: true,
};

const distinctFixture = {
  ...duplicateFixture,
  id: 'espn-401882774',
  home_team: 'Liverpool',
  away_team: 'Everton',
};

const stableLiveFixtures = [duplicateFixture, { ...duplicateFixture }, distinctFixture];
const stableRefetch = vi.fn();
const stableFootballData = {
  liveFixtures: stableLiveFixtures,
  isLiveLoading: false,
  isLiveFetching: false,
  refetchLive: stableRefetch,
  isServiceUnavailable: false,
  serviceUnavailableMessage: '',
};

vi.mock('@/hooks/useFootballData', () => ({
  useFootballData: () => stableFootballData,
}));

describe('LiveMatches duplicate key protection', () => {
  it('deduplicates fixtures with identical IDs without triggering React duplicate key warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { unmount } = render(
      <MemoryRouter>
        <LiveMatches />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Arsenal')).toHaveLength(1);
    expect(screen.getAllByText('Liverpool')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'All (2)' })).toBeInTheDocument();

    const duplicateKeyLogged = errorSpy.mock.calls.some((args) =>
      args.some(
        (arg) =>
          typeof arg === 'string' &&
          arg.includes('Encountered two children with the same key')
      )
    );
    expect(duplicateKeyLogged).toBe(false);

    unmount();
    errorSpy.mockRestore();
  });
});
