const ORGANIC_REFERRER_PATTERN =
  /(?:^|\.)(?:google\.[a-z.]+|bing\.com|yandex\.[a-z.]+|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|perplexity\.ai|chatgpt\.com|claude\.ai|copilot\.microsoft\.com)$/i;

const SESSION_PV_KEY = 'predictpro_session_pv_v1';
const SESSION_ORGANIC_KEY = 'predictpro_session_organic_v1';

export function isOrganicSearchReferrer(referrer: string): boolean {
  if (!referrer) return false;
  try {
    const { hostname } = new URL(referrer);
    return ORGANIC_REFERRER_PATTERN.test(hostname);
  } catch {
    return false;
  }
}

export function recordSessionPageview(): { pageviews: number; isOrganicSession: boolean } {
  if (typeof window === 'undefined') {
    return { pageviews: 1, isOrganicSession: false };
  }

  let pageviews = 1;
  let isOrganicSession = false;

  try {
    const prevPv = Number.parseInt(window.sessionStorage.getItem(SESSION_PV_KEY) || '0', 10);
    pageviews = Number.isFinite(prevPv) && prevPv >= 0 ? prevPv + 1 : 1;
    window.sessionStorage.setItem(SESSION_PV_KEY, String(pageviews));

    const storedOrganic = window.sessionStorage.getItem(SESSION_ORGANIC_KEY);
    if (storedOrganic === '1') {
      isOrganicSession = true;
    } else if (isOrganicSearchReferrer(document.referrer || '')) {
      isOrganicSession = true;
      window.sessionStorage.setItem(SESSION_ORGANIC_KEY, '1');
    }
  } catch {
    isOrganicSession = isOrganicSearchReferrer(
      typeof document !== 'undefined' ? document.referrer || '' : ''
    );
  }

  return { pageviews, isOrganicSession };
}

/**
 * Softens intrusive vignettes and pop scripts on the first pageview of an
 * organic search or AI-answer referral session to protect bounce rate,
 * Google Discover eligibility, and repeat-visit retention.
 */
export function shouldSoftenIntrusiveAds(state: {
  pageviews: number;
  isOrganicSession: boolean;
}): boolean {
  return state.isOrganicSession && state.pageviews <= 1;
}

export function buildUtmUrl(
  baseUrl: string,
  params: { source: string; medium: string; campaign: string; content?: string }
): string {
  try {
    const url = new URL(baseUrl);
    url.searchParams.set('utm_source', params.source);
    url.searchParams.set('utm_medium', params.medium);
    url.searchParams.set('utm_campaign', params.campaign);
    if (params.content) {
      url.searchParams.set('utm_content', params.content);
    }
    return url.toString();
  } catch {
    return baseUrl;
  }
}
