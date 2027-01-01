import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import {
  INTERSTITIAL_COOLDOWN_MS,
  INTERSTITIAL_LAST_SHOWN_KEY,
  RouteInterstitialAd,
  isInterstitialExcludedRoute,
} from '@/components/RouteInterstitialAd';
import { dispatchRouteChangeAdTrigger } from '@/hooks/useRouteChangeTrigger';
import { saveAdSenseConfig } from '@/services/adsenseService';
import * as adsterraService from '@/services/adsterraService';

let mockIsAdFree = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isAdFree: mockIsAdFree,
    isPremium: mockIsAdFree,
  }),
}));

const NavHarness: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" onClick={() => navigate('/standings')}>
        Go Standings
      </button>
      <button type="button" onClick={() => navigate('/standings?league=39')}>
        Filter EPL
      </button>
      <button type="button" onClick={() => navigate('/live')}>
        Go Live
      </button>
      <button type="button" onClick={() => navigate('/teams')}>
        Go Teams
      </button>
      <button type="button" onClick={() => navigate('/shop')}>
        Go Shop
      </button>
      <button type="button" onClick={() => navigate('/admin')}>
        Go Admin
      </button>
      <RouteInterstitialAd />
    </div>
  );
};

describe('RouteInterstitialAd (route-change triggers & between-pages modal)', () => {
  beforeEach(() => {
    mockIsAdFree = false;
    localStorage.clear();
    sessionStorage.clear();
    vi.spyOn(adsterraService, 'mountAdsterraBannerFrame').mockResolvedValue('filled');
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('excludes private/admin/checkout routes from between-pages ads', () => {
    expect(isInterstitialExcludedRoute('/')).toBe(false);
    expect(isInterstitialExcludedRoute('/standings')).toBe(false);
    expect(isInterstitialExcludedRoute('/live')).toBe(false);
    expect(isInterstitialExcludedRoute('/admin')).toBe(true);
    expect(isInterstitialExcludedRoute('/auth')).toBe(true);
    expect(isInterstitialExcludedRoute('/dashboard')).toBe(true);
    expect(isInterstitialExcludedRoute('/preferences')).toBe(true);
    expect(isInterstitialExcludedRoute('/shop')).toBe(true);
    expect(isInterstitialExcludedRoute('/checkout')).toBe(true);
  });

  it('skips the initial landing view and opens on the very first route change when Adsterra/HilltopAds modal is enabled', () => {
    saveAdSenseConfig({ adsterraEnabled: true });

    render(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // 1st genuine public route transition triggers modal immediately
    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    expect(screen.getByTestId('route-interstitial-ad')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Remove ads ($4.99/mo)' }).getAttribute('href')).toBe('/shop');

    // Clicking backdrop does not accidentally dismiss before clicking Close
    fireEvent.click(screen.getByTestId('route-interstitial-ad'));
    expect(screen.getByTestId('route-interstitial-ad')).not.toBeNull();

    // Closes cleanly via explicit Close button
    fireEvent.click(screen.getByRole('button', { name: 'Close ad and continue' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });

  it('triggers on search/filter transitions, respects custom interval & cooldown, and supports programmatic triggers', () => {
    saveAdSenseConfig({ adsterraEnabled: true, interstitialNavInterval: 2, interstitialCooldownSec: 30 });

    render(
      <MemoryRouter initialEntries={['/standings']}>
        <NavHarness />
      </MemoryRouter>
    );

    // Search filter change counts as nav #1 (interval is 2)
    fireEvent.click(screen.getByRole('button', { name: 'Filter EPL' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Programmatic custom trigger counts as nav #2 -> opens modal!
    act(() => {
      dispatchRouteChangeAdTrigger('league_tab_switch');
    });
    expect(screen.getByTestId('route-interstitial-ad')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Continue to page' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Immediately navigating again is blocked by 30s cooldown
    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    fireEvent.click(screen.getByRole('button', { name: 'Go Teams' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });

  it('stays hidden on excluded routes, when disabled in config, or while Ad-Free Pro is active', () => {
    saveAdSenseConfig({ adsterraEnabled: true });
    const now = Date.now();
    sessionStorage.setItem(
      INTERSTITIAL_LAST_SHOWN_KEY,
      String(now - INTERSTITIAL_COOLDOWN_MS - 1000)
    );

    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );

    // Excluded routes never trigger modal
    fireEvent.click(screen.getByRole('button', { name: 'Go Shop' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Go Admin' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Paid Ad-Free Pro never sees modal
    mockIsAdFree = true;
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Explicit interstitialEnabled: false suppresses modal
    mockIsAdFree = false;
    saveAdSenseConfig({ adsterraEnabled: true, interstitialEnabled: false });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Review mode suppresses modal
    saveAdSenseConfig({ adsterraEnabled: true, interstitialEnabled: true, adsenseReviewMode: true });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go Teams' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });

  it('stays hidden in default Monetag-only mode so native Monetag vignettes run without double-modal overlap', () => {
    saveAdSenseConfig({ adsterraEnabled: false, hilltopAdsEnabled: false, monetagEnabled: true });
    render(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });
});
