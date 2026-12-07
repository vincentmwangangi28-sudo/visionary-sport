/**
 * Static Host API Bridge (Pure Static CDNs Fallback)
 *
 * Only activates as a fallback for public, unauthenticated read routes
 * (`/api/football`, `/api/highlights`, `/api/jackpots`, `/api/health`, `/api/status`,
 * `/api/keepalive`) when a pure static CDN returns SPA `text/html` or `404`.
 *
 * Production Render Node Web Service (`www.predictpro.guru`, `*.onrender.com`) and
 * all authenticated, cron, admin, Telegram, and AI endpoints ALWAYS pass straight
 * through to the real backend server (`nativeFetch`) and never return synthetic
 * `200 OK` payloads.
 */

let isInstalled = false;
let isStaticHostConfirmed = false;

const responseCache = new Map<string, { timestamp: number; payload: unknown }>();
const inflightRequests = new Map<string, Promise<unknown>>();
const CACHE_TTL_MS = 25_000;

export function resetStaticHostApiBridgeForTests(): void {
  isInstalled = false;
  isStaticHostConfirmed = false;
  responseCache.clear();
  inflightRequests.clear();
}

function hasPrivilegedHeaders(input: RequestInfo | URL, init?: RequestInit): boolean {
  const checkHeaders = (headers?: HeadersInit): boolean => {
    if (!headers) return false;
    if (headers instanceof Headers) {
      return headers.has('authorization') || headers.has('x-cron-secret');
    }
    if (Array.isArray(headers)) {
      return headers.some(([k]) => {
        const lower = k.toLowerCase();
        return lower === 'authorization' || lower === 'x-cron-secret';
      });
    }
    return Object.keys(headers).some((k) => {
      const lower = k.toLowerCase();
      return lower === 'authorization' || lower === 'x-cron-secret';
    });
  };

  if (checkHeaders(init?.headers)) return true;
  if (typeof Request !== 'undefined' && input instanceof Request && checkHeaders(input.headers)) {
    return true;
  }
  return false;
}

function getRequestMethod(input: RequestInfo | URL, init?: RequestInit): string {
  if (init?.method) return init.method.toUpperCase();
  if (typeof Request !== 'undefined' && input instanceof Request && input.method) {
    return input.method.toUpperCase();
  }
  return 'GET';
}

function isPublicStaticFallbackRoute(pathname: string): 'football' | 'jackpots' | 'health' | null {
  if (pathname === '/api/football' || pathname.startsWith('/api/football/') || pathname === '/api/highlights' || pathname.startsWith('/api/highlights/')) {
    return 'football';
  }
  if (pathname === '/api/jackpots' || pathname.startsWith('/api/jackpots/')) {
    return 'jackpots';
  }
  if (pathname === '/api/health' || pathname === '/api/status' || pathname === '/api/keepalive') {
    return 'health';
  }
  return null;
}

function parseFootballParamsFromUrl(urlObj: URL): {
  type?: string;
  league?: string;
  eventId?: string;
  homeTeam?: string;
  awayTeam?: string;
  query?: string;
  date?: string;
} {
  const isHighlights =
    urlObj.pathname.includes('/api/highlights') ||
    urlObj.searchParams.get('type') === 'highlights';

  return {
    type: isHighlights ? 'highlights' : urlObj.searchParams.get('type') || 'upcoming',
    league:
      urlObj.searchParams.get('league') ||
      urlObj.searchParams.get('leagueCode') ||
      undefined,
    eventId: urlObj.searchParams.get('eventId') || undefined,
    homeTeam:
      urlObj.searchParams.get('homeTeam') ||
      urlObj.searchParams.get('home') ||
      undefined,
    awayTeam:
      urlObj.searchParams.get('awayTeam') ||
      urlObj.searchParams.get('away') ||
      undefined,
    query:
      urlObj.searchParams.get('query') ||
      urlObj.searchParams.get('q') ||
      undefined,
    date: urlObj.searchParams.get('date') || undefined,
  };
}

