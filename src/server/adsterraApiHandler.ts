/**
 * Server-side Adsterra Publisher API v3 Client & Handler
 *
 * Reads `process.env.ADSTERRA_API_KEY` exclusively on the server and proxies
 * authenticated admin requests to `https://api3.adsterratools.com/publisher/*`
 * with strict input validation, timeout guards, and short in-memory caching.
 */

import { sanitizeHealthErrorMessage } from './systemHealthRegistry.ts';

const ADSTERRA_API_BASE = 'https://api3.adsterratools.com/publisher';
const DEFAULT_DOMAIN_ID = '6285777';
const REQUEST_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 120_000;

export type AdsterraApiAction = 'overview' | 'domains' | 'placements' | 'stats';
export type AdsterraGroupBy = 'date' | 'placement' | 'domain' | 'country';

export interface AdsterraDomainItem {
  id: string;
  title: string;
}

export interface AdsterraPlacementItem {
  id: string;
  domainId: string;
  title: string;
}

export interface AdsterraStatsRow {
  date?: string;
  domainId?: string;
  placementId?: string;
  country?: string;
  impressions: number;
  clicks: number;
  ctr: number;
  cpm: number;
  revenue: number;
}

export interface AdsterraApiResult {
  statusCode: number;
  payload: {
    success: boolean;
    configured: boolean;
    status: 'ok' | 'missing_credentials' | 'validation_error' | 'auth_error' | 'upstream_error' | 'timeout';
    domainId: string;
    startDate: string;
    finishDate: string;
    groupBy: AdsterraGroupBy;
    cached?: boolean;
    fetchedAt: string;
    domains?: AdsterraDomainItem[];
    placements?: AdsterraPlacementItem[];
    rows?: AdsterraStatsRow[];
    totals?: {
      impressions: number;
      clicks: number;
      ctr: number;
      cpm: number;
      revenue: number;
    };
    message?: string;
  };
}

interface CacheEntry {
  expiresAt: number;
  payload: AdsterraApiResult['payload'];
}

const responseCache = new Map<string, CacheEntry>();

export function resetAdsterraApiCacheForTests(): void {
  responseCache.clear();
}

function getServerAdsterraKey(): string {
  if (typeof process === 'undefined' || !process.env) return '';
  return String(process.env.ADSTERRA_API_KEY || '').trim();
}

function getDefaultDomainId(): string {
  if (typeof process === 'undefined' || !process.env) return DEFAULT_DOMAIN_ID;
  const raw = String(process.env.ADSTERRA_DOMAIN_ID || DEFAULT_DOMAIN_ID).trim();
  return /^\d{1,12}$/.test(raw) ? raw : DEFAULT_DOMAIN_ID;
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDefaultDateWindow(): { startDate: string; finishDate: string } {
  const now = new Date();
  const start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  return {
    startDate: formatUtcDate(start),
    finishDate: formatUtcDate(now),
  };
}

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val;
}

function extractRowsArray(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const candidate = obj.items ?? obj.data ?? obj.result ?? obj.rows;
    if (Array.isArray(candidate)) {
      return candidate.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
    }
  }
  return [];
}

