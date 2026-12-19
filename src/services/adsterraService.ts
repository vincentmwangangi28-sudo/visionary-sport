/**
 * Adsterra Publisher Integration Service
 * Website: https://www.predictpro.guru/ (Site ID: 6285777)
 *
 * Units:
 * - Banner 300x250 (ID: 32898855)
 * - Native Banner  (ID: 32898854)
 * - Banner 728x90  (ID: 32898856)
 */

export const ADSTERRA_SITE_ID = '6285777';
export const ADSTERRA_SCRIPT_ORIGINS = ['https://czernik.org'] as const;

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
  nativeBanner: {
    unitId: '32898854',
    key: 'ce1c9b0e4ade876daf61d78f97e175f1',
    containerId: 'container-ce1c9b0e4ade876daf61d78f97e175f1',
    scriptUrl: 'https://czernik.org/21/ce1c9b0e4ade876daf61d78f97e175f1',
  } satisfies AdsterraNativeUnit,
} as const;

export type AdsterraBannerKey = 'banner300x250' | 'banner728x90';

const BANNER_LOAD_TIMEOUT_MS = 8000;
let bannerLoadQueue: Promise<unknown> = Promise.resolve();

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

export function resetAdsterraQueueForTests(): void {
  bannerLoadQueue = Promise.resolve();
}
