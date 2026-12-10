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

export function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' https: http: data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src 'self' https: http: wss: ws:; img-src 'self' https: http: data: blob:; media-src 'self' https: http: data: blob:; frame-src 'self' https: http:; frame-ancestors *; object-src 'none'; base-uri 'self';"
  );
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

  // Privacy-Conscious Aggregate Analytics (Zero PII)
  if (pathname === '/api/analytics/event') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'POST, OPTIONS');
      res.end();
      return true;
    }
    if (method !== 'POST') {
      sendJson(res, 405, { success: false, error: 'Method not allowed' });
      return true;
    }
    try {
      const raw = await readRequestBody(req);
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(raw || '{}');
      } catch {
        parsed = {};
      }
      const { isValidPrivacyEventType, recordPrivacyAnalyticsEvent } = await import(
        './privacyAnalyticsStore.ts'
      );
      if (!isValidPrivacyEventType(parsed.eventType)) {
        sendJson(res, 400, {
          success: false,
          error: 'Invalid or unsupported analytics eventType.',
        });
        return true;
      }
      const outcome = recordPrivacyAnalyticsEvent(parsed.eventType, parsed.context);
      applyCorsHeaders(res, req.headers.origin, 'POST, OPTIONS');
      sendJson(res, 202, { success: true, ...outcome }, { 'Cache-Control': 'no-store' });
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Analytics event error' });
    }
    return true;
  }

  if (pathname === '/api/analytics/summary') {
    if (method === 'OPTIONS') {
      res.statusCode = 204;
      applyCorsHeaders(res, req.headers.origin, 'GET, OPTIONS');
      res.end();
      return true;
    }
    if (method !== 'GET') {
      sendJson(res, 405, { success: false, error: 'Method not allowed' });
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
      const { getPrivacyAnalyticsSummary } = await import('./privacyAnalyticsStore.ts');
      sendJson(
        res,
        200,
        { success: true, summary: getPrivacyAnalyticsSummary() },
        { 'Cache-Control': 'no-store, max-age=0' }
      );
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Analytics summary error' });
    }
    return true;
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

  // Protected Telegram Config & Broadcast
  if (pathname === '/api/telegram-config') {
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
      const { handleTelegramRequest } = await import('./telegramHandler.ts');
      if (method === 'POST') {
        const raw = await readRequestBody(req);
        const parsed = JSON.parse(raw || '{}');
        const result = await handleTelegramRequest({ action: 'configure_bot', ...parsed });
        sendJson(res, 200, result);
      } else {
        const result = await handleTelegramRequest({ action: 'get_config' });
        sendJson(res, 200, result);
      }
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Failed to configure Telegram' });
    }
    return true;
  }

  if (pathname === '/api/telegram-broadcast') {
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
      const parsed = JSON.parse(raw || '{"action":"check_bot"}');
      const { handleTelegramRequest } = await import('./telegramHandler.ts');
      const result = await handleTelegramRequest(parsed);
      sendJson(res, 200, result);
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Telegram handler failed' });
    }
    return true;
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
      const { handleEngineRequest, verifyEngineAdminRequest } = await import('./footballDataEngine.ts');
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
    try {
      const type = parsedUrl.searchParams.get('type') || 'upcoming';
      const league = parsedUrl.searchParams.get('league') || undefined;
      const eventId = parsedUrl.searchParams.get('eventId') || undefined;
      const { handleFootballRequest } = await import('./footballHandler.ts');
      const data = await handleFootballRequest({ type, league, eventId });
      const cacheControl =
        type === 'live'
          ? 'public, max-age=15, stale-while-revalidate=45'
          : 'public, max-age=60, stale-while-revalidate=300';
      sendCompressedPayload(req, res, 200, JSON.stringify(data), 'application/json; charset=utf-8', {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': cacheControl,
      });
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Failed to fetch football data' });
    }
    return true;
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
    try {
      const q = parsedUrl.searchParams.get('q') || parsedUrl.searchParams.get('query') || undefined;
      const type = parsedUrl.searchParams.get('type') || 'all';
      const count = parsedUrl.searchParams.get('count') || '8';
      const freshness = parsedUrl.searchParams.get('freshness') || undefined;
      const force =
        parsedUrl.searchParams.get('force') === 'true' ||
        parsedUrl.searchParams.get('refresh') === 'true';
      const { handleBraveSearchRequest } = await import('./braveSearchHandler.ts');
      const data = await handleBraveSearchRequest({ q, type, count, freshness, force });
      sendCompressedPayload(req, res, 200, JSON.stringify(data), 'application/json; charset=utf-8', {
        'Cache-Control': 'public, max-age=120',
        'Access-Control-Allow-Origin': '*',
      });
    } catch (err: any) {
      sendJson(res, 500, { success: false, error: err?.message || 'Brave Search API failed' });
    }
    return true;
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
      const ogHandler = (await import('../../api/og.ts')).default;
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
