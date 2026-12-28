/**
 * Adsterra Publisher Integration Service
 * Website: https://www.predictpro.guru/ (Site ID: 6285777)
 *
 * Units:
 * - Banner 300x250   (ID: 32898855)
 * - Native Banner    (ID: 32898854)
 * - Banner 728x90    (ID: 32898856)
 * - Banner 468x60    (key: 1529312ec454deaa336240773152e309)
 * - Banner 160x300   (key: 595243afb535fa51d9d0c6f8f08472f2)
 * - Banner 320x50    (key: 84186b1151060fbf91be867c277ad859)
 * - Banner 160x600   (key: f9538c4e7d44e500d43d61d9abefb97b)
 * - Social Bar       (key: 377dd588ca789fd97ea84577f2beb73f)
 */

import {
  trackPrivacyEvent,
  type PrivacyAnalyticsEventType,
} from './privacyAnalyticsService';

export const ADSTERRA_SITE_ID = '6285777';
export const ADSTERRA_SCRIPT_ORIGINS = ['https://czernik.org'] as const;
export const ADSTERRA_SOCIAL_BAR_SCRIPT_ID = 'predictpro-adsterra-social-bar';

const TELEMETRY_TO_PRIVACY_EVENT: Record<AdTelemetryEvent, PrivacyAnalyticsEventType> = {
  requested: 'ad_requested',
  filled: 'ad_filled',
  unfilled: 'ad_unfilled',
  fallbackShown: 'ad_fallback',
  viewable: 'ad_viewable',
};

export interface AdsterraBannerUnit {
  readonly unitId: string;
  readonly key: string;
  readonly width: number;
  readonly height: number;
  readonly scriptUrl: string;
}

export interface AdsterraNativeUnit {
  readonly unitId: string;
  readonly key: string;
  readonly containerId: string;
  readonly scriptUrl: string;
}

export interface AdsterraSocialBarUnit {
  readonly unitId: string;
  readonly key: string;
  readonly scriptUrl: string;
}

export const ADSTERRA_UNITS = {
  banner300x250: {
    unitId: '32898855',
    key: '7e4b11434949d7518642d25add10d0a0',
    width: 300,
    height: 250,
    scriptUrl: 'https://czernik.org/22/7e4b11434949d7518642d25add10d0a0',
  } satisfies AdsterraBannerUnit,
  banner728x90: {
    unitId: '32898856',
    key: 'c88df9f00bbdee55b709d35c2312f74b',
    width: 728,
    height: 90,
    scriptUrl: 'https://czernik.org/22/c88df9f00bbdee55b709d35c2312f74b',
  } satisfies AdsterraBannerUnit,
  banner468x60: {
    unitId: '',
    key: '1529312ec454deaa336240773152e309',
    width: 468,
    height: 60,
    scriptUrl: 'https://czernik.org/22/1529312ec454deaa336240773152e309',
  } satisfies AdsterraBannerUnit,
  banner320x50: {
    unitId: '',
    key: '84186b1151060fbf91be867c277ad859',
    width: 320,
    height: 50,
    scriptUrl: 'https://czernik.org/22/84186b1151060fbf91be867c277ad859',
  } satisfies AdsterraBannerUnit,
  banner160x300: {
    unitId: '',
    key: '595243afb535fa51d9d0c6f8f08472f2',
    width: 160,
    height: 300,
    scriptUrl: 'https://czernik.org/22/595243afb535fa51d9d0c6f8f08472f2',
  } satisfies AdsterraBannerUnit,
  banner160x600: {
    unitId: '',
    key: 'f9538c4e7d44e500d43d61d9abefb97b',
    width: 160,
    height: 600,
    scriptUrl: 'https://czernik.org/22/f9538c4e7d44e500d43d61d9abefb97b',
  } satisfies AdsterraBannerUnit,
  nativeBanner: {
    unitId: '32898854',
    key: 'ce1c9b0e4ade876daf61d78f97e175f1',
    containerId: 'container-ce1c9b0e4ade876daf61d78f97e175f1',
    scriptUrl: 'https://czernik.org/21/ce1c9b0e4ade876daf61d78f97e175f1',
  } satisfies AdsterraNativeUnit,
  socialBar: {
    unitId: '',
    key: '377dd588ca789fd97ea84577f2beb73f',
    scriptUrl: 'https://czernik.org/14/377dd588ca789fd97ea84577f2beb73f',
  } satisfies AdsterraSocialBarUnit,
} as const;