async function executeClientFootballHandler(urlObj: URL): Promise<Response> {
  const cacheKey = `${urlObj.pathname}${urlObj.search}`;
  const now = Date.now();
  const cached = responseCache.get(cacheKey);
  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return new Response(JSON.stringify(cached.payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-PredictPro-Bridge': 'static-edge-cache',
      },
    });
  }

  let pending = inflightRequests.get(cacheKey);
  if (!pending) {
    const params = parseFootballParamsFromUrl(urlObj);
    pending = import('@/server/footballHandler')
      .then(({ handleFootballRequest }) => handleFootballRequest(params))
      .then((data) => {
        responseCache.set(cacheKey, { timestamp: Date.now(), payload: data });
        return data;
      })
      .finally(() => {
        inflightRequests.delete(cacheKey);
      });
    inflightRequests.set(cacheKey, pending);
  }

  const result = await pending;
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-PredictPro-Bridge': 'static-edge-direct',
    },
  });
}

async function executeClientJackpotHandler(urlObj: URL): Promise<Response> {
  const { handleDirectJackpotFetch } = await import('@/server/jackpotDirectHandler');
  const data = await handleDirectJackpotFetch(urlObj.searchParams.get('force') === 'true');
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-PredictPro-Bridge': 'static-edge-jackpot',
    },
  });
}

function createStaticHealthFallbackResponse(): Response {
  return new Response(
    JSON.stringify({
      ok: true,
      success: true,
      status: 'static_edge_cdn',
      mode: 'static_edge_cdn',
      backendAvailable: false,
      timestamp: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-PredictPro-Bridge': 'static-edge-health',
      },
    }
  );
}

async function runStaticFallback(
  routeKind: 'football' | 'jackpots' | 'health',
  urlObj: URL
): Promise<Response> {
  if (routeKind === 'football') {
    return executeClientFootballHandler(urlObj);
  }
  if (routeKind === 'jackpots') {
    return executeClientJackpotHandler(urlObj);
  }
  return createStaticHealthFallbackResponse();
}

export function initStaticHostApiBridge(): void {
  if (isInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return;
  }
  isInstalled = true;

  // Skip monkey-patching on local dev, AI Studio preview, and full-stack Render Web Service hosts
  // where backend /api/* routes are served natively by Node (`server.ts` / Vite middleware).
  const hostname = (window.location.hostname || '').toLowerCase();
  if (
    hostname.endsWith('.run.app') ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === 'predictpro.guru' ||
    hostname === 'www.predictpro.guru' ||
    hostname.endsWith('.onrender.com')
  ) {
    return;
  }

  // Only confirm static CDN mode upfront on static-only hosts without Node/serverless backends.
  if (hostname.endsWith('.github.io') || hostname.endsWith('.pages.dev')) {
    isStaticHostConfirmed = true;
  }

  const nativeFetch = window.fetch.bind(window);

  const bridgedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let urlString = '';
    try {
      if (typeof input === 'string') {
        urlString = input;
      } else if (input instanceof URL) {
        urlString = input.href;
      } else if (input && typeof input === 'object' && 'url' in input) {
        urlString = input.url;
      }
    } catch {
      return nativeFetch(input, init);
    }

    if (!urlString) {
      return nativeFetch(input, init);
    }

    let urlObj: URL | null = null;
    try {
      urlObj = new URL(urlString, window.location.origin);
    } catch {
      return nativeFetch(input, init);
    }

    // Never intercept cross-origin calls, non-API paths, authenticated calls, or mutations.
    if (
      urlObj.origin !== window.location.origin ||
      !urlObj.pathname.startsWith('/api/') ||
      hasPrivilegedHeaders(input, init)
    ) {
      return nativeFetch(input, init);
    }

    const method = getRequestMethod(input, init);
    if (method !== 'GET' && method !== 'HEAD') {
      return nativeFetch(input, init);
    }

    // Strict allowlist: privileged/admin/cron/Telegram/AI routes ALWAYS go straight to backend.
    const routeKind = isPublicStaticFallbackRoute(urlObj.pathname);
    if (!routeKind) {
      return nativeFetch(input, init);
    }

    if (isStaticHostConfirmed) {
      return runStaticFallback(routeKind, urlObj);
    }

    // Probe backend first; only fall back if host returned SPA HTML or 404/405 for this public route.
    try {
      const response = await nativeFetch(input, init);
      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      if (contentType.includes('text/html') || response.status === 404 || response.status === 405) {
        isStaticHostConfirmed = true;
        return runStaticFallback(routeKind, urlObj);
      }

      return response;
    } catch {
      isStaticHostConfirmed = true;
      return runStaticFallback(routeKind, urlObj);
    }
  };

  try {
    Object.defineProperty(window, 'fetch', {
      value: bridgedFetch,
      configurable: true,
      writable: true,
    });
  } catch {
    // Fallback if window.fetch is non-configurable in a restricted iframe environment
  }
}
