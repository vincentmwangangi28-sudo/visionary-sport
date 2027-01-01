import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/hooks/useAuth';
import { UnifiedSearchProvider } from '@/hooks/useUnifiedSearch';
import { SavedFavoritesBar } from '@/components/SavedFavoritesBar';
import { MobileBottomNav } from '@/components/MobileBottomNav';

beforeEach(() => {
  localStorage.clear();
});

function renderWithProviders(ui: React.ReactElement, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AuthProvider>
          <UnifiedSearchProvider>{ui}</UnifiedSearchProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('SavedFavoritesBar & MobileBottomNav Upgrades', () => {
  it('renders default pinned leagues and teams, links to /alert-center, and supports unpinning', () => {
    renderWithProviders(<SavedFavoritesBar />);

    expect(screen.getByTestId('saved-favorites-bar')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Premier League/i })).toHaveAttribute(
      'href',
      '/live?league=Premier%20League'
    );
    expect(screen.getByRole('link', { name: /Arsenal/i })).toHaveAttribute(
      'href',
      '/live?q=Arsenal'
    );
    expect(screen.getByRole('link', { name: /Open matchday alerts centre/i })).toHaveAttribute(
      'href',
      '/alert-center'
    );

    const unpinArsenal = screen.getByRole('button', { name: /Unpin Arsenal/i });
    fireEvent.click(unpinArsenal);
    expect(screen.queryByRole('link', { name: /Arsenal/i })).not.toBeInTheDocument();
  });

  it('invokes in-place filter callbacks when provided on LiveScores', () => {
    const onSelectLeague = vi.fn();
    const onSelectTeam = vi.fn();

    renderWithProviders(
      <SavedFavoritesBar
        tone="dark"
        activeLeague="Premier League"
        onSelectLeague={onSelectLeague}
        onSelectTeam={onSelectTeam}
      />
    );

    const plBtn = screen.getByRole('button', { name: /^(?!Unpin).*Premier League/i });
    expect(plBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(plBtn);
    expect(onSelectLeague).toHaveBeenCalledWith('all');

    const arsenalBtn = screen.getByRole('button', { name: /^(?!Unpin).*Arsenal/i });
    fireEvent.click(arsenalBtn);
    expect(onSelectTeam).toHaveBeenCalledWith('Arsenal');
  });

  it('renders Matches, Standings, and active Live Centre on MobileBottomNav plus Matchday Alerts in the drawer', () => {
    renderWithProviders(<MobileBottomNav />, '/live-centre');

    expect(screen.getByRole('link', { name: /Live Centre/i })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /^Matches$/i })).toHaveAttribute('href', '/match-centre');
    expect(screen.getByRole('link', { name: /^Standings$/i })).toHaveAttribute('href', '/standings');

    const moreBtn = screen.getByRole('button', { name: /Open more football intelligence navigation/i });
    fireEvent.click(moreBtn);
    expect(screen.getByRole('link', { name: /Matchday Alerts/i })).toHaveAttribute('href', '/alert-center');
    expect(screen.getByRole('link', { name: /Upcoming Fixtures/i })).toHaveAttribute('href', '/upcoming');
    expect(screen.getByTestId('mobile-drawer-account-link')).toHaveAttribute('href', '/auth');
    expect(screen.getByTestId('mobile-drawer-rewards-link')).toHaveAttribute('href', '/leaderboard');
  });

  it('shows Customize and guest Sync controls and dispatches signup event on Sync click', () => {
    const signupListener = vi.fn();
    window.addEventListener('open-first-visit-signup', signupListener);

    renderWithProviders(<SavedFavoritesBar />);

    expect(screen.getByTestId('favorites-customize-btn')).toBeInTheDocument();
    const syncBtn = screen.getByTestId('favorites-sync-btn');
    fireEvent.click(syncBtn);
    expect(signupListener).toHaveBeenCalledTimes(1);

    window.removeEventListener('open-first-visit-signup', signupListener);
  });
});