export type AdsterraBannerKey =
  | 'banner300x250'
  | 'banner728x90'
  | 'banner468x60'
  | 'banner320x50'
  | 'banner160x300'
  | 'banner160x600';

export function isValidAdsterraKey(key?: string): boolean {
  if (!key) return false;
  return /^[a-f0-9]{32}$/i.test(key.trim());
}

export const ADSTERRA_FRAME_PATH = '/adsterra-frame.html';
export const ADSTERRA_BANNER_TIMEOUT_MS = 12000;
const BANNER_LOAD_TIMEOUT_MS = ADSTERRA_BANNER_TIMEOUT_MS;
let bannerLoadQueue: Promise<unknown> = Promise.resolve();
let activeNativeOwnerId: string | null = null;

export function buildAdsterraFrameUrl(unitKey: AdsterraBannerKey): string {
  return `${ADSTERRA_FRAME_PATH}?unit=${encodeURIComponent(unitKey)}`;
}

export function acquireNativeBannerOwnership(ownerId: string): boolean {
  if (!ownerId) return false;
  if (activeNativeOwnerId === null || activeNativeOwnerId === ownerId) {
    activeNativeOwnerId = ownerId;
    return true;
  }
  return false;
}

export function releaseNativeBannerOwnership(ownerId: string): void {
  if (activeNativeOwnerId === ownerId) {
    activeNativeOwnerId = null;
  }
}

export function isAutomatedAuditBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (navigator.webdriver) return true;
  const ua = navigator.userAgent || '';
  return /HeadlessChrome|Lighthouse|Chrome-Lighthouse|PTST|Speed Insights|PageSpeed|Mediapartners-Google|AdsBot-Google|Google-Display-Ads-Bot/i.test(
    ua
  );
}

/**
 * Detects sandboxed preview hosts (such as AI Studio / Cloud Run preview iframes)
 * where third-party ad publisher domains are unregistered and throw cross-origin Script error.
 * Production domains (predictpro.guru, vercel.app, onrender.com) and localhost return false.
 */
export function isEmbeddedPreviewHost(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  const host = window.location.hostname || '';
  return /(?:^|\.)(?:run\.app|webcontainer\.io|stackblitz\.io)$/i.test(host);
}

/**
 * Prevents injected third-party ad links or frames from redirecting the top-level window
 * or interrupting active SPA navigation.
 */
export function hardenAdContainerElement(root: HTMLElement | null): void {
  if (!root) return;

  root.querySelectorAll('a').forEach((anchor) => {
    const rawHref = (anchor.getAttribute('href') || '').trim().toLowerCase();
    if (!rawHref || rawHref === '#' || rawHref.startsWith('javascript:')) {
      return;
    }
    const target = anchor.getAttribute('target');
    if (!target || target === '_self' || target === '_top' || target === '_parent') {
      anchor.setAttribute('target', '_blank');
    }
    anchor.setAttribute('rel', 'noopener noreferrer sponsored');
  });

  root.querySelectorAll('iframe').forEach((frame) => {
    if (!frame.getAttribute('referrerpolicy')) {
      frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    }
    // Keep cross-origin frame functional without top-navigation escape capability if sandboxed
    const sandboxVal = frame.getAttribute('sandbox');
    if (sandboxVal && sandboxVal.includes('allow-top-navigation')) {
      frame.setAttribute(
        'sandbox',
        sandboxVal
          .split(/\s+/)
          .filter((token) => token !== 'allow-top-navigation' && token !== 'allow-top-navigation-by-user-activation')
          .join(' ')
      );
    }
  });
}

