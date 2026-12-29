/**
 * Ahrefs API v3 Site Explorer Server Handler
 *
 * Connects all 4 Site Explorer v3 endpoints strictly server-side:
 *   1. /v3/site-explorer/metrics-history
 *   2. /v3/site-explorer/pages-history
 *   3. /v3/site-explorer/keywords-history
 *   4. /v3/site-explorer/metrics
 *
 * Security & Worker safety guarantees:
 *   - Reads ONLY process.env.AHREFS_API_KEY (never VITE_*, never client input).
 *   - Strict allowlist validation on endpoint, target, history_grouping, select, and ISO dates.
 *   - Zero cross-request shared Promises (Cloudflare Worker safe).
 *   - Hardcoded Ahrefs HTTPS origin, 8000ms AbortController timeout cleared in finally.
 *   - Plain JSON cache (5-minute TTL, bounded entries) bypassed on refresh=true.
 *   - Zero mock or fabricated metrics: returns configured: false + empty data when unconfigured.
 */

import { sanitizeHealthErrorMessage } from './systemHealthRegistry';

export const AHREFS_API_BASE = 'https://api.ahrefs.com/v3/site-explorer';

export const DEFAULT_SE_TARGET = 'www.predictpro.guru/';
export const DEFAULT_SE_DATE_FROM = '2015-06-01';
export const DEFAULT_SE_DATE_TO = '2026-12-29';
export const DEFAULT_SE_METRICS_DATE = '2026-12-29';
export const DEFAULT_SE_GROUPING: AhrefsHistoryGrouping = 'daily';

export const DEFAULT_SE_METRICS_HISTORY_SELECT = 'date,org_traffic,org_cost,paid_traffic';
export const DEFAULT_SE_KEYWORDS_HISTORY_SELECT =
  'date,top3,top4_10,top11_20,top21_50,top51_plus';

export type AhrefsSiteExplorerEndpoint =
  | 'site-explorer-overview'
  | 'metrics-history'
  | 'pages-history'
  | 'keywords-history'
  | 'metrics';

export type AhrefsHistoryGrouping = 'daily' | 'weekly' | 'monthly';

export type AhrefsSiteExplorerStatus =
  | 'ok'
  | 'partial'
  | 'missing_credentials'
  | 'validation_error'
  | 'auth_error'
  | 'rate_limited'
  | 'upstream_timeout'
  | 'upstream_error';

export interface AhrefsMetricsHistoryPoint {
  date: string;
  org_traffic: number | null;
  org_cost: number | null;
  paid_traffic: number | null;
}

export interface AhrefsPagesHistoryPoint {
  date: string;
  pages: number | null;
  [key: string]: string | number | null;
}

export interface AhrefsKeywordsHistoryPoint {
  date: string;
  top3: number | null;
  top4_10: number | null;
  top11_20: number | null;
  top21_50: number | null;
  top51_plus: number | null;
}

export interface AhrefsMetricsSnapshot {
  org_keywords: number | null;
  paid_keywords: number | null;
  org_keywords_1_3: number | null;
  org_traffic: number | null;
  org_cost: number | null;
  paid_traffic: number | null;
  paid_cost: number | null;
  paid_pages: number | null;
  [key: string]: number | string | null;
}

export interface AhrefsCurlCommands {
  metricsHistory: string;
  pagesHistory: string;
  keywordsHistory: string;
  metrics: string;
}

export interface AhrefsEndpointMeta {
  endpoint: Exclude<AhrefsSiteExplorerEndpoint, 'site-explorer-overview'>;
  ok: boolean;
  httpStatus: number | null;
  rowCount: number;
  error: string | null;
}

export interface AhrefsSiteExplorerResponse {
  statusCode: number;
  success: boolean;
  configured: boolean;
  status: AhrefsSiteExplorerStatus;
  endpoint: AhrefsSiteExplorerEndpoint;
  target: string;
  dateFrom: string;
  dateTo: string;
  metricsDate: string;
  historyGrouping: AhrefsHistoryGrouping;
  cached: boolean;
  fetchedAt: string;
  latencyMs: number;
  error: string | null;
  message: string | null;
  endpointStatus: AhrefsEndpointMeta[];
  metricsHistory: AhrefsMetricsHistoryPoint[];
  pagesHistory: AhrefsPagesHistoryPoint[];
  keywordsHistory: AhrefsKeywordsHistoryPoint[];
  metricsSnapshot: AhrefsMetricsSnapshot | null;
  curlCommands: AhrefsCurlCommands;
}

