import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, act } from '@testing-library/react';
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
import { buildSafeChartCss, sanitizeChartColor } from '@/components/ui/chart';
import { safeJsonLd } from '@/lib/safeJsonLd';
import { isAllowedScriptUrl, sanitizeTrustedHtml } from '@/lib/trustedTypes';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

function setMobileViewport(width = 375, height = 812) {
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

function renderHomepage() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
    },
  });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/']}>
          <AuthProvider>
            <UserPreferencesProvider>
              <GeoRegionProvider>
                <CurrencyProvider>
                  <UnifiedSearchProvider>
                    <BetSlipProvider>
                      <ErrorBoundary>
                        <Routes>
                          <Route path="*" element={<Index />} />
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

describe('Lighthouse Audit Repair, Accessibility Tree & Security Hardening Verification', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    setMobileViewport(375, 812);
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, matches: [], predictions: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it('renders mobile homepage with <h1> inside <main id="main-content">, zero nested interactives, and accessible button names', async () => {
    const { container } = renderHomepage();

    await act(async () => {
      await new Promise((r) => setTimeout(r, 250));
    });

    const main = container.querySelector('main#main-content');
    expect(main).toBeTruthy();

    const h1 = main?.querySelector('h1');
    expect(h1).toBeTruthy();
    expect((h1?.textContent || '').trim().length).toBeGreaterThan(5);

    const nestedInteractives = container.querySelectorAll(
      'button button, a button, button a, [role="button"] button, button [role="button"]'
    );
    expect(nestedInteractives.length).toBe(0);

    const buttons = Array.from(container.querySelectorAll('button'));
    expect(buttons.length).toBeGreaterThan(0);

    const unnamedButtons = buttons.filter((btn) => {
      const ariaLabel = (btn.getAttribute('aria-label') || '').trim();
      const ariaLabelledBy = (btn.getAttribute('aria-labelledby') || '').trim();
      const title = (btn.getAttribute('title') || '').trim();
      const text = (btn.textContent || '').trim();
      return !ariaLabel && !ariaLabelledBy && !title && !text;
    });
    expect(unnamedButtons).toHaveLength(0);
  });

  it('rejects CSS breakout payloads in ChartStyle while preserving valid theme CSS variables', () => {
    expect(sanitizeChartColor('red; } body { background: url(javascript:alert(1))')).toBeNull();
    expect(sanitizeChartColor('expression(alert(1))')).toBeNull();
    expect(sanitizeChartColor('#10b981')).toBe('#10b981');
    expect(sanitizeChartColor('hsl(var(--primary))')).toBeNull();
    expect(sanitizeChartColor('var(--primary)')).toBe('var(--primary)');
    expect(sanitizeChartColor('hsl(142, 71%, 45%)')).toBe('hsl(142, 71%, 45%)');

    const safeCss = buildSafeChartCss('chart-test" onclick="alert(1)', {
      safeSeries: { color: '#10b981' },
      maliciousSeries: { color: 'red; } * { color: url(javascript:alert(1)); }' },
      'bad;key': { color: '#ef4444' },
    });

    expect(safeCss).toContain('[data-chart="chart"]');
    expect(safeCss).toContain('--color-safeSeries: #10b981;');
    expect(safeCss).not.toContain('onclick');
    expect(safeCss).not.toContain('javascript:');
    expect(safeCss).not.toContain('maliciousSeries');
    expect(safeCss).not.toContain('bad;key');
  });

  it('escapes HTML breakout characters inside JSON-LD payloads and validates Trusted Types policies', () => {
    const serialized = safeJsonLd({
      headline: '</script><script>alert(1)</script> & Analysis',
    });
    expect(serialized).not.toContain('</script>');
    expect(serialized).not.toContain('<');
    expect(serialized).not.toContain('>');
    expect(JSON.parse(serialized).headline).toBe('</script><script>alert(1)</script> & Analysis');

    expect(isAllowedScriptUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedScriptUrl('https://evil.example/payload.js')).toBe(false);
    expect(isAllowedScriptUrl('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1375386376692976')).toBe(false);
    expect(isAllowedScriptUrl('https://czernik.org/22/7e4b11434949d7518642d25add10d0a0')).toBe(true);
    expect(isAllowedScriptUrl('https://nap5k.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('/assets/index-abc123.js')).toBe(true);

    const sanitizedHtml = sanitizeTrustedHtml('<div onclick="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">x</a></div>');
    expect(sanitizedHtml).not.toContain('<script');
    expect(sanitizedHtml).not.toContain('onclick=');
    expect(sanitizedHtml).not.toContain('javascript:');
    expect(sanitizeTrustedHtml('<script></script>')).toBe('<script></script>');
    expect(sanitizeTrustedHtml('<script src="https://evil.example/a.js"></script>')).toBe('');
  });

  it('enforces CSP parity across index.html, public/_headers, vercel.json, and apiRouter.ts', () => {
    const root = process.cwd();
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const headersFile = fs.readFileSync(path.join(root, 'public/_headers'), 'utf8');
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const apiRouterTs = fs.readFileSync(path.join(root, 'src/server/apiRouter.ts'), 'utf8');

    const metaMatch = indexHtml.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    expect(metaMatch).toBeTruthy();
    const metaCsp = metaMatch?.[1] || '';

    const headersMatch = headersFile.match(/Content-Security-Policy:\s*(.+)/);
    expect(headersMatch).toBeTruthy();
    const publicHeadersCsp = headersMatch?.[1]?.trim() || '';

    const catchAllRule = vercelConfig.headers?.find((h) => h.source === '/(.*)');
    const vercelCsp = catchAllRule?.headers.find((h) => h.key === 'Content-Security-Policy')?.value || '';
    const prodCspMatch = apiRouterTs.match(/export const PRODUCTION_CSP = \[([\s\S]*?)\]\.join\('; '\)/);
    expect(prodCspMatch).toBeTruthy();
    const apiRouterProdCsp = prodCspMatch?.[1] || '';

    expect(metaCsp).not.toContain("'unsafe-eval'");
    expect(metaCsp).not.toContain('frame-ancestors');
    expect(metaCsp).toContain("object-src 'none'");
    expect(metaCsp).toContain("base-uri 'self'");
    expect(metaCsp).toContain("require-trusted-types-for 'script'");

    for (const httpCsp of [publicHeadersCsp, vercelCsp, apiRouterProdCsp]) {
      expect(httpCsp).not.toContain("'unsafe-eval'");
      expect(httpCsp).toContain("object-src 'none'");
      expect(httpCsp).toContain("base-uri 'self'");
      expect(httpCsp).toContain("frame-ancestors 'self'");
      expect(httpCsp).toContain("require-trusted-types-for 'script'");
    }

    expect(apiRouterTs).not.toContain("http: data:");
    expect(apiRouterTs).not.toContain("wss: ws:");
  });

  it('decouples server cronScheduler and @google/genai from the client footballDataEngine module', () => {
    const engineCode = fs.readFileSync(
      path.join(process.cwd(), 'src/server/footballDataEngine.ts'),
      'utf8'
    );
    expect(engineCode).not.toContain('./cronScheduler');
    expect(engineCode).not.toContain('@google/genai');
  });
});