/**
 * Serializes Adsterra `atOptions` banner script execution so concurrent slots or
 * route transitions never clobber global `window.atOptions`.
 */
export function enqueueAdsterraBanner(
  hostElement: HTMLElement,
  unitKey: AdsterraBannerKey,
  signal?: AbortSignal
): Promise<'filled' | 'unfilled'> {
  let releaseQueueLock!: () => void;
  const queueGate = new Promise<void>((res) => {
    releaseQueueLock = res;
  });

  const fillPromise = bannerLoadQueue
    .catch(() => undefined)
    .then(
      () =>
        new Promise<'filled' | 'unfilled'>((resolve) => {
          if (typeof window === 'undefined' || typeof document === 'undefined') {
            releaseQueueLock();
            resolve('unfilled');
            return;
          }
          if (signal?.aborted || !hostElement.isConnected) {
            releaseQueueLock();
            resolve('unfilled');
            return;
          }

          const unit = ADSTERRA_UNITS[unitKey];
          hostElement.replaceChildren();

          (window as unknown as Record<string, unknown>).atOptions = {
            key: unit.key,
            format: 'iframe',
            height: unit.height,
            width: unit.width,
            params: {},
          };

          const script = document.createElement('script');
          script.dataset.cfasync = 'false';
          script.src = unit.scriptUrl;
          script.async = true;
          script.setAttribute('fetchpriority', 'high');

          let settled = false;
          let queueReleased = false;
          let observer: MutationObserver | null = null;
          let postLoadTimer: number | null = null;

          const unlockNextBanner = () => {
            if (queueReleased) return;
            queueReleased = true;
            releaseQueueLock();
          };

          const hasRenderedAdContent = () =>
            hostElement.querySelector('iframe, ins, a, img, div') !== null ||
            hostElement.children.length > 1;

          const finish = (status: 'filled' | 'unfilled') => {
            unlockNextBanner();
            if (settled) return;
            settled = true;
            window.clearTimeout(timeoutId);
            if (postLoadTimer !== null) {
              window.clearTimeout(postLoadTimer);
            }
            observer?.disconnect();
            signal?.removeEventListener('abort', onAbort);
            resolve(status);
          };

          const onAbort = () => {
            script.remove();
            finish('unfilled');
          };

          const timeoutId = window.setTimeout(() => {
            finish(hasRenderedAdContent() ? 'filled' : 'unfilled');
          }, BANNER_LOAD_TIMEOUT_MS);

          if (typeof MutationObserver !== 'undefined') {
            observer = new MutationObserver(() => {
              hardenAdContainerElement(hostElement);
              if (hasRenderedAdContent()) {
                finish('filled');
              }
            });
            observer.observe(hostElement, { childList: true, subtree: true });
          }

          signal?.addEventListener('abort', onAbort, { once: true });

          script.onload = () => {
            if (signal?.aborted || !hostElement.isConnected) {
              finish('unfilled');
              return;
            }
            hardenAdContainerElement(hostElement);
            if (hasRenderedAdContent()) {
              finish('filled');
              return;
            }
            // Release atOptions serial lock shortly after script execution so concurrent banner slots fill in parallel
            postLoadTimer = window.setTimeout(() => {
              if (signal?.aborted || !hostElement.isConnected) {
                finish('unfilled');
                return;
              }
              hardenAdContainerElement(hostElement);
              if (hasRenderedAdContent()) {
                finish('filled');
              } else {
                unlockNextBanner();
                if (import.meta.env.MODE === 'test') {
                  finish('unfilled');
                }
              }
            }, import.meta.env.MODE === 'test' ? 300 : 120);
          };

          script.onerror = () => {
            finish('unfilled');
          };

          hostElement.appendChild(script);
        })
    );

  bannerLoadQueue = queueGate;
  return fillPromise;
}