const ALLOWED_ENDPOINTS = new Set<AhrefsSiteExplorerEndpoint>([
  'site-explorer-overview',
  'metrics-history',
  'pages-history',
  'keywords-history',
  'metrics',
]);

const ALLOWED_TARGETS = new Map<string, string>([
  ['www.predictpro.guru/', 'www.predictpro.guru/'],
  ['www.predictpro.guru', 'www.predictpro.guru/'],
  ['predictpro.guru/', 'predictpro.guru/'],
  ['predictpro.guru', 'predictpro.guru/'],
]);

const ALLOWED_GROUPINGS = new Set<AhrefsHistoryGrouping>(['daily', 'weekly', 'monthly']);

const ALLOWED_METRICS_HISTORY_FIELDS = new Set([
  'date',
  'org_traffic',
  'org_cost',
  'paid_traffic',
  'paid_cost',
]);

const ALLOWED_KEYWORDS_HISTORY_FIELDS = new Set([
  'date',
  'top3',
  'top4_10',
  'top11_20',
  'top21_50',
  'top51_plus',
]);

const UPSTREAM_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 40;

interface CacheEntry {
  expiresAt: number;
  payload: AhrefsSiteExplorerResponse;
}

const responseCache = new Map<string, CacheEntry>();

export function resetAhrefsSiteExplorerCacheForTests(): void {
  responseCache.clear();
}

export function isAhrefsSiteExplorerEndpoint(value: string | null | undefined): boolean {
  if (!value) return false;
  return ALLOWED_ENDPOINTS.has(value.trim() as AhrefsSiteExplorerEndpoint);
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yStr, mStr, dStr] = value.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 2010 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function toFiniteNumberOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function sanitizeError(err: unknown, apiKey?: string): string {
  let msg = sanitizeHealthErrorMessage(err);
  if (apiKey && apiKey.length >= 6) {
    msg = msg.split(apiKey).join('[REDACTED]');
  }
  return msg;
}

export function buildAhrefsCurlCommands(params: {
  target: string;
  dateFrom: string;
  dateTo: string;
  metricsDate: string;
  historyGrouping: AhrefsHistoryGrouping;
  metricsSelect?: string;
  keywordsSelect?: string;
}): AhrefsCurlCommands {
  const mSelect = params.metricsSelect || DEFAULT_SE_METRICS_HISTORY_SELECT;
  const kSelect = params.keywordsSelect || DEFAULT_SE_KEYWORDS_HISTORY_SELECT;
  const headerLines = [
    `  --header "Authorization: Bearer YOUR_API_KEY" \\`,
    `  --header "Content-Type: application/json" \\`,
  ].join('\n');

  return {
    metricsHistory: [
      `curl --request GET \\`,
      headerLines,
      `  --url "${AHREFS_API_BASE}/metrics-history" \\`,
      `  --get \\`,
      `  --data-urlencode 'select=${mSelect}' \\`,
      `  --data-urlencode 'target=${params.target}' \\`,
      `  --data-urlencode 'date_from=${params.dateFrom}' \\`,
      `  --data-urlencode 'date_to=${params.dateTo}' \\`,
      `  --data-urlencode 'history_grouping=${params.historyGrouping}'`,
    ].join('\n'),
    pagesHistory: [
      `curl --request GET \\`,
      headerLines,
      `  --url "${AHREFS_API_BASE}/pages-history" \\`,
      `  --get \\`,
      `  --data-urlencode 'target=${params.target}' \\`,
      `  --data-urlencode 'date_from=${params.dateFrom}' \\`,
      `  --data-urlencode 'date_to=${params.dateTo}' \\`,
      `  --data-urlencode 'history_grouping=${params.historyGrouping}'`,
    ].join('\n'),
    keywordsHistory: [
      `curl --request GET \\`,
      headerLines,
      `  --url "${AHREFS_API_BASE}/keywords-history" \\`,
      `  --get \\`,
      `  --data-urlencode 'select=${kSelect}' \\`,
      `  --data-urlencode 'target=${params.target}' \\`,
      `  --data-urlencode 'date_from=${params.dateFrom}' \\`,
      `  --data-urlencode 'date_to=${params.dateTo}' \\`,
      `  --data-urlencode 'history_grouping=${params.historyGrouping}'`,
    ].join('\n'),
    metrics: [
      `curl --request GET \\`,
      headerLines,
      `  --url "${AHREFS_API_BASE}/metrics" \\`,
      `  --get \\`,
      `  --data-urlencode 'date=${params.metricsDate}' \\`,
      `  --data-urlencode 'target=${params.target}'`,
    ].join('\n'),
  };
}

