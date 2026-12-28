self.options = {
    "domain": "5gvci.com",
    "zoneId": 12512698
}
self.lary = ""
try {
  importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
} catch (_monetagSwError) {
  // Non-blocking fallback so content blockers or offline boots never disrupt PredictPro PWA caching
}

/**
 * PredictPro Intelligence — Production Service Worker (v13)
 *
 * Strict Educational & Data Integrity Caching Policy:
 * 1. Precache core app shell, icons, manifest, and /offline.html
 * 2. Static Assets (versioned JS/CSS, fonts, icons, team crests) -> Stale-While-Revalidate
 * 3. Live Scores, Match Feeds & Dynamic APIs (/api/football*, /api/engine*, /api/automation*,
 *    /api/gemini*, /api/analytics*, Supabase REST/Auth) -> NETWORK-ONLY (NEVER served from stale offline cache)
 * 4. Ad networks (Monetag 5gvci.com / quge5.com / 3nbf4.com, Adsterra czernik.org) -> never intercepted/cached by PWA static cache
 * 5. Navigation requests -> Network-First; serves /offline.html when network is unreachable
 *    and never impersonates offline cached pages as live match updates.
 */

const CACHE_VERSION = 'predictpro-v16';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const IMAGES_CACHE = `${CACHE_VERSION}-images`;
const ACTIVE_CACHES = [STATIC_CACHE, IMAGES_CACHE];
const MAX_IMAGE_CACHE_ENTRIES = 80;

const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/favicon.svg',
  '/favicon-48x48.png',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-192-maskable.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
];

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const deleteCount = keys.length - maxEntries;
      await Promise.all(
        keys.slice(0, deleteCount).map((key) => cache.delete(key).catch(() => {}))
      );
    }
  } catch {
    // Non-blocking
  }
}

function isViteDevModuleRequest(url) {
  return (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@vite/') ||
    url.pathname.startsWith('/@fs/') ||
    url.pathname.startsWith('/@id/') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/node_modules/')
  );
}

function isAdNetworkRequest(url) {
  const host = url.hostname.toLowerCase();
  return (
    host === '5gvci.com' ||
    host.endsWith('.5gvci.com') ||
    host === 'quge5.com' ||
    host.endsWith('.quge5.com') ||
    host === 'nap5k.com' ||
    host.endsWith('.nap5k.com') ||
    host === 'e2ertt.com' ||
    host.endsWith('.e2ertt.com') ||
    host === '3nbf4.com' ||
    host.endsWith('.3nbf4.com') ||
    host === 'czernik.org' ||
    host.endsWith('.czernik.org') ||
    host === 'juvenilechoice.com' ||
    host.endsWith('.juvenilechoice.com') ||
    host === 'troubled-entertainment.com' ||
    host.endsWith('.troubled-entertainment.com') ||
    host === 'periodic-teacher.com' ||
    host.endsWith('.periodic-teacher.com') ||
    host === 'ptekuwiny.pro' ||
    host.endsWith('.ptekuwiny.pro') ||
    host === 'phoroglopsu.com' ||
    host.endsWith('.phoroglopsu.com')
  );
}

/**
 * Dynamic APIs and live telemetry routes must NEVER be cached or served stale offline.
 */
function isNetworkOnlyApiOrLiveRequest(url) {
  if (url.origin === self.location.origin) {
    return (
      url.pathname.startsWith('/api/football') ||
      url.pathname.startsWith('/api/engine') ||
      url.pathname.startsWith('/api/automation') ||
      url.pathname.startsWith('/api/gemini') ||
      url.pathname.startsWith('/api/analytics') ||
      url.pathname.startsWith('/api/matches') ||
      url.pathname.startsWith('/api/predictions') ||
      url.pathname.startsWith('/api/highlights') ||
      url.pathname.startsWith('/api/health') ||
      url.pathname.startsWith('/api/')
    );
  }
  if (url.hostname.endsWith('.supabase.co') || url.hostname.includes('espn.com') || url.hostname.includes('api-sports.io')) {
    return true;
  }
  return false;
}