/**
 * Mounts Adsterra Native Banner script (`https://czernik.org/21/ce1c9b0e4ade876daf61d78f97e175f1`)
 * after its target container `<div id="container-ce1c9b0e4ade876daf61d78f97e175f1">` exists in DOM.
 */
export function mountAdsterraNativeBanner(
  scriptParent: HTMLElement,
  signal?: AbortSignal
): Promise<'filled' | 'unfilled'> {
  return new Promise<'filled' | 'unfilled'>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve('unfilled');
      return;
    }
    if (signal?.aborted || !scriptParent.isConnected) {
      resolve('unfilled');
      return;
    }

    const unit = ADSTERRA_UNITS.nativeBanner;
    const containerEl = document.getElementById(unit.containerId);
    if (!containerEl) {
      resolve('unfilled');
      return;
    }

    // Clear any stale injected markup on SPA route remount so native banner renders cleanly
    containerEl.replaceChildren();

    const existingScript = document.getElementById('predictpro-adsterra-native-script');
    if (existingScript) {
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.id = 'predictpro-adsterra-native-script';
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.dataset.cfasync = 'false';
    script.src = unit.scriptUrl;

    const hasNativeContent = () =>
      containerEl.childNodes.length > 0 || containerEl.querySelector('a, img, iframe, div') !== null;

    let nativeObserver: MutationObserver | null = null;
    let postLoadTimer: number | null = null;
    let settled = false;

    const finish = (status: 'filled' | 'unfilled') => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (postLoadTimer !== null) {
        window.clearTimeout(postLoadTimer);
      }
      nativeObserver?.disconnect();
      signal?.removeEventListener('abort', onAbort);
      hardenAdContainerElement(containerEl);
      resolve(status);
    };

    if (typeof MutationObserver !== 'undefined') {
      nativeObserver = new MutationObserver(() => {
        hardenAdContainerElement(containerEl);
        if (hasNativeContent()) {
          finish('filled');
        }
      });
      nativeObserver.observe(containerEl, { childList: true, subtree: true });
    }

    const onAbort = () => {
      script.remove();
      containerEl.replaceChildren();
      finish('unfilled');
    };

    const timeoutId = window.setTimeout(() => {
      const currentEl = document.getElementById(unit.containerId);
      const hasChildren = (currentEl?.childNodes.length ?? 0) > 0;
      finish(hasChildren ? 'filled' : 'unfilled');
    }, BANNER_LOAD_TIMEOUT_MS);

    signal?.addEventListener('abort', onAbort, { once: true });

    script.onload = () => {
      if (signal?.aborted || !scriptParent.isConnected) {
        finish('unfilled');
        return;
      }
      hardenAdContainerElement(containerEl);
      if (hasNativeContent()) {
        finish('filled');
        return;
      }
      postLoadTimer = window.setTimeout(() => {
        if (signal?.aborted || !scriptParent.isConnected) {
          finish('unfilled');
          return;
        }
        hardenAdContainerElement(containerEl);
        finish(hasNativeContent() ? 'filled' : 'unfilled');
      }, import.meta.env.MODE === 'test' ? 150 : 1200);
    };

    script.onerror = () => {
      finish('unfilled');
    };

    scriptParent.appendChild(script);
  });
}

/**
 * Mounts Adsterra Social Bar script (`https://czernik.org/14/377dd588ca789fd97ea84577f2beb73f`)
 * strictly for non-VIP visitors on public routes outside preview/audit environments.
 */
