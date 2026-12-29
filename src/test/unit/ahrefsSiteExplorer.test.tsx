import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  handleAhrefsSiteExplorerRequest,
  resetAhrefsSiteExplorerCacheForTests,
} from '@/server/ahrefsSiteExplorerHandler';
import ahrefsRouteHandler from '@/api/ahrefs-analytics';
import { AhrefsSiteExplorerPanel } from '@/components/AhrefsSiteExplorerPanel';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    session: { access_token: 'test-session-token' },
    user: { id: 'admin-1' },
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('Ahrefs Site Explorer v3 Integration', () => {
  const originalKey = process.env.AHREFS_API_KEY;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetAhrefsSiteExplorerCacheForTests();
    delete process.env.AHREFS_API_KEY;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    resetAhrefsSiteExplorerCacheForTests();
    if (originalKey === undefined) {
      delete process.env.AHREFS_API_KEY;
    } else {
      process.env.AHREFS_API_KEY = originalKey;
    }
    globalThis.fetch = originalFetch;
  });

  it('returns missing_credentials with empty data and YOUR_API_KEY cURL commands when AHREFS_API_KEY is unset', async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const params = new URLSearchParams({
      endpoint: 'site-explorer-overview',
      target: 'www.predictpro.guru/',
      date_from: '2015-06-01',
      date_to: '2026-12-29',
      history_grouping: 'daily',
    });

    const result = await handleAhrefsSiteExplorerRequest(params);
    expect(result.statusCode).toBe(200);
    expect(result.success).toBe(false);
    expect(result.configured).toBe(false);
    expect(result.status).toBe('missing_credentials');
    expect(result.metricsHistory).toEqual([]);
    expect(result.pagesHistory).toEqual([]);
    expect(result.keywordsHistory).toEqual([]);
    expect(result.metricsSnapshot).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();

    expect(result.curlCommands.metricsHistory).toContain('metrics-history');
    expect(result.curlCommands.pagesHistory).toContain('pages-history');
    expect(result.curlCommands.keywordsHistory).toContain('keywords-history');
    expect(result.curlCommands.metrics).toContain('/metrics');
    expect(result.curlCommands.metrics).toContain('YOUR_API_KEY');
  });

  it('rejects invalid targets, calendar dates, reversed ranges, groupings, select fields, and endpoints', async () => {
    const cases: Array<Record<string, string>> = [
      { endpoint: 'metrics', target: 'evil.example.com/' },
      { endpoint: 'metrics', target: 'www.predictpro.guru/', date_from: '2026-02-30' },
      {
        endpoint: 'metrics-history',
        target: 'www.predictpro.guru/',
        date_from: '2026-12-29',
        date_to: '2026-01-01',
      },
      {
        endpoint: 'pages-history',
        target: 'www.predictpro.guru/',
        history_grouping: 'hourly',
      },
      {
        endpoint: 'keywords-history',
        target: 'www.predictpro.guru/',
        select: 'date,top3,sql_drop_table',
      },
      {
        endpoint: 'unknown-endpoint',
        target: 'www.predictpro.guru/',
      },
    ];

    for (const query of cases) {
      const res = await handleAhrefsSiteExplorerRequest(new URLSearchParams(query));
      expect(res.statusCode).toBe(400);
      expect(res.success).toBe(false);
      expect(res.status).toBe('validation_error');
    }
  });

  it('fetches and normalizes all 4 Ahrefs Site Explorer v3 endpoints, caches results, and supports refresh=true', async () => {
    process.env.AHREFS_API_KEY = 'ahrefs-secret-test-key-12345';

    const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      expect((init?.headers as Record<string, string>)?.Authorization).toBe(
        'Bearer ahrefs-secret-test-key-12345'
      );

      if (url.includes('/metrics-history?')) {
        return new Response(
          JSON.stringify({
            metrics: [
              { date: '2026-12-28', org_traffic: 420, org_cost: 18500, paid_traffic: 0 },
              { date: '2026-12-29', org_traffic: 465, org_cost: 21000, paid_traffic: 5 },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/pages-history?')) {
        return new Response(
          JSON.stringify({
            pages: [{ date: '2026-12-29', pages: 148 }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/keywords-history?')) {
        return new Response(
          JSON.stringify({
            keywords: [
              {
                date: '2026-12-29',
                top3: 18,
                top4_10: 54,
                top11_20: 92,
                top21_50: 140,
                top51_plus: 210,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.includes('/metrics?')) {
        return new Response(
          JSON.stringify({
            metrics: {
              org_keywords: 514,
              org_keywords_1_3: 18,
              org_traffic: 465,
              org_cost: 21000,
              paid_keywords: 0,
              paid_traffic: 5,
              paid_cost: 0,
              paid_pages: 0,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('Not Found', { status: 404 });
    });

    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const params = new URLSearchParams({
      endpoint: 'site-explorer-overview',
      target: 'www.predictpro.guru/',
      date_from: '2015-06-01',
      date_to: '2026-12-29',
      date: '2026-12-29',
      history_grouping: 'daily',
    });

    const first = await handleAhrefsSiteExplorerRequest(params);
    expect(first.statusCode).toBe(200);
    expect(first.success).toBe(true);
    expect(first.configured).toBe(true);
    expect(first.status).toBe('ok');
    expect(first.cached).toBe(false);
    expect(first.metricsHistory).toHaveLength(2);
    expect(first.pagesHistory).toEqual([{ date: '2026-12-29', pages: 148 }]);
    expect(first.keywordsHistory[0].top3).toBe(18);
    expect(first.metricsSnapshot?.org_keywords).toBe(514);
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    // Ensure key never leaks anywhere in serialized response
    expect(JSON.stringify(first)).not.toContain('ahrefs-secret-test-key-12345');

    // Second call hits cache
    const second = await handleAhrefsSiteExplorerRequest(params);
    expect(second.cached).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    // refresh=true bypasses cache
    params.set('refresh', 'true');
    const refreshed = await handleAhrefsSiteExplorerRequest(params);
    expect(refreshed.cached).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(8);
  });

  it('redacts secret key values if an upstream network error echoes them', async () => {
    process.env.AHREFS_API_KEY = 'super-secret-ahrefs-token-999';

    globalThis.fetch = vi.fn(async () => {
      throw new Error('Upstream failed with Bearer super-secret-ahrefs-token-999');
    }) as unknown as typeof fetch;

    const result = await handleAhrefsSiteExplorerRequest(
      new URLSearchParams({
        endpoint: 'metrics',
        target: 'www.predictpro.guru/',
        date: '2026-12-29',
      })
    );

    expect(result.success).toBe(false);
    expect(result.statusCode).toBe(502);
    expect(JSON.stringify(result)).not.toContain('super-secret-ahrefs-token-999');
  });

  it('routes Site Explorer GET (including date_from + select + target) and POST queries through /api/ahrefs-analytics', async () => {
    const getReq = new Request(
      'https://www.predictpro.guru/api/ahrefs-analytics?date_from=2015-06-01&date_to=2026-12-29&history_grouping=daily&select=date%2Corg_traffic%2Corg_cost%2Cpaid_traffic&target=www.predictpro.guru%2F'
    );
    const getRes = await ahrefsRouteHandler(getReq);
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Cache-Control')).toBe('no-store');
    const getJson = await getRes.json();
    expect(getJson.status).toBe('missing_credentials');
    expect(getJson.endpoint).toBe('site-explorer-overview');
    expect(getJson.curlCommands).toBeDefined();

    const postReq = new Request('https://www.predictpro.guru/api/ahrefs-analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: 'keywords-history',
        target: 'www.predictpro.guru/',
        date_from: '2015-06-01',
        date_to: '2026-12-29',
        history_grouping: 'weekly',
      }),
    });
    const postRes = await ahrefsRouteHandler(postReq);
    expect(postRes.status).toBe(200);
    const postJson = await postRes.json();
    expect(postJson.endpoint).toBe('keywords-history');
    expect(postJson.status).toBe('missing_credentials');
  });

  it('renders AhrefsSiteExplorerPanel setup guidance and cURL drawer with zero API key input boxes', async () => {
    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          success: false,
          configured: false,
          status: 'missing_credentials',
          endpoint: 'site-explorer-overview',
          target: 'www.predictpro.guru/',
          dateFrom: '2015-06-01',
          dateTo: '2026-12-29',
          metricsDate: '2026-12-29',
          historyGrouping: 'daily',
          cached: false,
          fetchedAt: '2026-12-29T12:00:00.000Z',
          latencyMs: 3,
          error: null,
          message: 'Ahrefs API key is not configured on the server.',
          endpointStatus: [],
          metricsHistory: [],
          pagesHistory: [],
          keywordsHistory: [],
          metricsSnapshot: null,
          curlCommands: {
            metricsHistory: 'curl https://api.ahrefs.com/v3/site-explorer/metrics-history YOUR_API_KEY',
            pagesHistory: 'curl https://api.ahrefs.com/v3/site-explorer/pages-history YOUR_API_KEY',
            keywordsHistory: 'curl https://api.ahrefs.com/v3/site-explorer/keywords-history YOUR_API_KEY',
            metrics: 'curl https://api.ahrefs.com/v3/site-explorer/metrics YOUR_API_KEY',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as unknown as typeof fetch;

    const { container } = render(<AhrefsSiteExplorerPanel />);

    await waitFor(() => {
      expect(screen.getByText(/AHREFS_API_KEY Required/i)).toBeTruthy();
    });

    // No API key inputs rendered in UI
    expect(container.querySelectorAll('input').length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /View cURL Setup/i }));
    await waitFor(() => {
      expect(screen.getByText(/Connected Ahrefs API v3 cURL Commands/i)).toBeTruthy();
    });
    expect(screen.getByText(/metrics-history YOUR_API_KEY/i)).toBeTruthy();
    expect(screen.getByText(/pages-history YOUR_API_KEY/i)).toBeTruthy();
    expect(screen.getByText(/keywords-history YOUR_API_KEY/i)).toBeTruthy();
  });
});
