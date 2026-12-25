import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { AdminSeoPageSpeedTab } from '@/components/admin/AdminSeoPageSpeedTab';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'admin-1' },
    session: { access_token: 'mock-admin-token' },
  }),
}));

const MOCK_PSI_RESPONSE = {
  success: true,
  source: 'google_pagespeed_v5_live' as const,
  reportId: 'ysdzesjvw2',
  reportUrl: 'https://pagespeed.web.dev/analysis/https-www-predictpro-guru/ysdzesjvw2?form_factor=mobile',
  targetUrl: 'https://www.predictpro.guru/',
  activeStrategy: 'mobile' as const,
  timestamp: new Date().toISOString(),
  mobile: {
    strategy: 'mobile' as const,
    reportId: 'ysdzesjvw2',
    reportUrl: 'https://pagespeed.web.dev/analysis/https-www-predictpro-guru/ysdzesjvw2?form_factor=mobile',
    analyzedUrl: 'https://www.predictpro.guru/',
    fetchedAt: new Date().toISOString(),
    environment: 'Emulated Moto G Power · Slow 4G',
    scores: { performance: 98, accessibility: 100, bestPractices: 96, seo: 100 },
    metrics: [
      { id: 'lcp' as const, label: 'Largest Contentful Paint', shortLabel: 'LCP', displayValue: '1.4 s', numericValue: 1400, unit: 's' as const, score: 98, status: 'good' as const, thresholdGood: '≤ 2.5 s' },
      { id: 'cls' as const, label: 'Cumulative Layout Shift', shortLabel: 'CLS', displayValue: '0.020', numericValue: 0.02, unit: 'unitless' as const, score: 100, status: 'good' as const, thresholdGood: '≤ 0.10' },
      { id: 'inp' as const, label: 'Interaction to Next Paint', shortLabel: 'INP', displayValue: '240 ms', numericValue: 240, unit: 'ms' as const, score: 70, status: 'needs-improvement' as const, thresholdGood: '≤ 200 ms' },
    ],
    bundleBreakdown: [
      { chunk: 'assets/index.js', rawSizeKb: 220, gzipSizeKb: 60, loadPhase: 'Critical Initial' as const },
    ],
    appliedOptimizations: [
      {
        id: 'opt-1',
        title: 'Critical Path Cleanup',
        category: 'LCP & Critical Path' as const,
        status: 'optimized' as const,
        savings: '300 ms LCP',
        implementationDetail: 'Deferred non-critical overlays.',
      },
      {
        id: 'opt-2',
        title: 'Canonical & Schema Tags',
        category: 'SEO & Accessibility' as const,
        status: 'passed' as const,
        savings: '100/100 SEO',
        implementationDetail: 'Emits JSON-LD and canonical links.',
      },
    ],
  },
  desktop: {
    strategy: 'desktop' as const,
    reportId: 'ysdzesjvw2',
    reportUrl: 'https://pagespeed.web.dev/analysis/https-www-predictpro-guru/ysdzesjvw2?form_factor=desktop',
    analyzedUrl: 'https://www.predictpro.guru/',
    fetchedAt: new Date().toISOString(),
    environment: 'Emulated Desktop · Broadband',
    scores: { performance: 100, accessibility: 100, bestPractices: 100, seo: 100 },
    metrics: [
      { id: 'lcp' as const, label: 'Largest Contentful Paint', shortLabel: 'LCP', displayValue: '0.6 s', numericValue: 600, unit: 's' as const, score: 100, status: 'good' as const, thresholdGood: '≤ 1.2 s' },
    ],
    bundleBreakdown: [
      { chunk: 'assets/index.js', rawSizeKb: 220, gzipSizeKb: 60, loadPhase: 'Critical Initial' as const },
    ],
    appliedOptimizations: [
      {
        id: 'opt-1',
        title: 'Critical Path Cleanup',
        category: 'LCP & Critical Path' as const,
        status: 'optimized' as const,
        savings: '300 ms LCP',
        implementationDetail: 'Deferred non-critical overlays.',
      },
    ],
  },
};

const todayKey = new Date().toISOString().slice(0, 10);

const MOCK_ANALYTICS_RESPONSE = {
  success: true,
  summary: {
    totals: {
      homepage_view: 42,
      match_centre_view: 18,
      team_profile_view: 6,
      player_profile_view: 3,
      competition_view: 9,
      article_view: 12,
      beyond_scoreline_view: 4,
      search_query: 11,
      favourite_add: 7,
      pwa_prompt_shown: 5,
      pwa_install_accepted: 2,
      ad_requested: 0,
      ad_filled: 0,
      ad_unfilled: 0,
      ad_fallback: 0,
      ad_viewable: 0,
    },
    totalEvents: 119,
    dailyCounts: {
      [todayKey]: {
        homepage_view: 42,
        match_centre_view: 18,
        search_query: 11,
      },
    },
    topCategories: {
      premier_league: 19,
      sidebar_300x250: 50,
    },
    lastUpdated: new Date().toISOString(),
  },
};

describe('AdminSeoPageSpeedTab', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (input: string) => {
        if (input.includes('/api/pagespeed-insights')) {
          return { ok: true, json: async () => MOCK_PSI_RESPONSE };
        }
        if (input.includes('/api/analytics/summary')) {
          return { ok: true, json: async () => MOCK_ANALYTICS_RESPONSE };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders Lighthouse scores, Core Web Vitals, strategy switcher, and organic traffic KPIs', async () => {
    const { findByText, getByRole, getByTestId, queryByText } = render(<AdminSeoPageSpeedTab />);

    expect(getByTestId('admin-seo-pagespeed-dashboard')).toBeTruthy();
    expect(await findByText('Live PSI v5 API')).toBeTruthy();
    expect(await findByText('1.4 s')).toBeTruthy();
    expect(await findByText('Needs Work')).toBeTruthy();
    expect(await findByText('94')).toBeTruthy(); // total content views
    expect(await findByText('premier_league')).toBeTruthy();
    expect(queryByText('sidebar_300x250')).toBeNull(); // ad slot keys filtered out of SEO categories

    fireEvent.click(getByRole('button', { name: 'Desktop' }));
    expect(await findByText('0.6 s')).toBeTruthy();

    fireEvent.click(getByRole('button', { name: 'Mobile' }));
    fireEvent.click(getByRole('button', { name: 'SEO & Accessibility' }));
    expect(await findByText('Canonical & Schema Tags')).toBeTruthy();
    expect(queryByText('Critical Path Cleanup')).toBeNull();
  });

  it('triggers a targeted URL audit when clicking a preset route', async () => {
    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    const { getByRole } = render(<AdminSeoPageSpeedTab />);

    fireEvent.click(getByRole('button', { name: 'BTTS' }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) =>
          String(url).includes('url=https%3A%2F%2Fwww.predictpro.guru%2Fbtts')
        )
      ).toBe(true);
    });
  });
});