export function mountAdsterraSocialBar(options?: {
  isAdFree?: boolean;
  isExcludedRoute?: boolean;
}): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (
    options?.isAdFree ||
    options?.isExcludedRoute ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost()
  ) {
    unmountAdsterraSocialBar();
    return false;
  }

  const unit = ADSTERRA_UNITS.socialBar;
  const existing = document.getElementById(
    ADSTERRA_SOCIAL_BAR_SCRIPT_ID
  ) as HTMLScriptElement | null;
  if (
    existing &&
    (existing.src === unit.scriptUrl || existing.getAttribute('src') === unit.scriptUrl)
  ) {
    return true;
  }
  if (existing) {
    existing.remove();
  }

  const target = [document.documentElement, document.body].filter(Boolean).pop() as
    | HTMLElement
    | undefined;
  if (!target) {
    return false;
  }

  const script = document.createElement('script');
  script.id = ADSTERRA_SOCIAL_BAR_SCRIPT_ID;
  script.async = true;
  script.dataset.cfasync = 'false';
  script.src = unit.scriptUrl;
  script.onerror = () => {
    // Non-blocking: ad blockers should never interrupt app execution
  };
  target.appendChild(script);
  return true;
}

export function unmountAdsterraSocialBar(): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(ADSTERRA_SOCIAL_BAR_SCRIPT_ID);
  if (existing) {
    existing.remove();
  }
}

/**
 * Mounts an Adsterra `atOptions` display banner inside an isolated, tightly sandboxed
 * iframe (`/adsterra-frame.html?unit=<key>`). Benefits:
 * - Synchronous parser-time `document.write()` support (unlike `async` scripts)
 * - Zero `window.atOptions` global race conditions across concurrent banners
 * - Strict opaque-origin sandbox (no `allow-same-origin`, no `allow-top-navigation`)
 * - Frame-specific CSP without relaxing main-app `script-src`
 */
export function mountAdsterraBannerFrame(
  hostElement: HTMLElement,
  unitKey: AdsterraBannerKey,
  signal?: AbortSignal,
  eager?: boolean
): Promise<'filled' | 'unfilled'> {
  return new Promise<'filled' | 'unfilled'>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve('unfilled');
      return;
    }
    if (signal?.aborted || !hostElement.isConnected) {
      resolve('unfilled');
      return;
    }

    const unit = ADSTERRA_UNITS[unitKey];
    hostElement.replaceChildren();

    const iframe = document.createElement('iframe');
    iframe.src = buildAdsterraFrameUrl(unitKey);
    iframe.title = 'Sponsored advertisement';
    iframe.width = String(unit.width);
    iframe.height = String(unit.height);
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('scrolling', 'no');
    iframe.setAttribute('loading', eager ? 'eager' : 'lazy');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    iframe.setAttribute(
      'sandbox',
      'allow-scripts allow-popups allow-popups-to-escape-sandbox'
    );
    iframe.style.width = `${unit.width}px`;
    iframe.style.maxWidth = '100%';
    iframe.style.height = `${unit.height}px`;
    iframe.style.border = '0';
    iframe.style.display = 'block';
    iframe.style.background = 'transparent';
    iframe.dataset.adsterraUnit = unitKey;

    let settled = false;

    const finish = (status: 'filled' | 'unfilled') => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      window.removeEventListener('message', onMessage);
      signal?.removeEventListener('abort', onAbort);
      resolve(status);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as
        | { type?: unknown; unit?: unknown; status?: unknown }
        | null
        | undefined;
      if (!data || data.type !== 'predictpro:ad-frame-status' || data.unit !== unitKey) {
        return;
      }
      if (data.status === 'filled' || data.status === 'unfilled') {
        finish(data.status);
      }
    };

    const onAbort = () => {
      iframe.remove();
      finish('unfilled');
    };

    const timeoutId = window.setTimeout(() => {
      finish('unfilled');
    }, ADSTERRA_BANNER_TIMEOUT_MS);

    window.addEventListener('message', onMessage);
    signal?.addEventListener('abort', onAbort, { once: true });

    hostElement.appendChild(iframe);
  });
}

export const AD_TELEMETRY_STORAGE_KEY = 'predictpro_ad_telemetry_v1';

export type AdTelemetryEvent =
  | 'requested'
  | 'filled'
  | 'unfilled'
  | 'fallbackShown'
  | 'viewable';

export interface AdSlotTelemetry {
  slotKey: string;
  requested: number;
  filled: number;
  unfilled: number;
  fallbackShown: number;
  viewable: number;
  lastUpdated: string;
}

