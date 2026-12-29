/**
 * Cloudflare Pages Function - Universal API Router for /api/*
 * Handles all incoming API requests and routes them to native serverless handlers.
 * Compatible with Cloudflare Workers / Pages Functions runtime.
 */

type ApiHandler = (request: Request) => Promise<Response>;
type ApiHandlerLoader = () => Promise<{ default: ApiHandler }>;

const ROUTE_MAP: Record<string, ApiHandlerLoader> = {
  'adsterra-stats': () => import('../../src/api/adsterra-stats'),
  'ahrefs-analytics': () => import('../../src/api/ahrefs-analytics'),
  'ahrefs-site-audit-issues': () => import('../../src/api/ahrefs-analytics'),
  'audit-bet-slip': () => import('../../src/api/audit-bet-slip'),
  'booking-codes-cron': () => import('../../src/api/booking-codes-cron'),
  'brave-search': () => import('../../src/api/brave-search'),
  'calibration-critique': () => import('../../src/api/calibration-critique'),
  'cleanup-cron': () => import('../../src/api/cleanup-cron'),
  'daily-briefing': () => import('../../src/api/daily-briefing'),
  'daily-predictions-cron': () => import('../../src/api/daily-predictions-cron'),
  'engine': () => import('../../src/api/engine'),
  'evening-recap-cron': () => import('../../src/api/evening-recap-cron'),
  'football': () => import('../../src/api/football'),
  'gemini-tasks': () => import('../../src/api/gemini-tasks'),
  'google-crawl-cron': () => import('../../src/api/google-crawl-cron'),
  'health': () => import('../../src/api/health'),
  'highlights': () => import('../../src/api/football'),
  'indexing-cron': () => import('../../src/api/indexing-cron'),
  'jackpot-cron': () => import('../../src/api/jackpot-cron'),
  'jackpots': () => import('../../src/api/jackpots'),
  'keepalive': () => import('../../src/api/keepalive'),
  'lineup-shock': () => import('../../src/api/lineup-shock'),
  'live-momentum-cron': () => import('../../src/api/live-momentum-cron'),
  'markdown': () => import('../../src/api/markdown'),
  'mcp': () => import('../../src/api/mcp'),
  'a2a': () => import('../../src/api/mcp'),
  'odds-drift-cron': () => import('../../src/api/odds-drift-cron'),
  'og': () => import('../../src/api/og'),
  'pagespeed-insights': () => import('../../src/api/pagespeed-insights'),
  'ping-search-engines': () => import('../../src/api/indexing-cron'),
  'portfolio-digest': () => import('../../src/api/portfolio-digest'),
  'post-match-summary': () => import('../../src/api/post-match-summary'),
  'pre-match-preview': () => import('../../src/api/pre-match-preview'),
  'referee-props-cron': () => import('../../src/api/referee-props-cron'),
  'seo-prerender': () => import('../../src/api/seo-prerender'),
  'settle-results-cron': () => import('../../src/api/settle-results-cron'),
  'sitemap-cron': () => import('../../src/api/sitemap-cron'),
  'sitemap-matches': () => import('../../src/api/sitemap-matches'),
  'standings-cron': () => import('../../src/api/standings-cron'),
  'status': () => import('../../src/api/health'),
  'subscription-reminders-cron': () => import('../../src/api/subscription-reminders-cron'),
  'system-health': () => import('../../src/api/system-health'),
  'telegram-broadcast': () => import('../../src/api/telegram-broadcast'),
  'telegram-broadcast-cron': () => import('../../src/api/telegram-broadcast-cron'),
  'telegram-config': () => import('../../src/api/telegram-broadcast'),
  'value-bets-cron': () => import('../../src/api/value-bets-cron'),
};

export function syncCloudflareEnvToProcess(env?: Record<string, unknown>): void {
  if (!env || typeof process === 'undefined' || !process.env) return;
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string' && value.length > 0 && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

export async function onRequest(context: {
  request: Request;
  env?: Record<string, unknown>;
  params?: Record<string, string | string[]>;
}): Promise<Response> {
  syncCloudflareEnvToProcess(context.env);
  const { request } = context;
  const url = new URL(request.url);

  // Extract path segment after /api/
  const segments = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const routeKey = segments[0] || '';

  const loadHandler = ROUTE_MAP[routeKey];
  if (!loadHandler) {
    return new Response(
      JSON.stringify({
        error: 'Not Found',
        message: `API route /api/${routeKey} not found`,
        status: 404,
      }),
      {
        status: 404,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }

  try {
    const mod = await loadHandler();
    const handler = mod?.default;
    if (typeof handler !== 'function') {
      return new Response(
        JSON.stringify({
          error: 'Internal Server Error',
          message: `API route /api/${routeKey} handler unavailable`,
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    return await handler(request);
  } catch {
    return new Response(
      JSON.stringify({
        error: 'Internal Server Error',
        message: 'Error processing API request',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}
