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

export interface PrivacyAdSlotCounters {
  requested: number;
  filled: number;
  unfilled: number;
  fallback: number;
  viewable: number;
}

export interface PrivacyAnalyticsSummaryResponse {
  success: boolean;
  summary: {
    totals: Record<PrivacyAnalyticsEventType, number>;
    totalEvents: number;
    dailyCounts: Record<string, Partial<Record<PrivacyAnalyticsEventType, number>>>;
    topCategories: Record<string, number>;
    adSlots?: Record<string, PrivacyAdSlotCounters>;
    lastUpdated: string;
  };
}

export interface PrivacyAnalyticsContext {
  category?: string;
}

const recentTrackedEvents = new Map<string, number>();
let analyticsCooldownUntil = 0;

/**
 * Records a privacy-conscious aggregate counter on the server with ZERO PII
 * (no user IDs, no emails, no IP addresses, no raw search text).
 */
export async function trackPrivacyEvent(
  eventType: PrivacyAnalyticsEventType,
  context?: PrivacyAnalyticsContext
): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  if (typeof navigator !== 'undefined' && (navigator.webdriver || navigator.onLine === false)) return;

  const now = Date.now();
  if (now < analyticsCooldownUntil) return;

  const cleanCategory = context?.category
    ? String(context.category)
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 32)
    : 'none';
  const dedupeKey = `${eventType}:${cleanCategory}`;
  const lastTrackedAt = recentTrackedEvents.get(dedupeKey) ?? 0;
  if (now - lastTrackedAt < 3000) {
    return;
  }
  recentTrackedEvents.set(dedupeKey, now);
  if (recentTrackedEvents.size > 64) {
    const oldest = recentTrackedEvents.keys().next().value;
    if (oldest) recentTrackedEvents.delete(oldest);
  }

  try {
    const res = await fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventType,
        context: context?.category
          ? {
              category: cleanCategory,
            }
          : undefined,
      }),
    });
    if (res.status === 429 || res.status >= 500) {
      analyticsCooldownUntil = Date.now() + 60_000;
    }
  } catch {
    analyticsCooldownUntil = Date.now() + 60_000;
  }
}

export async function fetchPrivacyAnalyticsSummary(
  accessToken?: string | null
): Promise<PrivacyAnalyticsSummaryResponse['summary'] | null> {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    const res = await fetch('/api/analytics/summary', { headers });
    if (!res.ok) return null;
    const json = (await res.json()) as PrivacyAnalyticsSummaryResponse;
    return json?.summary || null;
  } catch {
    return null;
  }
}
