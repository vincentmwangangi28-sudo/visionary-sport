import {
  hardenAdContainerElement,
  isAutomatedAuditBrowser,
  isEmbeddedPreviewHost,
} from '@/services/adsterraService';

/**
 * Monetag Publisher Integration Service
 * Website: https://www.predictpro.guru/
 *
 * Connected Zones:
 * - Tag Zone 12512790 (`https://nap5k.com/tag.min.js`)
 * - Tag Zone 12557959 (`https://nap5k.com/tag.min.js`)
 * - Direct Tag Zone 12557967 (`https://5gvci.com/act/files/tag.min.js?z=12557967`)
 * - Vignette Zone 12557973 (`https://n6wxm.com/vignette.min.js`)
 * - Vignette Zone 12557974 (`https://n6wxm.com/vignette.min.js`)
 * - Service Worker Zone 12512698 (`https://5gvci.com/act/files/service-worker.min.js?r=sw` in /sw.js & /monetag-sw.js)
 * - Optional MultiTag Zone 325033 (`https://quge5.com/88/tag.min.js`)
 *
 * Includes `installMonetagNavigationGuard()` so promotional elements rendered over the app
 * never hijack top-window navigation or break normal PredictPro browsing operations.
 */

export const MONETAG_MULTITAG_ZONE_ID = '325033';
export const MONETAG_MULTITAG_SCRIPT_URL = 'https://quge5.com/88/tag.min.js';
export const MONETAG_MULTITAG_SCRIPT_ID = 'predictpro-monetag-multitag';
export const MONETAG_POPUNDER_DISABLED = true;
export const MONETAG_POPUPS_AND_REDIRECTS_DISABLED = true;
export const MONETAG_NAVIGATION_GUARD_ACTIVE = true;

export const MONETAG_TAG_12512790_ZONE_ID = '12512790';
export const MONETAG_TAG_12512790_SCRIPT_URL = 'https://nap5k.com/tag.min.js';
export const MONETAG_TAG_12512790_SCRIPT_ID = 'predictpro-monetag-tag-12512790';

export const MONETAG_TAG_12557959_ZONE_ID = '12557959';
export const MONETAG_TAG_12557959_SCRIPT_URL = 'https://nap5k.com/tag.min.js';
export const MONETAG_TAG_12557959_SCRIPT_ID = 'predictpro-monetag-tag-12557959';

export const MONETAG_TAG_12557967_ZONE_ID = '12557967';
export const MONETAG_TAG_12557967_SCRIPT_URL = 'https://5gvci.com/act/files/tag.min.js?z=12557967';
export const MONETAG_TAG_12557967_SCRIPT_ID = 'predictpro-monetag-tag-12557967';

export const MONETAG_VIGNETTE_12557973_ZONE_ID = '12557973';
export const MONETAG_VIGNETTE_12557973_SCRIPT_URL = 'https://n6wxm.com/vignette.min.js';
export const MONETAG_VIGNETTE_12557973_SCRIPT_ID = 'predictpro-monetag-vignette-12557973';

export const MONETAG_VIGNETTE_12557974_ZONE_ID = '12557974';
export const MONETAG_VIGNETTE_12557974_SCRIPT_URL = 'https://n6wxm.com/vignette.min.js';
export const MONETAG_VIGNETTE_12557974_SCRIPT_ID = 'predictpro-monetag-vignette-12557974';

export const MONETAG_SW_DOMAIN = '5gvci.com';
export const MONETAG_SW_ZONE_ID = 12512698;
export const MONETAG_SCRIPT_ORIGINS = [
  'https://nap5k.com',
  'https://5gvci.com',
  'https://n6wxm.com',
  'https://3nbf4.com',
  'https://quge5.com',
] as const;

const EXCLUDED_PATH_PREFIXES = [
  '/admin',
  '/auth',
  '/dashboard',
  '/my-dashboard',
  '/preferences',
  '/adsense-policy-checker',
];

let navigationGuardObserver: MutationObserver | null = null;

export interface MountMonetagOptions {
  pathname?: string;
  isAdFree?: boolean;
  includeVignettes?: boolean;
  includeMultiTag325033?: boolean;
}

export function isMonetagExcludedRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  return EXCLUDED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/**
 * Ensures any third-party overlay links/frames appended directly outside `#root`
 * open in a new tab with `rel="noopener noreferrer sponsored"` and cannot hijack `#root` navigation.
 */
export function hardenMonetagExternalNodes(): void {
  if (typeof document === 'undefined' || !document.body) return;
  const appRoot = document.getElementById('root');

  Array.from(document.body.children).forEach((child) => {
    if (!(child instanceof HTMLElement)) return;
    if (child === appRoot || child.id === 'root') return;
    if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE' || child.tagName === 'NOSCRIPT') {
      return;
    }
    hardenAdContainerElement(child);
  });
}

