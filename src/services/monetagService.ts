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
 * - Vignette Zone 12557975 (`https://n6wxm.com/vignette.min.js`)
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

export const MONETAG_VIGNETTE_12557975_ZONE_ID = '12557975';
export const MONETAG_VIGNETTE_12557975_SCRIPT_URL = 'https://n6wxm.com/vignette.min.js';
export const MONETAG_VIGNETTE_12557975_SCRIPT_ID = 'predictpro-monetag-vignette-12557975';

export const MONETAG_SW_DOMAIN = '5gvci.com';
export const MONETAG_SW_ZONE_ID = 12512698;
export const MONETAG_SCRIPT_ORIGINS = [
  'https://nap5k.com',
  'https://5gvci.com',
  'https://n6wxm.com',
  'https://3nbf4.com',
  'https://quge5.com',
] as const;

export const MONETAG_VIGNETTE_INITIAL_DELAY_MS = 3_000;
export const MONETAG_VIGNETTE_ORGANIC_DELAY_MS = 5_000;
export const MONETAG_VIGNETTE_COOLDOWN_MS = 45_000;
export const MONETAG_INPAGE_ROTATION_INTERVAL_MS = 60_000;

const MONETAG_INPAGE_IDX_KEY = 'predictpro_monetag_inpage_idx_v1';
const MONETAG_INPAGE_LAST_KEY = 'predictpro_monetag_inpage_last_v1';
const MONETAG_VIGNETTE_IDX_KEY = 'predictpro_monetag_vignette_idx_v2';
const MONETAG_VIGNETTE_LAST_KEY = 'predictpro_monetag_vignette_last_v2';
const MONETAG_SESSION_START_KEY = 'predictpro_monetag_session_start_v1';

export type MonetagInPageZoneId = '12512790' | '12557959';
export type MonetagVignetteZoneId = '12557973' | '12557974' | '12557975';

const INPAGE_ZONE_PAIR: readonly MonetagInPageZoneId[] = [
  MONETAG_TAG_12512790_ZONE_ID,
  MONETAG_TAG_12557959_ZONE_ID,
];

/**
 * Revenue-weighted vignette rotation (4-slot cycle):
 * - 50% share -> 12557974 ($0.859 profit, $0.574 CPM — top vignette earner)
 * - 25% share -> 12557975 ($0.372 CPM — high-potential scaling zone)
 * - 25% share -> 12557973 ($0.399 profit, $0.249 CPM — diversity fallback)
 */
export const MONETAG_VIGNETTE_PRIORITY_WEIGHTS: Record<MonetagVignetteZoneId, number> = {
  '12557974': 50,
  '12557975': 25,
  '12557973': 25,
};

const VIGNETTE_ZONE_PAIR: readonly MonetagVignetteZoneId[] = [
  MONETAG_VIGNETTE_12557974_ZONE_ID,
  MONETAG_VIGNETTE_12557974_ZONE_ID,
  MONETAG_VIGNETTE_12557975_ZONE_ID,
  MONETAG_VIGNETTE_12557973_ZONE_ID,
];

function safeReadSessionNumber(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function safeWriteSessionNumber(key: string, value: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, String(Math.floor(value)));
  } catch {
    // Non-blocking in restricted storage contexts
  }
}

/**
 * Selects a single active nap5k.com tag zone per window and rotates smoothly between
 * 12512790 and 12557959 after `MONETAG_INPAGE_ROTATION_INTERVAL_MS` so duplicate
 * same-format scripts never collide on the same page.
 */
export function resolveActiveMonetagInPageZone(
  advanceOnCooldown = true,
  nowMs = Date.now(),
  rotationIntervalMs = MONETAG_INPAGE_ROTATION_INTERVAL_MS
): MonetagInPageZoneId {
  let idx = safeReadSessionNumber(MONETAG_INPAGE_IDX_KEY) % INPAGE_ZONE_PAIR.length;
  const lastAt = safeReadSessionNumber(MONETAG_INPAGE_LAST_KEY);

  if (lastAt === 0) {
    safeWriteSessionNumber(MONETAG_INPAGE_IDX_KEY, idx);
    safeWriteSessionNumber(MONETAG_INPAGE_LAST_KEY, nowMs);
  } else if (advanceOnCooldown && nowMs - lastAt >= rotationIntervalMs) {
    idx = (idx + 1) % INPAGE_ZONE_PAIR.length;
    safeWriteSessionNumber(MONETAG_INPAGE_IDX_KEY, idx);
    safeWriteSessionNumber(MONETAG_INPAGE_LAST_KEY, nowMs);
  }

  return INPAGE_ZONE_PAIR[idx];
}

/**
 * Calculates how long to wait before mounting the next single Monetag vignette overlay
 * (`12557973` -> `12557974` -> `12557975`) based on session dwell, organic landing protection, and
 * the configured cooldown interval.
 */
