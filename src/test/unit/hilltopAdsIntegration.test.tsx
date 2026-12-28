import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import {
  HILLTOPADS_ANTI_ADBLOCK_CONFIG,
  HILLTOPADS_ANTI_ADBLOCK_RUNTIME_URL,
  HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID,
  HILLTOPADS_DIRECT_LINK_URL,
  HILLTOPADS_META_CONTENT,
  HILLTOPADS_META_NAME,
  HILLTOPADS_ZONE_SCRIPTS,
  isHilltopPopExcludedRoute,
  mountHilltopAdsTags,
  unmountHilltopAdsTags,
} from '@/services/hilltopAdsService';
import { saveAdSenseConfig } from '@/services/adsenseService';
import { isEmbeddedPreviewHost } from '@/services/adsterraService';
import { MonetagMultitag } from '@/components/MonetagMultitag';
import { AdBannerInFeed, AdBannerSidebar } from '@/components/AdBanner';
import { isAllowedScriptUrl } from '@/lib/trustedTypes';
import { logger } from '@/lib/logger';

let mockIsPremium = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isPremium: mockIsPremium,
  }),
}));

describe('HilltopAds Integration, Direct Link & Non-Disruptive Anti-AdBlock Config', () => {
  beforeEach(() => {
    mockIsPremium = false;
    localStorage.removeItem('predictpro_adsense_config_v1');
    unmountHilltopAdsTags();
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem('predictpro_adsense_config_v1');
    unmountHilltopAdsTags();
    vi.restoreAllMocks();
  });

  it('registers all 4 juvenilechoice.com zone scripts, troubled-entertainment.com direct link, and periodic-teacher.com anti-adblock endpoints', () => {
    expect(HILLTOPADS_META_NAME).toBe('ba1feaea770b61b9f281fb7ff5743c0936ce0c8e');
    expect(HILLTOPADS_META_CONTENT).toBe('ba1feaea770b61b9f281fb7ff5743c0936ce0c8e');
    expect(HILLTOPADS_ZONE_SCRIPTS).toHaveLength(4);
    expect(HILLTOPADS_ZONE_SCRIPTS.map((z) => z.src)).toEqual([
      'https://juvenilechoice.com/bmXFV.std_G/lY0AYkW-cs/neMm/9ru/Z/UMl/kzP/TQcR3NN/DEkw1/NejIUatRN/z/cD0rOvT/Un2nOaQx',
      'https://juvenilechoice.com/b/XBVcs.dJGKlk0/YiW/cy/neom/9FuHZMUZllkaPxTLcG3/NMDPkr1FO/TpM/t_Ndz-cu0XO/TaUN5pNnwr',
      'https://juvenilechoice.com/bRX.Visdd/GTlM0kYYWHcB/Xe/mO9Zu/ZhUllxk-PAT/cr3-NJDQkO2aNEDAEXtRNtzLcv0WOgT/YL0CNPQS',
      'https://juvenilechoice.com/bZXVVts.d/G/lm0oYtWUcw/OegmB9euwZAUrlikoPGToc/3JNVDfk/2/N_jEUut/N/zjc/0MO/TeYn2/OXQo',
    ]);
    expect(HILLTOPADS_DIRECT_LINK_URL).toBe(
      'https://troubled-entertainment.com/d.mEFAzgdRG/NZv/ZbGwUq/xe_mj9yuuZ/U/ljkVPiTbct3DN/DpkU2WOIDmEbt_NTzDcK0OOSTyYV4bNeQu'
    );
    expect(HILLTOPADS_ANTI_ADBLOCK_CONFIG.scriptSrc).toBe(
      'https://periodic-teacher.com/c-D.9E6VbD2F5mlLSVWtQ/9rNDzEcZ0VOlTMUX0fN/SW0S3/NLz/QQ5dN/TkQH5p'
    );
    expect(HILLTOPADS_ANTI_ADBLOCK_CONFIG.windowUrl).toBe(
      'https://periodic-teacher.com/bQ3/V.0qPN3QplvTbzmvV/JxZzDR0p3wNvz/QH5ANkTHQb1zLuT-cL3iNDDekf1eNdDPk/mjccnDNwygYhz/0hxcc/3sRxwL'
    );
    expect(HILLTOPADS_ANTI_ADBLOCK_CONFIG.errorReportDomain).toBe('ptekuwiny.pro');
    expect(HILLTOPADS_ANTI_ADBLOCK_CONFIG.misc.newTab).toBe(true);
    expect(HILLTOPADS_ANTI_ADBLOCK_CONFIG.misc.under).toBe(false);
    expect(HILLTOPADS_ANTI_ADBLOCK_CONFIG.onlyClickable).toBe(true);
  });

  it('mounts and unmounts all 4 zone scripts and /hilltop-pop.js respecting VIP, excluded routes, and toggles', async () => {
    expect(mountHilltopAdsTags({ pathname: '/admin' })).toBe(false);
    expect(document.getElementById('predictpro-hilltop-zone-1')).toBeNull();

    expect(mountHilltopAdsTags({ pathname: '/', isAdFree: true })).toBe(false);
    expect(document.getElementById('predictpro-hilltop-zone-1')).toBeNull();

    expect(mountHilltopAdsTags({ pathname: '/', isAdFree: false })).toBe(true);
    for (const zone of HILLTOPADS_ZONE_SCRIPTS) {
      const el = document.getElementById(zone.id) as HTMLScriptElement | null;
      expect(el).not.toBeNull();
      expect(el?.src).toBe(zone.src);
      expect(el?.referrerPolicy).toBe('no-referrer-when-downgrade');
    }
    const popEl = document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID) as HTMLScriptElement | null;
    expect(popEl).not.toBeNull();
    expect(popEl?.getAttribute('src')).toBe(HILLTOPADS_ANTI_ADBLOCK_RUNTIME_URL);

    unmountHilltopAdsTags();
    expect(document.getElementById('predictpro-hilltop-zone-1')).toBeNull();
    expect(document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID)).toBeNull();

    saveAdSenseConfig({ hilltopAdsEnabled: true, hilltopPopEnabled: true });
    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById('predictpro-hilltop-zone-4')).not.toBeNull();
      expect(document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID)).not.toBeNull();
    });

    saveAdSenseConfig({ hilltopPopEnabled: false });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById('predictpro-hilltop-zone-1')).not.toBeNull();
      expect(document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID)).toBeNull();
    });

    saveAdSenseConfig({ hilltopAdsEnabled: false });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById('predictpro-hilltop-zone-1')).toBeNull();
    });
  });

  it('renders the troubled-entertainment.com direct link with safe new-tab attributes inside AdBanner placements', async () => {
    saveAdSenseConfig({ adsterraEnabled: true, hilltopAdsEnabled: true, sponsorFallbackEnabled: false });
    const { container, rerender } = render(<AdBannerSidebar />);
    await waitFor(() => {
      const link = container.querySelector(`a[href="${HILLTOPADS_DIRECT_LINK_URL}"]`);
      expect(link).not.toBeNull();
      expect(link?.getAttribute('target')).toBe('_blank');
      expect(link?.getAttribute('rel')).toBe('noopener noreferrer sponsored');
    });

    rerender(<AdBannerInFeed feedStyle="card" />);
    await waitFor(() => {
      const link = container.querySelector(`a[href="${HILLTOPADS_DIRECT_LINK_URL}"]`);
      expect(link).not.toBeNull();
      expect(link?.getAttribute('target')).toBe('_blank');
    });

    saveAdSenseConfig({ hilltopAdsEnabled: false });
    rerender(<AdBannerSidebar />);
    await waitFor(() => {
      expect(container.querySelector(`a[href="${HILLTOPADS_DIRECT_LINK_URL}"]`)).toBeNull();
    });
  });

  it('validates HTTPS HilltopAds URLs in Trusted Types, CSP files, index.html hints, sw.js bypass, and /public/hilltop-pop.js safety', () => {
    expect(isAllowedScriptUrl(HILLTOPADS_ZONE_SCRIPTS[0].src)).toBe(true);
    expect(isAllowedScriptUrl(HILLTOPADS_ANTI_ADBLOCK_CONFIG.scriptSrc)).toBe(true);
    expect(isAllowedScriptUrl(HILLTOPADS_DIRECT_LINK_URL)).toBe(true);
    expect(isAllowedScriptUrl('https://sub.ptekuwiny.pro/report')).toBe(true);
    expect(isAllowedScriptUrl('https://phoroglopsu.com/jserr?msg=test')).toBe(true);
    expect(isAllowedScriptUrl('http://phoroglopsu.com/jserr?msg=test')).toBe(false);
    expect(isAllowedScriptUrl('http://juvenilechoice.com/test.js')).toBe(false);

    const root = process.cwd();
    const popRuntime = fs.readFileSync(path.join(root, 'public/hilltop-pop.js'), 'utf8');
    expect(popRuntime).not.toMatch(/\bFunction\s*\(/);
    expect(popRuntime).toContain('https:\\/\\/periodic-teacher.com\\/c-D.9E6VbD2F5mlLSVWtQ');
    expect(popRuntime).toContain('ptekuwiny.pro');
    expect(popRuntime).toContain('"onlyClickable":true');
    expect(popRuntime).toContain('"newTab":true,"under":false');
    expect(popRuntime).toContain('#root nav');

    for (const rel of ['index.html', 'public/_headers', 'vercel.json', 'src/server/apiRouter.ts']) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content).toContain('https://juvenilechoice.com');
      expect(content).toContain('https://*.juvenilechoice.com');
      expect(content).toContain('https://periodic-teacher.com');
      expect(content).toContain('https://*.periodic-teacher.com');
      expect(content).toContain('https://troubled-entertainment.com');
      expect(content).toContain('https://ptekuwiny.pro');
      expect(content).toContain('https://phoroglopsu.com');
      expect(content).toContain('https://*.phoroglopsu.com');
    }

    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    expect(html).toContain('<link rel="preconnect" href="https://juvenilechoice.com"');
    expect(html).toContain('<link rel="preconnect" href="https://periodic-teacher.com"');
    expect(html).toContain('predictpro-hilltop-zone-1');
    expect(html).toContain('predictpro-hilltop-anti-adblock');
    expect(html).toContain('__predictproCrossOriginErrorGuard');
    expect(html).toContain('mountHilltopEarly');
    expect(html).toContain('skippedPreviewHost');

    const sw = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
    expect(sw).toContain('juvenilechoice.com');
    expect(sw).toContain('periodic-teacher.com');
    expect(sw).toContain('troubled-entertainment.com');
    expect(sw).toContain('ptekuwiny.pro');
    expect(sw).toContain('phoroglopsu.com');
  });

  it('ignores opaque cross-origin Script error. and third-party ad errors while logging real first-party errors', () => {
    logger.clearRecentErrors();
    logger.initGlobalErrorLogging();
    const logSpy = vi.spyOn(logger, 'log').mockImplementation(() => {});

    const opaqueEvent = new ErrorEvent('error', {
      message: 'Script error.',
      filename: '',
      lineno: 0,
      colno: 0,
      cancelable: true,
    });
    window.dispatchEvent(opaqueEvent);
    expect(opaqueEvent.defaultPrevented).toBe(true);
    expect(logSpy).not.toHaveBeenCalled();

    const adHostEvent = new ErrorEvent('error', {
      message: 'TypeError: Cannot read properties of undefined',
      filename: 'https://nap5k.com/tag.min.js',
      lineno: 1,
      colno: 22693,
      cancelable: true,
    });
    window.dispatchEvent(adHostEvent);
    expect(adHostEvent.defaultPrevented).toBe(true);
    expect(logSpy).not.toHaveBeenCalled();

    const realError = new TypeError('First-party bug');
    const firstPartyEvent = new ErrorEvent('error', {
      message: realError.message,
      filename: 'https://www.predictpro.guru/assets/app.js',
      lineno: 42,
      colno: 7,
      error: realError,
      cancelable: true,
    });
    window.dispatchEvent(firstPartyEvent);
    expect(firstPartyEvent.defaultPrevented).toBe(false);
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'uncaught_exception',
        severity: 'error',
        error: expect.objectContaining({
          message: 'First-party bug',
        }),
      })
    );
  });

  it('skips ad execution on sandboxed preview hosts while keeping production and localhost enabled', () => {
    const originalLocation = window.location;
    const setHost = (hostname: string) => {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...originalLocation, hostname },
      });
    };

    try {
      setHost('localhost');
      expect(isEmbeddedPreviewHost()).toBe(false);

      setHost('www.predictpro.guru');
      expect(isEmbeddedPreviewHost()).toBe(false);

      setHost('predictpro.guru');
      expect(isEmbeddedPreviewHost()).toBe(false);

      setHost('predictpro-app.vercel.app');
      expect(isEmbeddedPreviewHost()).toBe(false);

      setHost('predictpro.onrender.com');
      expect(isEmbeddedPreviewHost()).toBe(false);

      setHost('ais-dev-utwwxl5ytt22cwj5s4o4rd-937574102702.europe-west2.run.app');
      expect(isEmbeddedPreviewHost()).toBe(true);
      expect(mountHilltopAdsTags({ pathname: '/', isAdFree: false })).toBe(false);

      setHost('ais-pre-utwwxl5ytt22cwj5s4o4rd-937574102702.europe-west2.run.app');
      expect(isEmbeddedPreviewHost()).toBe(true);

      setHost('preview.webcontainer.io');
      expect(isEmbeddedPreviewHost()).toBe(true);

      setHost('demo.stackblitz.io');
      expect(isEmbeddedPreviewHost()).toBe(true);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('suppresses HilltopAds popups on core interactive views while keeping display zones active', () => {
    expect(isHilltopPopExcludedRoute('/')).toBe(false);
    expect(isHilltopPopExcludedRoute('/best-bets')).toBe(false);
    expect(isHilltopPopExcludedRoute('/live')).toBe(true);
    expect(isHilltopPopExcludedRoute('/match-centre/arsenal-vs-chelsea')).toBe(true);
    expect(isHilltopPopExcludedRoute('/accumulator-builder')).toBe(true);
    expect(isHilltopPopExcludedRoute('/shop')).toBe(true);

    expect(mountHilltopAdsTags({ pathname: '/live', isAdFree: false })).toBe(true);
    expect(document.getElementById('predictpro-hilltop-zone-1')).not.toBeNull();
    expect(document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID)).toBeNull();

    unmountHilltopAdsTags();
    expect(mountHilltopAdsTags({ pathname: '/', isAdFree: false })).toBe(true);
    expect(document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID)).not.toBeNull();
  });
});
