import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vercelRouter from '../../../api/index';

describe('Vercel Hobby Configuration & Consolidated API Router', () => {
  it('enforces Hobby build, outputDirectory, cleanUrls, cron schedules, and <= 12 functions in api/', () => {
    const rootDir = process.cwd();
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')
    ) as {
      buildCommand?: string;
      installCommand?: string;
      outputDirectory?: string;
      framework?: string;
      cleanUrls?: boolean;
      trailingSlash?: boolean;
      functions?: unknown;
      regions?: unknown;
      rewrites?: Array<{ source: string; destination: string }>;
      redirects?: Array<{ source: string; destination: string }>;
      crons?: Array<{ path: string; schedule: string }>;
    };

    expect(vercelConfig.framework).toBe('vite');
    expect(vercelConfig.outputDirectory).toBe('dist');
    expect(vercelConfig.buildCommand).toBe('npm run build');
    expect(vercelConfig.installCommand).toBe('npm install');
    expect(vercelConfig.cleanUrls).toBe(true);
    expect(vercelConfig.trailingSlash).toBe(false);
    expect(vercelConfig.functions).toBeUndefined();
    expect(vercelConfig.regions).toBeUndefined();

    // Verify cleanUrls compliance: SPA fallback must target "/" (not "/index.html")
    const rewrites = vercelConfig.rewrites || [];
    expect(rewrites.some((r) => r.source === '/ai-catalog.json' && r.destination === '/.well-known/ai-catalog.json')).toBe(true);
    expect(rewrites.some((r) => r.source === '/ard.json' && r.destination === '/.well-known/ard.json')).toBe(true);
    expect(rewrites.some((r) => r.source === '/.well-known/llms.txt' && r.destination === '/llms.txt')).toBe(true);
    const spaFallback = rewrites[rewrites.length - 1];
    expect(spaFallback?.destination).toBe('/');
    for (const r of [...rewrites, ...(vercelConfig.redirects || [])]) {
      expect(r.destination).not.toMatch(/\.html(?:$|\?)/i);
    }

    const crons = vercelConfig.crons || [];
    expect(crons.length).toBeGreaterThan(0);
    expect(crons.length).toBeLessThanOrEqual(100);

    for (const cron of crons) {
      const parts = cron.schedule.trim().split(/\s+/);
      expect(parts).toHaveLength(5);
      const [minute, hour] = parts;
      expect(minute).toMatch(/^\d+$/);
      expect(hour).toMatch(/^\d+$/);
      expect(Number(minute)).toBeGreaterThanOrEqual(0);
      expect(Number(minute)).toBeLessThanOrEqual(59);
      expect(Number(hour)).toBeGreaterThanOrEqual(0);
      expect(Number(hour)).toBeLessThanOrEqual(23);
    }

    const routerSource = fs.readFileSync(path.join(rootDir, 'api', 'index.ts'), 'utf8');
    for (const cron of crons) {
      const cronKey = cron.path.split('?')[0].replace(/^\/api\/?/, '');
      expect(routerSource).toContain(`'${cronKey}'`);
    }

    const apiFiles = fs
      .readdirSync(path.join(rootDir, 'api'))
      .filter((name) => /\.(ts|js|mjs|cjs)$/i.test(name));
    expect(apiFiles).toEqual(['index.ts']);
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });

  it('generates sitemaps and RSS feeds before vite build so dist/ receives fresh XML artifacts', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')
    ) as { scripts?: Record<string, string> };
    const buildCmd = pkg.scripts?.build || '';

    const sitemapIdx = buildCmd.indexOf('generate-sitemap.mjs');
    const rssIdx = buildCmd.indexOf('generate-rss-feeds.mjs');
    const viteIdx = buildCmd.indexOf('vite build');
    const prerenderIdx = buildCmd.indexOf('prerender-seo-routes.mjs');

    expect(sitemapIdx).toBeGreaterThanOrEqual(0);
    expect(rssIdx).toBeGreaterThanOrEqual(0);
    expect(viteIdx).toBeGreaterThan(sitemapIdx);
    expect(viteIdx).toBeGreaterThan(rssIdx);
    expect(prerenderIdx).toBeGreaterThan(viteIdx);
  });

  it('routes all frontend & cron API endpoints through /api/index cleanly', async () => {
    const healthRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=health')
    );
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.status).toBe('ok');

    const statusRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=status')
    );
    expect(statusRes.status).toBe(200);

    const mcpRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
      })
    );
    expect(mcpRes.status).toBe(200);

    // Nested subpath preservation (/api/analytics/event & /api/analytics/summary)
    const analyticsEventRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'homepage_view', context: { category: 'test' } }),
      })
    );
    expect(analyticsEventRes.status).toBe(202);

    const analyticsSummaryRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=analytics/summary')
    );
    expect(analyticsSummaryRes.status).toBe(401);

    // Protected cron endpoints & SEO inspector parity
    const cronStatusRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=cron-status')
    );
    expect(cronStatusRes.status).toBe(401);

    const cronRunnerRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=cron-runner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'health_check' }),
      })
    );
    expect(cronRunnerRes.status).toBe(401);

    const seoPrerenderRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=seo-prerender&path=/')
    );
    expect(seoPrerenderRes.status).toBe(200);
    const seoJson = await seoPrerenderRes.json();
    expect(seoJson.success).toBe(true);

    const notFoundRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=unknown-endpoint')
    );
    expect(notFoundRes.status).toBe(404);
  });
});