export interface AdTelemetrySnapshot {
  slots: AdSlotTelemetry[];
  totals: {
    requested: number;
    filled: number;
    unfilled: number;
    fallbackShown: number;
    viewable: number;
    fillRatePct: number;
    viewabilityPct: number;
  };
  updatedAt: string;
}

function readRawTelemetryMap(): Record<string, AdSlotTelemetry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(AD_TELEMETRY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, AdSlotTelemetry>;
  } catch {
    return {};
  }
}

export function recordAdSlotEvent(slotKey: string, event: AdTelemetryEvent): void {
  if (
    !slotKey ||
    typeof window === 'undefined' ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost()
  ) {
    return;
  }
  try {
    const map = readRawTelemetryMap();
    const now = new Date().toISOString();
    const existing = map[slotKey] ?? {
      slotKey,
      requested: 0,
      filled: 0,
      unfilled: 0,
      fallbackShown: 0,
      viewable: 0,
      lastUpdated: now,
    };
    const next: AdSlotTelemetry = {
      slotKey,
      requested: Math.max(0, Number(existing.requested) || 0),
      filled: Math.max(0, Number(existing.filled) || 0),
      unfilled: Math.max(0, Number(existing.unfilled) || 0),
      fallbackShown: Math.max(0, Number(existing.fallbackShown) || 0),
      viewable: Math.max(0, Number(existing.viewable) || 0),
      lastUpdated: now,
    };
    next[event] += 1;
    map[slotKey] = next;
    window.localStorage.setItem(AD_TELEMETRY_STORAGE_KEY, JSON.stringify(map));
    const privacyEvent = TELEMETRY_TO_PRIVACY_EVENT[event];
    if (privacyEvent) {
      void trackPrivacyEvent(privacyEvent, { category: slotKey });
    }
  } catch {
    // Ignore storage errors (private browsing / quota)
  }
}

export function getAdTelemetrySnapshot(): AdTelemetrySnapshot {
  const map = readRawTelemetryMap();
  const slots = Object.values(map)
    .filter((item): item is AdSlotTelemetry => Boolean(item && typeof item.slotKey === 'string'))
    .map((item) => ({
      slotKey: item.slotKey,
      requested: Math.max(0, Number(item.requested) || 0),
      filled: Math.max(0, Number(item.filled) || 0),
      unfilled: Math.max(0, Number(item.unfilled) || 0),
      fallbackShown: Math.max(0, Number(item.fallbackShown) || 0),
      viewable: Math.max(0, Number(item.viewable) || 0),
      lastUpdated: typeof item.lastUpdated === 'string' ? item.lastUpdated : '',
    }))
    .sort((a, b) => b.requested - a.requested || a.slotKey.localeCompare(b.slotKey));

  const totals = slots.reduce(
    (acc, slot) => {
      acc.requested += slot.requested;
      acc.filled += slot.filled;
      acc.unfilled += slot.unfilled;
      acc.fallbackShown += slot.fallbackShown;
      acc.viewable += slot.viewable;
      return acc;
    },
    { requested: 0, filled: 0, unfilled: 0, fallbackShown: 0, viewable: 0 }
  );

  const fillRatePct =
    totals.requested > 0 ? Math.round((totals.filled / totals.requested) * 1000) / 10 : 0;
  const viewabilityPct =
    totals.filled > 0 ? Math.round((totals.viewable / totals.filled) * 1000) / 10 : 0;

  const updatedAt = slots.reduce(
    (latest, slot) => (slot.lastUpdated > latest ? slot.lastUpdated : latest),
    ''
  );

  return {
    slots,
    totals: {
      ...totals,
      fillRatePct,
      viewabilityPct,
    },
    updatedAt,
  };
}

export function resetAdTelemetry(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AD_TELEMETRY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function resetAdsterraQueueForTests(): void {
  bannerLoadQueue = Promise.resolve();
  activeNativeOwnerId = null;
}
