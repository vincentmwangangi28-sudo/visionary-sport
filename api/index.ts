/**
 * Consolidated Vercel Serverless Function Router (/api/index)
 * Routes all /api/* and /mcp endpoints through a single Vercel Function
 * so deployments stay well within Vercel Hobby's 12-function limit.
 */

type WebHandler = (request: Request) => Promise<Response> | Response;
type HandlerModule = { default: WebHandler };

const ROUTE_LOADERS: Record<string, () => Promise<HandlerModule>> = {
  'adsterra-stats': () => import('../src/api/adsterra-stats'),
  'ahrefs-analytics': () => import('../src/api/ahrefs-analytics'),
  'analytics': () => import('../src/api/analytics'),
  'audit-bet-slip': () => import('../src/api/audit-bet-slip'),
  'automation-cron': () => import('../src/api/automation-cron'),
  'automation': () => import('../src/api/automation'),
  'booking-codes-cron': () => import('../src/api/booking-codes-cron'),
  'brave-search': () => import('../src/api/brave-search'),
  'calibration-critique': () => import('../src/api/calibration-critique'),
  'cleanup-cron': () => import('../src/api/cleanup-cron'),
  'cron-runner': () => import('../src/api/cron-runner'),
  'cron-status': () => import('../src/api/cron-status'),
  'daily-briefing-cron': () => import('../src/api/daily-briefing-cron'),
  'daily-briefing': () => import('../src/api/daily-briefing'),
  'daily-predictions-cron': () => import('../src/api/daily-predictions-cron'),
  'engine': () => import('../src/api/engine'),
  'evening-recap-cron': () => import('../src/api/evening-recap-cron'),
  'football': () => import('../src/api/football'),
  'gemini-prewarm-cron': () => import('../src/api/gemini-prewarm-cron'),
  'gemini-tasks': () => import('../src/api/gemini-tasks'),
  'google-crawl-cron': () => import('../src/api/google-crawl-cron'),
  'health': () => import('../src/api/health'),
  'indexing-cron': () => import('../src/api/indexing-cron'),
  'jackpot-cron': () => import('../src/api/jackpot-cron'),
  'jackpots': () => import('../src/api/jackpots'),
  'keepalive': () => import('../src/api/keepalive'),
  'lineup-shock': () => import('../src/api/lineup-shock'),
  'live-momentum-cron': () => import('../src/api/live-momentum-cron'),
  'markdown': () => import('../src/api/markdown'),
  'mcp': () => import('../src/api/mcp'),
  'odds-drift-cron': () => import('../src/api/odds-drift-cron'),
  'og': () => import('../src/api/og'),
  'pagespeed-insights': () => import('../src/api/pagespeed-insights'),
  'portfolio-digest-cron': () => import('../src/api/portfolio-digest-cron'),
  'portfolio-digest': () => import('../src/api/portfolio-digest'),
  'post-match-summary': () => import('../src/api/post-match-summary'),
  'pre-match-preview': () => import('../src/api/pre-match-preview'),
  'referee-props-cron': () => import('../src/api/referee-props-cron'),
  'seo-prerender': () => import('../src/api/seo-prerender'),
  'settle-results-cron': () => import('../src/api/settle-results-cron'),
  'sitemap-cron': () => import('../src/api/sitemap-cron'),
  'sitemap-matches': () => import('../src/api/sitemap-matches'),
  'standings-cron': () => import('../src/api/standings-cron'),
  'subscription-reminders-cron': () => import('../src/api/subscription-reminders-cron'),
  'sync-live-fixtures-cron': () => import('../src/api/sync-live-fixtures-cron'),
  'system-health': () => import('../src/api/system-health'),
  'telegram-broadcast-cron': () => import('../src/api/telegram-broadcast-cron'),
  'telegram-broadcast': () => import('../src/api/telegram-broadcast'),
  'value-bets-cron': () => import('../src/api/value-bets-cron'),
  'weekly-calibration-cron': () => import('../src/api/weekly-calibration-cron'),
};

const ROUTE_ALIASES: Record<string, { target: string; defaultParams?: Record<string, string> }> = {
  'ping-search-engines': { target: 'indexing-cron' },
  'a2a': { target: 'mcp' },
  'status': { target: 'health' },
  'telegram-config': { target: 'telegram-broadcast', defaultParams: { mode: 'config' } },
  'highlights': { target: 'football', defaultParams: { type: 'highlights' } },
  'ahrefs-site-audit-issues': { target: 'ahrefs-analytics' },
};

