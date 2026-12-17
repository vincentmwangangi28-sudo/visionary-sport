/**
 * PredictPro Shared System Health Telemetry & Error Classification Registry
 *
 * Records sanitized per-service health, latencies, failure counts, error categories,
 * cache states, and configuration presence (never raw secret values or stack traces).
 */

export type MonitoredServiceKey =
  | 'football_live'
  | 'football_upcoming'
  | 'football_standings'
  | 'analytics'
  | 'news_brave'
  | 'telegram'
  | 'database'
  | 'cache';

export type ServiceHealthStatus = 'healthy' | 'degraded' | 'unavailable' | 'standby';

export type CacheFreshnessState = 'fresh' | 'cached' | 'stale' | 'unavailable';

export type ErrorCategory =
  | 'upstream_timeout'
  | 'upstream_http_error'
  | 'rate_limited'
  | 'validation_error'
  | 'auth_error'
  | 'missing_credentials'
  | 'storage_unavailable'
  | 'network_error'
  | 'unexpected_error';

export interface ServiceHealthRecord {
  service: MonitoredServiceKey;
  label: string;
  status: ServiceHealthStatus;
  cacheState: CacheFreshnessState;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastSyncAt: string | null;
  lastErrorCategory: ErrorCategory | null;
  lastErrorMessage: string | null;
  consecutiveFailures: number;
  totalSuccesses: number;
  totalFailures: number;
  rateLimitedCount: number;
  lastLatencyMs: number | null;
  avgLatencyMs: number | null;
  staleFallbackCount: number;
  details: Record<string, string | number | boolean | null>;
}

const SERVICE_LABELS: Record<MonitoredServiceKey, string> = {
  football_live: 'Football API · Live Matches',
  football_upcoming: 'Football API · Upcoming Fixtures',
  football_standings: 'Football API · League Standings',
  analytics: 'Privacy Analytics Ingestion',
  news_brave: 'Brave Search & Sports News Wire',
  telegram: 'Telegram Broadcast Dispatcher',
  database: 'Supabase Persistence',
  cache: 'Football & News Response Cache',
};

const serviceRegistry = new Map<MonitoredServiceKey, ServiceHealthRecord>();
const latencySamples = new Map<MonitoredServiceKey, number[]>();

const cacheCounters = {
  hits: 0,
  misses: 0,
  staleServes: 0,
  lastUpdatedAt: null as string | null,
};

function createInitialRecord(service: MonitoredServiceKey): ServiceHealthRecord {
  return {
    service,
    label: SERVICE_LABELS[service],
    status: 'standby',
    cacheState: 'unavailable',
    lastSuccessAt: null,
    lastFailureAt: null,
    lastSyncAt: null,
    lastErrorCategory: null,
    lastErrorMessage: null,
    consecutiveFailures: 0,
    totalSuccesses: 0,
    totalFailures: 0,
    rateLimitedCount: 0,
    lastLatencyMs: null,
    avgLatencyMs: null,
    staleFallbackCount: 0,
    details: {},
  };
}

function getOrCreateRecord(service: MonitoredServiceKey): ServiceHealthRecord {
  let rec = serviceRegistry.get(service);
  if (!rec) {
    rec = createInitialRecord(service);
    serviceRegistry.set(service, rec);
  }
  return rec;
}

/**
 * Strips any potential secret tokens, bearer values, query keys, or stack traces
 * so public/admin error messages remain completely safe.
 */
