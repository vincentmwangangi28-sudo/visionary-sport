import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  MONETAG_MULTITAG_SCRIPT_ID,
  MONETAG_MULTITAG_SCRIPT_URL,
  MONETAG_MULTITAG_ZONE_ID,
  MONETAG_NAVIGATION_GUARD_ACTIVE,
  MONETAG_POPUNDER_DISABLED,
  MONETAG_POPUPS_AND_REDIRECTS_DISABLED,
  MONETAG_SW_DOMAIN,
  MONETAG_SW_ZONE_ID,
  MONETAG_TAG_12512790_SCRIPT_ID,
  MONETAG_TAG_12512790_SCRIPT_URL,
  MONETAG_TAG_12512790_ZONE_ID,
  MONETAG_TAG_12557959_SCRIPT_ID,
  MONETAG_TAG_12557959_SCRIPT_URL,
  MONETAG_TAG_12557959_ZONE_ID,
  MONETAG_TAG_12557967_SCRIPT_ID,
  MONETAG_TAG_12557967_SCRIPT_URL,
  MONETAG_TAG_12557967_ZONE_ID,
  MONETAG_VIGNETTE_12557973_SCRIPT_ID,
  MONETAG_VIGNETTE_12557973_SCRIPT_URL,
  MONETAG_VIGNETTE_12557973_ZONE_ID,
  MONETAG_VIGNETTE_12557974_SCRIPT_ID,
  MONETAG_VIGNETTE_12557974_SCRIPT_URL,
  MONETAG_VIGNETTE_12557974_ZONE_ID,
  MONETAG_VIGNETTE_12557975_SCRIPT_ID,
  MONETAG_VIGNETTE_12557975_SCRIPT_URL,
  MONETAG_VIGNETTE_12557975_ZONE_ID,
  MONETAG_INPAGE_ROTATION_INTERVAL_MS,
  MONETAG_VIGNETTE_COOLDOWN_MS,
  MONETAG_VIGNETTE_INITIAL_DELAY_MS,
  MONETAG_VIGNETTE_ORGANIC_DELAY_MS,
  getMonetagVignetteSchedule,
  hardenMonetagExternalNodes,
  isMonetagExcludedRoute,
  mountMonetagMultitag,
  recordMonetagVignetteMounted,
  resolveActiveMonetagInPageZone,
  unmountMonetagMultitag,
} from '@/services/monetagService';
import { saveAdSenseConfig } from '@/services/adsenseService';
import { MonetagMultitag } from '@/components/MonetagMultitag';
import { isAllowedScriptUrl } from '@/lib/trustedTypes';

let mockIsPremium = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isPremium: mockIsPremium,
  }),
}));

