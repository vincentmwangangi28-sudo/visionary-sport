import fs from 'fs';
import path from 'path';
import {
  recordServiceDegraded,
  recordServiceSuccess,
  sanitizeHealthErrorMessage,
} from './systemHealthRegistry.ts';

export const PRIVACY_ANALYTICS_EVENT_TYPES = [
  'homepage_view',
  'match_centre_view',
  'team_profile_view',
  'player_profile_view',
  'competition_view',
  'article_view',
  'beyond_scoreline_view',
  'search_query',
  'favourite_add',
  'pwa_prompt_shown',
  'pwa_install_accepted',
  'ad_requested',
  'ad_filled',
  'ad_unfilled',
  'ad_fallback',
  'ad_viewable',
] as const;

export type PrivacyAnalyticsEventType = (typeof PRIVACY_ANALYTICS_EVENT_TYPES)[number];

const ALLOWED_EVENTS_SET = new Set<string>(PRIVACY_ANALYTICS_EVENT_TYPES);

export interface PrivacyAdSlotCounters {
  requested: number;
  filled: number;
  unfilled: number;
  fallback: number;
  viewable: number;
}

export interface PrivacyAnalyticsSummary {
  totals: Record<PrivacyAnalyticsEventType, number>;
  totalEvents: number;
  dailyCounts: Record<string, Partial<Record<PrivacyAnalyticsEventType, number>>>;
  topCategories: Record<string, number>;
  adSlots: Record<string, PrivacyAdSlotCounters>;
  lastUpdated: string;
  storageMode: 'disk_backed' | 'memory_fallback';
}

const RUNTIME_DIR = path.resolve(process.cwd(), '.runtime-data');
const ANALYTICS_FILE = path.join(RUNTIME_DIR, 'privacy-analytics.json');

// Bounded sliding-window rate-limiter & duplicate suppression (anonymous caller key -> timestamps)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_EVENTS = 120;
const DUPLICATE_SUPPRESSION_MS = 2500;
const callerRateWindows = new Map<string, number[]>();
const recentEventDedupe = new Map<string, number>();

const AD_EVENT_TO_SLOT_FIELD: Partial<Record<PrivacyAnalyticsEventType, keyof PrivacyAdSlotCounters>> = {
  ad_requested: 'requested',
  ad_filled: 'filled',
  ad_unfilled: 'unfilled',
  ad_fallback: 'fallback',
  ad_viewable: 'viewable',
};

function createEmptyTotals(): Record<PrivacyAnalyticsEventType, number> {
  return {
    homepage_view: 0,
    match_centre_view: 0,
    team_profile_view: 0,
    player_profile_view: 0,
    competition_view: 0,
    article_view: 0,
    beyond_scoreline_view: 0,
    search_query: 0,
    favourite_add: 0,
    pwa_prompt_shown: 0,
    pwa_install_accepted: 0,
    ad_requested: 0,
    ad_filled: 0,
    ad_unfilled: 0,
    ad_fallback: 0,
    ad_viewable: 0,
  };
}

function createEmptySummary(): PrivacyAnalyticsSummary {
  return {
    totals: createEmptyTotals(),
    totalEvents: 0,
    dailyCounts: {},
    topCategories: {},
    adSlots: {},
    lastUpdated: new Date().toISOString(),
    storageMode: 'memory_fallback',
  };
}

let inMemorySummary: PrivacyAnalyticsSummary | null = null;

