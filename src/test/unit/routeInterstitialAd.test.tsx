import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import {
  INTERSTITIAL_COOLDOWN_MS,
  INTERSTITIAL_LAST_SHOWN_KEY,
  RouteInterstitialAd,
  isInterstitialExcludedRoute,
} from '@/components/RouteInterstitialAd';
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

describe('RouteInterstitialAd (between-pages ads)', () => {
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

  it('skips the initial landing pageview and opens cleanly on the 2nd public route change', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // 1st navigation: should not open yet
    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // 2nd navigation: opens between-pages ad with Remove ads link and close controls
    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    const dialog = screen.getByTestId('route-interstitial-ad');
    expect(dialog).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Remove ads ($4.99/mo)' }).getAttribute('href')).toBe('/shop');

    // Closes cleanly via Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });

  it('enforces cooldown and stays hidden when moving to excluded routes or while Ad-Free Pro is active', () => {
    const now = Date.now();
    sessionStorage.setItem(INTERSTITIAL_LAST_SHOWN_KEY, String(now));

    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    // Still inside 60s cooldown
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Advance past cooldown by shifting lastShownAt backward
    sessionStorage.setItem(
      INTERSTITIAL_LAST_SHOWN_KEY,
      String(now - INTERSTITIAL_COOLDOWN_MS - 1000)
    );

    // Moving to /shop or /admin must never trigger interstitial
    fireEvent.click(screen.getByRole('button', { name: 'Go Shop' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Go Admin' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Paid Ad-Free Pro never sees interstitials
    mockIsAdFree = true;
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Go Teams' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();

    // Review mode suppresses interstitials
    mockIsAdFree = false;
    saveAdSenseConfig({ adsenseReviewMode: true });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });

  it('closes when clicking Continue to page or backdrop, and falls back to HilltopAds offer when Adsterra is off', () => {
    saveAdSenseConfig({ adsterraEnabled: false, hilltopAdsEnabled: true });

    render(
      <MemoryRouter initialEntries={['/']}>
        <NavHarness />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Go Standings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Go Live' }));
    expect(screen.getByRole('link', { name: /Visit Partner/i })).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Continue to page' }));
    expect(screen.queryByTestId('route-interstitial-ad')).toBeNull();
  });
});
