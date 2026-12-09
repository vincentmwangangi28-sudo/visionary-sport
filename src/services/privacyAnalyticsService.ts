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

export interface PrivacyAnalyticsSummaryResponse {
  success: boolean;
  summary: {
    totals: Record<PrivacyAnalyticsEventType, number>;
    totalEvents: number;
    dailyCounts: Record<string, Partial<Record<PrivacyAnalyticsEventType, number>>>;
    topCategories: Record<string, number>;
    lastUpdated: string;
  };
}

export interface PrivacyAnalyticsContext {
  category?: string;
}

/**
 * Records a privacy-conscious aggregate counter on the server with ZERO PII
 * (no user IDs, no emails, no IP addresses, no raw search text).
 */
export async function trackPrivacyEvent(
  eventType: PrivacyAnalyticsEventType,
  context?: PrivacyAnalyticsContext
): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;

  try {
    await fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        eventType,
        context: context?.category
          ? {
              category: String(context.category)
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, '')
                .slice(0, 32),
            }
          : undefined,
      }),
    });
  } catch {
    // Non-blocking best-effort aggregate counter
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
