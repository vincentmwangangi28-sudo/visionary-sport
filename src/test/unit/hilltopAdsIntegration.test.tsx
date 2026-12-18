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
  mountHilltopAdsTags,
  unmountHilltopAdsTags,
} from '@/services/hilltopAdsService';
import { saveAdSenseConfig } from '@/services/adsenseService';
import { MonetagMultitag } from '@/components/MonetagMultitag';
import { AdBannerInFeed, AdBannerSidebar } from '@/components/AdBanner';
import { isAllowedScriptUrl } from '@/lib/trustedTypes';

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
    }

    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    expect(html).toContain('<link rel="preconnect" href="https://juvenilechoice.com"');
    expect(html).toContain('<link rel="preconnect" href="https://periodic-teacher.com"');
    expect(html).toContain('predictpro-hilltop-zone-1');
    expect(html).toContain('predictpro-hilltop-anti-adblock');

    const sw = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
    expect(sw).toContain('juvenilechoice.com');
    expect(sw).toContain('periodic-teacher.com');
    expect(sw).toContain('troubled-entertainment.com');
    expect(sw).toContain('ptekuwiny.pro');
  });
});