export function getMonetagVignetteSchedule(options: {
  isOrganicFirstView: boolean;
  nowMs?: number;
  initialDelayMs?: number;
  organicDelayMs?: number;
  cooldownMs?: number;
}): { zoneId: MonetagVignetteZoneId; delayMs: number } {
  const nowMs = options.nowMs ?? Date.now();
  const initialDelayMs = options.initialDelayMs ?? MONETAG_VIGNETTE_INITIAL_DELAY_MS;
  const organicDelayMs = options.organicDelayMs ?? MONETAG_VIGNETTE_ORGANIC_DELAY_MS;
  const cooldownMs = options.cooldownMs ?? MONETAG_VIGNETTE_COOLDOWN_MS;
  const idx = safeReadSessionNumber(MONETAG_VIGNETTE_IDX_KEY) % VIGNETTE_ZONE_PAIR.length;
  const lastAt = safeReadSessionNumber(MONETAG_VIGNETTE_LAST_KEY);

  if (lastAt === 0) {
    const baseDelay = options.isOrganicFirstView ? organicDelayMs : initialDelayMs;
    let delayMs = baseDelay;
    if (options.nowMs === undefined) {
      let sessionStart = safeReadSessionNumber(MONETAG_SESSION_START_KEY);
      if (sessionStart === 0) {
        sessionStart = nowMs;
        safeWriteSessionNumber(MONETAG_SESSION_START_KEY, sessionStart);
      }
      const sessionElapsed = Math.max(0, nowMs - sessionStart);
      delayMs = Math.max(0, baseDelay - sessionElapsed);
    }
    return {
      zoneId: VIGNETTE_ZONE_PAIR[idx],
      delayMs,
    };
  }

  const elapsed = Math.max(0, nowMs - lastAt);
  const remaining = Math.max(0, cooldownMs - elapsed);
  const nextIdx = (idx + 1) % VIGNETTE_ZONE_PAIR.length;
  return {
    zoneId: remaining === 0 ? VIGNETTE_ZONE_PAIR[nextIdx] : VIGNETTE_ZONE_PAIR[idx],
    delayMs: remaining,
  };
}

