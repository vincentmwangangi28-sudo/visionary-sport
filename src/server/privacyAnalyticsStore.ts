import fs from 'fs';
import path from 'path';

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
] as const;

export type PrivacyAnalyticsEventType = (typeof PRIVACY_ANALYTICS_EVENT_TYPES)[number];

const ALLOWED_EVENTS_SET = new Set<string>(PRIVACY_ANALYTICS_EVENT_TYPES);

export interface PrivacyAnalyticsSummary {
  totals: Record<PrivacyAnalyticsEventType, number>;
  totalEvents: number;
  dailyCounts: Record<string, Partial<Record<PrivacyAnalyticsEventType, number>>>;
  topCategories: Record<string, number>;
  lastUpdated: string;
}

const RUNTIME_DIR = path.resolve(process.cwd(), '.runtime-data');
const ANALYTICS_FILE = path.join(RUNTIME_DIR, 'privacy-analytics.json');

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
  };
}

function createEmptySummary(): PrivacyAnalyticsSummary {
  return {
    totals: createEmptyTotals(),
    totalEvents: 0,
    dailyCounts: {},
    topCategories: {},
    lastUpdated: new Date().toISOString(),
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
        if (typeof parsed.lastUpdated === 'string') {
          base.lastUpdated = parsed.lastUpdated;
        }
      }
      inMemorySummary = base;
      return base;
    }
  } catch {
    // fallback to clean memory store
  }
  inMemorySummary = createEmptySummary();
  return inMemorySummary;
}

function persistSummaryToDisk(summary: PrivacyAnalyticsSummary): void {
  try {
    if (!fs.existsSync(RUNTIME_DIR)) {
      fs.mkdirSync(RUNTIME_DIR, { recursive: true });
    }
    const tmpFile = `${ANALYTICS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(summary, null, 2), 'utf-8');
    fs.renameSync(tmpFile, ANALYTICS_FILE);
  } catch {
    // non-fatal on read-only environments
  }
}

export function isValidPrivacyEventType(value: unknown): value is PrivacyAnalyticsEventType {
  return typeof value === 'string' && ALLOWED_EVENTS_SET.has(value);
}

/**
 * Strips any potential PII keys and retains only safe coarse category tags (e.g. 'match', 'club', 'premier-league').
 */
function sanitizeContextCategory(rawContext: unknown): string | null {
  if (!rawContext || typeof rawContext !== 'object') return null;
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

export function recordPrivacyAnalyticsEvent(
  eventType: PrivacyAnalyticsEventType,
  rawContext?: unknown
): { recorded: true; eventType: PrivacyAnalyticsEventType; totalForEvent: number } {
  const summary = loadSummaryFromDisk();
  const todayKey = new Date().toISOString().slice(0, 10);

  summary.totals[eventType] = (summary.totals[eventType] || 0) + 1;
  summary.totalEvents = Object.values(summary.totals).reduce((a, b) => a + b, 0);

  if (!summary.dailyCounts[todayKey]) {
    summary.dailyCounts[todayKey] = {};
  }
  summary.dailyCounts[todayKey][eventType] = (summary.dailyCounts[todayKey][eventType] || 0) + 1;

  // Prune daily buckets older than 90 days to bound file growth
  const dayKeys = Object.keys(summary.dailyCounts).sort();
  if (dayKeys.length > 90) {
    for (const oldKey of dayKeys.slice(0, dayKeys.length - 90)) {
      delete summary.dailyCounts[oldKey];
    }
  }

  const safeCategory = sanitizeContextCategory(rawContext);
  if (
    safeCategory &&
    (Object.prototype.hasOwnProperty.call(summary.topCategories, safeCategory) ||
      Object.keys(summary.topCategories).length < 100)
  ) {
    summary.topCategories[safeCategory] = (summary.topCategories[safeCategory] || 0) + 1;
  }

  summary.lastUpdated = new Date().toISOString();
  persistSummaryToDisk(summary);

  return {
    recorded: true,
    eventType,
    totalForEvent: summary.totals[eventType],
  };
}

export function getPrivacyAnalyticsSummary(): PrivacyAnalyticsSummary {
  const summary = loadSummaryFromDisk();
  return JSON.parse(JSON.stringify(summary)) as PrivacyAnalyticsSummary;
}