function getAhrefsServerApiKey(): string {
  // Strictly server-side environment variable only (never VITE_*).
  const key = typeof process !== 'undefined' ? process.env?.AHREFS_API_KEY : undefined;
  return typeof key === 'string' ? key.trim() : '';
}

function pruneCacheIfNeeded(): void {
  if (responseCache.size <= MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [k, v] of responseCache.entries()) {
    if (v.expiresAt <= now) responseCache.delete(k);
  }
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey === undefined) break;
    responseCache.delete(firstKey);
  }
}

function buildValidationError(
  message: string,
  endpoint: AhrefsSiteExplorerEndpoint = 'site-explorer-overview'
): AhrefsSiteExplorerResponse {
  const curlCommands = buildAhrefsCurlCommands({
    target: DEFAULT_SE_TARGET,
    dateFrom: DEFAULT_SE_DATE_FROM,
    dateTo: DEFAULT_SE_DATE_TO,
    metricsDate: DEFAULT_SE_METRICS_DATE,
    historyGrouping: DEFAULT_SE_GROUPING,
  });
  return {
    statusCode: 400,
    success: false,
    configured: Boolean(getAhrefsServerApiKey()),
    status: 'validation_error',
    endpoint,
    target: DEFAULT_SE_TARGET,
    dateFrom: DEFAULT_SE_DATE_FROM,
    dateTo: DEFAULT_SE_DATE_TO,
    metricsDate: DEFAULT_SE_METRICS_DATE,
    historyGrouping: DEFAULT_SE_GROUPING,
    cached: false,
    fetchedAt: new Date().toISOString(),
    latencyMs: 0,
    error: message,
    message,
    endpointStatus: [],
    metricsHistory: [],
    pagesHistory: [],
    keywordsHistory: [],
    metricsSnapshot: null,
    curlCommands,
  };
}

function normalizeSelect(
  rawSelect: string | null,
  defaultSelect: string,
  allowedFields: Set<string>
): string | null {
  if (!rawSelect || !rawSelect.trim()) return defaultSelect;
  const tokens = rawSelect
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return null;
  for (const token of tokens) {
    if (!allowedFields.has(token)) return null;
  }
  if (!tokens.includes('date')) tokens.unshift('date');
  return Array.from(new Set(tokens)).join(',');
}

interface FetchResult {
  ok: boolean;
  httpStatus: number | null;
  data: Record<string, unknown> | null;
  error: string | null;
  category: 'ok' | 'auth_error' | 'rate_limited' | 'upstream_timeout' | 'upstream_error';
}

