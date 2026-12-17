/**
 * PredictPro Production Node.js Server (Render Web Service + Local Production)
 *
 * Serves:
 * 1. Protected Phase 4 Automation Engine & Cron APIs (/api/automation, /api/automation-cron, /*-cron)
 * 2. Football Data, Jackpot, Highlights, Gemini AI & SEO APIs (/api/*)
 * 3. Built Vite SPA & Static Assets from ./dist with path-traversal protection
 * 4. In-process AutonomousCronScheduler + CentralAutomationEngine heartbeat loop
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import {
  handleNodeApiAndAgentRequest,
  prewarmPublicDiscoveryCache,
} from './src/server/apiRouter.ts';
import { sendCompressedPayload, serveCachedStaticFile } from './src/server/httpCompression.ts';
import { injectServerSeoIntoHtml } from './src/server/seoPrerenderService.ts';
import { startAutonomousScheduler, stopAutonomousScheduler } from './src/server/cronScheduler.ts';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.rss': 'application/rss+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const LONG_LIVED_MEDIA_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.ico',
  '.svg',
  '.woff2',
  '.woff',
]);

let cachedIndexTemplate: { mtimeMs: number; html: string } | null = null;

function resolveSafeStaticFile(urlPath: string): string | null {
  let decodedPath = urlPath;
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const cleanRel = decodedPath.replace(/^\/+/, '');
  if (!cleanRel) return null;
  const candidate = path.resolve(DIST_DIR, cleanRel);
  if (!candidate.startsWith(DIST_DIR + path.sep)) {
    return null;
  }
  try {
    const stat = fs.statSync(candidate);
    if (stat.isFile()) return candidate;
    if (stat.isDirectory()) {
      const idx = path.resolve(candidate, 'index.html');
      if (idx.startsWith(DIST_DIR + path.sep) && fs.existsSync(idx)) {
        return idx;
      }
    }
  } catch {
    // file does not exist
  }
  return null;
}

function getIndexHtmlTemplate(): string | null {
  const indexPath = path.resolve(DIST_DIR, 'index.html');
  try {
    const stat = fs.statSync(indexPath);
    if (!cachedIndexTemplate || cachedIndexTemplate.mtimeMs !== stat.mtimeMs) {
      cachedIndexTemplate = {
        mtimeMs: stat.mtimeMs,
        html: fs.readFileSync(indexPath, 'utf-8'),
      };
    }
    return cachedIndexTemplate.html;
  } catch {
    return null;
  }
}

prewarmPublicDiscoveryCache();

const server = http.createServer(async (req, res) => {
  try {
    const handled = await handleNodeApiAndAgentRequest(req, res);
    if (handled) return;

    const rawUrl = req.url || '/';
    const pathname = rawUrl.split('?')[0] || '/';

    // Canonical www redirect only when explicitly enabled on Render if non-www hits Node directly
    const hostHeader = String(req.headers.host || '').toLowerCase().split(':')[0];
    if (hostHeader === 'predictpro.guru') {
      res.statusCode = 301;
      res.setHeader('Location', `https://www.predictpro.guru${rawUrl}`);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end();
      return;
    }

    // Serve exact static files from ./dist (hashed assets, sitemaps, icons, manifests)
    const staticFile = resolveSafeStaticFile(pathname);
    if (staticFile) {
      const ext = path.extname(staticFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      if (pathname.startsWith('/assets/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (pathname === '/sw.js' || pathname === '/monetag-sw.js') {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        res.setHeader('Service-Worker-Allowed', '/');
        res.setHeader('Access-Control-Allow-Origin', '*');
      } else if (ext === '.html' || pathname === '/ads.txt') {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      } else if (LONG_LIVED_MEDIA_EXTS.has(ext)) {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }

      if (
        pathname === '/admin' ||
        pathname === '/admin-dashboard' ||
        pathname === '/admin-panel' ||
        pathname.startsWith('/admin/') ||
        pathname === '/auth' ||
        pathname === '/dashboard' ||
        pathname === '/my-dashboard' ||
        pathname === '/preferences' ||
        pathname === '/alert-center' ||
        pathname === '/seo-indexing' ||
        pathname === '/ahrefs-opportunities' ||
        pathname === '/adsense-policy-checker'
      ) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }

      serveCachedStaticFile(req, res, staticFile, contentType);
      return;
    }

    // Missing asset file must 404 rather than serving SPA HTML
    if (pathname.startsWith('/assets/')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Asset not found');
      return;
    }

    // SPA HTML Fallback with dynamic route SEO injection
    const template = getIndexHtmlTemplate();
    if (!template) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Production build not found in ./dist. Run npm run build first.');
      return;
    }

    if (
      pathname === '/admin' ||
      pathname === '/admin-dashboard' ||
      pathname === '/admin-panel' ||
      pathname.startsWith('/admin/') ||
      pathname === '/auth' ||
      pathname === '/dashboard' ||
      pathname === '/my-dashboard' ||
      pathname === '/preferences' ||
      pathname === '/alert-center' ||
      pathname === '/seo-indexing' ||
      pathname === '/ahrefs-opportunities' ||
      pathname === '/adsense-policy-checker'
    ) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    const html = await injectServerSeoIntoHtml(template, pathname).catch(() => template);
    sendCompressedPayload(req, res, 200, html, 'text/html; charset=utf-8', {
      'Cache-Control': 'no-cache, must-revalidate',
    });
  } catch (err: any) {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ success: false, error: err?.message || 'Internal server error' }));
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[PredictPro Server] Listening on http://${HOST}:${PORT} (Render=${Boolean(process.env.RENDER)})`);

  // Defer background cron scheduler startup so initial port bind, healthchecks, and crawler requests respond immediately
  if (process.env.ENABLE_INTERNAL_AUTOMATION_SCHEDULER !== 'false') {
    setTimeout(() => {
      try {
        startAutonomousScheduler();
      } catch (err: any) {
        console.warn('[PredictPro Server] Scheduler init deferred:', err?.message || err);
      }
    }, 3000).unref();
  }
});

function gracefulShutdown(signal: string) {
  console.log(`[PredictPro Server] Received ${signal}; stopping scheduler and closing HTTP server...`);
  try {
    stopAutonomousScheduler();
  } catch {
    // ignore
  }
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
