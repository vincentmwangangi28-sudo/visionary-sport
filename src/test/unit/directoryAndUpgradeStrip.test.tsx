import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Directory from '@/pages/Directory';
import {
  AdFreeUpgradeStrip,
  UPGRADE_STRIP_DISMISSED_KEY,
  isUpgradeStripExcludedRoute,
} from '@/components/AdFreeUpgradeStrip';

let mockIsAdFree = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isAdFree: mockIsAdFree,
    isPremium: mockIsAdFree,
  }),
}));

vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer" />,
}));

const StripHarness: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" onClick={() => navigate('/standings')}>
        Go Standings
      </button>
      <button type="button" onClick={() => navigate('/shop')}>
        Go Shop
      </button>
      <button type="button" onClick={() => navigate('/admin')}>
        Go Admin
      </button>
      <AdFreeUpgradeStrip />
    </div>
  );
};

describe('Directory & AdFreeUpgradeStrip', () => {
  beforeEach(() => {
    mockIsAdFree = false;
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    localStorage.clear();
  });

  it('renders searchable leagues, markets, tools, and research hubs and filters cleanly', () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/directory']}>
          <Directory />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByRole('heading', { name: /All Leagues, Markets & Tools/i })).not.toBeNull();
    expect(screen.getByRole('link', { name: /^Premier League\s+EPL$/i }).getAttribute('href')).toBe(
      '/premier-league-predictions'
    );
    expect(screen.getByRole('link', { name: /Early Goal \(1'–15'\)/i }).getAttribute('href')).toBe(
      '/early-goal-15-minutes-predictions'
    );
    expect(
      screen.getByRole('link', { name: /Odds & Probability Converter/i }).getAttribute('href')
    ).toBe('/odds-converter');

    // Filter by search input
    fireEvent.change(screen.getByTestId('directory-search-input'), {
      target: { value: 'Icelandic' },
    });
    expect(screen.getByRole('link', { name: /Icelandic Besta deild/i })).not.toBeNull();
    expect(screen.queryByRole('link', { name: /^Premier League\s+EPL$/i })).toBeNull();

    // Clear and switch to Tools tab
    fireEvent.change(screen.getByTestId('directory-search-input'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: /Calculators & Tools/i }));
    expect(screen.getByRole('link', { name: /Margin & No-Vig Calculator/i })).not.toBeNull();
    expect(screen.queryByRole('link', { name: /Icelandic Besta deild/i })).toBeNull();
  });

  it('shows AdFreeUpgradeStrip after 2nd public pageview, excludes private/shop routes, and dismisses for the session', () => {
    expect(isUpgradeStripExcludedRoute('/shop')).toBe(true);
    expect(isUpgradeStripExcludedRoute('/admin')).toBe(true);
    expect(isUpgradeStripExcludedRoute('/standings')).toBe(false);

    render(
      <MemoryRouter initialEntries={['/']}>
        <StripHarness />
      </MemoryRouter>
    );

    // Hidden on initial landing view (pageview 1)
    expect(screen.queryByTestId('ad-free-upgrade-strip')).toBeNull();

    // Appears on 2nd public pageview
    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    expect(screen.getByTestId('ad-free-upgrade-strip')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'View Plans' }).getAttribute('href')).toBe('/shop');

    // Hidden on excluded routes even after 2+ pageviews
    fireEvent.click(screen.getByRole('button', { name: 'Go Shop' }));
    expect(screen.queryByTestId('ad-free-upgrade-strip')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Go Admin' }));
    expect(screen.queryByTestId('ad-free-upgrade-strip')).toBeNull();

    // Dismiss persists in sessionStorage
    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss upgrade message' }));
    expect(screen.queryByTestId('ad-free-upgrade-strip')).toBeNull();
    expect(sessionStorage.getItem(UPGRADE_STRIP_DISMISSED_KEY)).toBe('1');
  });

  it('never renders AdFreeUpgradeStrip for paid Ad-Free Pro subscribers', () => {
    mockIsAdFree = true;
    render(
      <MemoryRouter initialEntries={['/']}>
        <StripHarness />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    expect(screen.queryByTestId('ad-free-upgrade-strip')).toBeNull();
  });
});
