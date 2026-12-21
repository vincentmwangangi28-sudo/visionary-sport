/**
 * PredictPro Unified Node API, Cron & Agentic Discovery Router
 *
 * Shared identically by:
 * - Render Production Node Server (/server.ts)
 * - Vite Local/Preview Dev Middleware (/vite.config.ts)
 */

import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { buildLinkHeader, buildMarkdownForRoute, handleMcpJsonRpc } from './agentDiscovery.ts';
import {
  resolveRouteSeoPayload,
  resolveLiveMatchSlugs,
  buildDynamicMatchesSitemapXml,
  buildDynamicDiscoverNewsSitemapXml,
  buildDynamicPredictionsRssXml,
} from './seoPrerenderService.ts';
import { resolveReclaimed404Redirect } from '../services/ahrefsOpportunitiesService.ts';
import { buildTrustedCorsHeaders } from './automationCors.ts';
import { sendCompressedPayload, appendVaryHeader } from './httpCompression.ts';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB limit for JSON API payloads
const STATIC_PUBLIC_CACHE: Record<string, { body: string; contentType: string; mtimeMs: number }> = {};

export const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' 'sha256-gTyzm406pUdw6uzJj1GeLWD0uB9umchgU2zY1eE2Zlw=' 'sha256-Cc3KxgTsR5vLQWPGGBZvq3n9XUbTbVsQVTgJGFco9j0=' 'sha256-9zW6YM2bLXE8KEPEoAVOSCsRWjqgHTBmHwzMy3Xu4xY=' 'sha256-AP6lLRogs6kUxpQxgJNH8m2cy1/4CInk1TzalENpK8k=' 'sha256-PkfamMRQ9InaRaJa34nWpMykaYgatwPZFL+q87iT1mk=' 'sha256-P6nv9b26eB8Riv+pt4k8wa+OYXCaKzxXsSjpEtSPdHQ=' https://www.googletagmanager.com https://czernik.org https://*.czernik.org https://quge5.com https://*.quge5.com https://nap5k.com https://*.nap5k.com https://e2ertt.com https://*.e2ertt.com https://5gvci.com https://*.5gvci.com https://3nbf4.com https://*.3nbf4.com https://*.monetag.com https://juvenilechoice.com https://*.juvenilechoice.com https://periodic-teacher.com https://*.periodic-teacher.com https://troubled-entertainment.com https://*.troubled-entertainment.com https://ptekuwiny.pro https://*.ptekuwiny.pro https://phoroglopsu.com https://*.phoroglopsu.com https:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self' data:",
  "media-src 'self' https: data: blob:",
  "connect-src 'self' https: wss:",
  "frame-src 'self' https:",
  "worker-src 'self' blob: https://quge5.com https://*.quge5.com https://nap5k.com https://*.nap5k.com https://e2ertt.com https://*.e2ertt.com https://5gvci.com https://*.5gvci.com https://3nbf4.com https://*.3nbf4.com https:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
  "frame-ancestors 'self'",
  "require-trusted-types-for 'script'",
  "trusted-types default goog#html 'allow-duplicates'",
  "upgrade-insecure-requests",
].join('; ') + ';';

export const ADSTERRA_FRAME_CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
  "style-src 'unsafe-inline' https:",
  "img-src https: data: blob:",
  "font-src https: data:",
  "media-src https: data: blob:",
  "connect-src https:",
  "frame-src https:",
  "base-uri 'none'",
  "object-src 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join('; ') + ';';

export function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  const csp =
    process.env.PREDICTPRO_VITE_DEV === '1'
      ? PRODUCTION_CSP.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
          .replace("frame-ancestors 'self'; ", '')
          .replace(/\s*require-trusted-types-for\s+'script';?/gi, '')
          .replace(/\s*trusted-types\s+[^;]+;?/gi, '')
          .replace(/\s*upgrade-insecure-requests;?/gi, '')
      : PRODUCTION_CSP;
  res.setHeader('Content-Security-Policy', csp);
}

export function getCachedPublicFile(
  relPath: string,
  contentType: string
): { body: string; contentType: string } | null {
  const candidateRoots = [path.resolve(process.cwd(), 'public'), path.resolve(process.cwd(), 'dist')];
  for (const rootDir of candidateRoots) {
    try {
      const abs = path.resolve(rootDir, relPath);
      if (abs.startsWith(rootDir + path.sep) && fs.existsSync(abs)) {
        const stat = fs.statSync(abs);
        const existing = STATIC_PUBLIC_CACHE[relPath];
        if (existing && existing.mtimeMs === stat.mtimeMs) {
          return existing;
        }
        const body = fs.readFileSync(abs, 'utf-8');
        STATIC_PUBLIC_CACHE[relPath] = { body, contentType, mtimeMs: stat.mtimeMs };
        return STATIC_PUBLIC_CACHE[relPath];
      }
    } catch {
      // try next root
    }
  }
  return STATIC_PUBLIC_CACHE[relPath] || null;
}

