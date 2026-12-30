import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADSTERRA_SITE_ID,
  ADSTERRA_SOCIAL_BAR_SCRIPT_ID,
  ADSTERRA_UNITS,
  acquireNativeBannerOwnership,
  buildAdsterraFrameUrl,
  enqueueAdsterraBanner,
  hardenAdContainerElement,
  isValidAdsterraKey,
  mountAdsterraBannerFrame,
  mountAdsterraNativeBanner,
  mountAdsterraSocialBar,
  releaseNativeBannerOwnership,
  resetAdsterraQueueForTests,
  unmountAdsterraSocialBar,
} from '@/services/adsterraService';
import { saveAdSenseConfig } from '@/services/adsenseService';
import { isAllowedScriptUrl } from '@/lib/trustedTypes';
import {
  AdBannerCardFooter,
  AdBannerFluid,
  AdBannerHorizontal,
  AdBannerInFeed,
  AdBannerMobile,
  AdBannerRect,
  AdBannerSidebar,
  AdBannerSkyscraper,
} from '@/components/AdBanner';

let mockIsPremium = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isPremium: mockIsPremium,
  }),
}));

describe('Adsterra Monetization Integration & CSP/Trusted Types', () => {
  beforeEach(() => {
    mockIsPremium = false;
    localStorage.removeItem('predictpro_adsense_config_v1');
    saveAdSenseConfig({ adsterraEnabled: true });
    resetAdsterraQueueForTests();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1280,
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem('predictpro_adsense_config_v1');
    vi.restoreAllMocks();
  });

  it('registers exact Adsterra site ID, unit IDs, keys, and script URLs', () => {
    expect(ADSTERRA_SITE_ID).toBe('6285777');
    expect(ADSTERRA_UNITS.banner300x250).toEqual({
      unitId: '32898855',
      key: '7e4b11434949d7518642d25add10d0a0',
      width: 300,
      height: 250,
      scriptUrl: 'https://czernik.org/22/7e4b11434949d7518642d25add10d0a0',
    });
    expect(ADSTERRA_UNITS.nativeBanner).toEqual({
      unitId: '32898854',
      key: 'ce1c9b0e4ade876daf61d78f97e175f1',
      containerId: 'container-ce1c9b0e4ade876daf61d78f97e175f1',
      scriptUrl: 'https://czernik.org/21/ce1c9b0e4ade876daf61d78f97e175f1',
    });
    expect(ADSTERRA_UNITS.banner728x90).toEqual({
      unitId: '32898856',
      key: 'c88df9f00bbdee55b709d35c2312f74b',
      width: 728,
      height: 90,
      scriptUrl: 'https://czernik.org/22/c88df9f00bbdee55b709d35c2312f74b',
    });
    expect(ADSTERRA_UNITS.banner468x60).toEqual({
      unitId: '',
      key: '1529312ec454deaa336240773152e309',
      width: 468,
      height: 60,
      scriptUrl: 'https://czernik.org/22/1529312ec454deaa336240773152e309',
    });
    expect(ADSTERRA_UNITS.banner320x50).toEqual({
      unitId: '',
      key: '84186b1151060fbf91be867c277ad859',
      width: 320,
      height: 50,
      scriptUrl: 'https://czernik.org/22/84186b1151060fbf91be867c277ad859',
    });
    expect(ADSTERRA_UNITS.banner160x300).toEqual({
      unitId: '',
      key: '595243afb535fa51d9d0c6f8f08472f2',
      width: 160,
      height: 300,
      scriptUrl: 'https://czernik.org/22/595243afb535fa51d9d0c6f8f08472f2',
    });
    expect(ADSTERRA_UNITS.banner160x600).toEqual({
      unitId: '',
      key: 'f9538c4e7d44e500d43d61d9abefb97b',
      width: 160,
      height: 600,
      scriptUrl: 'https://czernik.org/22/f9538c4e7d44e500d43d61d9abefb97b',
    });
    expect(ADSTERRA_UNITS.socialBar).toEqual({
      unitId: '',
      key: '377dd588ca789fd97ea84577f2beb73f',
      scriptUrl: 'https://czernik.org/14/377dd588ca789fd97ea84577f2beb73f',
    });
    expect(isValidAdsterraKey('1529312ec454deaa336240773152e309')).toBe(true);
    expect(isValidAdsterraKey('bad-key')).toBe(false);
  });

  it('validates Adsterra HTTPS script URLs in Trusted Types while blocking insecure or unknown hosts', () => {
    expect(isAllowedScriptUrl('https://czernik.org/22/7e4b11434949d7518642d25add10d0a0')).toBe(true);
    expect(isAllowedScriptUrl('https://czernik.org/21/ce1c9b0e4ade876daf61d78f97e175f1')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.czernik.org/invoke.js')).toBe(true);
    expect(isAllowedScriptUrl('http://czernik.org/22/7e4b11434949d7518642d25add10d0a0')).toBe(false);
    expect(isAllowedScriptUrl('https://evil.example/ad.js')).toBe(false);
  });

  it('serializes atOptions script loading cleanly per banner container', async () => {
    const hostA = document.createElement('div');
    const hostB = document.createElement('div');
    document.body.append(hostA, hostB);

    const p1 = enqueueAdsterraBanner(hostA, 'banner728x90');
    const p2 = enqueueAdsterraBanner(hostB, 'banner300x250');

    await waitFor(() => {
      expect(hostA.querySelector('script')).not.toBeNull();
    });
    const scriptA = hostA.querySelector('script')!;
    expect(scriptA.src).toBe('https://czernik.org/22/c88df9f00bbdee55b709d35c2312f74b');
    expect((window as unknown as { atOptions: { key: string } }).atOptions.key).toBe(
      'c88df9f00bbdee55b709d35c2312f74b'
    );
    hostA.appendChild(document.createElement('iframe'));
    scriptA.dispatchEvent(new Event('load'));

    await waitFor(() => {
      expect(hostB.querySelector('script')).not.toBeNull();
    });
    const scriptB = hostB.querySelector('script')!;
    expect(scriptB.src).toBe('https://czernik.org/22/7e4b11434949d7518642d25add10d0a0');
    expect((window as unknown as { atOptions: { key: string } }).atOptions.key).toBe(
      '7e4b11434949d7518642d25add10d0a0'
    );
    scriptB.dispatchEvent(new Event('load'));

    await expect(p1).resolves.toBe('filled');
    await expect(p2).resolves.toBe('unfilled');

    hostA.remove();
    hostB.remove();
  });

  it('renders 728x90 on desktop, 300x250 on mobile/rect, Native Banner container for fluid, and hides for VIP users', async () => {
    const { container, rerender } = render(<AdBannerHorizontal />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('32898856');
    });

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    window.dispatchEvent(new Event('resize'));
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('32898855');
    });

    rerender(<AdBannerSidebar />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-placement')).toBe('sidebar');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('32898855');
      expect(container.textContent).toContain('Partner Spotlight');
    });

    rerender(<AdBannerCardFooter />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-placement')).toBe('card-footer');
    });

    rerender(<AdBannerInFeed feedStyle="compact" />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-placement')).toBe('in-feed');
      expect(el?.getAttribute('data-ad-feed-style')).toBe('compact');
      expect(container.textContent).toContain('Matchday Partner');
      expect(
        document.getElementById('container-ce1c9b0e4ade876daf61d78f97e175f1')
      ).not.toBeNull();
    });

    mockIsPremium = true;
    rerender(<AdBannerHorizontal />);
    expect(container.querySelector('[data-ad-network="adsterra"]')).toBeNull();
  });

  it('hardens injected ad links and iframes against top-window redirects', () => {
    const host = document.createElement('div');
    const link = document.createElement('a');
    link.href = 'https://example.com/offer';
    link.setAttribute('target', '_top');
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts allow-top-navigation allow-top-navigation-by-user-activation');
    host.append(link, iframe);

    hardenAdContainerElement(host);

    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer sponsored');
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts');
  });

  it('allowlists https://czernik.org in CSP across index.html, public/_headers, vercel.json, and apiRouter.ts', () => {
    const root = process.cwd();
    const files = [
      'index.html',
      'public/_headers',
      'vercel.json',
      'src/server/apiRouter.ts',
    ];
    for (const rel of files) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content).toContain('https://czernik.org');
    }
  });

  it('rejects unauthenticated requests to /api/adsterra-stats and validates query params and upstream Adsterra v3 calls', async () => {
    const prevCron = process.env.CRON_SECRET;
    const prevAdsterraKey = process.env.ADSTERRA_API_KEY;
    process.env.CRON_SECRET = 'test-cron-secret-xyz';

    try {
      const { default: adsterraStatsHandler } = await import('@/api/adsterra-stats');
      const { resetAdsterraApiCacheForTests } = await import('@/server/adsterraApiHandler');
      resetAdsterraApiCacheForTests();

      // 1. Unauthenticated request -> 401
      const unauthRes = await adsterraStatsHandler(
        new Request('https://www.predictpro.guru/api/adsterra-stats?action=overview')
      );
      expect(unauthRes.status).toBe(401);
      expect(unauthRes.headers.get('Access-Control-Allow-Origin')).not.toBe('*');

      // 2. Missing server ADSTERRA_API_KEY -> graceful 200 missing_credentials
      delete process.env.ADSTERRA_API_KEY;
      const missingRes = await adsterraStatsHandler(
        new Request('https://www.predictpro.guru/api/adsterra-stats?action=overview', {
          headers: { Authorization: 'Bearer test-cron-secret-xyz' },
        })
      );
      expect(missingRes.status).toBe(200);
      const missingJson = await missingRes.json();
      expect(missingJson.configured).toBe(false);
      expect(missingJson.status).toBe('missing_credentials');

      // 3. Invalid date range -> 400 validation_error
      process.env.ADSTERRA_API_KEY = 'secret-adsterra-token-123';
      const badDateRes = await adsterraStatsHandler(
        new Request('https://www.predictpro.guru/api/adsterra-stats?start_date=bad-date', {
          headers: { Authorization: 'Bearer test-cron-secret-xyz' },
        })
      );
      expect(badDateRes.status).toBe(400);

      // 4. Valid authenticated overview -> passes X-API-Key to api3.adsterratools.com and aggregates totals
      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        expect(headers.get('X-API-Key')).toBe('secret-adsterra-token-123');
        if (url.includes('/placements.json')) {
          return new Response(
            JSON.stringify({
              items: [
                { id: 32898856, domain_id: 6285777, title: '728x90_1' },
                { id: 32898854, domain_id: 6285777, title: 'NativeBanner_1' },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            items: [
              { placement: 32898856, impression: 1200, clicks: 18, revenue: 1.44 },
              { placement: 32898854, impression: 800, clicks: 22, revenue: 0.96 },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      });
      vi.stubGlobal('fetch', fetchMock);

      const okRes = await adsterraStatsHandler(
        new Request('https://www.predictpro.guru/api/adsterra-stats?action=overview&start_date=2026-12-10&finish_date=2026-12-17', {
          headers: { Authorization: 'Bearer test-cron-secret-xyz' },
        })
      );
      expect(okRes.status).toBe(200);
      const okJson = await okRes.json();
      expect(okJson.success).toBe(true);
      expect(okJson.configured).toBe(true);
      expect(okJson.totals.impressions).toBe(2000);
      expect(okJson.totals.clicks).toBe(40);
      expect(okJson.totals.revenue).toBe(2.4);
      expect(okJson.placements).toHaveLength(2);
    } finally {
      vi.unstubAllGlobals();
      if (prevCron === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prevCron;
      if (prevAdsterraKey === undefined) delete process.env.ADSTERRA_API_KEY;
      else process.env.ADSTERRA_API_KEY = prevAdsterraKey;
    }
  });

  it('eagerly loads AdBannerSidebar even when IntersectionObserver has not intersected', async () => {
    const observeMock = vi.fn();
    const disconnectMock = vi.fn();
    class PassiveIntersectionObserver {
      observe = observeMock;
      disconnect = disconnectMock;
      unobserve = vi.fn();
    }
    vi.stubGlobal('IntersectionObserver', PassiveIntersectionObserver);

    try {
      const { container } = render(<AdBannerSidebar />);
      await waitFor(() => {
        const frame = container.querySelector('iframe');
        expect(frame).not.toBeNull();
        expect(frame?.getAttribute('src')).toBe(buildAdsterraFrameUrl('banner300x250'));
        expect(frame?.getAttribute('sandbox')).toBe(
          'allow-scripts allow-popups allow-popups-to-escape-sandbox'
        );
        expect(frame?.getAttribute('sandbox')).not.toContain('allow-same-origin');
        expect(frame?.getAttribute('sandbox')).not.toContain('allow-top-navigation');
        expect(frame?.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
      });
      expect(observeMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps Google AdSense disconnected and respects adsterraEnabled toggle in AdBanner', async () => {
    const { container, rerender } = render(<AdBannerHorizontal />);
    await waitFor(() => {
      const wrapper = container.querySelector('[data-ad-placement="card-footer"]');
      expect(wrapper?.getAttribute('data-ad-network')).toBe('adsterra');
      expect(wrapper?.getAttribute('data-ad-unit-id')).toBe('32898856');
    });
    expect(container.querySelector('ins.adsbygoogle')).toBeNull();

    saveAdSenseConfig({ adsterraEnabled: false });
    rerender(<AdBannerHorizontal />);
    expect(container.querySelector('[data-ad-network="adsterra"]')).toBeNull();
  });

  it('clears stale native markup on SPA remount and settles filled when creative DOM is injected', async () => {
    const containerEl = document.createElement('div');
    containerEl.id = ADSTERRA_UNITS.nativeBanner.containerId;
    const staleChild = document.createElement('div');
    staleChild.textContent = 'Stale previous route creative';
    containerEl.appendChild(staleChild);

    const scriptParent = document.createElement('div');
    document.body.append(containerEl, scriptParent);

    try {
      const promise = mountAdsterraNativeBanner(scriptParent);
      expect(containerEl.childNodes.length).toBe(0);

      const injectedLink = document.createElement('a');
      injectedLink.href = 'https://partner.example/match';
      injectedLink.setAttribute('target', '_top');
      injectedLink.textContent = 'Match Stats Partner';
      containerEl.appendChild(injectedLink);

      await expect(promise).resolves.toBe('filled');
      expect(injectedLink.getAttribute('target')).toBe('_blank');
      expect(injectedLink.getAttribute('rel')).toBe('noopener noreferrer sponsored');
    } finally {
      containerEl.remove();
      scriptParent.remove();
    }
  });

  it('includes preconnect, script preloads, and dns-prefetch for Adsterra and Monetag in index.html without AdSense', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('<link rel="preconnect" href="https://czernik.org"');
    expect(html).toContain('<link rel="preconnect" href="https://nap5k.com"');
    expect(html).toContain('<link rel="preconnect" href="https://5gvci.com"');
    expect(html).toContain('<link rel="preconnect" href="https://quge5.com"');
    expect(html).not.toContain(
      '<link rel="preload" as="script" href="https://nap5k.com/tag.min.js" crossorigin />'
    );
    expect(html).not.toContain(
      '<link rel="preload" as="script" href="https://czernik.org/21/ce1c9b0e4ade876daf61d78f97e175f1" crossorigin />'
    );
    expect(html).toContain('https://czernik.org/22/7e4b11434949d7518642d25add10d0a0');
    expect(html).toContain('https://czernik.org/22/c88df9f00bbdee55b709d35c2312f74b');
    expect(html).toContain('<link rel="dns-prefetch" href="https://czernik.org"');
    expect(html).toContain('<link rel="dns-prefetch" href="https://nap5k.com"');
    expect(html).not.toContain('pagead2.googlesyndication.com');
    expect(html).not.toContain('google-adsense-account');
  });

  it('mounts tablet 468x60, mobile 320x50, skyscrapers (160x300 / 160x600), and Social Bar with VIP/route guards', async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 600,
    });
    const { container, rerender } = render(<AdBannerHorizontal />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('1529312ec454deaa336240773152e309');
    });

    rerender(<AdBannerMobile />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-placement="mobile-strip"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('84186b1151060fbf91be867c277ad859');
    });

    rerender(<AdBannerSkyscraper size="160x300" />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-placement="skyscraper"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('595243afb535fa51d9d0c6f8f08472f2');
    });

    rerender(<AdBannerSkyscraper size="160x600" />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-placement="skyscraper"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('f9538c4e7d44e500d43d61d9abefb97b');
    });

    unmountAdsterraSocialBar();
    expect(mountAdsterraSocialBar({ isExcludedRoute: true })).toBe(false);
    expect(document.getElementById(ADSTERRA_SOCIAL_BAR_SCRIPT_ID)).toBeNull();
    expect(mountAdsterraSocialBar({ isAdFree: true })).toBe(false);
    expect(document.getElementById(ADSTERRA_SOCIAL_BAR_SCRIPT_ID)).toBeNull();
    expect(mountAdsterraSocialBar({ isAdFree: false, isExcludedRoute: false })).toBe(true);
    const barScript = document.getElementById(
      ADSTERRA_SOCIAL_BAR_SCRIPT_ID
    ) as HTMLScriptElement | null;
    expect(barScript?.src).toBe('https://czernik.org/14/377dd588ca789fd97ea84577f2beb73f');
    unmountAdsterraSocialBar();
    expect(document.getElementById(ADSTERRA_SOCIAL_BAR_SCRIPT_ID)).toBeNull();
  });

  it('prevents duplicate Native Banner container IDs and falls back secondary in-feed slots to isolated iframes', async () => {
    expect(acquireNativeBannerOwnership('slot-a')).toBe(true);
    expect(acquireNativeBannerOwnership('slot-b')).toBe(false);
    releaseNativeBannerOwnership('slot-a');
    expect(acquireNativeBannerOwnership('slot-b')).toBe(true);
    releaseNativeBannerOwnership('slot-b');

    const { container } = render(
      <div>
        <AdBannerInFeed feedStyle="card" />
        <AdBannerInFeed feedStyle="card" />
      </div>
    );

    await waitFor(() => {
      const nativeContainers = container.querySelectorAll(
        `#${ADSTERRA_UNITS.nativeBanner.containerId}`
      );
      expect(nativeContainers.length).toBe(1);
      const fallbackFrames = container.querySelectorAll('iframe[data-adsterra-unit]');
      expect(fallbackFrames.length).toBe(1);
    });
  });

  it('pins iframe postMessage fill detection to exact iframe.contentWindow and ships isolated /adsterra-frame.html CSP', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    try {
      const fillPromise = mountAdsterraBannerFrame(host, 'banner728x90');
      const frame = host.querySelector('iframe')!;
      expect(frame).not.toBeNull();

      // Spoofed message from wrong source must be ignored
      window.dispatchEvent(
        new MessageEvent('message', {
          source: window,
          data: { type: 'predictpro:ad-frame-status', unit: 'banner728x90', status: 'filled' },
        })
      );

      // Valid message from exact iframe.contentWindow resolves filled
      window.dispatchEvent(
        new MessageEvent('message', {
          source: frame.contentWindow,
          data: { type: 'predictpro:ad-frame-status', unit: 'banner728x90', status: 'filled' },
        })
      );

      await expect(fillPromise).resolves.toBe('filled');
    } finally {
      host.remove();
    }

    const root = process.cwd();
    const frameHtml = fs.readFileSync(path.join(root, 'public/adsterra-frame.html'), 'utf8');
    const frameJs = fs.readFileSync(path.join(root, 'public/adsterra-frame.js'), 'utf8');
    expect(frameHtml).toContain('/adsterra-frame.js');
    expect(frameJs).toContain('document.write');
    expect(frameJs).toContain('https://czernik.org/22/7e4b11434949d7518642d25add10d0a0');

    for (const rel of ['public/_headers', 'vercel.json', 'src/server/apiRouter.ts']) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content).toContain('/adsterra-frame.html');
      expect(content).toContain("base-uri 'none'");
    }
  });
});
