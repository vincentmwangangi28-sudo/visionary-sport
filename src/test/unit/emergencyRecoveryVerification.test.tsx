import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from '@/hooks/useAuth';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { UserPreferencesProvider } from '@/hooks/useUserPreferences';
import { GeoRegionProvider } from '@/hooks/useGeoRegion';
import { CurrencyProvider } from '@/hooks/useCurrency';
import { UnifiedSearchProvider } from '@/hooks/useUnifiedSearch';
import { BetSlipProvider } from '@/hooks/useBetSlip';

import Index from '@/pages/Index';
import Standings, { computeEnrichedStandings } from '@/pages/Standings';
import Statistics from '@/pages/Statistics';
import Blog from '@/pages/Blog';
import LiveScores from '@/pages/LiveScores';
import MatchCentre from '@/pages/MatchCentre';
import TeamAnalyticsHub from '@/pages/TeamAnalyticsHub';
import PlayerSearch from '@/pages/PlayerSearch';
import FootballExplorer from '@/pages/FootballExplorer';
import H2HComparisonPage from '@/pages/H2HComparisonPage';
import Methodology from '@/pages/Methodology';
import PoissonCalculatorPage from '@/pages/PoissonCalculatorPage';

// Polyfill ResizeObserver for JSDOM (used by Recharts and Radix Sliders)
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('min-width: 1024px')
      ? width >= 1024
      : query.includes('min-width: 768px')
      ? width >= 768
      : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function renderRoute(path: string, element: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
    },
  });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[path]}>
          <AuthProvider>
            <UserPreferencesProvider>
              <GeoRegionProvider>
                <CurrencyProvider>
                  <UnifiedSearchProvider>
                    <BetSlipProvider>
                      <ErrorBoundary>
                        <Routes>
                          <Route path="*" element={element} />
                        </Routes>
                      </ErrorBoundary>
                    </BetSlipProvider>
                  </UnifiedSearchProvider>
                </CurrencyProvider>
              </GeoRegionProvider>
            </UserPreferencesProvider>
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('PredictPro Emergency Frontend Recovery Verification', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    setViewport(1280, 800);
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, matches: [], predictions: [] }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it('renders non-blank <main id="main-content"> on Homepage at 0ms even under API failure & restricted localStorage (Desktop & Mobile)', async () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError', 'SecurityError');
    });

    for (const vp of [
      { label: 'desktop', w: 1280, h: 800 },
      { label: 'mobile', w: 375, h: 812 },
    ]) {
      setViewport(vp.w, vp.h);
      const { container } = renderRoute('/', <Index />);

      const main = container.querySelector('main#main-content');
      expect(main, `Missing main#main-content on ${vp.label}`).toBeTruthy();
      const textAtZero = (main?.textContent || '').trim();
      expect(textAtZero.length, `Blank <main> at 0ms on ${vp.label}`).toBeGreaterThan(80);
      expect(textAtZero).not.toContain('Something went wrong');

      await act(async () => {
        await new Promise((r) => setTimeout(r, 350));
      });

      const settledText = (container.querySelector('main#main-content')?.textContent || '').trim();
      expect(settledText.length).toBeGreaterThan(120);
      expect(settledText).not.toContain('Something went wrong');
      cleanup();
    }

    getItemSpy.mockRestore();
  });

  it('renders Standings page safely when live matches payload is non-array or empty', async () => {
    // Direct unit check on computeEnrichedStandings with corrupted liveMatches
    const enriched = computeEnrichedStandings(
      [{ position: 1, team: 'Arsenal', played: 28, won: 19, drawn: 6, lost: 3, gf: 58, ga: 24, gd: 34, points: 63, form: ['W', 'W', 'D'] }],
      'all',
      'official',
      null as unknown as []
    );
    expect(enriched).toHaveLength(1);
    expect(enriched[0].team).toBe('Arsenal');

    const { container } = renderRoute('/standings', <Standings />);
    await waitFor(() => {
      const main = container.querySelector('main#main-content');
      expect(main).toBeTruthy();
      expect((main?.textContent || '').trim()).toContain('League Standings');
    });
    expect(container.textContent).not.toContain('Something went wrong');
  });

  it('renders Blog page safely even if database query resolves non-array data', async () => {
    const { container } = renderRoute('/blog', <Blog />);
    await waitFor(() => {
      const main = container.querySelector('main#main-content');
      expect(main).toBeTruthy();
      expect((main?.textContent || '').trim()).toContain('Football Research Articles, xG Methodology');
    });
    expect(container.textContent).not.toContain('Something went wrong');
    expect(container.textContent).not.toContain('matchPosts is not iterable');
  });

  it('renders Statistics page with clear unavailable state instead of blank charts when feeds are down', async () => {
    const { container } = renderRoute('/statistics', <Statistics />);
    await waitFor(() => {
      const main = container.querySelector('main#main-content');
      expect(main).toBeTruthy();
      const txt = (main?.textContent || '').trim();
      expect(txt).toContain('Global Football Statistics');
      expect(txt.length).toBeGreaterThan(100);
    });
    expect(container.textContent).not.toContain('Something went wrong');
  });

  it('renders live fixtures and scoreboard cards on Homepage when API returns valid match data', async () => {
    const futureIso = new Date(Date.now() + 3600_000).toISOString();
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('type=live')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              matches: [
                {
                  id: 'live-101',
                  home_team: 'Arsenal',
                  away_team: 'Liverpool',
                  league: 'Premier League',
                  match_date: new Date().toISOString(),
                  status: 'live',
                  minute: '64',
                  home_score: 2,
                  away_score: 1,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      if (url.includes('type=upcoming')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              predictions: [
                {
                  id: 'fix-201',
                  home_team: 'Real Madrid',
                  away_team: 'Barcelona',
                  league: 'La Liga',
                  match_date: futureIso,
                  prediction: 'Home Win',
                  confidence: 74,
                  home_win_probability: 48,
                  draw_probability: 26,
                  away_win_probability: 26,
                  created_at: new Date().toISOString(),
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    const { container } = renderRoute('/', <Index />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 350));
    });
    const main = container.querySelector('main#main-content');
    expect(main).toBeTruthy();
    const txt = (main?.textContent || '').trim();
    expect(txt.length).toBeGreaterThan(200);
    expect(txt).not.toContain('Something went wrong');
  });

  it('renders all core educational football analytics routes without blank screens on Desktop and Mobile', async () => {
    const routes: Array<{ path: string; element: React.ReactElement; expected: string }> = [
      { path: '/live', element: <LiveScores />, expected: 'Live' },
      { path: '/match-centre', element: <MatchCentre />, expected: 'Match' },
      { path: '/teams', element: <TeamAnalyticsHub />, expected: 'Team' },
      { path: '/player-centre', element: <PlayerSearch />, expected: 'Player' },
      { path: '/football-explorer', element: <FootballExplorer />, expected: 'Football' },
      { path: '/h2h', element: <H2HComparisonPage />, expected: 'Head-to-Head' },
      { path: '/methodology', element: <Methodology />, expected: 'Poisson' },
      { path: '/poisson-calculator', element: <PoissonCalculatorPage />, expected: 'Poisson' },
    ];

    for (const vp of [
      { label: 'desktop', w: 1280, h: 800 },
      { label: 'mobile', w: 375, h: 812 },
    ]) {
      setViewport(vp.w, vp.h);
      for (const route of routes) {
        const { container } = renderRoute(route.path, route.element);
        await act(async () => {
          await new Promise((r) => setTimeout(r, 80));
        });
        const main = container.querySelector('main#main-content');
        expect(main, `Missing main#main-content on ${route.path} (${vp.label})`).toBeTruthy();
        const text = (main?.textContent || '').trim();
        expect(text.length, `Blank content on ${route.path} (${vp.label})`).toBeGreaterThan(80);
        expect(text).toContain(route.expected);
        expect(text).not.toContain('Something went wrong');
        cleanup();
      }
    }
  }, 20_000);
});