export function installMonetagNavigationGuard(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;
  const win = window as Window & { __predictproEarlyMonetagGuard?: MutationObserver };
  if (win.__predictproEarlyMonetagGuard) {
    win.__predictproEarlyMonetagGuard.disconnect();
    delete win.__predictproEarlyMonetagGuard;
  }
  hardenMonetagExternalNodes();

  if (navigationGuardObserver || typeof MutationObserver === 'undefined') return;
  const appRoot = document.getElementById('root');

  navigationGuardObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (appRoot && (node === appRoot || appRoot.contains(node))) return;
        hardenAdContainerElement(node);
      });
    }
  });

  navigationGuardObserver.observe(document.body, {
    childList: true,
    subtree: false,
  });
}

export function removeMonetagNavigationGuard(): void {
  if (typeof window !== 'undefined') {
    const win = window as Window & { __predictproEarlyMonetagGuard?: MutationObserver };
    if (win.__predictproEarlyMonetagGuard) {
      win.__predictproEarlyMonetagGuard.disconnect();
      delete win.__predictproEarlyMonetagGuard;
    }
  }
  if (navigationGuardObserver) {
    navigationGuardObserver.disconnect();
    navigationGuardObserver = null;
  }
}

function injectMonetagTagScript(
  id: string,
  zoneId: string | null,
  src: string,
  target: HTMLElement
): void {
  const existing = document.getElementById(id) as HTMLScriptElement | null;
  const sameSrc =
    existing && (existing.src === src || existing.getAttribute('src') === src);
  const sameZone = zoneId ? existing?.dataset.zone === zoneId : !existing?.dataset.zone;
  if (existing && sameSrc && sameZone) {
    return;
  }
  if (existing) {
    existing.remove();
  }

  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.setAttribute('fetchpriority', 'high');
  script.dataset.cfasync = 'false';
  if (zoneId) {
    script.dataset.zone = zoneId;
  }
  script.src = src;
  script.onerror = () => {
    // Non-blocking: ad blockers should never interrupt app execution
  };
  target.appendChild(script);
}

export function unmountMonetagMultitag(): void {
  removeMonetagNavigationGuard();
  if (typeof document === 'undefined') return;
  for (const id of [
    MONETAG_MULTITAG_SCRIPT_ID,
    MONETAG_TAG_12512790_SCRIPT_ID,
    MONETAG_TAG_12557959_SCRIPT_ID,
    MONETAG_TAG_12557967_SCRIPT_ID,
    MONETAG_VIGNETTE_12557973_SCRIPT_ID,
    MONETAG_VIGNETTE_12557974_SCRIPT_ID,
  ]) {
    const existing = document.getElementById(id);
    if (existing) {
      existing.remove();
    }
  }
}

export function mountMonetagMultitag(options?: MountMonetagOptions): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const pathname = options?.pathname ?? window.location?.pathname ?? '/';
  if (
    options?.isAdFree ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost() ||
    isMonetagExcludedRoute(pathname)
  ) {
    unmountMonetagMultitag();
    return false;
  }

  const target = [document.documentElement, document.body].filter(Boolean).pop() as
    | HTMLElement
    | undefined;
  if (!target) {
    return false;
  }

  injectMonetagTagScript(
    MONETAG_TAG_12512790_SCRIPT_ID,
    MONETAG_TAG_12512790_ZONE_ID,
    MONETAG_TAG_12512790_SCRIPT_URL,
    target
  );

  injectMonetagTagScript(
    MONETAG_TAG_12557959_SCRIPT_ID,
    MONETAG_TAG_12557959_ZONE_ID,
    MONETAG_TAG_12557959_SCRIPT_URL,
    target
  );

  injectMonetagTagScript(
    MONETAG_TAG_12557967_SCRIPT_ID,
    null,
    MONETAG_TAG_12557967_SCRIPT_URL,
    target
  );

  if (options?.includeVignettes !== false) {
    injectMonetagTagScript(
      MONETAG_VIGNETTE_12557973_SCRIPT_ID,
      MONETAG_VIGNETTE_12557973_ZONE_ID,
      MONETAG_VIGNETTE_12557973_SCRIPT_URL,
      target
    );

    injectMonetagTagScript(
      MONETAG_VIGNETTE_12557974_SCRIPT_ID,
      MONETAG_VIGNETTE_12557974_ZONE_ID,
      MONETAG_VIGNETTE_12557974_SCRIPT_URL,
      target
    );
  } else {
    for (const id of [MONETAG_VIGNETTE_12557973_SCRIPT_ID, MONETAG_VIGNETTE_12557974_SCRIPT_ID]) {
      const vig = document.getElementById(id);
      if (vig) vig.remove();
    }
  }

  if (options?.includeMultiTag325033) {
    injectMonetagTagScript(
      MONETAG_MULTITAG_SCRIPT_ID,
      MONETAG_MULTITAG_ZONE_ID,
      MONETAG_MULTITAG_SCRIPT_URL,
      target
    );
  } else {
    const secondary = document.getElementById(MONETAG_MULTITAG_SCRIPT_ID);
    if (secondary) secondary.remove();
  }

  installMonetagNavigationGuard();
  return true;
}
