import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard.ts';
import { buildTrustedCorsHeaders } from '../server/automationCors.ts';
import {
  buildSystemHealthSnapshot,
  classifyUpstreamError,
  recordServiceFailure,
  recordServiceSuccess,
  sanitizeHealthErrorMessage,
} from '../server/systemHealthRegistry.ts';
import { getFootballCacheStats } from '../services/footballDataCache.ts';

async function checkDatabaseConnectivity() {
  const supaUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supaKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!supaUrl || !supaKey) {
    return {
      status: 'unavailable' as const,
      lastErrorCategory: 'missing_credentials' as const,
      lastErrorMessage: 'Database URL or key not configured on server',
    };
  }

  const startMs = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${supaUrl.replace(/\/$/, '')}/auth/v1/health`, {
      headers: { apikey: supaKey },
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Date.now() - startMs);
    if (res.ok || res.status === 404) {
      recordServiceSuccess('database', {
        latencyMs,
        cacheState: 'fresh',
        details: { reachable: true, httpStatus: res.status },
      });
      return undefined;
    }
    const errMsg = `Database health endpoint returned HTTP ${res.status}`;
    recordServiceFailure('database', {
      errorCategory: classifyUpstreamError(null, res.status),
      errorMessage: errMsg,
      latencyMs,
    });
    return {
      status: 'unavailable' as const,
      lastErrorCategory: classifyUpstreamError(null, res.status),
      lastErrorMessage: errMsg,
    };
  } catch (err) {
    const cat = classifyUpstreamError(err);
    const msg = sanitizeHealthErrorMessage(err);
    recordServiceFailure('database', {
      errorCategory: cat,
      errorMessage: msg,
      latencyMs: Math.max(1, Date.now() - startMs),
    });
    return {
      status: 'unavailable' as const,
      lastErrorCategory: cat,
      lastErrorMessage: msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(request: Request): Promise<Response> {
  const origin = request.headers.get('origin') || undefined;
  const cors = buildTrustedCorsHeaders(origin, 'GET, OPTIONS');
  const method = (request.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  if (method !== 'GET') {
    return new Response(JSON.stringify({ success: false, error: `Method ${method} not allowed.` }), {
      status: 405,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
    });
  }

  const authCheck = await verifyCronOrAdminHeaders(request.headers);
  if (!authCheck.authorized) {
    const unauth = buildUnauthorizedResponse(authCheck);
    const headers = new Headers(unauth.headers);
    Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
    return new Response(unauth.body, { status: unauth.status, headers });
  }

  const url = new URL(request.url || '/api/system-health', 'https://www.predictpro.guru');
  const runProbe = url.searchParams.get('probe') === 'true';

  const dbUpdate = runProbe ? await checkDatabaseConnectivity() : undefined;
  const cacheStats = getFootballCacheStats();

  const snapshot = buildSystemHealthSnapshot({
    database: dbUpdate,
    cacheDetails: {
      clientCacheEntries: cacheStats.activeEntries,
      clientStaleEntries: cacheStats.staleEntries,
    },
  });

  return new Response(JSON.stringify(snapshot), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      ...cors,
    },
  });
}
