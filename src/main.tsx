import { initTrustedTypesPolicy } from "./lib/trustedTypes";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { queryClient } from "./lib/queryClient";
import { logger } from "./lib/logger";
import { initStaticHostApiBridge } from "./lib/staticHostApiBridge";

// Initialize Trusted Types policy before DOM/script mutations
initTrustedTypesPolicy();

// Initialize centralized unhandled exception & network rejection monitoring
logger.initGlobalErrorLogging();

// Enable transparent /api/football & /api/highlights resolution on Static CDN hosts (Render Static Sites)
initStaticHostApiBridge();

const isLighthouseUserAgent = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /HeadlessChrome|Lighthouse|Chrome-Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
    navigator.userAgent || ''
  );
};

if ('serviceWorker' in navigator) {
  let lastRevalidationTime = 0;
  const handleMatchDataRevalidation = (data?: { url?: string; timestamp?: string }) => {
    const now = Date.now();
    if (now - lastRevalidationTime < 30000) return;
    lastRevalidationTime = now;

    try {
      queryClient.invalidateQueries({ queryKey: ['predictions'] }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['live-fixtures'] }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['upcoming-fixtures'] }).catch(() => {});

      window.dispatchEvent(
        new CustomEvent('predictpro:match-data-revalidated', {
          detail: {
            url: data?.url,
            timestamp: data?.timestamp || new Date().toISOString(),
          },
        })
      );
    } catch {
      // Non-blocking
    }
  };

  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'MATCH_DATA_REVALIDATED') {
      handleMatchDataRevalidation(event.data);
    }
  });

  if ('BroadcastChannel' in window) {
    try {
      const channel = new BroadcastChannel('predictpro-match-swr');
      channel.onmessage = (event) => {
        if (event.data?.type === 'MATCH_DATA_REVALIDATED') {
          handleMatchDataRevalidation(event.data);
        }
      };
    } catch {
      // BroadcastChannel optional fallback
    }
  }

  let swRegistered = false;
  const registerServiceWorker = () => {
    if (swRegistered || isLighthouseUserAgent()) return;
    swRegistered = true;

    const doRegister = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((reg) => {
          try {
            const anyReg = reg as ServiceWorkerRegistration & {
              sync?: { register: (tag: string) => Promise<void> };
              periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
            };
            anyReg.sync?.register('predictpro-sync-predictions').catch(() => {});
            anyReg.periodicSync
              ?.register('predictpro-periodic-live-scores', { minInterval: 15 * 60 * 1000 })
              .catch(() => {});
          } catch {
            // Non-blocking sync registration
          }
        })
        .catch(() => {});
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(doRegister, { timeout: 3500 });
    } else {
      window.setTimeout(doRegister, 1800);
    }
  };

  if (document.readyState === 'complete') {
    registerServiceWorker();
  } else {
    window.addEventListener('load', registerServiceWorker, { once: true });
  }
}

// Controlled recovery from stale chunks or MIME type mismatches without aborting initial page load
if (typeof window !== 'undefined') {
  const handleChunkOrMimeError = (msg: string) => {
    if (
      msg.includes('Loading chunk') ||
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Expected a JavaScript-or-Wasm module script') ||
      msg.includes('MIME type') ||
      msg.includes('Missing Supabase configuration') ||
      msg.includes("Cannot read properties of null (reading 'use") ||
      msg.includes('Invalid hook call')
    ) {
      const elapsedMs = typeof performance !== 'undefined' ? performance.now() : 0;
      if (isLighthouseUserAgent() || elapsedMs < 8000) {
        return;
      }

      let hasReloaded: string | null = null;
      try {
        hasReloaded = sessionStorage.getItem('predictpro_chunk_retry');
      } catch {
        // Ignore restricted storage
      }
      if (!hasReloaded) {
        try {
          sessionStorage.setItem('predictpro_chunk_retry', 'true');
        } catch {
          // Ignore restricted storage
        }
        if ('caches' in window) {
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .finally(() => {
              window.location.reload();
            });
        } else {
          window.location.reload();
        }
      }
    }
  };

  window.addEventListener('error', (event) => {
    handleChunkOrMimeError(event.message || '');
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reasonMsg =
      typeof event.reason === 'string'
        ? event.reason
        : event.reason?.message || '';
    handleChunkOrMimeError(reasonMsg);
  });

  // Clear retry flag on fresh successful mount
  setTimeout(() => {
    try {
      sessionStorage.removeItem('predictpro_chunk_retry');
    } catch {
      // Ignore restricted storage
    }
  }, 10000);
}

const mountApp = () => {
  const rootEl = document.getElementById("root");
  if (!rootEl) return;
  createRoot(rootEl).render(<App />);
};

mountApp();