function isStaticAssetRequest(url, request) {
  if (isViteDevModuleRequest(url) || isNetworkOnlyApiOrLiveRequest(url) || isAdNetworkRequest(url)) return false;

  if (url.origin === self.location.origin) {
    if (
      url.pathname === '/adsterra-frame' ||
      url.pathname === '/adsterra-frame.html' ||
      url.pathname === '/adsterra-frame.js' ||
      url.pathname === '/hilltop-pop.js' ||
      url.pathname === '/sw.js' ||
      url.pathname === '/monetag-sw.js'
    ) {
      return false;
    }
    if (
      PRECACHE_ASSETS.includes(url.pathname) ||
      url.pathname.startsWith('/assets/') ||
      /\.(?:js|css|woff2?|ttf|otf|eot|svg|png|jpe?g|webp|avif|ico|json)$/i.test(url.pathname)
    ) {
      return true;
    }
  }

  const destination = request.destination || '';
  if (
    destination === 'font' ||
    destination === 'image' ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname.includes('crests.football-data.org') ||
    url.hostname.includes('media.api-sports.io') ||
    url.hostname.includes('a.espncdn.com') ||
    url.hostname.includes('upload.wikimedia.org')
  ) {
    return true;
  }

  return false;
}

function isImmutableStaticAsset(url) {
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/assets/')) return true;
    if (
      url.pathname.startsWith('/badges/') ||
      url.pathname === '/og-image.jpg' ||
      url.pathname === '/favicon.ico' ||
      url.pathname === '/favicon.svg' ||
      url.pathname === '/apple-touch-icon.png' ||
      /^\/(?:favicon|icon)-.+\.png$/i.test(url.pathname)
    ) {
      return true;
    }
  }
  return (
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname.includes('crests.football-data.org') ||
    url.hostname.includes('media.api-sports.io') ||
    url.hostname.includes('a.espncdn.com') ||
    url.hostname.includes('upload.wikimedia.org')
  );
}

async function staleWhileRevalidateStaticAsset(event, request, url) {
  const isImage =
    request.destination === 'image' ||
    /\.(?:png|jpe?g|webp|avif|gif|svg|ico)$/i.test(url.pathname);
  const targetCacheName =
    isImage && !PRECACHE_ASSETS.includes(url.pathname) ? IMAGES_CACHE : STATIC_CACHE;

  const cache = await caches.open(targetCacheName);
  const cachedResponse = await cache.match(request);

  // Cache-First for content-hashed bundles, fonts, icons, and crests:
  // prevents 20+ redundant CDN requests on every page load for returning visitors.
  if (cachedResponse && isImmutableStaticAsset(url)) {
    return cachedResponse;
  }

  const networkRevalidatePromise = fetch(request)
    .then(async (networkResponse) => {
      if (
        networkResponse &&
        (networkResponse.status === 200 || networkResponse.type === 'opaque')
      ) {
        await cache.put(request, networkResponse.clone()).catch(() => {});
        if (targetCacheName === IMAGES_CACHE) {
          await trimCache(IMAGES_CACHE, MAX_IMAGE_CACHE_ENTRIES);
        }
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cachedResponse) {
    event.waitUntil(networkRevalidatePromise);
    return cachedResponse;
  }

  const freshResponse = await networkRevalidatePromise;
  if (freshResponse) {
    return freshResponse;
  }

  return new Response('', { status: 504, statusText: 'Offline' });
}

// ---------------------------------------------------------------------------
// 1. INSTALL — Precache app shell, icons & /offline.html
// ---------------------------------------------------------------------------
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((url) =>
            fetch(url)
              .then((res) => {
                if (res && res.ok && res.type !== 'opaque') {
                  return cache.put(url, res);
                }
              })
              .catch(() => {})
          )
        )
      )
  );
});

// ---------------------------------------------------------------------------
// 2. ACTIVATE — Purge outdated caches (including any legacy DATA_CACHE)
// ---------------------------------------------------------------------------
self.addEventListener('activate', (event) => {
  const allowedCaches = new Set(ACTIVE_CACHES);
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (!allowedCaches.has(name)) {
              return caches.delete(name).catch(() => {});
            }
            return Promise.resolve();
          })
        )
      )
  );
});

