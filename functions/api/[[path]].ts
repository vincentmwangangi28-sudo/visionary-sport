/**
 * Cloudflare Pages Function - Universal API Router for /api/*
 * Handles all incoming API requests and routes them to native serverless handlers.
 * Compatible with Cloudflare Workers / Pages Functions runtime.
 */

import adsterraStatsHandler from '../../src/api/adsterra-stats';
import ahrefsHandler from '../../src/api/ahrefs-analytics';
import auditBetSlipHandler from '../../src/api/audit-bet-slip';
import bookingCodesCronHandler from '../../src/api/booking-codes-cron';
import braveSearchHandler from '../../src/api/brave-search';
import calibrationCritiqueHandler from '../../src/api/calibration-critique';
import cleanupCronHandler from '../../src/api/cleanup-cron';
import dailyBriefingHandler from '../../src/api/daily-briefing';
import dailyPredictionsCronHandler from '../../src/api/daily-predictions-cron';
import engineHandler from '../../src/api/engine';
import eveningRecapCronHandler from '../../src/api/evening-recap-cron';
import footballHandler from '../../src/api/football';
import geminiTasksHandler from '../../src/api/gemini-tasks';
import googleCrawlCronHandler from '../../src/api/google-crawl-cron';
import healthHandler from '../../src/api/health';
import indexingCronHandler from '../../src/api/indexing-cron';
import jackpotCronHandler from '../../src/api/jackpot-cron';
import jackpotsHandler from '../../src/api/jackpots';
import keepaliveHandler from '../../src/api/keepalive';
import lineupShockHandler from '../../src/api/lineup-shock';
import liveMomentumCronHandler from '../../src/api/live-momentum-cron';
import markdownHandler from '../../src/api/markdown';
import mcpHandler from '../../src/api/mcp';
import oddsDriftCronHandler from '../../src/api/odds-drift-cron';
import ogHandler from '../../src/api/og';
import pagespeedHandler from '../../src/api/pagespeed-insights';
import portfolioDigestHandler from '../../src/api/portfolio-digest';
import postMatchSummaryHandler from '../../src/api/post-match-summary';
import preMatchPreviewHandler from '../../src/api/pre-match-preview';
import refereePropsCronHandler from '../../src/api/referee-props-cron';
import seoPrerenderHandler from '../../src/api/seo-prerender';
import settleResultsCronHandler from '../../src/api/settle-results-cron';
import sitemapCronHandler from '../../src/api/sitemap-cron';
import sitemapMatchesHandler from '../../src/api/sitemap-matches';
import standingsCronHandler from '../../src/api/standings-cron';
import subscriptionRemindersCronHandler from '../../src/api/subscription-reminders-cron';
import systemHealthHandler from '../../src/api/system-health';
import telegramBroadcastCronHandler from '../../src/api/telegram-broadcast-cron';
import telegramBroadcastHandler from '../../src/api/telegram-broadcast';
import valueBetsCronHandler from '../../src/api/value-bets-cron';

type ApiHandler = (request: Request) => Promise<Response>;

const ROUTE_MAP: Record<string, ApiHandler> = {
  'adsterra-stats': adsterraStatsHandler,
  'ahrefs-analytics': ahrefsHandler,
  'ahrefs-site-audit-issues': ahrefsHandler,
  'audit-bet-slip': auditBetSlipHandler,
  'booking-codes-cron': bookingCodesCronHandler,
  'brave-search': braveSearchHandler,
  'calibration-critique': calibrationCritiqueHandler,
  'cleanup-cron': cleanupCronHandler,
  'daily-briefing': dailyBriefingHandler,
  'daily-predictions-cron': dailyPredictionsCronHandler,
  'engine': engineHandler,
  'evening-recap-cron': eveningRecapCronHandler,
  'football': footballHandler,
  'gemini-tasks': geminiTasksHandler,
  'google-crawl-cron': googleCrawlCronHandler,
  'health': healthHandler,
  'highlights': footballHandler,
  'indexing-cron': indexingCronHandler,
  'jackpot-cron': jackpotCronHandler,
  'jackpots': jackpotsHandler,
  'keepalive': keepaliveHandler,
  'lineup-shock': lineupShockHandler,
  'live-momentum-cron': liveMomentumCronHandler,
  'markdown': markdownHandler,
  'mcp': mcpHandler,
  'a2a': mcpHandler,
  'odds-drift-cron': oddsDriftCronHandler,
  'og': ogHandler,
  'pagespeed-insights': pagespeedHandler,
  'ping-search-engines': indexingCronHandler,
  'portfolio-digest': portfolioDigestHandler,
  'post-match-summary': postMatchSummaryHandler,
  'pre-match-preview': preMatchPreviewHandler,
  'referee-props-cron': refereePropsCronHandler,
  'seo-prerender': seoPrerenderHandler,
  'settle-results-cron': settleResultsCronHandler,
  'sitemap-cron': sitemapCronHandler,
  'sitemap-matches': sitemapMatchesHandler,
  'standings-cron': standingsCronHandler,
  'status': healthHandler,
  'subscription-reminders-cron': subscriptionRemindersCronHandler,
  'system-health': systemHealthHandler,
  'telegram-broadcast': telegramBroadcastHandler,
  'telegram-broadcast-cron': telegramBroadcastCronHandler,
  'telegram-config': telegramBroadcastHandler,
  'value-bets-cron': valueBetsCronHandler,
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

  const handler = ROUTE_MAP[routeKey];
  if (!handler) {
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