async function fetchAhrefsJson(
  path: 'metrics-history' | 'pages-history' | 'keywords-history' | 'metrics',
  query: URLSearchParams,
  apiKey: string
): Promise<FetchResult> {
  const url = `${AHREFS_API_BASE}/${path}?${query.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        httpStatus: res.status,
        data: null,
        error: `Ahrefs API rejected credentials (HTTP ${res.status}). Check AHREFS_API_KEY and Site Explorer plan scope.`,
        category: 'auth_error',
      };
    }

    if (res.status === 429) {
      return {
        ok: false,
        httpStatus: 429,
        data: null,
        error: 'Ahrefs API rate limit reached (HTTP 429). Retry shortly.',
        category: 'rate_limited',
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        httpStatus: res.status,
        data: null,
        error: `Ahrefs API returned HTTP ${res.status} for ${path}.`,
        category: 'upstream_error',
      };
    }

    const parsed = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') {
      return {
        ok: false,
        httpStatus: res.status,
        data: null,
        error: `Invalid JSON response received from Ahrefs ${path}.`,
        category: 'upstream_error',
      };
    }

    return { ok: true, httpStatus: res.status, data: parsed, error: null, category: 'ok' };
  } catch (err: unknown) {
    const isAbort =
      err instanceof Error && (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));
    if (isAbort) {
      return {
        ok: false,
        httpStatus: null,
        data: null,
        error: `Ahrefs ${path} request timed out after ${UPSTREAM_TIMEOUT_MS}ms.`,
        category: 'upstream_timeout',
      };
    }
    return {
      ok: false,
      httpStatus: null,
      data: null,
      error: sanitizeError(err, apiKey),
      category: 'upstream_error',
    };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeMetricsHistory(payload: Record<string, unknown> | null): AhrefsMetricsHistoryPoint[] {
  const rows = Array.isArray(payload?.metrics)
    ? payload.metrics
    : Array.isArray(payload?.data)
      ? payload.data
      : [];
  const out: AhrefsMetricsHistoryPoint[] = [];
  for (const raw of rows) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const date = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
    if (!date) continue;
    out.push({
      date,
      org_traffic: toFiniteNumberOrNull(item.org_traffic),
      org_cost: toFiniteNumberOrNull(item.org_cost),
      paid_traffic: toFiniteNumberOrNull(item.paid_traffic),
    });
  }
  return out;
}

function normalizePagesHistory(payload: Record<string, unknown> | null): AhrefsPagesHistoryPoint[] {
  const rows = Array.isArray(payload?.pages)
    ? payload.pages
    : Array.isArray(payload?.metrics)
      ? payload.metrics
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
  const out: AhrefsPagesHistoryPoint[] = [];
  for (const raw of rows) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const date = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
    if (!date) continue;
    const point: AhrefsPagesHistoryPoint = {
      date,
      pages: toFiniteNumberOrNull(
        item.pages ?? item.org_pages ?? item.pages_count ?? item.count ?? item.top100
      ),
    };
    for (const [k, v] of Object.entries(item)) {
      if (k === 'date' || k === 'pages') continue;
      if (typeof v === 'number' && Number.isFinite(v)) point[k] = v;
      else if (typeof v === 'string' && v.length <= 40) point[k] = v;
    }
    out.push(point);
  }
  return out;
}

function normalizeKeywordsHistory(
  payload: Record<string, unknown> | null
): AhrefsKeywordsHistoryPoint[] {
  const rows = Array.isArray(payload?.keywords)
    ? payload.keywords
    : Array.isArray(payload?.metrics)
      ? payload.metrics
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
  const out: AhrefsKeywordsHistoryPoint[] = [];
  for (const raw of rows) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const date = typeof item.date === 'string' ? item.date.slice(0, 10) : '';
    if (!date) continue;
    out.push({
      date,
      top3: toFiniteNumberOrNull(item.top3),
      top4_10: toFiniteNumberOrNull(item.top4_10),
      top11_20: toFiniteNumberOrNull(item.top11_20),
      top21_50: toFiniteNumberOrNull(item.top21_50),
      top51_plus: toFiniteNumberOrNull(item.top51_plus),
    });
  }
  return out;
}

function normalizeMetricsSnapshot(payload: Record<string, unknown> | null): AhrefsMetricsSnapshot | null {
  if (!payload) return null;
  const candidate =
    payload.metrics && typeof payload.metrics === 'object' && !Array.isArray(payload.metrics)
      ? (payload.metrics as Record<string, unknown>)
      : payload;
  if (!candidate || typeof candidate !== 'object') return null;

  const snapshot: AhrefsMetricsSnapshot = {
    org_keywords: toFiniteNumberOrNull(candidate.org_keywords),
    paid_keywords: toFiniteNumberOrNull(candidate.paid_keywords),
    org_keywords_1_3: toFiniteNumberOrNull(candidate.org_keywords_1_3),
    org_traffic: toFiniteNumberOrNull(candidate.org_traffic),
    org_cost: toFiniteNumberOrNull(candidate.org_cost),
    paid_traffic: toFiniteNumberOrNull(candidate.paid_traffic),
    paid_cost: toFiniteNumberOrNull(candidate.paid_cost),
    paid_pages: toFiniteNumberOrNull(candidate.paid_pages),
  };

  for (const [k, v] of Object.entries(candidate)) {
    if (k in snapshot) continue;
    if (typeof v === 'number' && Number.isFinite(v)) snapshot[k] = v;
    else if (typeof v === 'string' && v.length <= 64) snapshot[k] = v;
  }

  return snapshot;
}

export async function handleAhrefsSiteExplorerRequest(
  searchParams: URLSearchParams
): Promise<AhrefsSiteExplorerResponse> {
  const startedAt = Date.now();
  const rawEndpoint = (searchParams.get('endpoint') || 'site-explorer-overview').trim();
  if (!ALLOWED_ENDPOINTS.has(rawEndpoint as AhrefsSiteExplorerEndpoint)) {
    return buildValidationError(
      'Invalid endpoint. Allowed values: site-explorer-overview, metrics-history, pages-history, keywords-history, metrics.'
    );
  }
  const endpoint = rawEndpoint as AhrefsSiteExplorerEndpoint;

  const rawTarget = (searchParams.get('target') || DEFAULT_SE_TARGET).trim().toLowerCase();
  const target = ALLOWED_TARGETS.get(rawTarget);
  if (!target) {
    return buildValidationError(
      'Invalid target domain. Only www.predictpro.guru/ and predictpro.guru/ are allowed.',
      endpoint
    );
  }

  const dateFrom = (searchParams.get('date_from') || DEFAULT_SE_DATE_FROM).trim();
  const dateTo = (searchParams.get('date_to') || DEFAULT_SE_DATE_TO).trim();
  const metricsDate = (searchParams.get('date') || dateTo || DEFAULT_SE_METRICS_DATE).trim();

  if (!isValidIsoDate(dateFrom) || !isValidIsoDate(dateTo) || !isValidIsoDate(metricsDate)) {
    return buildValidationError(
      'Invalid date format. Use real calendar dates in YYYY-MM-DD format.',
      endpoint
    );
  }

  if (dateFrom > dateTo) {
    return buildValidationError('Invalid date range: date_from must be on or before date_to.', endpoint);
  }

  const rawGrouping = (searchParams.get('history_grouping') || DEFAULT_SE_GROUPING)
    .trim()
    .toLowerCase();
  if (!ALLOWED_GROUPINGS.has(rawGrouping as AhrefsHistoryGrouping)) {
    return buildValidationError(
      'Invalid history_grouping. Allowed values: daily, weekly, monthly.',
      endpoint
    );
  }
  const historyGrouping = rawGrouping as AhrefsHistoryGrouping;

  const rawSelect = searchParams.get('select');
  const metricsSelect =
    endpoint === 'metrics-history'
      ? normalizeSelect(rawSelect, DEFAULT_SE_METRICS_HISTORY_SELECT, ALLOWED_METRICS_HISTORY_FIELDS)
      : DEFAULT_SE_METRICS_HISTORY_SELECT;
  const keywordsSelect =
    endpoint === 'keywords-history'
      ? normalizeSelect(rawSelect, DEFAULT_SE_KEYWORDS_HISTORY_SELECT, ALLOWED_KEYWORDS_HISTORY_FIELDS)
      : DEFAULT_SE_KEYWORDS_HISTORY_SELECT;

  if (!metricsSelect || !keywordsSelect) {
    return buildValidationError(
      'Invalid select field list for requested Ahrefs Site Explorer endpoint.',
      endpoint
    );
  }

  const curlCommands = buildAhrefsCurlCommands({
    target,
    dateFrom,
    dateTo,
    metricsDate,
    historyGrouping,
    metricsSelect,
    keywordsSelect,
  });

  const apiKey = getAhrefsServerApiKey();
  if (!apiKey) {
    return {
      statusCode: 200,
      success: false,
      configured: false,
      status: 'missing_credentials',
      endpoint,
      target,
      dateFrom,
      dateTo,
      metricsDate,
      historyGrouping,
      cached: false,
      fetchedAt: new Date().toISOString(),
      latencyMs: Date.now() - startedAt,
      error: null,
      message:
        'Ahrefs API key is not configured on the server. Set AHREFS_API_KEY in your Cloudflare Worker or server environment variables to stream live Site Explorer metrics.',
      endpointStatus: [],
      metricsHistory: [],
      pagesHistory: [],
      keywordsHistory: [],
      metricsSnapshot: null,
      curlCommands,
    };
  }

  const forceRefresh = searchParams.get('refresh') === 'true';
  const cacheKey = `${endpoint}|${target}|${dateFrom}|${dateTo}|${metricsDate}|${historyGrouping}|${metricsSelect}|${keywordsSelect}`;
  if (!forceRefresh) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        ...cached.payload,
        cached: true,
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  const targetsToFetch: Array<Exclude<AhrefsSiteExplorerEndpoint, 'site-explorer-overview'>> =
    endpoint === 'site-explorer-overview'
      ? ['metrics-history', 'pages-history', 'keywords-history', 'metrics']
      : [endpoint];

  const metricsHistoryParams = new URLSearchParams({
    date_from: dateFrom,
    date_to: dateTo,
    history_grouping: historyGrouping,
    select: metricsSelect,
    target,
  });

  const pagesHistoryParams = new URLSearchParams({
    target,
    date_from: dateFrom,
    date_to: dateTo,
    history_grouping: historyGrouping,
  });

  const keywordsHistoryParams = new URLSearchParams({
    select: keywordsSelect,
    target,
    date_from: dateFrom,
    date_to: dateTo,
    history_grouping: historyGrouping,
  });

  const metricsParams = new URLSearchParams({
    date: metricsDate,
    target,
  });

  const paramMap = {
    'metrics-history': metricsHistoryParams,
    'pages-history': pagesHistoryParams,
    'keywords-history': keywordsHistoryParams,
    metrics: metricsParams,
  } as const;

  const settled = await Promise.all(
    targetsToFetch.map(async (ep) => {
      const result = await fetchAhrefsJson(ep, paramMap[ep], apiKey);
      return { ep, result };
    })
  );

  let metricsHistory: AhrefsMetricsHistoryPoint[] = [];
  let pagesHistory: AhrefsPagesHistoryPoint[] = [];
  let keywordsHistory: AhrefsKeywordsHistoryPoint[] = [];
  let metricsSnapshot: AhrefsMetricsSnapshot | null = null;
  const endpointStatus: AhrefsEndpointMeta[] = [];

  let successCount = 0;
  let firstError: { message: string; category: FetchResult['category'] } | null = null;

  for (const { ep, result } of settled) {
    if (result.ok) {
      successCount += 1;
      let rowCount = 0;
      if (ep === 'metrics-history') {
        metricsHistory = normalizeMetricsHistory(result.data);
        rowCount = metricsHistory.length;
      } else if (ep === 'pages-history') {
        pagesHistory = normalizePagesHistory(result.data);
        rowCount = pagesHistory.length;
      } else if (ep === 'keywords-history') {
        keywordsHistory = normalizeKeywordsHistory(result.data);
        rowCount = keywordsHistory.length;
      } else if (ep === 'metrics') {
        metricsSnapshot = normalizeMetricsSnapshot(result.data);
        rowCount = metricsSnapshot ? 1 : 0;
      }
      endpointStatus.push({
        endpoint: ep,
        ok: true,
        httpStatus: result.httpStatus,
        rowCount,
        error: null,
      });
    } else {
      const cleanErr = result.error ? sanitizeError(result.error, apiKey) : `Failed to load ${ep}.`;
      if (!firstError) {
        firstError = { message: cleanErr, category: result.category };
      }
      endpointStatus.push({
        endpoint: ep,
        ok: false,
        httpStatus: result.httpStatus,
        rowCount: 0,
        error: cleanErr,
      });
    }
  }

  let status: AhrefsSiteExplorerStatus = 'ok';
  let statusCode = 200;
  let success = true;

  if (successCount === 0 && firstError) {
    success = false;
    status = firstError.category === 'ok' ? 'upstream_error' : firstError.category;
    statusCode =
      firstError.category === 'auth_error'
        ? 502
        : firstError.category === 'rate_limited'
          ? 429
          : firstError.category === 'upstream_timeout'
            ? 504
            : 502;
  } else if (successCount < settled.length) {
    status = 'partial';
  }

  const payload: AhrefsSiteExplorerResponse = {
    statusCode,
    success,
    configured: true,
    status,
    endpoint,
    target,
    dateFrom,
    dateTo,
    metricsDate,
    historyGrouping,
    cached: false,
    fetchedAt: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
    error: success ? null : firstError?.message || 'Unable to fetch Ahrefs Site Explorer data.',
    message:
      status === 'partial'
        ? `Loaded ${successCount} of ${settled.length} Ahrefs Site Explorer endpoints.`
        : null,
    endpointStatus,
    metricsHistory,
    pagesHistory,
    keywordsHistory,
    metricsSnapshot,
    curlCommands,
  };

  if (status === 'ok' || status === 'partial') {
    pruneCacheIfNeeded();
    responseCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
  }

  return payload;
}