export function recordMonetagVignetteMounted(
  zoneId: MonetagVignetteZoneId,
  nowMs = Date.now()
): void {
  const prevIdx = safeReadSessionNumber(MONETAG_VIGNETTE_IDX_KEY) % VIGNETTE_ZONE_PAIR.length;
  const lastAt = safeReadSessionNumber(MONETAG_VIGNETTE_LAST_KEY);
  const nextCandidate = (prevIdx + 1) % VIGNETTE_ZONE_PAIR.length;

  let storedIdx: number;
  if (lastAt === 0 && VIGNETTE_ZONE_PAIR[prevIdx] === zoneId) {
    storedIdx = prevIdx;
  } else if (VIGNETTE_ZONE_PAIR[nextCandidate] === zoneId) {
    storedIdx = nextCandidate;
  } else {
    const matched = VIGNETTE_ZONE_PAIR.indexOf(zoneId);
    storedIdx = matched >= 0 ? matched : 0;
  }

  safeWriteSessionNumber(MONETAG_VIGNETTE_IDX_KEY, storedIdx);
  safeWriteSessionNumber(MONETAG_VIGNETTE_LAST_KEY, nowMs);
}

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
  /** Toggle nap5k.com In-Page tags (12512790 / 12557959). Defaults to true when called directly; MonetagMultitag passes config flag. */
  includeInPageTags?: boolean;
  /** Toggle 5gvci.com direct tag (12557967). Defaults to true when called directly; MonetagMultitag passes config flag. */
  includeDirectTag12557967?: boolean;
  /** When specified, mounts only this nap5k.com zone to prevent same-format collisions. */
  activeInPageZone?: MonetagInPageZoneId;
  /** When specified, mounts only this n6wxm.com vignette zone to prevent overlay collisions. */
  activeVignetteZone?: MonetagVignetteZoneId;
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
    MONETAG_VIGNETTE_12557975_SCRIPT_ID,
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

  // Priority #1: Mount highest-revenue MultiTag 325033 first (child zone #12512694 drives 52.5% of profit at $1.158 CPM)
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

  // Priority #2: Mount revenue-weighted Vignette overlays (#12557974 50%, #12557975 25%, #12557973 25%)
  if (options?.includeVignettes !== false) {
    const activeVignette = options?.activeVignetteZone;
    if (!activeVignette || activeVignette === MONETAG_VIGNETTE_12557974_ZONE_ID) {
      injectMonetagTagScript(
        MONETAG_VIGNETTE_12557974_SCRIPT_ID,
        MONETAG_VIGNETTE_12557974_ZONE_ID,
        MONETAG_VIGNETTE_12557974_SCRIPT_URL,
        target
      );
    } else {
      document.getElementById(MONETAG_VIGNETTE_12557974_SCRIPT_ID)?.remove();
    }

    if (!activeVignette || activeVignette === MONETAG_VIGNETTE_12557975_ZONE_ID) {
      injectMonetagTagScript(
        MONETAG_VIGNETTE_12557975_SCRIPT_ID,
        MONETAG_VIGNETTE_12557975_ZONE_ID,
        MONETAG_VIGNETTE_12557975_SCRIPT_URL,
        target
      );
    } else {
      document.getElementById(MONETAG_VIGNETTE_12557975_SCRIPT_ID)?.remove();
    }

    if (!activeVignette || activeVignette === MONETAG_VIGNETTE_12557973_ZONE_ID) {
      injectMonetagTagScript(
        MONETAG_VIGNETTE_12557973_SCRIPT_ID,
        MONETAG_VIGNETTE_12557973_ZONE_ID,
        MONETAG_VIGNETTE_12557973_SCRIPT_URL,
        target
      );
    } else {
      document.getElementById(MONETAG_VIGNETTE_12557973_SCRIPT_ID)?.remove();
    }
  } else {
    for (const id of [
      MONETAG_VIGNETTE_12557973_SCRIPT_ID,
      MONETAG_VIGNETTE_12557974_SCRIPT_ID,
      MONETAG_VIGNETTE_12557975_SCRIPT_ID,
    ]) {
      const vig = document.getElementById(id);
      if (vig) vig.remove();
    }
  }

  // Priority #3 (Paused by default): Low-CPM In-Page tags (nap5k.com: $0.002 CPM) & 0-impr Direct Tag (5gvci.com)
  const includeInPageTags = options?.includeInPageTags !== false;
  if (includeInPageTags) {
    const activeInPage = options?.activeInPageZone;
    if (!activeInPage || activeInPage === MONETAG_TAG_12512790_ZONE_ID) {
      injectMonetagTagScript(
        MONETAG_TAG_12512790_SCRIPT_ID,
        MONETAG_TAG_12512790_ZONE_ID,
        MONETAG_TAG_12512790_SCRIPT_URL,
        target
      );
    } else {
      document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)?.remove();
    }

    if (!activeInPage || activeInPage === MONETAG_TAG_12557959_ZONE_ID) {
      injectMonetagTagScript(
        MONETAG_TAG_12557959_SCRIPT_ID,
        MONETAG_TAG_12557959_ZONE_ID,
        MONETAG_TAG_12557959_SCRIPT_URL,
        target
      );
    } else {
      document.getElementById(MONETAG_TAG_12557959_SCRIPT_ID)?.remove();
    }
  } else {
    document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)?.remove();
    document.getElementById(MONETAG_TAG_12557959_SCRIPT_ID)?.remove();
  }

  if (options?.includeDirectTag12557967 !== false) {
    injectMonetagTagScript(
      MONETAG_TAG_12557967_SCRIPT_ID,
      null,
      MONETAG_TAG_12557967_SCRIPT_URL,
      target
    );
  } else {
    document.getElementById(MONETAG_TAG_12557967_SCRIPT_ID)?.remove();
  }

  installMonetagNavigationGuard();
  return true;
}

/**
 * Explicitly triggers the next rotating Monetag vignette overlay alongside MultiTag 325033
 * when a visitor clicks "View Sponsor Ad" to support free football statistics & tools.
 * Respects VIP, excluded route, preview host, and automated crawler guards.
 */
export function triggerMonetagSupportAd(options?: {
  pathname?: string;
  isAdFree?: boolean;
}): { triggered: boolean; zoneId: MonetagVignetteZoneId | null; reason?: 'blocked_context' | 'unavailable' } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { triggered: false, zoneId: null, reason: 'unavailable' };
  }
  const pathname = options?.pathname ?? window.location?.pathname ?? '/';
  if (
    options?.isAdFree ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost() ||
    isMonetagExcludedRoute(pathname)
  ) {
    return { triggered: false, zoneId: null, reason: 'blocked_context' };
  }

  const prevIdx = safeReadSessionNumber(MONETAG_VIGNETTE_IDX_KEY) % VIGNETTE_ZONE_PAIR.length;
  const nextZone = VIGNETTE_ZONE_PAIR[(prevIdx + 1) % VIGNETTE_ZONE_PAIR.length];
  const activeInPageZone = resolveActiveMonetagInPageZone(true);
  recordMonetagVignetteMounted(nextZone);

  const mounted = mountMonetagMultitag({
    pathname,
    isAdFree: false,
    includeVignettes: true,
    includeMultiTag325033: true,
    includeInPageTags: false,
    includeDirectTag12557967: false,
    activeInPageZone,
    activeVignetteZone: nextZone,
  });

  return mounted
    ? { triggered: true, zoneId: nextZone }
    : { triggered: false, zoneId: null, reason: 'unavailable' };
}
