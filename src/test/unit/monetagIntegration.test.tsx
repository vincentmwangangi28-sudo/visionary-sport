import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import {
  MONETAG_MULTITAG_SCRIPT_ID,
  MONETAG_MULTITAG_SCRIPT_URL,
  MONETAG_MULTITAG_ZONE_ID,
  MONETAG_SW_DOMAIN,
  MONETAG_SW_ZONE_ID,
  MONETAG_TAG_12512790_SCRIPT_ID,
  MONETAG_TAG_12512790_SCRIPT_URL,
  MONETAG_TAG_12512790_ZONE_ID,
  isMonetagExcludedRoute,
  unmountMonetagMultitag,
} from '@/services/monetagService';
import { MonetagMultitag } from '@/components/MonetagMultitag';
import { isAllowedScriptUrl } from '@/lib/trustedTypes';

let mockIsPremium = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isPremium: mockIsPremium,
  }),
}));

describe('Monetag MultiTag (325033), Tag (12512790) & Companion SW Integration', () => {
  beforeEach(() => {
    mockIsPremium = false;
    unmountMonetagMultitag();
  });

  afterEach(() => {
    cleanup();
    unmountMonetagMultitag();
    vi.restoreAllMocks();
  });

  it('registers exact Monetag MultiTag, Zone 12512790, and SW identifiers', () => {
    expect(MONETAG_MULTITAG_ZONE_ID).toBe('325033');
    expect(MONETAG_MULTITAG_SCRIPT_URL).toBe('https://quge5.com/88/tag.min.js');
    expect(MONETAG_TAG_12512790_ZONE_ID).toBe('12512790');
    expect(MONETAG_TAG_12512790_SCRIPT_URL).toBe('https://nap5k.com/tag.min.js');
    expect(MONETAG_SW_DOMAIN).toBe('5gvci.com');
    expect(MONETAG_SW_ZONE_ID).toBe(12512698);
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

  it('injects MultiTag and Zone 12512790 scripts once on public routes and unmounts for VIP or excluded routes', async () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );

    await waitFor(() => {
      const multitag = document.getElementById(MONETAG_MULTITAG_SCRIPT_ID) as HTMLScriptElement | null;
      expect(multitag).not.toBeNull();
      expect(multitag?.src).toBe('https://quge5.com/88/tag.min.js');
      expect(multitag?.dataset.zone).toBe('325033');
      expect(multitag?.dataset.cfasync).toBe('false');
      expect(multitag?.async).toBe(true);

      const zoneTag = document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID) as HTMLScriptElement | null;
      expect(zoneTag).not.toBeNull();
      expect(zoneTag?.src).toBe('https://nap5k.com/tag.min.js');
      expect(zoneTag?.dataset.zone).toBe('12512790');
    });

    // VIP user -> must unmount both scripts
    mockIsPremium = true;
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).toBeNull();
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
    });

    // Excluded route -> remains unmounted even for free user
    mockIsPremium = false;
    cleanup();
    render(
      <MemoryRouter initialEntries={['/admin/automation']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
  });

  it('validates Monetag HTTPS URLs including nap5k.com and e2ertt.com in Trusted Types and CSP parity files', async () => {
    expect(isAllowedScriptUrl('https://quge5.com/88/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://nap5k.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.nap5k.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://e2ertt.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://5gvci.com/act/files/service-worker.min.js?r=sw')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.monetag.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('http://nap5k.com/tag.min.js')).toBe(false);

    const root = process.cwd();
    for (const rel of ['index.html', 'public/_headers', 'vercel.json', 'src/server/apiRouter.ts']) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content).toContain('https://nap5k.com');
      expect(content).toContain('https://*.nap5k.com');
      expect(content).toContain('https://e2ertt.com');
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
});