function loadSummaryFromDisk(): PrivacyAnalyticsSummary {
  if (inMemorySummary) return inMemorySummary;
  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const raw = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      const base = createEmptySummary();
      if (parsed && typeof parsed === 'object') {
        for (const key of PRIVACY_ANALYTICS_EVENT_TYPES) {
          const val = Number(parsed.totals?.[key] || 0);
          base.totals[key] = Number.isFinite(val) && val >= 0 ? val : 0;
        }
        base.totalEvents = Object.values(base.totals).reduce((a, b) => a + b, 0);
        if (parsed.dailyCounts && typeof parsed.dailyCounts === 'object') {
          base.dailyCounts = parsed.dailyCounts;
        }
        if (parsed.topCategories && typeof parsed.topCategories === 'object') {
          base.topCategories = parsed.topCategories;
        }
        if (parsed.adSlots && typeof parsed.adSlots === 'object' && !Array.isArray(parsed.adSlots)) {
          const cleanSlots: Record<string, PrivacyAdSlotCounters> = {};
          for (const [rawKey, val] of Object.entries(parsed.adSlots as Record<string, unknown>)) {
            if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
            const slotKey = sanitizeContextCategory({ category: rawKey });
            if (!slotKey) continue;
            const row = val as Record<string, unknown>;
            cleanSlots[slotKey] = {
              requested: Math.max(0, Number(row.requested) || 0),
              filled: Math.max(0, Number(row.filled) || 0),
              unfilled: Math.max(0, Number(row.unfilled) || 0),
              fallback: Math.max(0, Number(row.fallback) || 0),
              viewable: Math.max(0, Number(row.viewable) || 0),
            };
          }
          base.adSlots = cleanSlots;
        }
        if (typeof parsed.lastUpdated === 'string') {
          base.lastUpdated = parsed.lastUpdated;
        }
      }
      base.storageMode = 'disk_backed';
      inMemorySummary = base;
      return base;
    }
  } catch {
    // Fallback cleanly to in-memory summary on restricted runtimes
  }
  inMemorySummary = createEmptySummary();
  return inMemorySummary;
}