async function dispatchWebRequest(request: Request): Promise<Response> {
  const incomingUrl = new URL(request.url, 'https://www.predictpro.guru');
  const routeParam = incomingUrl.searchParams.get('__route');

  let subPath = '';
  if (routeParam) {
    subPath = routeParam.replace(/^\/+|\/+$/g, '') || 'health';
  } else if (incomingUrl.pathname === '/mcp') {
    subPath = 'mcp';
  } else {
    subPath = incomingUrl.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '') || 'health';
  }

  let rawKey = subPath.split('/')[0] || 'health';
  if (rawKey === 'index') {
    rawKey = 'health';
    subPath = 'health';
  }

  const alias = ROUTE_ALIASES[rawKey];
  const resolvedKey = alias?.target || rawKey;

  if (resolvedKey === 'sitemap-matches.xml') {
    const loader = ROUTE_LOADERS['sitemap-matches'];
    const mod = await loader();
    return mod.default(request);
  }

  const loader = ROUTE_LOADERS[resolvedKey];
  if (!loader) {
    return new Response(
      JSON.stringify({
        success: false,
        error: `API route not found: /api/${subPath}`,
      }),
      {
        status: 404,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  const rebuiltUrl = new URL(incomingUrl.toString());
  rebuiltUrl.searchParams.delete('__route');
  if (alias?.defaultParams) {
    for (const [k, v] of Object.entries(alias.defaultParams)) {
      if (!rebuiltUrl.searchParams.has(k)) {
        rebuiltUrl.searchParams.set(k, v);
      }
    }
  }
  rebuiltUrl.pathname = resolvedKey === 'mcp' && incomingUrl.pathname === '/mcp'
    ? '/mcp'
    : `/api/${subPath}`;

  const method = (request.method || 'GET').toUpperCase();
  const forwardedHeaders = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower !== 'host' && lower !== 'content-length' && lower !== 'transfer-encoding' && lower !== 'connection') {
      forwardedHeaders.append(key, value);
    }
  });

  const init: RequestInit = {
    method,
    headers: forwardedHeaders,
  };
  if (method !== 'GET' && method !== 'HEAD') {
    try {
      const buf = await request.arrayBuffer();
      if (buf && buf.byteLength > 0) {
        init.body = buf;
      }
    } catch {
      // ignore empty/unreadable body and let downstream handler validate cleanly
    }
  }

  const forwardedRequest = new Request(rebuiltUrl.toString(), init);
  const mod = await loader();
  return mod.default(forwardedRequest);
}

function readNodeBody(req: any): Promise<Buffer | undefined> {
  const method = String(req?.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') return Promise.resolve(undefined);
  if (req?.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
    if (typeof req.body === 'string') return Promise.resolve(Buffer.from(req.body));
    return Promise.resolve(Buffer.from(JSON.stringify(req.body)));
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    req.on('end', () => resolve(chunks.length > 0 ? Buffer.concat(chunks) : undefined));
    req.on('error', reject);
  });
}

export default async function handler(req: any, res?: any): Promise<any> {
  if (typeof Request !== 'undefined' && req instanceof Request) {
    return dispatchWebRequest(req);
  }

  try {
    const proto =
      String(req?.headers?.['x-forwarded-proto'] || 'https').split(',')[0].trim() || 'https';
    const host =
      String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || 'www.predictpro.guru')
        .split(',')[0]
        .trim();
    const rawPath = String(req?.url || '/api/health');
    const fullUrl = new URL(rawPath, `${proto}://${host}`);

    const headers = new Headers();
    for (const [k, v] of Object.entries(req?.headers || {})) {
      if (Array.isArray(v)) {
        v.forEach((item) => headers.append(k, String(item)));
      } else if (v !== undefined) {
        headers.set(k, String(v));
      }
    }

    const bodyBuf = await readNodeBody(req);
    const webRequest = new Request(fullUrl.toString(), {
      method: req?.method || 'GET',
      headers,
      body: bodyBuf,
    });

    const webResponse = await dispatchWebRequest(webRequest);
    res.statusCode = webResponse.status;
    webResponse.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    const outBuf = Buffer.from(await webResponse.arrayBuffer());
    res.end(outBuf);
  } catch (err: any) {
    if (res && !res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      res.end(
        JSON.stringify({
          success: false,
          error: 'API router execution error',
        })
      );
      return;
    }
    throw err;
  }
}