export function sanitizeHealthErrorMessage(raw: unknown): string {
  const str = raw instanceof Error ? raw.message : String(raw ?? 'Service error');
  return str
    .replace(/bot\d+:[A-Za-z0-9_-]+/gi, 'bot[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/(api[_-]?key|token|secret|password|authorization)=([^\s&]+)/gi, '$1=[REDACTED]')
    .replace(/\s+at\s+[^\n]+/g, '')
    .replace(/\/[^\s:]+\.(ts|tsx|js|mjs|cjs):\d+(:\d+)?/g, '[server]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200) || 'Service temporarily unavailable';
}

export function classifyUpstreamError(err: unknown, httpStatus?: number): ErrorCategory {
  if (httpStatus === 429) return 'rate_limited';
  if (httpStatus === 401 || httpStatus === 403) return 'auth_error';
  if (httpStatus && httpStatus >= 400 && httpStatus < 500) return 'validation_error';
  if (httpStatus && httpStatus >= 500) return 'upstream_http_error';

  const msg = String(err instanceof Error ? err.message : err ?? '').toLowerCase();
  const name = err instanceof Error ? err.name.toLowerCase() : '';
  if (name.includes('abort') || msg.includes('timeout') || msg.includes('aborted')) {
    return 'upstream_timeout';
  }
  if (msg.includes('rate limit') || msg.includes('429')) {
    return 'rate_limited';
  }
  if (msg.includes('enotfound') || msg.includes('econn') || msg.includes('fetch failed') || msg.includes('network')) {
    return 'network_error';
  }
  if (msg.includes('erofs') || msg.includes('eacces') || msg.includes('enoent')) {
    return 'storage_unavailable';
  }
  return 'unexpected_error';
}

function recordLatency(service: MonitoredServiceKey, latencyMs?: number): void {
  if (typeof latencyMs !== 'number' || !Number.isFinite(latencyMs) || latencyMs < 0) return;
  const rounded = Math.round(latencyMs);
  const rec = getOrCreateRecord(service);
  rec.lastLatencyMs = rounded;
  const list = latencySamples.get(service) || [];
  list.push(rounded);
  if (list.length > 25) list.shift();
  latencySamples.set(service, list);
  rec.avgLatencyMs = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
}

export function recordServiceSuccess(
  service: MonitoredServiceKey,
  options?: {
    latencyMs?: number;
    cacheState?: CacheFreshnessState;
    details?: Record<string, string | number | boolean | null>;
    status?: ServiceHealthStatus;
  }
): void {
  const rec = getOrCreateRecord(service);
  const nowIso = new Date().toISOString();
  rec.status = options?.status || (options?.cacheState === 'stale' ? 'degraded' : 'healthy');
  rec.cacheState = options?.cacheState || 'fresh';
  rec.lastSuccessAt = nowIso;
  rec.lastSyncAt = nowIso;
  rec.consecutiveFailures = 0;
  rec.totalSuccesses += 1;
  rec.lastErrorCategory = null;
  rec.lastErrorMessage = null;
  if (options?.cacheState === 'stale') {
    rec.staleFallbackCount += 1;
  }
  if (options?.details) {
    rec.details = { ...rec.details, ...options.details };
  }
  recordLatency(service, options?.latencyMs);
}

export function recordServiceDegraded(
  service: MonitoredServiceKey,
  options: {
    errorCategory: ErrorCategory;
    errorMessage: unknown;
    latencyMs?: number;
    cacheState?: CacheFreshnessState;
    details?: Record<string, string | number | boolean | null>;
  }
): void {
  const rec = getOrCreateRecord(service);
  const nowIso = new Date().toISOString();
  rec.status = 'degraded';
  rec.cacheState = options.cacheState || 'stale';
  rec.lastFailureAt = nowIso;
  rec.lastErrorCategory = options.errorCategory;
  rec.lastErrorMessage = sanitizeHealthErrorMessage(options.errorMessage);
  rec.totalFailures += 1;
  if (options.errorCategory === 'rate_limited') {
    rec.rateLimitedCount += 1;
  }
  if (options.cacheState === 'stale') {
    rec.staleFallbackCount += 1;
  }
  if (options.details) {
    rec.details = { ...rec.details, ...options.details };
  }
  recordLatency(service, options.latencyMs);
}

export function recordServiceFailure(
  service: MonitoredServiceKey,
  options: {
    errorCategory: ErrorCategory;
    errorMessage: unknown;
    latencyMs?: number;
    details?: Record<string, string | number | boolean | null>;
  }
): void {
  const rec = getOrCreateRecord(service);
  const nowIso = new Date().toISOString();
  rec.status = 'unavailable';
  rec.cacheState = 'unavailable';
  rec.lastFailureAt = nowIso;
  rec.lastErrorCategory = options.errorCategory;
  rec.lastErrorMessage = sanitizeHealthErrorMessage(options.errorMessage);
  rec.consecutiveFailures += 1;
  rec.totalFailures += 1;
  if (options.errorCategory === 'rate_limited') {
    rec.rateLimitedCount += 1;
  }
  if (options.details) {
    rec.details = { ...rec.details, ...options.details };
  }
  recordLatency(service, options.latencyMs);
}

export function recordCacheEvent(kind: 'hit' | 'miss' | 'stale'): void {
  if (kind === 'hit') cacheCounters.hits += 1;
  else if (kind === 'miss') cacheCounters.misses += 1;
  else if (kind === 'stale') cacheCounters.staleServes += 1;
  cacheCounters.lastUpdatedAt = new Date().toISOString();
}

export interface SystemHealthSnapshot {
  success: true;
  overallStatus: 'healthy' | 'degraded' | 'unavailable';
  checkedAt: string;
  runtime: 'vercel_serverless' | 'node_server';
  environment: {
    hasBraveSearchKey: boolean;
    hasTelegramBotToken: boolean;
    hasTelegramChatId: boolean;
    hasSupabaseUrl: boolean;
    hasSupabasePublicKey: boolean;
    hasSupabaseServiceKey: boolean;
    hasCronSecret: boolean;
    hasGeminiKey: boolean;
    hasAdsterraApiKey: boolean;
  };
  services: Record<MonitoredServiceKey, ServiceHealthRecord>;
  cache: {
    hits: number;
    misses: number;
    staleServes: number;
    lastUpdatedAt: string | null;
  };
}

function hasEnv(name: string): boolean {
  if (typeof process === 'undefined' || !process.env) return false;
  return Boolean(String(process.env[name] || '').trim());
}

export function buildSystemHealthSnapshot(extra?: {
  database?: Partial<ServiceHealthRecord>;
  cacheDetails?: Record<string, string | number | boolean | null>;
}): SystemHealthSnapshot {
  const allKeys: MonitoredServiceKey[] = [
    'football_live',
    'football_upcoming',
    'football_standings',
    'analytics',
    'news_brave',
    'telegram',
    'database',
    'cache',
  ];

  const envFlags = {
    hasBraveSearchKey: hasEnv('BRAVE_SEARCH_API_KEY'),
    hasTelegramBotToken: hasEnv('TELEGRAM_BOT_TOKEN'),
    hasTelegramChatId: hasEnv('TELEGRAM_CHAT_ID'),
    hasSupabaseUrl: hasEnv('SUPABASE_URL') || hasEnv('VITE_SUPABASE_URL'),
    hasSupabasePublicKey: hasEnv('VITE_SUPABASE_PUBLISHABLE_KEY') || hasEnv('VITE_SUPABASE_ANON_KEY'),
    hasSupabaseServiceKey: hasEnv('SUPABASE_SERVICE_ROLE_KEY'),
    hasCronSecret: hasEnv('CRON_SECRET'),
    hasGeminiKey: hasEnv('GEMINI_API_KEY') || hasEnv('GOOGLE_API_KEY'),
    hasAdsterraApiKey: hasEnv('ADSTERRA_API_KEY'),
  };

  // Seed cache service snapshot from counters
  const cacheRec = getOrCreateRecord('cache');
  cacheRec.status = 'healthy';
  cacheRec.cacheState = cacheCounters.hits > 0 ? 'cached' : 'fresh';
  cacheRec.lastSyncAt = cacheCounters.lastUpdatedAt;
  cacheRec.details = {
    hits: cacheCounters.hits,
    misses: cacheCounters.misses,
    staleServes: cacheCounters.staleServes,
    ...(extra?.cacheDetails || {}),
  };

  if (extra?.database) {
    const dbRec = getOrCreateRecord('database');
    Object.assign(dbRec, extra.database);
  } else {
    const dbRec = getOrCreateRecord('database');
    if (dbRec.status === 'standby') {
      dbRec.status = envFlags.hasSupabaseUrl ? 'healthy' : 'unavailable';
      dbRec.details = {
        configured: envFlags.hasSupabaseUrl,
        serviceRoleConfigured: envFlags.hasSupabaseServiceKey,
      };
    }
  }

  const services = {} as Record<MonitoredServiceKey, ServiceHealthRecord>;
  let hasUnavailable = false;
  let hasDegraded = false;

  for (const key of allKeys) {
    const rec = { ...getOrCreateRecord(key) };
    services[key] = rec;
    if (rec.status === 'unavailable' && key !== 'telegram') {
      hasUnavailable = true;
    } else if (rec.status === 'degraded' || (rec.status === 'unavailable' && key === 'telegram')) {
      hasDegraded = true;
    }
  }

  const overallStatus: SystemHealthSnapshot['overallStatus'] = hasUnavailable
    ? 'unavailable'
    : hasDegraded
    ? 'degraded'
    : 'healthy';

  return {
    success: true,
    overallStatus,
    checkedAt: new Date().toISOString(),
    runtime: hasEnv('VERCEL') ? 'vercel_serverless' : 'node_server',
    environment: envFlags,
    services,
    cache: { ...cacheCounters },
  };
}

export function resetSystemHealthRegistryForTests(): void {
  serviceRegistry.clear();
  latencySamples.clear();
  cacheCounters.hits = 0;
  cacheCounters.misses = 0;
  cacheCounters.staleServes = 0;
  cacheCounters.lastUpdatedAt = null;
}
