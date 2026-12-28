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

const SESSION_LAST_PATH_KEY = 'predictpro_session_last_path_v1';

export function recordSessionPageview(pathname?: string): { pageviews: number; isOrganicSession: boolean } {
  if (typeof window === 'undefined') {
    return { pageviews: 1, isOrganicSession: false };
  }

  let pageviews = 1;
  let isOrganicSession = false;
  const normalizedPath = pathname ? pathname.toLowerCase() : undefined;

  try {
    const prevPv = Number.parseInt(window.sessionStorage.getItem(SESSION_PV_KEY) || '0', 10);
    const lastPath = window.sessionStorage.getItem(SESSION_LAST_PATH_KEY);
    if (normalizedPath && prevPv >= 1 && lastPath === normalizedPath) {
      pageviews = prevPv;
    } else {
      pageviews = Number.isFinite(prevPv) && prevPv >= 0 ? prevPv + 1 : 1;
      window.sessionStorage.setItem(SESSION_PV_KEY, String(pageviews));
      if (normalizedPath) {
        window.sessionStorage.setItem(SESSION_LAST_PATH_KEY, normalizedPath);
      }
    }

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

const MOBILE_UA_PATTERN = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i;
const TIER_ONE_TZ_PREFIXES = ['America/', 'Europe/', 'Australia/', 'Pacific/Auckland'];

export function detectIsMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.innerWidth > 0 && window.innerWidth < 768) return true;
  if (typeof navigator !== 'undefined' && MOBILE_UA_PATTERN.test(navigator.userAgent || '')) {
    return true;
  }
  return false;
}

export function detectIsTierOneTimezone(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    return TIER_ONE_TZ_PREFIXES.some((prefix) => tz.startsWith(prefix));
  } catch {
    return false;
  }
}

/**
 * Softens intrusive vignettes and pop scripts on the first pageview of an
 * organic search or AI-answer referral session, and extends lighter pressure
 * for mobile organic visitors and mobile Tier-1 landing views.
 */
export function shouldSoftenIntrusiveAds(state: {
  pageviews: number;
  isOrganicSession: boolean;
  isMobile?: boolean;
  isTierOne?: boolean;
  geoDeviceSofteningEnabled?: boolean;
}): boolean {
  if (state.isOrganicSession && state.pageviews <= 1) {
    return true;
  }
  if (state.geoDeviceSofteningEnabled === false) {
    return false;
  }
  if (state.isMobile && state.isOrganicSession && state.pageviews <= 2) {
    return true;
  }
  if (state.isMobile && state.isTierOne && state.pageviews <= 1) {
    return true;
  }
  return false;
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
