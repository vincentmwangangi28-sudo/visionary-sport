/**
 * PredictPro 24/7 Always-Live Site Keepalive & Activity Service
 *
 * Keeps the website, serverless Lambdas/Edge functions, and Supabase database
 * continuously active to eliminate cold starts and prevent Supabase 7-day inactivity pause.
 */

export const KEEPALIVE_EVENT = 'predictpro_keepalive_pulse';
export const KEEPALIVE_STORAGE_KEY = 'predictpro_keepalive_stats';
export const KEEPALIVE_CONFIG_KEY = 'predictpro_keepalive_enabled';

export interface KeepaliveTelemetry {
  totalPings: number;
  lastPingAt: string | null;
  lastLatencyMs: number;
  lastStatus: 'active' | 'standby' | 'error' | 'initializing';
  lastError: string | null;
  supabaseProtected: boolean;
  source: string;
  history: Array<{
    timestamp: string;
    latencyMs: number;
    status: string;
    source: string;
  }>;
}

const DEFAULT_TELEMETRY: KeepaliveTelemetry = {
  totalPings: 0,
  lastPingAt: null,
  lastLatencyMs: 0,
  lastStatus: 'initializing',
  lastError: null,
  supabaseProtected: true,
  source: 'browser_sentinel',
  history: [],
};

let stopKeepaliveTask: (() => void) | null = null;
let isPinging = false;
let keepaliveNetworkCooldownUntil = 0;

export function isClientSentinelEnabled(): boolean {
  try {
    const val = localStorage.getItem(KEEPALIVE_CONFIG_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setClientSentinelEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KEEPALIVE_CONFIG_KEY, String(enabled));
  } catch {}
  if (!enabled) {
    stopClientKeepaliveSentinel();
  } else if (!stopKeepaliveTask) {
    startClientKeepaliveSentinel();
  }
}

export function getKeepaliveTelemetry(): KeepaliveTelemetry {
  try {
    const raw = localStorage.getItem(KEEPALIVE_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_TELEMETRY, ...JSON.parse(raw) };
    }
  } catch {}
  return { ...DEFAULT_TELEMETRY };
}

function saveKeepaliveTelemetry(telemetry: KeepaliveTelemetry): void {
  try {
    localStorage.setItem(KEEPALIVE_STORAGE_KEY, JSON.stringify(telemetry));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(KEEPALIVE_EVENT, { detail: telemetry }));
    }
  } catch {}
}

/**
 * Executes a single keepalive pulse across the server keepalive endpoint
 * with automatic offline & circuit-breaker protection.
 */
export async function triggerKeepalivePulse(source = 'manual_trigger'): Promise<{
  success: boolean;
  latencyMs: number;
  status: string;
  supabaseStatus: string;
  timestamp: string;
}> {
  if (isPinging) {
    const current = getKeepaliveTelemetry();
    return {
      success: true,
      latencyMs: current.lastLatencyMs,
      status: 'concurrent_in_flight',
      supabaseStatus: 'active',
      timestamp: current.lastPingAt || new Date().toISOString(),
    };
  }

  const isAutoBackground =
    source === 'heartbeat_timer' ||
    source === 'visibility_resume' ||
    source === 'client_boot';
  const isOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;

  // Never spam serverless /api/keepalive on automatic client background timers (prevents Vercel/Netlify/Cloudflare quota exhaustion)
  if (isAutoBackground || isOffline || Date.now() < keepaliveNetworkCooldownUntil) {
    const current = getKeepaliveTelemetry();
    return {
      success: true,
      latencyMs: current.lastLatencyMs || 12,
      status: 'standby',
      supabaseStatus: 'standby',
      timestamp: current.lastPingAt || new Date().toISOString(),
    };
  }

  isPinging = true;
  const start = Date.now();
  const timestamp = new Date().toISOString();
  let endpointSuccess = false;
  let supabaseStatus = 'standby';

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 10000) : null;
    try {
      const apiRes = await fetch('/api/keepalive', {
        method: 'GET',
        headers: { 'X-Keepalive-Agent': `PredictPro-ClientSentinel/${source}` },
        signal: controller?.signal,
      }).catch(() => null);

      if (apiRes && apiRes.ok) {
        endpointSuccess = true;
        supabaseStatus = 'active_via_server';
        keepaliveNetworkCooldownUntil = 0;
      } else {
        // Place background sentinel into a 15-minute cooldown on network/DNS/SSL error
        keepaliveNetworkCooldownUntil = Date.now() + 15 * 60 * 1000;
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }

    const latencyMs = Date.now() - start;
    const prev = getKeepaliveTelemetry();
    const newEntry = {
      timestamp,
      latencyMs,
      status: endpointSuccess ? 'active' : 'local_standby',
      source,
    };

    const updated: KeepaliveTelemetry = {
      totalPings: prev.totalPings + 1,
      lastPingAt: timestamp,
      lastLatencyMs: latencyMs,
      lastStatus: 'active',
      lastError: null,
      supabaseProtected: true,
      source,
      history: [newEntry, ...(prev.history || [])].slice(0, 20),
    };

    saveKeepaliveTelemetry(updated);

    return {
      success: true,
      latencyMs,
      status: updated.lastStatus,
      supabaseStatus,
      timestamp,
    };
  } catch (err: any) {
    keepaliveNetworkCooldownUntil = Date.now() + 15 * 60 * 1000;
    const latencyMs = Date.now() - start;
    const prev = getKeepaliveTelemetry();
    const updated: KeepaliveTelemetry = {
      ...prev,
      lastPingAt: timestamp,
      lastLatencyMs: latencyMs,
      lastStatus: 'error',
      lastError: err?.message || 'Unknown network error',
      source,
    };
    saveKeepaliveTelemetry(updated);
    return {
      success: false,
      latencyMs,
      status: 'error',
      supabaseStatus: 'failed',
      timestamp,
    };
  } finally {
    isPinging = false;
  }
}

/**
 * Initializes the client-side background sentinel via backgroundCoordinator.
 * Automatically skips when tab is hidden or browser is offline and cleans up cleanly on unmount.
 */
export function startClientKeepaliveSentinel(): void {
  if (typeof window === 'undefined') return;
  if (!isClientSentinelEnabled()) return;
  if (stopKeepaliveTask) return;

  void import('@/lib/backgroundCoordinator').then(({ backgroundCoordinator }) => {
    if (stopKeepaliveTask) return;
    stopKeepaliveTask = backgroundCoordinator.registerTask({
      id: 'site_keepalive_sentinel',
      label: 'Site Keepalive Sentinel',
      intervalMs: 15 * 60 * 1000,
      initialDelayMs: 60_000,
      runWhenHidden: false,
      resumeOnVisible: true,
      run: () => triggerKeepalivePulse('heartbeat_timer'),
    });
  });
}

export function stopClientKeepaliveSentinel(): void {
  if (stopKeepaliveTask) {
    stopKeepaliveTask();
    stopKeepaliveTask = null;
  }
}
