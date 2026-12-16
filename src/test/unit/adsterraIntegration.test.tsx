import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADSTERRA_SITE_ID,
  ADSTERRA_UNITS,
  enqueueAdsterraBanner,
  resetAdsterraQueueForTests,
} from '@/services/adsterraService';
import { isAllowedScriptUrl } from '@/lib/trustedTypes';
import { AdBannerFluid, AdBannerHorizontal, AdBannerRect } from '@/components/AdBanner';

let mockIsPremium = false;

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isPremium: mockIsPremium,
  }),
}));

describe('Adsterra Monetization Integration & CSP/Trusted Types', () => {
  beforeEach(() => {
    mockIsPremium = false;
    resetAdsterraQueueForTests();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1280,
    });
  });

  afterEach(() => {
    cleanup();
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
    await expect(p2).resolves.toBe('filled');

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

    rerender(<AdBannerRect />);
    await waitFor(() => {
      const el = container.querySelector('[data-ad-network="adsterra"]');
      expect(el?.getAttribute('data-ad-unit-id')).toBe('32898855');
    });

    rerender(<AdBannerFluid />);
    await waitFor(() => {
      expect(
        document.getElementById('container-ce1c9b0e4ade876daf61d78f97e175f1')
      ).not.toBeNull();
    });

    mockIsPremium = true;
    rerender(<AdBannerHorizontal />);
    expect(container.querySelector('[data-ad-network="adsterra"]')).toBeNull();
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
});
