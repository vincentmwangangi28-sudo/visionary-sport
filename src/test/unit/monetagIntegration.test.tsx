import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  MONETAG_MULTITAG_SCRIPT_ID,
  MONETAG_MULTITAG_SCRIPT_URL,
  MONETAG_MULTITAG_ZONE_ID,
  MONETAG_SW_DOMAIN,
  MONETAG_SW_ZONE_ID,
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

describe('Monetag MultiTag (Zone 325033) & Companion SW Integration', () => {
  beforeEach(() => {
    mockIsPremium = false;
    unmountMonetagMultitag();
  });

  afterEach(() => {
    cleanup();
    unmountMonetagMultitag();
    vi.restoreAllMocks();
  });

  it('registers exact Monetag MultiTag and SW identifiers', () => {
    expect(MONETAG_MULTITAG_ZONE_ID).toBe('325033');
    expect(MONETAG_MULTITAG_SCRIPT_URL).toBe('https://quge5.com/88/tag.min.js');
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

  it('injects MultiTag script once on public routes and unmounts for VIP or excluded routes', async () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );

    await waitFor(() => {
      const script = document.getElementById(MONETAG_MULTITAG_SCRIPT_ID) as HTMLScriptElement | null;
      expect(script).not.toBeNull();
      expect(script?.src).toBe('https://quge5.com/88/tag.min.js');
      expect(script?.dataset.zone).toBe('325033');
      expect(script?.dataset.cfasync).toBe('false');
      expect(script?.async).toBe(true);
    });

    // VIP user -> must unmount script
    mockIsPremium = true;
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).toBeNull();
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
  });

  it('validates Monetag HTTPS URLs in Trusted Types while blocking insecure http://', () => {
    expect(isAllowedScriptUrl('https://quge5.com/88/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://5gvci.com/act/files/service-worker.min.js?r=sw')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.monetag.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('http://quge5.com/88/tag.min.js')).toBe(false);
  });
});