function persistSummaryToDisk(summary: PrivacyAnalyticsSummary): boolean {
  try {
    if (!fs.existsSync(RUNTIME_DIR)) {
      fs.mkdirSync(RUNTIME_DIR, { recursive: true });
    }
    const tmpFile = `${ANALYTICS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(summary, null, 2), 'utf-8');
    fs.renameSync(tmpFile, ANALYTICS_FILE);
    summary.storageMode = 'disk_backed';
    return true;
  } catch {
    // Read-only serverless filesystems (e.g. Vercel /var/task) stay safely memory-backed without throwing 500
    summary.storageMode = 'memory_fallback';
    return false;
  }
}

export function isValidPrivacyEventType(value: unknown): value is PrivacyAnalyticsEventType {
  return typeof value === 'string' && ALLOWED_EVENTS_SET.has(value);
}

/**
 * Strips any potential PII keys and retains only safe coarse category tags (e.g. 'match', 'club', 'premier-league').
 */
export function sanitizeContextCategory(rawContext: unknown): string | null {
  if (!rawContext || typeof rawContext !== 'object' || Array.isArray(rawContext)) return null;
  const candidate = (rawContext as Record<string, unknown>).category;
  if (typeof candidate !== 'string') return null;
  const cleaned = candidate
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
  if (!cleaned || cleaned === '__proto__' || cleaned === 'constructor' || cleaned === 'prototype') {
    return null;
  }
  return cleaned;
}

export function checkAnalyticsRateLimit(callerKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const normalizedKey = callerKey.slice(0, 64) || 'anonymous';
  if (callerRateWindows.size > 500) {
    for (const [k, stamps] of callerRateWindows.entries()) {
      const fresh = stamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) callerRateWindows.delete(k);
      else callerRateWindows.set(k, fresh);
    }
  }

  const timestamps = (callerRateWindows.get(normalizedKey) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_EVENTS) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    callerRateWindows.set(normalizedKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  callerRateWindows.set(normalizedKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetPrivacyAnalyticsStateForTests(): void {
  callerRateWindows.clear();
  recentEventDedupe.clear();
  inMemorySummary = null;
}

export function recordPrivacyAnalyticsEvent(
  eventType: PrivacyAnalyticsEventType,
  rawContext?: unknown,
  callerKey = 'anonymous'
): {
  recorded: boolean;
  accepted: true;
  deduplicated: boolean;
  eventType: PrivacyAnalyticsEventType;
  totalForEvent: number;
  storageMode: 'disk_backed' | 'memory_fallback';
} {
  const startMs = Date.now();
  const summary = loadSummaryFromDisk();
  const safeCategory = sanitizeContextCategory(rawContext);

  // Deduplicate rapid double-triggers for the exact same page/event within 2.5s
  const now = Date.now();
  if (recentEventDedupe.size > 500) {
    for (const [k, ts] of recentEventDedupe.entries()) {
      if (now - ts >= DUPLICATE_SUPPRESSION_MS) recentEventDedupe.delete(k);
    }
  }
  const dedupeKey = `${callerKey.slice(0, 40)}::${eventType}::${safeCategory || 'none'}`;
  const prevTs = recentEventDedupe.get(dedupeKey);
  if (prevTs && now - prevTs < DUPLICATE_SUPPRESSION_MS) {
    return {
      recorded: false,
      accepted: true,
      deduplicated: true,
      eventType,
      totalForEvent: summary.totals[eventType] || 0,
      storageMode: summary.storageMode,
    };
  }
  recentEventDedupe.set(dedupeKey, now);

  const todayKey = new Date().toISOString().slice(0, 10);
  summary.totals[eventType] = (summary.totals[eventType] || 0) + 1;
  summary.totalEvents = Object.values(summary.totals).reduce((a, b) => a + b, 0);

  if (!summary.dailyCounts[todayKey]) {
    summary.dailyCounts[todayKey] = {};
  }
  summary.dailyCounts[todayKey][eventType] = (summary.dailyCounts[todayKey][eventType] || 0) + 1;

  // Prune daily buckets older than 90 days
  const dayKeys = Object.keys(summary.dailyCounts).sort();
  if (dayKeys.length > 90) {
    for (const oldKey of dayKeys.slice(0, dayKeys.length - 90)) {
      delete summary.dailyCounts[oldKey];
    }
  }

  if (
    safeCategory &&
    (Object.prototype.hasOwnProperty.call(summary.topCategories, safeCategory) ||
      Object.keys(summary.topCategories).length < 100)
  ) {
    summary.topCategories[safeCategory] = (summary.topCategories[safeCategory] || 0) + 1;
  }

  const adSlotField = AD_EVENT_TO_SLOT_FIELD[eventType];
  if (
    adSlotField &&
    safeCategory &&
    (Object.prototype.hasOwnProperty.call(summary.adSlots, safeCategory) ||
      Object.keys(summary.adSlots).length < 32)
  ) {
    const existing = summary.adSlots[safeCategory] || {
      requested: 0,
      filled: 0,
      unfilled: 0,
      fallback: 0,
      viewable: 0,
    };
    existing[adSlotField] += 1;
    summary.adSlots[safeCategory] = existing;
  }

  summary.lastUpdated = new Date().toISOString();
  const persisted = persistSummaryToDisk(summary);

  const latencyMs = Math.max(1, Date.now() - startMs);
  if (persisted) {
    recordServiceSuccess('analytics', {
      latencyMs,
      cacheState: 'fresh',
      details: { totalEvents: summary.totalEvents, storageMode: 'disk_backed' },
    });
  } else {
    recordServiceDegraded('analytics', {
      errorCategory: 'storage_unavailable',
      errorMessage: sanitizeHealthErrorMessage('Using ephemeral in-memory analytics fallback'),
      latencyMs,
      cacheState: 'cached',
      details: { totalEvents: summary.totalEvents, storageMode: 'memory_fallback' },
    });
  }

  return {
    recorded: true,
    accepted: true,
    deduplicated: false,
    eventType,
    totalForEvent: summary.totals[eventType],
    storageMode: summary.storageMode,
  };
}

export function getPrivacyAnalyticsSummary(): PrivacyAnalyticsSummary {
  const summary = loadSummaryFromDisk();
  return JSON.parse(JSON.stringify(summary)) as PrivacyAnalyticsSummary;
}