function toNumber(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function normalizeStatsRows(raw: unknown): AdsterraStatsRow[] {
  return extractRowsArray(raw).map((row) => {
    const impressions = Math.max(0, Math.round(toNumber(row.impression ?? row.impressions)));
    const clicks = Math.max(0, Math.round(toNumber(row.clicks ?? row.click)));
    const revenue = Number(toNumber(row.revenue).toFixed(4));
    const ctr =
      row.ctr !== undefined
        ? Number(toNumber(row.ctr).toFixed(2))
        : impressions > 0
        ? Number(((clicks / impressions) * 100).toFixed(2))
        : 0;
    const cpm =
      row.cpm !== undefined
        ? Number(toNumber(row.cpm).toFixed(4))
        : impressions > 0
        ? Number(((revenue / impressions) * 1000).toFixed(4))
        : 0;

    return {
      ...(row.date ? { date: String(row.date) } : {}),
      ...(row.domain_id ?? row.domain ? { domainId: String(row.domain_id ?? row.domain) } : {}),
      ...(row.placement_id ?? row.placement ? { placementId: String(row.placement_id ?? row.placement) } : {}),
      ...(row.country ? { country: String(row.country) } : {}),
      impressions,
      clicks,
      ctr,
      cpm,
      revenue,
    };
  });
}

function computeTotals(rows: AdsterraStatsRow[]) {
  let impressions = 0;
  let clicks = 0;
  let revenue = 0;
  for (const r of rows) {
    impressions += r.impressions;
    clicks += r.clicks;
    revenue += r.revenue;
  }
  const ctr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0;
  const cpm = impressions > 0 ? Number(((revenue / impressions) * 1000).toFixed(4)) : 0;
  return {
    impressions,
    clicks,
    ctr,
    cpm,
    revenue: Number(revenue.toFixed(4)),
  };
}

async function fetchAdsterraJson(pathWithQuery: string, apiKey: string): Promise<{ ok: true; data: unknown } | { ok: false; status: number; timeout?: boolean; error: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${ADSTERRA_API_BASE}${pathWithQuery}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-API-Key': apiKey,
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: `Adsterra API returned HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    return { ok: true, data };
  } catch (err) {
    const name = err instanceof Error ? err.name.toLowerCase() : '';
    const msg = sanitizeHealthErrorMessage(err);
    const isTimeout = name.includes('abort') || msg.toLowerCase().includes('abort') || msg.toLowerCase().includes('timeout');
    return {
      ok: false,
      status: isTimeout ? 504 : 502,
      timeout: isTimeout,
      error: isTimeout ? 'Adsterra API request timed out' : msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function handleAdsterraApiRequest(searchParams: URLSearchParams): Promise<AdsterraApiResult> {
  const defaults = getDefaultDateWindow();
  const rawAction = (searchParams.get('action') || 'overview').trim().toLowerCase();
  const rawStart = (searchParams.get('start_date') || defaults.startDate).trim();
  const rawFinish = (searchParams.get('finish_date') || defaults.finishDate).trim();
  const rawGroupBy = (searchParams.get('group_by') || 'placement').trim().toLowerCase();
  const rawDomain = (searchParams.get('domain') || getDefaultDomainId()).trim();

  const allowedActions = new Set<AdsterraApiAction>(['overview', 'domains', 'placements', 'stats']);
  const allowedGroupBy = new Set<AdsterraGroupBy>(['date', 'placement', 'domain', 'country']);

  if (!allowedActions.has(rawAction as AdsterraApiAction)) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        configured: Boolean(getServerAdsterraKey()),
        status: 'validation_error',
        domainId: getDefaultDomainId(),
        startDate: defaults.startDate,
        finishDate: defaults.finishDate,
        groupBy: 'placement',
        fetchedAt: new Date().toISOString(),
        message: 'Invalid action parameter. Allowed values: overview, domains, placements, stats.',
      },
    };
  }

  if (!isValidIsoDate(rawStart) || !isValidIsoDate(rawFinish) || rawStart > rawFinish) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        configured: Boolean(getServerAdsterraKey()),
        status: 'validation_error',
        domainId: getDefaultDomainId(),
        startDate: defaults.startDate,
        finishDate: defaults.finishDate,
        groupBy: 'placement',
        fetchedAt: new Date().toISOString(),
        message: 'Invalid date range. Use YYYY-MM-DD with start_date <= finish_date.',
      },
    };
  }

  if (!allowedGroupBy.has(rawGroupBy as AdsterraGroupBy)) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        configured: Boolean(getServerAdsterraKey()),
        status: 'validation_error',
        domainId: getDefaultDomainId(),
        startDate: rawStart,
        finishDate: rawFinish,
        groupBy: 'placement',
        fetchedAt: new Date().toISOString(),
        message: 'Invalid group_by parameter. Allowed values: date, placement, domain, country.',
      },
    };
  }

  if (!/^\d{1,12}$/.test(rawDomain)) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        configured: Boolean(getServerAdsterraKey()),
        status: 'validation_error',
        domainId: getDefaultDomainId(),
        startDate: rawStart,
        finishDate: rawFinish,
        groupBy: rawGroupBy as AdsterraGroupBy,
        fetchedAt: new Date().toISOString(),
        message: 'Invalid domain ID parameter. Must be a numeric Adsterra website ID.',
      },
    };
  }

  const action = rawAction as AdsterraApiAction;
  const groupBy = rawGroupBy as AdsterraGroupBy;
  const apiKey = getServerAdsterraKey();

  if (!apiKey) {
    return {
      statusCode: 200,
      payload: {
        success: false,
        configured: false,
        status: 'missing_credentials',
        domainId: rawDomain,
        startDate: rawStart,
        finishDate: rawFinish,
        groupBy,
        fetchedAt: new Date().toISOString(),
        message: 'ADSTERRA_API_KEY is not configured in server environment variables.',
      },
    };
  }

  const forceRefresh = searchParams.get('refresh') === 'true';
  const cacheKey = `${action}:${rawDomain}:${rawStart}:${rawFinish}:${groupBy}`;
  if (!forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        statusCode: 200,
        payload: {
          ...cached.payload,
          cached: true,
        },
      };
    }
  }

  const statsQuery = new URLSearchParams({
    start_date: rawStart,
    finish_date: rawFinish,
    domain: rawDomain,
  });
  statsQuery.append('group_by[]', groupBy);

  if (action === 'domains') {
    const res = await fetchAdsterraJson('/domains.json', apiKey);
    if (!res.ok) {
      const isAuth = res.status === 401 || res.status === 403;
      return {
        statusCode: res.timeout ? 504 : 502,
        payload: {
          success: false,
          configured: true,
          status: res.timeout ? 'timeout' : isAuth ? 'auth_error' : 'upstream_error',
          domainId: rawDomain,
          startDate: rawStart,
          finishDate: rawFinish,
          groupBy,
          fetchedAt: new Date().toISOString(),
          message: isAuth ? 'Adsterra API key was rejected by upstream server.' : res.error,
        },
      };
    }
    const domains: AdsterraDomainItem[] = extractRowsArray(res.data).map((d) => ({
      id: String(d.id ?? ''),
      title: String(d.title ?? d.domain ?? ''),
    }));
    const payload: AdsterraApiResult['payload'] = {
      success: true,
      configured: true,
      status: 'ok',
      domainId: rawDomain,
      startDate: rawStart,
      finishDate: rawFinish,
      groupBy,
      cached: false,
      fetchedAt: new Date().toISOString(),
      domains,
    };
    responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return { statusCode: 200, payload };
  }

  if (action === 'placements') {
    const res = await fetchAdsterraJson(`/domain/${encodeURIComponent(rawDomain)}/placements.json`, apiKey);
    if (!res.ok) {
      const isAuth = res.status === 401 || res.status === 403;
      return {
        statusCode: res.timeout ? 504 : 502,
        payload: {
          success: false,
          configured: true,
          status: res.timeout ? 'timeout' : isAuth ? 'auth_error' : 'upstream_error',
          domainId: rawDomain,
          startDate: rawStart,
          finishDate: rawFinish,
          groupBy,
          fetchedAt: new Date().toISOString(),
          message: isAuth ? 'Adsterra API key was rejected by upstream server.' : res.error,
        },
      };
    }
    const placements: AdsterraPlacementItem[] = extractRowsArray(res.data).map((p) => ({
      id: String(p.id ?? ''),
      domainId: String(p.domain_id ?? rawDomain),
      title: String(p.title ?? p.name ?? ''),
    }));
    const payload: AdsterraApiResult['payload'] = {
      success: true,
      configured: true,
      status: 'ok',
      domainId: rawDomain,
      startDate: rawStart,
      finishDate: rawFinish,
      groupBy,
      cached: false,
      fetchedAt: new Date().toISOString(),
      placements,
    };
    responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return { statusCode: 200, payload };
  }

  if (action === 'stats') {
    const res = await fetchAdsterraJson(`/stats.json?${statsQuery.toString()}`, apiKey);
    if (!res.ok) {
      const isAuth = res.status === 401 || res.status === 403;
      return {
        statusCode: res.timeout ? 504 : 502,
        payload: {
          success: false,
          configured: true,
          status: res.timeout ? 'timeout' : isAuth ? 'auth_error' : 'upstream_error',
          domainId: rawDomain,
          startDate: rawStart,
          finishDate: rawFinish,
          groupBy,
          fetchedAt: new Date().toISOString(),
          message: isAuth ? 'Adsterra API key was rejected by upstream server.' : res.error,
        },
      };
    }
    const rows = normalizeStatsRows(res.data);
    const payload: AdsterraApiResult['payload'] = {
      success: true,
      configured: true,
      status: 'ok',
      domainId: rawDomain,
      startDate: rawStart,
      finishDate: rawFinish,
      groupBy,
      cached: false,
      fetchedAt: new Date().toISOString(),
      rows,
      totals: computeTotals(rows),
    };
    responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
    return { statusCode: 200, payload };
  }

  // 'overview': fetch placements + stats concurrently
  const [placementsRes, statsRes] = await Promise.all([
    fetchAdsterraJson(`/domain/${encodeURIComponent(rawDomain)}/placements.json`, apiKey),
    fetchAdsterraJson(`/stats.json?${statsQuery.toString()}`, apiKey),
  ]);

  if (!statsRes.ok) {
    const isAuth = statsRes.status === 401 || statsRes.status === 403;
    return {
      statusCode: statsRes.timeout ? 504 : 502,
      payload: {
        success: false,
        configured: true,
        status: statsRes.timeout ? 'timeout' : isAuth ? 'auth_error' : 'upstream_error',
        domainId: rawDomain,
        startDate: rawStart,
        finishDate: rawFinish,
        groupBy,
        fetchedAt: new Date().toISOString(),
        message: isAuth ? 'Adsterra API key was rejected by upstream server.' : statsRes.error,
      },
    };
  }

  const placements: AdsterraPlacementItem[] = placementsRes.ok
    ? extractRowsArray(placementsRes.data).map((p) => ({
        id: String(p.id ?? ''),
        domainId: String(p.domain_id ?? rawDomain),
        title: String(p.title ?? p.name ?? ''),
      }))
    : [];
  const rows = normalizeStatsRows(statsRes.data);
  const payload: AdsterraApiResult['payload'] = {
    success: true,
    configured: true,
    status: 'ok',
    domainId: rawDomain,
    startDate: rawStart,
    finishDate: rawFinish,
    groupBy,
    cached: false,
    fetchedAt: new Date().toISOString(),
    placements,
    rows,
    totals: computeTotals(rows),
  };
  responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
  return { statusCode: 200, payload };
}
