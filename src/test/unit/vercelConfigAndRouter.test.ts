import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vercelRouter from '../../../api/index';

describe('Vercel Hobby Configuration & Consolidated API Router', () => {
  it('enforces daily-or-less cron schedules and <= 12 files in api/ for Vercel Hobby compatibility', () => {
    const rootDir = process.cwd();
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')
    ) as { crons?: Array<{ path: string; schedule: string }> };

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

    const apiFiles = fs
      .readdirSync(path.join(rootDir, 'api'))
      .filter((name) => /\.(ts|js|mjs|cjs)$/i.test(name));
    expect(apiFiles).toEqual(['index.ts']);
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });

  it('routes rewritten and direct API requests through /api/index cleanly', async () => {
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

    const notFoundRes = await vercelRouter(
      new Request('https://www.predictpro.guru/api/index?__route=unknown-endpoint')
    );
    expect(notFoundRes.status).toBe(404);
  });
});
