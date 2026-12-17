import { isAutomatedAuditBrowser } from '@/services/adsterraService';

/**
 * Monetag Publisher Integration Service
 * Website: https://www.predictpro.guru/
 *
 * All global pop-up, popunder, vignette, and push-overlay scripts are intentionally
 * disabled (`MONETAG_POPUPS_AND_REDIRECTS_DISABLED = true`) so advertisements render
 * exclusively inside designated sticky sidebar widgets, card content footers, and
 * in-feed native cards without pop-ups or redirects.
 */

export const MONETAG_MULTITAG_ZONE_ID = '325033';
export const MONETAG_MULTITAG_SCRIPT_URL = 'https://quge5.com/88/tag.min.js';
export const MONETAG_MULTITAG_SCRIPT_ID = 'predictpro-monetag-multitag';
export const MONETAG_POPUNDER_DISABLED = true;
export const MONETAG_POPUPS_AND_REDIRECTS_DISABLED = true;

export const MONETAG_TAG_12512790_ZONE_ID = '12512790';
export const MONETAG_TAG_12512790_SCRIPT_URL = 'https://nap5k.com/tag.min.js';
export const MONETAG_TAG_12512790_SCRIPT_ID = 'predictpro-monetag-tag-12512790';

export const MONETAG_SW_DOMAIN = '5gvci.com';
export const MONETAG_SW_ZONE_ID = 12512698;
export const MONETAG_SCRIPT_ORIGINS = [
  'https://nap5k.com',
  'https://5gvci.com',
  'https://3nbf4.com',
] as const;

const EXCLUDED_PATH_PREFIXES = [
  '/admin',
  '/auth',
  '/dashboard',
  '/my-dashboard',
  '/preferences',
  '/adsense-policy-checker',
];

export function isMonetagExcludedRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function unmountMonetagMultitag(): void {
  if (typeof document === 'undefined') return;
  for (const id of [MONETAG_MULTITAG_SCRIPT_ID, MONETAG_TAG_12512790_SCRIPT_ID]) {
    const existing = document.getElementById(id);
    if (existing) {
      existing.remove();
    }
  }
}

export function mountMonetagMultitag(): boolean {
  unmountMonetagMultitag();
  return false;
}
