import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import {
  MONETAG_MULTITAG_SCRIPT_ID,
  MONETAG_MULTITAG_SCRIPT_URL,
  MONETAG_MULTITAG_ZONE_ID,
  MONETAG_POPUNDER_DISABLED,
  MONETAG_POPUPS_AND_REDIRECTS_DISABLED,
  MONETAG_SW_DOMAIN,
  MONETAG_SW_ZONE_ID,
  MONETAG_TAG_12512790_SCRIPT_ID,
  MONETAG_TAG_12512790_SCRIPT_URL,
  MONETAG_TAG_12512790_ZONE_ID,
  isMonetagExcludedRoute,
  mountMonetagMultitag,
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

describe('Zero Pop-Up & Zero Redirect Enforcement (Monetag Guardrail)', () => {
  beforeEach(() => {
    mockIsPremium = false;
    unmountMonetagMultitag();
  });

  afterEach(() => {
    cleanup();
    unmountMonetagMultitag();
    vi.restoreAllMocks();
  });

  it('registers exact Monetag identifiers and marks pop-up/redirect tags disabled', () => {
    expect(MONETAG_MULTITAG_ZONE_ID).toBe('325033');
    expect(MONETAG_MULTITAG_SCRIPT_URL).toBe('https://quge5.com/88/tag.min.js');
    expect(MONETAG_TAG_12512790_ZONE_ID).toBe('12512790');
    expect(MONETAG_TAG_12512790_SCRIPT_URL).toBe('https://nap5k.com/tag.min.js');
    expect(MONETAG_SW_DOMAIN).toBe('5gvci.com');
    expect(MONETAG_SW_ZONE_ID).toBe(12512698);
    expect(MONETAG_POPUNDER_DISABLED).toBe(true);
    expect(MONETAG_POPUPS_AND_REDIRECTS_DISABLED).toBe(true);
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

  it('never injects pop-up or redirecting Monetag scripts and removes any residual script elements', () => {
    const rogueA = document.createElement('script');
    rogueA.id = MONETAG_MULTITAG_SCRIPT_ID;
    const rogueB = document.createElement('script');
    rogueB.id = MONETAG_TAG_12512790_SCRIPT_ID;
    document.head.append(rogueA, rogueB);

    expect(mountMonetagMultitag()).toBe(false);
    expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();

    render(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();

    const appSource = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(appSource).not.toContain('<MonetagMultitag');
  });

  it('validates HTTPS URLs in Trusted Types/CSP parity files and keeps useSubscription ad-free semantics accurate', async () => {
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