describe('Dual-Network Monetag Integration & Non-Redirecting Navigation Guard', () => {
  beforeEach(() => {
    mockIsPremium = false;
    localStorage.removeItem('predictpro_adsense_config_v1');
    sessionStorage.clear();
    unmountMonetagMultitag();
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem('predictpro_adsense_config_v1');
    unmountMonetagMultitag();
    vi.restoreAllMocks();
  });

  it('registers exact Monetag identifiers and enables non-redirecting navigation guard', () => {
    expect(MONETAG_MULTITAG_ZONE_ID).toBe('325033');
    expect(MONETAG_MULTITAG_SCRIPT_URL).toBe('https://quge5.com/88/tag.min.js');
    expect(MONETAG_TAG_12512790_ZONE_ID).toBe('12512790');
    expect(MONETAG_TAG_12512790_SCRIPT_URL).toBe('https://nap5k.com/tag.min.js');
    expect(MONETAG_TAG_12557959_ZONE_ID).toBe('12557959');
    expect(MONETAG_TAG_12557959_SCRIPT_URL).toBe('https://nap5k.com/tag.min.js');
    expect(MONETAG_TAG_12557967_ZONE_ID).toBe('12557967');
    expect(MONETAG_TAG_12557967_SCRIPT_URL).toBe('https://5gvci.com/act/files/tag.min.js?z=12557967');
    expect(MONETAG_VIGNETTE_12557973_ZONE_ID).toBe('12557973');
    expect(MONETAG_VIGNETTE_12557973_SCRIPT_URL).toBe('https://n6wxm.com/vignette.min.js');
    expect(MONETAG_VIGNETTE_12557974_ZONE_ID).toBe('12557974');
    expect(MONETAG_VIGNETTE_12557974_SCRIPT_URL).toBe('https://n6wxm.com/vignette.min.js');
    expect(MONETAG_VIGNETTE_12557975_ZONE_ID).toBe('12557975');
    expect(MONETAG_VIGNETTE_12557975_SCRIPT_URL).toBe('https://n6wxm.com/vignette.min.js');
    expect(MONETAG_SW_DOMAIN).toBe('5gvci.com');
    expect(MONETAG_SW_ZONE_ID).toBe(12512698);
    expect(MONETAG_POPUNDER_DISABLED).toBe(true);
    expect(MONETAG_POPUPS_AND_REDIRECTS_DISABLED).toBe(true);
    expect(MONETAG_NAVIGATION_GUARD_ACTIVE).toBe(true);
  });

  it('excludes admin, auth, dashboard, preferences, and audit routes cleanly', () => {
    expect(isMonetagExcludedRoute('/admin')).toBe(true);
    expect(isMonetagExcludedRoute('/admin/system-health')).toBe(true);
    expect(isMonetagExcludedRoute('/auth')).toBe(true);
    expect(isMonetagExcludedRoute('/dashboard')).toBe(true);
    expect(isMonetagExcludedRoute('/preferences')).toBe(true);
    expect(isMonetagExcludedRoute('/')).toBe(false);
    expect(isMonetagExcludedRoute('/live')).toBe(false);
    expect(isMonetagExcludedRoute('/standings')).toBe(false);
  });

  it('mounts Monetag zone 12512790 on public routes, unmounts on excluded routes/VIP, and wires App.tsx', async () => {
    expect(mountMonetagMultitag({ pathname: '/admin' })).toBe(false);
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();

    expect(mountMonetagMultitag({ pathname: '/', isAdFree: true })).toBe(false);
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();

    expect(mountMonetagMultitag({ pathname: '/', isAdFree: false })).toBe(true);
    const mountedScript = document.getElementById(
      MONETAG_TAG_12512790_SCRIPT_ID
    ) as HTMLScriptElement | null;
    expect(mountedScript).not.toBeNull();
    expect(mountedScript?.src).toBe('https://nap5k.com/tag.min.js');
    expect(mountedScript?.dataset.zone).toBe('12512790');

    const tag12557959 = document.getElementById(MONETAG_TAG_12557959_SCRIPT_ID) as HTMLScriptElement | null;
    expect(tag12557959?.src).toBe('https://nap5k.com/tag.min.js');
    expect(tag12557959?.dataset.zone).toBe('12557959');

    const tag12557967 = document.getElementById(MONETAG_TAG_12557967_SCRIPT_ID) as HTMLScriptElement | null;
    expect(tag12557967?.src).toBe('https://5gvci.com/act/files/tag.min.js?z=12557967');
    expect(tag12557967?.dataset.cfasync).toBe('false');

    const vig12557973 = document.getElementById(MONETAG_VIGNETTE_12557973_SCRIPT_ID) as HTMLScriptElement | null;
    expect(vig12557973?.src).toBe('https://n6wxm.com/vignette.min.js');
    expect(vig12557973?.dataset.zone).toBe('12557973');

    const vig12557974 = document.getElementById(MONETAG_VIGNETTE_12557974_SCRIPT_ID) as HTMLScriptElement | null;
    expect(vig12557974?.src).toBe('https://n6wxm.com/vignette.min.js');
    expect(vig12557974?.dataset.zone).toBe('12557974');

    const vig12557975 = document.getElementById(MONETAG_VIGNETTE_12557975_SCRIPT_ID) as HTMLScriptElement | null;
    expect(vig12557975?.src).toBe('https://n6wxm.com/vignette.min.js');
    expect(vig12557975?.dataset.zone).toBe('12557975');

    unmountMonetagMultitag();
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_TAG_12557959_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_TAG_12557967_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_VIGNETTE_12557973_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_VIGNETTE_12557974_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_VIGNETTE_12557975_SCRIPT_ID)).toBeNull();

    saveAdSenseConfig({ monetagInPageEnabled: true, monetagDirectTagEnabled: true });
    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).not.toBeNull();
    });

    mockIsPremium = true;
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
    });

    mockIsPremium = false;
    saveAdSenseConfig({ monetagEnabled: true, monetagVignettesEnabled: false });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).not.toBeNull();
      expect(document.getElementById(MONETAG_TAG_12557959_SCRIPT_ID)).toBeNull();
      expect(document.getElementById(MONETAG_TAG_12557967_SCRIPT_ID)).not.toBeNull();
      expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).not.toBeNull();
      expect(document.getElementById(MONETAG_VIGNETTE_12557973_SCRIPT_ID)).toBeNull();
      expect(document.getElementById(MONETAG_VIGNETTE_12557974_SCRIPT_ID)).toBeNull();
      expect(document.getElementById(MONETAG_VIGNETTE_12557975_SCRIPT_ID)).toBeNull();
    });

    saveAdSenseConfig({ monetagEnabled: false });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
    });

    const appSource = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSource).toContain('<MonetagMultitag />');
    expect(MONETAG_MULTITAG_SCRIPT_ID).toBe('predictpro-monetag-multitag');
  });

  it('hardens injected external overlay nodes so links never redirect away from PredictPro', () => {
    const appRoot = document.createElement('div');
    appRoot.id = 'root';
    const internalLink = document.createElement('a');
    internalLink.href = '/match-centre';
    appRoot.appendChild(internalLink);

    const externalOverlay = document.createElement('div');
    const adLink = document.createElement('a');
    adLink.href = 'https://partner.example/promo';
    adLink.setAttribute('target', '_top');
    const closeAnchor = document.createElement('a');
    closeAnchor.setAttribute('href', '#');
    externalOverlay.append(adLink, closeAnchor);

    document.body.append(appRoot, externalOverlay);

    try {
      hardenMonetagExternalNodes();
      expect(adLink.getAttribute('target')).toBe('_blank');
      expect(adLink.getAttribute('rel')).toBe('noopener noreferrer sponsored');
      expect(closeAnchor.hasAttribute('target')).toBe(false);
      expect(internalLink.hasAttribute('target')).toBe(false);
    } finally {
      appRoot.remove();
      externalOverlay.remove();
    }
  });

  it('rotates paired Monetag zones cleanly at configured intervals without simultaneous collisions', () => {
    const t0 = 1_700_000_000_000;
    expect(resolveActiveMonetagInPageZone(true, t0)).toBe('12512790');
    // Within 60s window, stays on 12512790
    expect(resolveActiveMonetagInPageZone(true, t0 + MONETAG_INPAGE_ROTATION_INTERVAL_MS - 1)).toBe('12512790');
    // After 60s cooldown, rotates to 12557959
    expect(resolveActiveMonetagInPageZone(true, t0 + MONETAG_INPAGE_ROTATION_INTERVAL_MS)).toBe('12557959');

    // Vignette delays: 5s direct, 8s organic first landing view; revenue-weighted 50/25/25 led by #12557974
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: false, nowMs: t0 })).toEqual({
      zoneId: '12557974',
      delayMs: MONETAG_VIGNETTE_INITIAL_DELAY_MS,
    });
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: true, nowMs: t0 })).toEqual({
      zoneId: '12557974',
      delayMs: MONETAG_VIGNETTE_ORGANIC_DELAY_MS,
    });

    // After mounting slot 0 (#12557974), enforces 60s cooldown and gives slot 1 to #12557974 (50% share),
    // then #12557975 (25%) -> #12557973 (25%) -> #12557974
    recordMonetagVignetteMounted('12557974', t0);
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: false, nowMs: t0 + 30_000 })).toEqual({
      zoneId: '12557974',
      delayMs: MONETAG_VIGNETTE_COOLDOWN_MS - 30_000,
    });
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: false, nowMs: t0 + MONETAG_VIGNETTE_COOLDOWN_MS })).toEqual({
      zoneId: '12557974',
      delayMs: 0,
    });
    recordMonetagVignetteMounted('12557974', t0 + MONETAG_VIGNETTE_COOLDOWN_MS);
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: false, nowMs: t0 + MONETAG_VIGNETTE_COOLDOWN_MS * 2 })).toEqual({
      zoneId: '12557975',
      delayMs: 0,
    });
    recordMonetagVignetteMounted('12557975', t0 + MONETAG_VIGNETTE_COOLDOWN_MS * 2);
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: false, nowMs: t0 + MONETAG_VIGNETTE_COOLDOWN_MS * 3 })).toEqual({
      zoneId: '12557973',
      delayMs: 0,
    });
    recordMonetagVignetteMounted('12557973', t0 + MONETAG_VIGNETTE_COOLDOWN_MS * 3);
    expect(getMonetagVignetteSchedule({ isOrganicFirstView: false, nowMs: t0 + MONETAG_VIGNETTE_COOLDOWN_MS * 4 })).toEqual({
      zoneId: '12557974',
      delayMs: 0,
    });

    // Mounting with explicit active zones keeps only one script per same-format group in DOM
    expect(
      mountMonetagMultitag({
        pathname: '/live',
        isAdFree: false,
        includeVignettes: true,
        includeMultiTag325033: true,
        activeInPageZone: '12557959',
        activeVignetteZone: '12557975',
      })
    ).toBe(true);
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_TAG_12557959_SCRIPT_ID)).not.toBeNull();
    expect(document.getElementById(MONETAG_VIGNETTE_12557973_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_VIGNETTE_12557974_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_VIGNETTE_12557975_SCRIPT_ID)).not.toBeNull();
  });

  it('validates HTTPS URLs in Trusted Types/CSP parity files and keeps useSubscription ad-free semantics accurate', async () => {
    expect(isAllowedScriptUrl('https://quge5.com/88/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://nap5k.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.nap5k.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://e2ertt.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://5gvci.com/act/files/service-worker.min.js?r=sw')).toBe(true);
    expect(isAllowedScriptUrl('https://5gvci.com/act/files/tag.min.js?z=12557967')).toBe(true);
    expect(isAllowedScriptUrl('https://n6wxm.com/vignette.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.n6wxm.com/vignette.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.monetag.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('http://nap5k.com/tag.min.js')).toBe(false);
    expect(isAllowedScriptUrl('http://n6wxm.com/vignette.min.js')).toBe(false);
    expect(isAllowedScriptUrl('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')).toBe(false);

    const root = process.cwd();
    for (const rel of ['index.html', 'public/_headers', 'vercel.json', 'src/server/apiRouter.ts']) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content).toContain('https://nap5k.com');
      expect(content).toContain('https://*.nap5k.com');
      expect(content).toContain('https://n6wxm.com');
      expect(content).toContain('https://*.n6wxm.com');
      expect(content).toContain('https://e2ertt.com');
      expect(content).not.toContain('pagead2.googlesyndication.com');
    }

    const actualSubMod = await vi.importActual<typeof import('@/hooks/useSubscription')>(
      '@/hooks/useSubscription'
    );
    const HookProbe = () => {
      const { isAdFree, isPremium } = actualSubMod.useSubscription();
      return (
        <div
          data-testid="sub-probe"
          data-ad-free={String(isAdFree)}
          data-premium-fn={String(isPremium())}
        />
      );
    };
    const { getByTestId } = render(<HookProbe />);
    expect(getByTestId('sub-probe').getAttribute('data-ad-free')).toBe('false');
    expect(getByTestId('sub-probe').getAttribute('data-premium-fn')).toBe('true');
  });

  it('initializes Monetag (12512790 / 325033) and early navigation guard in index.html with valid SHA-256 CSP hashes across all configs', () => {
    const root = process.cwd();
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

    expect(html).toContain('predictpro-monetag-tag-12512790');
    expect(html).toContain('predictpro-monetag-tag-12557959');
    expect(html).toContain('predictpro-monetag-tag-12557967');
    expect(html).toContain('predictpro-monetag-vignette-12557973');
    expect(html).toContain('predictpro-monetag-vignette-12557974');
    expect(html).toContain('predictpro-monetag-vignette-12557975');
    expect(html).toContain('https://nap5k.com/tag.min.js');
    expect(html).toContain('https://5gvci.com/act/files/tag.min.js?z=12557967');
    expect(html).toContain('https://n6wxm.com/vignette.min.js');
    expect(html).toContain('https://quge5.com/88/tag.min.js');
    expect(html).toContain('__predictproDualAdInit');
    expect(html).toContain('__predictproEarlyMonetagGuard');

    const regex =
      /<script(?![^>]*\bsrc=)(?![^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi;
    const inlineHashes: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(html)) !== null) {
      inlineHashes.push(
        `'sha256-${crypto.createHash('sha256').update(match[1], 'utf8').digest('base64')}'`
      );
    }
    expect(inlineHashes.length).toBeGreaterThanOrEqual(6);

    for (const rel of ['index.html', 'public/_headers', 'vercel.json', 'src/server/apiRouter.ts']) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      for (const hash of inlineHashes) {
        expect(content).toContain(hash);
      }
    }

    expect(
      fs.readFileSync(path.join(root, 'public/7558f47d8200767363d4bbb32b560274.html'), 'utf8').trim()
    ).toBe('7558f47d8200767363d4bbb32b560274');
    expect(
      fs.readFileSync(path.join(root, 'public/ba1feaea770b61b9f281.txt'), 'utf8').trim()
    ).toBe('fb7ff5743c0936ce0c8e');
    expect(html).toContain('<meta name="monetag" content="7558f47d8200767363d4bbb32b560274" />');
    expect(html).toContain(
      '<meta name="ba1feaea770b61b9f281fb7ff5743c0936ce0c8e" content="ba1feaea770b61b9f281fb7ff5743c0936ce0c8e" />'
    );
  });
});