// ---------------------------------------------------------------------------
// 3. FETCH — Network-Only for APIs/Live Data, Network-First Nav + /offline.html
// ---------------------------------------------------------------------------
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (isViteDevModuleRequest(url)) {
    return;
  }

  // A. Network-only for live scores, football APIs, automation, Gemini, analytics & Supabase
  if (isNetworkOnlyApiOrLiveRequest(url)) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(
        () =>
          new Response(
            JSON.stringify({
              offline: true,
              error: 'Live data unavailable offline',
              timestamp: new Date().toISOString(),
            }),
            {
              status: 503,
              headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Cache-Control': 'no-store',
              },
            }
          )
      )
    );
    return;
  }

  const isNavigation =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    (request.headers.get('accept') || '').includes('text/html');

  // B. Never intercept OAuth / PKCE / auth callback navigations so the browser handles
  //    Supabase/Google redirects natively without ERR_FAILED or redirected-response errors.
  if (
    isNavigation &&
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/auth') ||
      url.searchParams.has('code') ||
      url.searchParams.has('error') ||
      url.searchParams.has('error_code') ||
      url.searchParams.has('error_description'))
  ) {
    return;
  }

  // C. HTML Navigation -> Network-First; /live never falls back to stale HTML shell
  if (isNavigation && url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(
            request,
            url.pathname === '/live' ? { cache: 'no-store' } : undefined
          );
          if (
            networkResponse &&
            networkResponse.ok &&
            !networkResponse.redirected &&
            url.pathname !== '/live'
          ) {
            const clone = networkResponse.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => {
                if (url.pathname === '/' && !url.search) {
                  cache.put('/', clone).catch(() => {});
                }
              })
              .catch(() => {});
          }
          return networkResponse;
        } catch {
          if (url.pathname === '/live' || url.pathname.startsWith('/match')) {
            const offlinePage = await caches.match('/offline.html').catch(() => null);
            if (offlinePage) return offlinePage;
          }
          const cachedOffline = await caches.match('/offline.html').catch(() => null);
          if (cachedOffline) return cachedOffline;
          const cachedHome = await caches.match('/').catch(() => null);
          if (cachedHome) return cachedHome;

          return new Response(
            '<!DOCTYPE html><html lang="en"><body><h1>Offline</h1><p>Live data unavailable offline.</p></body></html>',
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }
          );
        }
      })()
    );
    return;
  }

  // C. Static assets -> Stale-While-Revalidate
  if (isStaticAssetRequest(url, request)) {
    event.respondWith(staleWhileRevalidateStaticAsset(event, request, url));
  }
});

// ---------------------------------------------------------------------------
// 4. MESSAGE — Cache maintenance & telemetry
// ---------------------------------------------------------------------------
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (data.type === 'CLEAR_STALE_CACHE') {
    const allowed = new Set(ACTIVE_CACHES);
    event.waitUntil(
      caches
        .keys()
        .then((names) =>
          Promise.all(
            names.map((name) => (!allowed.has(name) ? caches.delete(name).catch(() => {}) : null))
          )
        )
    );
  }

  if (data.type === 'CLEAR_CACHE_CATEGORY') {
    const category = data.category;
    event.waitUntil(
      (async () => {
        if (category === 'images') {
          await caches.delete(IMAGES_CACHE).catch(() => {});
        } else if (category === 'all') {
          const names = await caches.keys();
          await Promise.all(names.map((n) => caches.delete(n).catch(() => {})));
        }
      })()
    );
  }

  if (data.type === 'CLEAR_ALL_CACHES') {
    event.waitUntil(
      caches
        .keys()
        .then((names) => Promise.all(names.map((n) => caches.delete(n).catch(() => {}))))
        .then(() => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ cleared: true });
          }
        })
    );
  }

  if (data.type === 'GET_CACHE_STATS') {
    event.waitUntil(
      Promise.all([
        caches.open(STATIC_CACHE).then((c) => c.keys()),
        caches.open(IMAGES_CACHE).then((c) => c.keys()),
      ]).then(([staticKeys, imageKeys]) => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({
            version: CACHE_VERSION,
            strategy: 'static-swr-live-network-only',
            staticCount: staticKeys.length,
            logoCount: imageKeys.length,
            matchDataCount: 0,
            dynamicCount: 0,
            totalItems: staticKeys.length + imageKeys.length,
            updatedAt: new Date().toISOString(),
          });
        }
      })
    );
  }
});
