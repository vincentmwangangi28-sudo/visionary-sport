import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { formatBytes, getAllTeamLogoUrls } from '@/services/offlineSyncService';

describe('Offline cache helpers and PWABuilder Report Card compliance', () => {
  it('formats byte numbers accurately into human readable units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1024 * 1024 * 5.5)).toBe('5.5 MB');
    expect(formatBytes(1024 * 1024 * 1024 * 2.1)).toBe('2.1 GB');
  });

  it('handles negative or invalid byte inputs safely', () => {
    expect(formatBytes(-100)).toBe('0 B');
    expect(formatBytes(NaN as unknown as number)).toBe('0 B');
  });

  it('collects canonical team logos for offline pre-caching', () => {
    const urls = getAllTeamLogoUrls();
    expect(Array.isArray(urls)).toBe(true);
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every(u => u.startsWith('http'))).toBe(true);
  });

  it('safely handles triggerMatchDataRevalidation in environment without crashing', async () => {
    const { triggerMatchDataRevalidation } = await import('@/services/offlineSyncService');
    const result = await triggerMatchDataRevalidation();
    expect(typeof result).toBe('boolean');
  });

  it('includes compliant PWA Manifest identity, icons, shortcuts, screenshots, and non-gambling capabilities in /public/manifest.json', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/manifest.json');
    const rawManifest = fs.readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(rawManifest);

    // Core identity
    expect(manifest.id).toBe('/');
    expect(manifest.name).toBe('PredictPro Intelligence');
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.display).toBe('standalone');

    // Shortcuts & navigation capabilities
    expect(Array.isArray(manifest.shortcuts)).toBe(true);
    expect(manifest.shortcuts.length).toBeGreaterThanOrEqual(4);
    expect(manifest.launch_handler).toBeDefined();
    expect(Array.isArray(manifest.protocol_handlers)).toBe(true);
    expect(manifest.protocol_handlers[0].protocol).toBe('web+predictpro');
    expect(manifest.edge_side_panel?.preferred_width).toBeGreaterThanOrEqual(360);
    expect(manifest.display_override).toContain('window-controls-overlay');
    expect(Array.isArray(manifest.scope_extensions)).toBe(true);

    // Screenshots & distinct 'any' and 'maskable' 192/512 icons
    expect(Array.isArray(manifest.screenshots)).toBe(true);
    expect(manifest.screenshots.some((s: { form_factor?: string }) => s.form_factor === 'wide')).toBe(true);
    expect(manifest.screenshots.some((s: { form_factor?: string }) => s.form_factor === 'narrow')).toBe(true);
    expect(manifest.icons.some((i: { sizes?: string; purpose?: string }) => i.sizes === '192x192' && i.purpose === 'any')).toBe(true);
    expect(manifest.icons.some((i: { sizes?: string; purpose?: string }) => i.sizes === '192x192' && i.purpose === 'maskable')).toBe(true);
    expect(manifest.icons.some((i: { sizes?: string; purpose?: string }) => i.sizes === '512x512' && i.purpose === 'any')).toBe(true);
    expect(manifest.icons.some((i: { sizes?: string; purpose?: string }) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);

    // Zero gambling/betting references in PWA manifest
    expect(rawManifest.toLowerCase()).not.toMatch(/bet-tracker|banker|wagering|gambling|betting/);
  });

  it('enforces strict network-only live-data policy, static SWR, and /offline.html fallback in /public/sw.js', () => {
    const swPath = path.resolve(process.cwd(), 'public/sw.js');
    const swSource = fs.readFileSync(swPath, 'utf-8');

    // Core Service Worker lifecycle + message handlers
    expect(swSource).toContain("self.addEventListener('install'");
    expect(swSource).toContain("self.addEventListener('activate'");
    expect(swSource).toContain("self.addEventListener('fetch'");
    expect(swSource).toContain("self.addEventListener('message'");

    // Offline fallback & immediate registration without navigator.webdriver exclusions
    expect(swSource).toContain('/offline.html');
    expect(swSource).not.toContain('self.navigator.onLine !== false');
    const mainTsx = fs.readFileSync(path.resolve(process.cwd(), 'src/main.tsx'), 'utf-8');
    expect(mainTsx).toContain(".register('/sw.js'");
    expect(mainTsx).not.toContain('navigator.webdriver');

    // Strict separation: static assets use SWR, live scores & APIs are NEVER served from stale offline cache
    expect(swSource).toContain('function staleWhileRevalidateStaticAsset');
    expect(swSource).toContain('function isStaticAssetRequest');
    expect(swSource).toContain('function isNetworkOnlyApiOrLiveRequest');
    expect(swSource).toContain('function isAdNetworkRequest');
    expect(swSource).not.toContain('function staleWhileRevalidateMatchData');
    expect(swSource).toContain('STATIC_CACHE');
    expect(swSource).toContain('IMAGES_CACHE');
    expect(swSource).toContain('matchDataCount: 0');
    expect(swSource).toContain('dynamicCount: 0');

    // Monetag MultiTag companion service worker payload preserved in root /sw.js and backup /monetag-sw.js
    expect(swSource).toContain('"domain": "5gvci.com"');
    expect(swSource).toContain('"zoneId": 12512698');
    expect(swSource).toContain('self.lary = ""');
    expect(swSource).toContain("importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')");

    const monetagBackupPath = path.resolve(process.cwd(), 'public/monetag-sw.js');
    const monetagBackup = fs.readFileSync(monetagBackupPath, 'utf-8');
    expect(monetagBackup).toContain('"domain": "5gvci.com"');
    expect(monetagBackup).toContain('"zoneId": 12512698');
    expect(monetagBackup).toContain("importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')");
  });

  it('allows Monetag 5gvci.com, quge5.com, and 3nbf4.com in Trusted Types, CSP parity files, and configures /sw.js headers', async () => {
    const { isAllowedScriptUrl } = await import('@/lib/trustedTypes');
    expect(isAllowedScriptUrl('https://5gvci.com/act/files/service-worker.min.js?r=sw')).toBe(true);
    expect(isAllowedScriptUrl('https://quge5.com/88/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('https://3nbf4.com/act/files/service-worker.min.js?r=sw')).toBe(true);
    expect(isAllowedScriptUrl('https://cdn.5gvci.com/tag.min.js')).toBe(true);
    expect(isAllowedScriptUrl('http://5gvci.com/act/files/service-worker.min.js?r=sw')).toBe(false);

    const root = process.cwd();
    for (const rel of ['index.html', 'public/_headers', 'vercel.json', 'src/server/apiRouter.ts']) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content).toContain('https://quge5.com');
      expect(content).toContain('https://5gvci.com');
      expect(content).toContain('https://3nbf4.com');
      expect(content).toContain('https://*.monetag.com');
    }

    const vercelConfig = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const swRule = vercelConfig.headers?.find((h) => h.source.includes('sw\\.js'));
    expect(swRule).toBeTruthy();
    expect(swRule?.headers.find((h) => h.key === 'Service-Worker-Allowed')?.value).toBe('/');
    expect(swRule?.headers.find((h) => h.key === 'Content-Type')?.value).toContain('application/javascript');
  });
});

