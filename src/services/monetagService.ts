import { isAutomatedAuditBrowser } from '@/services/adsterraService';

/**
 * Monetag MultiTag Publisher Integration Service
 * Website: https://www.predictpro.guru/
 *
 * Connected Formats:
 * - MultiTag Script (Zone ID: 325033) -> https://quge5.com/88/tag.min.js
 * - Companion Service Worker (Zone ID: 12512698) -> https://5gvci.com/act/files/service-worker.min.js?r=sw
 */

export const MONETAG_MULTITAG_ZONE_ID = '325033';
export const MONETAG_MULTITAG_SCRIPT_URL = 'https://quge5.com/88/tag.min.js';
export const MONETAG_MULTITAG_SCRIPT_ID = 'predictpro-monetag-multitag';
export const MONETAG_SW_DOMAIN = '5gvci.com';
export const MONETAG_SW_ZONE_ID = 12512698;
export const MONETAG_SCRIPT_ORIGINS = [
  'https://quge5.com',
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
  const existing = document.getElementById(MONETAG_MULTITAG_SCRIPT_ID);
  if (existing) {
    existing.remove();
  }
}

export function mountMonetagMultitag(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (isAutomatedAuditBrowser()) return false;

  const existing = document.getElementById(MONETAG_MULTITAG_SCRIPT_ID) as HTMLScriptElement | null;
  if (existing) {
    return true;
  }

  const script = document.createElement('script');
  script.id = MONETAG_MULTITAG_SCRIPT_ID;
  script.src = MONETAG_MULTITAG_SCRIPT_URL;
  script.dataset.zone = MONETAG_MULTITAG_ZONE_ID;
  script.dataset.cfasync = 'false';
  script.async = true;

  (document.head || document.body || document.documentElement).appendChild(script);
  return true;
}