export function prewarmPublicDiscoveryCache(): void {
  getCachedPublicFile('robots.txt', 'text/plain; charset=utf-8');
  getCachedPublicFile('llms.txt', 'text/plain; charset=utf-8');
  getCachedPublicFile('llms-full.txt', 'text/plain; charset=utf-8');
  getCachedPublicFile('.well-known/ard.json', 'application/json; charset=utf-8');
  getCachedPublicFile('.well-known/ai-catalog.json', 'application/json; charset=utf-8');
  getCachedPublicFile('.well-known/api-catalog', 'application/linkset+json; charset=utf-8');
  getCachedPublicFile('.well-known/mcp/server-card.json', 'application/json; charset=utf-8');
  getCachedPublicFile('.well-known/agent-card.json', 'application/json; charset=utf-8');
  getCachedPublicFile('.well-known/agent-skills/index.json', 'application/json; charset=utf-8');
}

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    req.on('data', (chunk: Buffer | string) => {
      size += typeof chunk === 'string' ? Buffer.byteLength(chunk) : chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request payload exceeds 1 MB limit'));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders: Record<string, string> = {}
): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.statusCode = status;
  res.end(JSON.stringify(payload));
}

function applyCorsHeaders(
  res: ServerResponse,
  originHeader: string | string[] | undefined,
  methods: string
): void {
  const cors = buildTrustedCorsHeaders(originHeader, methods);
  for (const [k, v] of Object.entries(cors)) {
    res.setHeader(k, v);
  }
}

async function dispatchToWebApiHandler(
  req: IncomingMessage,
  res: ServerResponse,
  loadHandler: () => Promise<{ default: (request: Request) => Promise<Response> }>,
  overridePath?: string
): Promise<boolean> {
  try {
    const method = (req.method || 'GET').toUpperCase();
    const rawUrl = overridePath || req.url || '/';
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() || 'http';
    const host = String(req.headers.host || 'localhost:3000').split(',')[0].trim();
    const fullUrl = new URL(rawUrl, `${proto}://${host}`);

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers || {})) {
      const lower = k.toLowerCase();
      if (lower === 'host' || lower === 'content-length' || lower === 'transfer-encoding' || lower === 'connection') {
        continue;
      }
      if (Array.isArray(v)) {
        v.forEach((item) => headers.append(k, String(item)));
      } else if (v !== undefined) {
        headers.set(k, String(v));
      }
    }

    let body: string | undefined;
    if (method !== 'GET' && method !== 'HEAD') {
      body = await readRequestBody(req);
    }

    const webRequest = new Request(fullUrl.toString(), {
      method,
      headers,
      ...(body !== undefined && body.length > 0 ? { body } : {}),
    });

    const mod = await loadHandler();
    const webResponse = await mod.default(webRequest);

    const extraHeaders: Record<string, string> = {};
    webResponse.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower !== 'content-encoding' && lower !== 'content-length' && lower !== 'transfer-encoding') {
        extraHeaders[key] = value;
      }
    });

    const contentType = extraHeaders['content-type'] || extraHeaders['Content-Type'] || 'application/json; charset=utf-8';
    const outText = await webResponse.text();
    if (!outText || webResponse.status === 204) {
      for (const [k, v] of Object.entries(extraHeaders)) {
        res.setHeader(k, v);
      }
      res.statusCode = webResponse.status;
      res.end();
      return true;
    }

    sendCompressedPayload(req, res, webResponse.status, outText, contentType, extraHeaders);
    return true;
  } catch (err: any) {
    sendJson(res, 503, {
      success: false,
      error: err?.message?.includes('1 MB') ? 'Payload too large' : 'Service temporarily unavailable',
    });
    return true;
  }
}

/**
 * Handles all API routes, protected cron routes, dynamic XML/RSS feeds,
 * historic 404 redirects, and agentic discovery endpoints.
 * Returns `true` if the request was fully handled, `false` to fall through to Vite/static SPA.
 */
export async function handleNodeApiAndAgentRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  applySecurityHeaders(res);

  const rawUrl = req.url || '/';
  const pathname = rawUrl.split('?')[0] || '/';
  if (pathname === '/adsterra-frame.html') {
    res.setHeader('Content-Security-Policy', ADSTERRA_FRAME_CSP);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }
  const parsedUrl = new URL(rawUrl, 'http://localhost');
  const method = (req.method || 'GET').toUpperCase();

  // Fast-path synchronous serving for SEO & Agentic Discovery files
  if (pathname === '/robots.txt') {
    const cached = getCachedPublicFile('robots.txt', 'text/plain; charset=utf-8');
    if (cached) {
      sendCompressedPayload(req, res, 200, cached.body, cached.contentType, {
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      });
      return true;
    }
  }

  if (pathname === '/llms.txt' || pathname === '/.well-known/llms.txt') {
    const cached = getCachedPublicFile('llms.txt', 'text/plain; charset=utf-8');
    if (cached) {
      sendCompressedPayload(req, res, 200, cached.body, cached.contentType, {
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      });
      return true;
    }
  }

  if (pathname === '/llms-full.txt') {
    const cached = getCachedPublicFile('llms-full.txt', 'text/plain; charset=utf-8');
    if (cached) {
      sendCompressedPayload(req, res, 200, cached.body, cached.contentType, {
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      });
      return true;
    }
  }

  if (
    pathname === '/.well-known/ard.json' ||
    pathname === '/ard.json' ||
    pathname === '/.well-known/ai-catalog.json' ||
    pathname === '/ai-catalog.json'
  ) {
    const cached =
      getCachedPublicFile(
        pathname.includes('ard') ? '.well-known/ard.json' : '.well-known/ai-catalog.json',
        'application/json; charset=utf-8'
      ) || getCachedPublicFile('.well-known/ard.json', 'application/json; charset=utf-8');
    if (cached) {
      sendCompressedPayload(req, res, 200, cached.body, cached.contentType, {
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      });
      return true;
    }
  }

  // Reclaim backlink equity from historic 404 URLs via 301 Permanent Redirect
  if (
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/@') &&
    !pathname.startsWith('/src/') &&
    !pathname.startsWith('/assets/')
  ) {
    const reclaimedTarget = resolveReclaimed404Redirect(pathname);
    if (reclaimedTarget && reclaimedTarget !== pathname) {
      res.statusCode = 301;
      res.setHeader('Location', reclaimedTarget);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.end();
      return true;
    }
  }

  // Health & Heartbeat sentinel (honest dependency status; never falsifies healthy DB/API)
  if (pathname === '/api/health' || pathname === '/api/status' || pathname === '/api/keepalive') {
    const timestamp = new Date().toISOString();
    try {
      const [{ getCronSchedulerStatus }, { getAutomationEngine }] = await Promise.all([
        import('./cronScheduler.ts'),
        import('./automationEngine.ts'),
      ]);
      const cronStatus = getCronSchedulerStatus();
      const autoOverview = getAutomationEngine().getOverviewSnapshot();
      const sysStatus = autoOverview.systemStatus;
      const reportedStatus = sysStatus.overall === 'critical' ? 'degraded' : sysStatus.overall;

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('X-PredictPro-Health', reportedStatus);
      res.statusCode = 200;
      res.end(
        JSON.stringify(
          {
            status: reportedStatus === 'healthy' ? 'ok' : reportedStatus,
            overallHealth: sysStatus.overall,
            service: 'PredictPro.guru Quantitative Football Analytics & Autonomous Ops',
            runtime: process.env.RENDER ? 'render_node' : 'node',
            version: '2.5.0',
            timestamp,
            supabase: {
              status: sysStatus.databaseStatus,
              latencyMs: sysStatus.databaseLatencyMs,
              lastPingAt: autoOverview.latestHeartbeat?.recordedAt || timestamp,
            },
            footballApiStatus: sysStatus.footballApiStatus,
            heartbeatStale: sysStatus.heartbeatStale,
            schedulerRunning: cronStatus.running,
            keepalivePings: cronStatus.keepalive?.totalPings ?? 0,
            triggers: {
              autonomousDaemon: cronStatus.running ? 'active' : 'standby',
              renderWebService: process.env.RENDER ? 'active' : 'supported',
              githubActionsHeartbeat: 'scheduled',
              databaseHeartbeat: sysStatus.databaseStatus === 'connected' ? 'active' : sysStatus.databaseStatus,
            },
          },
          null,
          2
        )
      );
      return true;
    } catch {
      sendJson(
        res,
        200,
        {
          status: 'degraded',
          service: 'PredictPro.guru Quantitative Football Analytics',
          version: '2.5.0',
          timestamp,
        },
        { 'Access-Control-Allow-Origin': '*' }
      );
      return true;
    }
  }

  // Privacy-Conscious Aggregate Analytics (Zero PII) -> unified handler
  if (pathname === '/api/analytics/event' || pathname === '/api/analytics/summary') {
    return dispatchToWebApiHandler(req, res, () => import('../api/analytics.ts'));
  }

  // Protected Admin System Health Console Telemetry
  if (pathname === '/api/system-health') {
    return dispatchToWebApiHandler(req, res, () => import('../api/system-health.ts'));
  }

  // Protected Adsterra Publisher API v3 Telemetry & Stats Proxy
  if (pathname === '/api/adsterra-stats') {
    return dispatchToWebApiHandler(req, res, () => import('../api/adsterra-stats.ts'));
  }

  // Protected Phase 4 Automation Control Plane
  if (pathname === '/api/automation') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      res.end();
      return true;
    }
    try {
      let parsedBody: Record<string, unknown> | undefined;
      if (method === 'POST') {
        const raw = await readRequestBody(req);
        try {
          parsedBody = JSON.parse(raw || '{}');
        } catch {
          parsedBody = {};
        }
      }
      const { handleProtectedAutomationApiRequest } = await import('./automationApiHandler.ts');
      const out = await handleProtectedAutomationApiRequest({
        method,
        headers: req.headers || {},
        searchParams: parsedUrl.searchParams,
        body: parsedBody,
      });
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      sendJson(res, out.status, out.body, { 'Cache-Control': 'no-store, max-age=0' });
    } catch (err: any) {
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      sendJson(res, 500, { success: false, error: err?.message || 'Automation API error' });
    }
    return true;
  }

  // Protected Phase 4 Automation Cron Trigger
  if (pathname === '/api/automation-cron') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      res.end();
      return true;
    }
    try {
      const { handleProtectedAutomationCronRequest } = await import('./automationApiHandler.ts');
      const out = await handleProtectedAutomationCronRequest({
        headers: req.headers || {},
        searchParams: parsedUrl.searchParams,
      });
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      sendJson(res, out.status, out.body, { 'Cache-Control': 'no-store, max-age=0' });
    } catch (err: any) {
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      sendJson(res, 500, { success: false, error: err?.message || 'Automation cron failed' });
    }
    return true;
  }

  // Protected Legacy Cron Status
  if (pathname === '/api/cron-status') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'GET, OPTIONS');
      res.end();
      return true;
    }
    try {
      const { verifyCronOrAdminHeaders } = await import('./cronAuthGuard.ts');
      const authCheck = await verifyCronOrAdminHeaders(req.headers || {});
      applyCorsHeaders(res, req.headers.origin, 'GET, OPTIONS');
      if (!authCheck.authorized) {
        sendJson(res, authCheck.status, {
          success: false,
          error: authCheck.reason || 'Unauthorized',
        });
        return true;
      }
      const { getCronSchedulerStatus } = await import('./cronScheduler.ts');
      sendJson(res, 200, getCronSchedulerStatus());
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Failed to retrieve cron scheduler status' });
    }
    return true;
  }

  // Protected Legacy Cron Runner
  if (pathname === '/api/cron-runner') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'POST, OPTIONS');
      res.end();
      return true;
    }
    try {
      const { verifyCronOrAdminHeaders } = await import('./cronAuthGuard.ts');
      const authCheck = await verifyCronOrAdminHeaders(req.headers || {});
      applyCorsHeaders(res, req.headers.origin, 'POST, OPTIONS');
      if (!authCheck.authorized) {
        sendJson(res, authCheck.status, {
          success: false,
          error: authCheck.reason || 'Unauthorized',
        });
        return true;
      }
      const raw = await readRequestBody(req);
      const parsed = JSON.parse(raw || '{}');
      const {
        triggerSchedulerJob,
        startAutonomousScheduler,
        stopAutonomousScheduler,
        getCronSchedulerStatus,
        checkAndReinitializeStalledTasks,
      } = await import('./cronScheduler.ts');
      let result: any = { ok: true };
      if (parsed.action === 'start') {
        startAutonomousScheduler();
        result = { ok: true, message: 'Autonomous scheduler started' };
      } else if (parsed.action === 'stop') {
        stopAutonomousScheduler();
        result = { ok: true, message: 'Autonomous scheduler paused' };
      } else if (parsed.action === 'run_now' && parsed.jobId) {
        result = await triggerSchedulerJob(parsed.jobId);
      } else if (parsed.action === 'health_check') {
        result = checkAndReinitializeStalledTasks(parsed.thresholdMs);
      }
      sendJson(res, 200, { result, currentStatus: getCronSchedulerStatus() });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Failed to control cron runner' });
    }
    return true;
  }

  // Protected Telegram Config & Broadcast -> unified handler
  if (pathname === '/api/telegram-config') {
    const querySuffix = parsedUrl.search ? `${parsedUrl.search}&mode=config` : '?mode=config';
    return dispatchToWebApiHandler(
      req,
      res,
      () => import('../api/telegram-broadcast.ts'),
      `/api/telegram-broadcast${querySuffix}`
    );
  }

  if (pathname === '/api/telegram-broadcast') {
    return dispatchToWebApiHandler(req, res, () => import('../api/telegram-broadcast.ts'));
  }

  // Central Football Data Engine
  if (pathname === '/api/engine') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      res.end();
      return true;
    }
    try {
      let bodyParams: Record<string, any> = {};
      if (method === 'POST') {
        const raw = await readRequestBody(req);
        try {
          bodyParams = JSON.parse(raw || '{}');
        } catch {
          bodyParams = {};
        }
      }
      const action = String(
        bodyParams.action || parsedUrl.searchParams.get('action') || parsedUrl.searchParams.get('type') || 'status'
      );
      const [
        { handleEngineRequest, verifyEngineAdminRequest, registerCronStatusProvider },
        { getCronSchedulerStatus },
      ] = await Promise.all([
        import('./footballDataEngine.ts'),
        import('./cronScheduler.ts'),
      ]);
      registerCronStatusProvider(() => getCronSchedulerStatus());
      const actionLower = action.toLowerCase();
      const isPrivileged = actionLower === 'sync' || actionLower === 'data_control';

      if (isPrivileged) {
        applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
        const authCheck = await verifyEngineAdminRequest(req.headers || {});
        if (!authCheck.authorized) {
          sendJson(res, authCheck.status, {
            success: false,
            error: authCheck.reason || 'Unauthorized',
          });
          return true;
        }
      } else {
        res.setHeader('Access-Control-Allow-Origin', '*');
      }

      const limitParam = bodyParams.limit ?? parsedUrl.searchParams.get('limit');
      const data = await handleEngineRequest({
        action,
        league: bodyParams.league || parsedUrl.searchParams.get('league') || parsedUrl.searchParams.get('leagueCode') || undefined,
        region: bodyParams.region || parsedUrl.searchParams.get('region') || undefined,
        status: (bodyParams.status || parsedUrl.searchParams.get('status')) as any,
        eventId: bodyParams.eventId || parsedUrl.searchParams.get('eventId') || undefined,
        team: bodyParams.team || parsedUrl.searchParams.get('team') || undefined,
        player: bodyParams.player || parsedUrl.searchParams.get('player') || undefined,
        query: bodyParams.query || parsedUrl.searchParams.get('query') || parsedUrl.searchParams.get('q') || undefined,
        date: bodyParams.date || parsedUrl.searchParams.get('date') || undefined,
        limit: limitParam ? Number(limitParam) : undefined,
      });
      sendCompressedPayload(req, res, 200, JSON.stringify(data), 'application/json; charset=utf-8', {
        'Cache-Control': isPrivileged ? 'no-store, max-age=0' : 'public, max-age=30, stale-while-revalidate=120',
      });
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Central Football Data Engine error' });
    }
    return true;
  }

  // Public Football, Jackpot, Highlights & SEO Data Endpoints
  if (pathname === '/api/football') {
    return dispatchToWebApiHandler(req, res, () => import('../api/football.ts'));
  }

  if (pathname === '/api/jackpots') {
    try {
      const force = Boolean(rawUrl.includes('force=true') || rawUrl.includes('force=1'));
      const { handleDirectJackpotFetch } = await import('./jackpotDirectHandler.ts');
      const data = await handleDirectJackpotFetch(force);
      sendCompressedPayload(req, res, 200, JSON.stringify(data), 'application/json; charset=utf-8', {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Failed to fetch direct jackpots' });
    }
    return true;
  }

  if (pathname === '/api/highlights') {
    try {
      const force = Boolean(
        rawUrl.includes('force=true') || rawUrl.includes('force=1') || rawUrl.includes('refresh=true')
      );
      const { handleHighlightsRequest } = await import('./highlightsHandler.ts');
      const data = await handleHighlightsRequest(force);
      sendCompressedPayload(req, res, 200, JSON.stringify(data), 'application/json; charset=utf-8', {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=120, stale-while-revalidate=600',
      });
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Failed to fetch highlights' });
    }
    return true;
  }

  if (pathname === '/api/brave-search') {
    return dispatchToWebApiHandler(req, res, () => import('../api/brave-search.ts'));
  }

  if (pathname === '/api/ahrefs-analytics' || pathname === '/api/ahrefs-site-audit-issues') {
    try {
      const endpointType = parsedUrl.searchParams.get('endpoint') || '';
      const isSiteAuditIssues =
        pathname === '/api/ahrefs-site-audit-issues' ||
        endpointType === 'site-audit-issues' ||
        endpointType === 'site-audit/issues' ||
        parsedUrl.searchParams.has('date_compared');
      const hasAiSelect =
        endpointType === 'ai-responses-count' ||
        parsedUrl.searchParams.has('select') ||
        parsedUrl.searchParams.has('target');
      const {
        handleAhrefsAnalyticsRequest,
        handleAhrefsAIResponsesCountRequest,
        handleAhrefsSiteAuditIssuesRequest,
      } = await import('./ahrefsAnalyticsHandler.ts');

      if (isSiteAuditIssues) {
        const auditData = await handleAhrefsSiteAuditIssuesRequest({
          project_id: parsedUrl.searchParams.get('project_id') || '10277130',
          date: parsedUrl.searchParams.get('date') || '2026-11-13T05:54:27Z',
          date_compared: parsedUrl.searchParams.get('date_compared') || '2026-11-12T06:16:53Z',
        });
        sendJson(res, 200, auditData, { 'Access-Control-Allow-Origin': '*' });
        return true;
      }

      if (hasAiSelect) {
        const aiData = await handleAhrefsAIResponsesCountRequest({
          target: parsedUrl.searchParams.get('target') || 'predictpro.guru/',
          select:
            parsedUrl.searchParams.get('select') ||
            'all_platforms,chatgpt,google_ai_overviews,google_ai_overviews_keywords,google_ai_mode,google_ai_mode_keywords,gemini,perplexity,copilot,grok',
        });
        sendJson(res, 200, aiData, { 'Access-Control-Allow-Origin': '*' });
        return true;
      }

      const data = await handleAhrefsAnalyticsRequest({
        project_id: parsedUrl.searchParams.get('project_id') || '10277130',
        from: parsedUrl.searchParams.get('from') || '2026-10-12T00:00:00Z',
        to: parsedUrl.searchParams.get('to') || '2026-11-10T23:59:59Z',
      });
      sendJson(res, 200, data, { 'Access-Control-Allow-Origin': '*' });
    } catch (err: any) {
      sendJson(res, 500, {
        success: false,
        error: err?.message || 'Failed to fetch Ahrefs Web Analytics v3 stats',
      });
    }
    return true;
  }

  if (pathname === '/api/pagespeed-insights') {
    try {
      const targetUrl = parsedUrl.searchParams.get('url') || 'https://www.predictpro.guru';
      const rawStrategy = (
        parsedUrl.searchParams.get('strategy') ||
        parsedUrl.searchParams.get('form_factor') ||
        'mobile'
      ).toLowerCase();
      const strategy = rawStrategy === 'desktop' ? 'desktop' : 'mobile';
      const force =
        parsedUrl.searchParams.get('force') === 'true' ||
        parsedUrl.searchParams.get('force') === '1';
      const { handlePageSpeedInsightsRequest } = await import('./pagespeedHandler.ts');
      const data = await handlePageSpeedInsightsRequest({ url: targetUrl, strategy, force });
      sendJson(res, 200, data, { 'Access-Control-Allow-Origin': '*' });
    } catch (err: any) {
      sendJson(res, 500, {
        success: false,
        error: err?.message || 'Failed to fetch Google PageSpeed Insights v5 report',
      });
    }
    return true;
  }

  // Gemini & Tactical Intelligence API Endpoints
  if (
    pathname === '/api/post-match-summary' ||
    pathname === '/api/pre-match-preview' ||
    pathname === '/api/portfolio-digest' ||
    pathname === '/api/calibration-critique' ||
    pathname === '/api/lineup-shock' ||
    pathname === '/api/audit-bet-slip'
  ) {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.end();
      return true;
    }
    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return true;
    }
    try {
      const raw = await readRequestBody(req);
      const parsed = JSON.parse(raw || '{}');
      let out: { status: number; body: unknown };
      if (pathname === '/api/post-match-summary') {
        const { handlePostMatchSummary } = await import('./postMatchSummaryHandler.ts');
        out = await handlePostMatchSummary(parsed);
      } else if (pathname === '/api/pre-match-preview') {
        const { handlePreMatchPreview } = await import('./preMatchPreviewHandler.ts');
        out = await handlePreMatchPreview(parsed);
      } else if (pathname === '/api/portfolio-digest') {
        const { handlePortfolioDigest } = await import('./portfolioDigestHandler.ts');
        out = await handlePortfolioDigest(parsed);
      } else if (pathname === '/api/calibration-critique') {
        const { handleCalibrationCritique } = await import('./calibrationCritiqueHandler.ts');
        out = await handleCalibrationCritique(parsed);
      } else if (pathname === '/api/lineup-shock') {
        const { handleLineupShockAnalysis } = await import('./lineupShockHandler.ts');
        out = await handleLineupShockAnalysis(parsed);
      } else {
        const { handleBetSlipAudit } = await import('./betSlipAuditorHandler.ts');
        out = await handleBetSlipAudit(parsed);
      }
      sendJson(res, out.status, out.body, { 'Access-Control-Allow-Origin': '*' });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Failed to process tactical AI request' });
    }
    return true;
  }

  if (pathname === '/api/daily-briefing') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.end();
      return true;
    }
    if (method === 'GET' && parsedUrl.searchParams.get('type') === 'alerts') {
      try {
        const { handleFootballRequest } = await import('./footballHandler.ts');
        const { evaluateSharpAlertsSnapshot } = await import('./dailyBriefingHandler.ts');
        const upcomingData: any = await handleFootballRequest({ type: 'upcoming' });
        const fixtures = Array.isArray(upcomingData?.fixtures)
          ? upcomingData.fixtures
          : Array.isArray(upcomingData?.matches)
            ? upcomingData.matches
            : [];
        const snapshot = evaluateSharpAlertsSnapshot(fixtures);
        sendJson(res, 200, { success: true, ...snapshot }, { 'Access-Control-Allow-Origin': '*' });
      } catch (err: any) {
        sendJson(res, 500, { success: false, error: err?.message || 'Failed to evaluate sharp alerts' });
      }
      return true;
    }
    try {
      let payload: any;
      if (method === 'GET') {
        payload = {
          mode: parsedUrl.searchParams.get('mode') === 'evening' ? 'evening' : 'morning',
          forceRefresh:
            parsedUrl.searchParams.get('force') === '1' ||
            parsedUrl.searchParams.get('forceRefresh') === 'true',
        };
      } else if (method === 'POST') {
        const raw = await readRequestBody(req);
        payload = JSON.parse(raw || '{}');
      } else {
        sendJson(res, 405, { error: 'Method not allowed' });
        return true;
      }
      const { handleDailyBriefing } = await import('./dailyBriefingHandler.ts');
      const { status, body } = await handleDailyBriefing(payload);
      sendJson(res, status, body, { 'Access-Control-Allow-Origin': '*' });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Failed to process daily briefing request' });
    }
    return true;
  }

  if (pathname === '/api/gemini-tasks') {
    if (method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const parsed = JSON.parse(raw || '{}');
        const { handleGeminiTask } = await import('./geminiHandler.ts');
        const result = await handleGeminiTask(parsed.task || 'match_analysis', parsed.payload || {});
        sendJson(res, 200, result);
      } catch (err: any) {
        sendJson(res, 500, { error: err?.message || 'Internal server error' });
      }
    } else {
      sendJson(res, 200, { status: 'ok' });
    }
    return true;
  }

  // OG Social Image Generator
  if (pathname === '/api/og') {
    try {
      const ogHandler = (await import('../api/og.ts')).default;
      const fullUrl = new URL(rawUrl || '/api/og', 'https://www.predictpro.guru');
      const webReq = new Request(fullUrl.toString(), { method });
      const webRes = await ogHandler(webReq);
      const svgBody = await webRes.text();
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.statusCode = 200;
      res.end(svgBody);
    } catch (err: any) {
      res.statusCode = 500;
      res.end(err?.message || 'Failed to render OG card');
    }
    return true;
  }

  // Agentic MCP / A2A JSON-RPC
  if (pathname === '/mcp' || pathname === '/api/a2a') {
    try {
      const raw = method === 'POST' ? await readRequestBody(req) : '{}';
      let parsed = {};
      try {
        parsed = JSON.parse(raw || '{}');
      } catch {
        parsed = {};
      }
      sendJson(res, 200, handleMcpJsonRpc(parsed), { 'Access-Control-Allow-Origin': '*' });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'MCP error' });
    }
    return true;
  }

  // Discovery headers on public pages
  if (pathname === '/.well-known/api-catalog') {
    res.setHeader('Content-Type', 'application/linkset+json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (pathname.startsWith('/.well-known/') && !pathname.endsWith('.md') && !pathname.endsWith('.zone')) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (pathname === '/auth.md' || pathname.endsWith('/SKILL.md')) {
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
  }

  const canonicalPath = pathname === '/' ? 'https://www.predictpro.guru/' : `https://www.predictpro.guru${pathname}`;
  res.setHeader('Link', buildLinkHeader(canonicalPath));
  appendVaryHeader(res, 'Accept');
  res.setHeader('Content-Signal', 'ai-train=yes, search=yes, ai-input=yes');

  const accept = String(req.headers.accept || '').toLowerCase();
  if (
    accept.includes('text/markdown') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/src/') &&
    !pathname.startsWith('/@')
  ) {
    const { markdown, tokens } = buildMarkdownForRoute(pathname || '/');
    sendCompressedPayload(req, res, 200, markdown, 'text/markdown; charset=utf-8', {
      'X-Markdown-Tokens': String(tokens),
      'Access-Control-Allow-Origin': '*',
    });
    return true;
  }

  // Search Engine Verification Files
  if (pathname === '/3qcm1kxwka5aghtkzahsphxgca1cyc6s.txt') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Robots-Tag', 'all');
    res.statusCode = 200;
    res.end('3qcm1kxwka5aghtkzahsphxgca1cyc6s');
    return true;
  }
  if (pathname === '/h2u74xmxq17qqj7na6p7g5w29zwrhhq7.txt') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Robots-Tag', 'all');
    res.statusCode = 200;
    res.end('h2u74xmxq17qqj7na6p7g5w29zwrhhq7');
    return true;
  }
  if (pathname === '/f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.statusCode = 200;
    res.end('f7qprb5m24wrvjdmkspy56hhvjmhkcn5');
    return true;
  }
  if (pathname === '/7558f47d8200767363d4bbb32b560274.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Robots-Tag', 'all');
    res.statusCode = 200;
    res.end('7558f47d8200767363d4bbb32b560274');
    return true;
  }
  if (pathname === '/ba1feaea770b61b9f281.txt') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Robots-Tag', 'all');
    res.statusCode = 200;
    res.end('fb7ff5743c0936ce0c8e');
    return true;
  }

  if (pathname === '/api/seo-prerender') {
    try {
      const targetPath = parsedUrl.searchParams.get('path') || '/';
      const [payload, liveMatches] = await Promise.all([
        resolveRouteSeoPayload(targetPath),
        resolveLiveMatchSlugs(),
      ]);
      sendJson(
        res,
        200,
        {
          success: true,
          payload,
          liveMatchesCount: liveMatches.length,
          liveMatches: liveMatches.slice(0, 60),
        },
        { 'Access-Control-Allow-Origin': '*' }
      );
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Failed to resolve server SEO payload' });
    }
    return true;
  }

  if (pathname === '/sitemap-matches.xml' || pathname === '/api/sitemap-matches') {
    try {
      const forceRefresh =
        parsedUrl.searchParams.get('refresh') === 'true' ||
        parsedUrl.searchParams.get('force') === 'true' ||
        parsedUrl.searchParams.get('force') === '1';
      const format = (parsedUrl.searchParams.get('format') || 'xml').toLowerCase();

      if (format === 'json') {
        const liveMatches = await resolveLiveMatchSlugs('https://www.predictpro.guru', {
          forceRefresh,
          crawlSupabase: true,
        });
        sendJson(
          res,
          200,
          {
            success: true,
            endpoint: '/sitemap-matches.xml',
            generatedAt: new Date().toISOString(),
            totalActiveMatchSlugs: liveMatches.length,
            matches: liveMatches,
          },
          {
            'Cache-Control': 'public, max-age=300',
            'Access-Control-Allow-Origin': '*',
          }
        );
        return true;
      }

      const xml = await buildDynamicMatchesSitemapXml('https://www.predictpro.guru', {
        forceRefresh,
        crawlSupabase: true,
        persistToPublic: true,
      });
      sendCompressedPayload(req, res, 200, xml, 'application/xml; charset=utf-8', {
        'Cache-Control': 'public, max-age=900',
        'Access-Control-Allow-Origin': '*',
        'X-Robots-Tag': 'all',
      });
    } catch (err: any) {
      res.statusCode = 500;
      res.end(err?.message || 'Failed to generate dynamic matches sitemap');
    }
    return true;
  }

  if (pathname === '/sitemap-discover-news.xml') {
    try {
      const xml = await buildDynamicDiscoverNewsSitemapXml();
      sendCompressedPayload(req, res, 200, xml, 'application/xml; charset=utf-8', {
        'Cache-Control': 'public, max-age=900',
        'Access-Control-Allow-Origin': '*',
      });
    } catch (err: any) {
      res.statusCode = 500;
      res.end(err?.message || 'Failed to generate dynamic Discover News sitemap');
    }
    return true;
  }

  if (pathname === '/feed-predictions.xml') {
    try {
      const xml = await buildDynamicPredictionsRssXml();
      sendCompressedPayload(req, res, 200, xml, 'application/rss+xml; charset=utf-8', {
        'Cache-Control': 'public, max-age=900',
        'Access-Control-Allow-Origin': '*',
      });
    } catch (err: any) {
      res.statusCode = 500;
      res.end(err?.message || 'Failed to generate predictions RSS feed');
    }
    return true;
  }

  // Protected Legacy/Individual Cron Endpoints
  if (
    pathname.startsWith('/api/') &&
    (pathname.endsWith('-cron') || pathname.includes('/cron') || pathname === '/api/indexing-cron')
  ) {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      res.end();
      return true;
    }
    try {
      const { verifyCronOrAdminHeaders } = await import('./cronAuthGuard.ts');
      const authCheck = await verifyCronOrAdminHeaders(req.headers || {});
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      if (!authCheck.authorized) {
        sendJson(res, authCheck.status, {
          success: false,
          error: authCheck.reason || 'Unauthorized',
        });
        return true;
      }
      const { handleCronTask } = await import('./cronApiHandler.ts');
      const result = await handleCronTask(pathname);
      sendJson(res, 200, result);
    } catch (err: any) {
      applyCorsHeaders(res, req.headers.origin, 'GET, POST, OPTIONS');
      sendJson(res, 500, { error: err?.message || 'Cron execution failed' });
    }
    return true;
  }

  // Any unmatched /api/* route should return 404 JSON rather than falling through to SPA HTML
  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { success: false, error: `API route not found: ${pathname}` });
    return true;
  }

  return false;
}
