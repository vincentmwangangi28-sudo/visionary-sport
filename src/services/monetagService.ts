import { isAutomatedAuditBrowser } from '@/services/adsterraService';

/**
 * Monetag Publisher Integration Service
 * Website: https://www.predictpro.guru/
 *
 * Connected Formats:
 * - MultiTag Script (Zone ID: 325033) -> https://quge5.com/88/tag.min.js
 * - Tag Script (Zone ID: 12512790) -> https://nap5k.com/tag.min.js
 * - Companion Service Worker (Zone ID: 12512698) -> https://5gvci.com/act/files/service-worker.min.js?r=sw
 */

export const MONETAG_MULTITAG_ZONE_ID = '325033';
export const MONETAG_MULTITAG_SCRIPT_URL = 'https://quge5.com/88/tag.min.js';
export const MONETAG_MULTITAG_SCRIPT_ID = 'predictpro-monetag-multitag';

export const MONETAG_TAG_12512790_ZONE_ID = '12512790';
export const MONETAG_TAG_12512790_SCRIPT_URL = 'https://nap5k.com/tag.min.js';
export const MONETAG_TAG_12512790_SCRIPT_ID = 'predictpro-monetag-tag-12512790';

export const MONETAG_SW_DOMAIN = '5gvci.com';
export const MONETAG_SW_ZONE_ID = 12512698;
export const MONETAG_SCRIPT_ORIGINS = [
  'https://quge5.com',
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
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (isAutomatedAuditBrowser()) return false;

  if (!document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)) {
    const multitagScript = document.createElement('script');
    multitagScript.id = MONETAG_MULTITAG_SCRIPT_ID;
    multitagScript.src = MONETAG_MULTITAG_SCRIPT_URL;
    multitagScript.dataset.zone = MONETAG_MULTITAG_ZONE_ID;
    multitagScript.dataset.cfasync = 'false';
    multitagScript.async = true;
    (document.head || document.body || document.documentElement).appendChild(multitagScript);
  }

  if (!document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)) {
    const tagScript = document.createElement('script');
    tagScript.id = MONETAG_TAG_12512790_SCRIPT_ID;
    tagScript.dataset.zone = MONETAG_TAG_12512790_ZONE_ID;
    tagScript.src = MONETAG_TAG_12512790_SCRIPT_URL;
    tagScript.async = true;
    const targetParent =
      [document.documentElement, document.body].filter(Boolean).pop() || document.head;
    targetParent.appendChild(tagScript);
  }

  return true;
}
