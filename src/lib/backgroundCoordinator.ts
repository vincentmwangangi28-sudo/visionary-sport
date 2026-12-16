export type BackgroundTaskStatus =
  | 'idle'
  | 'running'
  | 'ok'
  | 'error'
  | 'cooldown'
  | 'paused_hidden'
  | 'paused_offline'
  | 'paused_manual';

export interface BackgroundTaskConfig {
  id: string;
  label?: string;
  intervalMs: number;
  run: () => Promise<unknown> | unknown;
  initialDelayMs?: number;
  runWhenHidden?: boolean;
  runWhenOffline?: boolean;
  paused?: boolean;
  backoffBaseMs?: number;
  maxBackoffMs?: number;
  failureThreshold?: number;
  cooldownMs?: number;
  resumeOnVisible?: boolean;
}

export interface BackgroundTaskSnapshot {
  id: string;
  label: string;
  intervalMs: number;
  status: BackgroundTaskStatus;
  refCount: number;
  isRunning: boolean;
  paused: boolean;
  runWhenHidden: boolean;
  runCount: number;
  successCount: number;
  failureCount: number;
  consecutiveFailures: number;
  coalescedCount: number;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  lastDurationMs: number | null;
  lastError: string | null;
  nextEligibleAt: string | null;
  cooldownUntil: string | null;
}

export interface BackgroundRunResult {
  executed: boolean;
  coalesced: boolean;
  skippedReason?: string;
  error?: string;
}

interface InternalTaskEntry {
  config: BackgroundTaskConfig;
  refCount: number;
  status: BackgroundTaskStatus;
  inFlight: Promise<BackgroundRunResult> | null;
  intervalTimer: ReturnType<typeof setInterval> | null;
  initialTimer: ReturnType<typeof setTimeout> | null;
  paused: boolean;
  runCount: number;
  successCount: number;
  failureCount: number;
  consecutiveFailures: number;
  coalescedCount: number;
  lastStartedAtMs: number | null;
  lastFinishedAtMs: number | null;
  lastDurationMs: number | null;
  lastError: string | null;
  nextEligibleAtMs: number;
  cooldownUntilMs: number;
}

const DEFAULT_BACKOFF_BASE_MS = 30_000;
const DEFAULT_MAX_BACKOFF_MS = 15 * 60_000;
const DEFAULT_FAILURE_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 5 * 60_000;
const VISIBILITY_RESUME_DEBOUNCE_MS = 450;

function isTabHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function sanitizeClientError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || 'Unknown background task error');
  return msg.slice(0, 180);
}

class BackgroundCoordinator {
  private tasks = new Map<string, InternalTaskEntry>();
  private visibilityAttached = false;
  private visibilityResumeTimer: ReturnType<typeof setTimeout> | null = null;
  private onlineTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureGlobalListeners(): void {
    if (this.visibilityAttached) return;
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange, { passive: true });
      this.visibilityAttached = true;
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('online', this.handleOnline, { passive: true });
    }
  }

  private teardownGlobalListenersIfIdle(): void {
    if (this.tasks.size > 0) return;
    if (this.visibilityResumeTimer) {
      clearTimeout(this.visibilityResumeTimer);
      this.visibilityResumeTimer = null;
    }
    if (this.onlineTimer) {
      clearTimeout(this.onlineTimer);
      this.onlineTimer = null;
    }
    if (this.visibilityAttached && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.visibilityAttached = false;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
    }
  }

  private handleVisibilityChange = (): void => {
    if (isTabHidden()) {
      if (this.visibilityResumeTimer) {
        clearTimeout(this.visibilityResumeTimer);
        this.visibilityResumeTimer = null;
      }
      for (const entry of this.tasks.values()) {
        if (!entry.config.runWhenHidden && !entry.inFlight && entry.status !== 'cooldown') {
          entry.status = 'paused_hidden';
        }
      }
      return;
    }

    if (this.visibilityResumeTimer) {
      clearTimeout(this.visibilityResumeTimer);
    }
    this.visibilityResumeTimer = setTimeout(() => {
      this.visibilityResumeTimer = null;
      if (isTabHidden() || isBrowserOffline()) return;

      const now = Date.now();
      for (const [id, entry] of this.tasks.entries()) {
        if (entry.paused) continue;
        if (entry.status === 'paused_hidden') {
          entry.status = 'idle';
        }
        if (entry.config.resumeOnVisible) {
          const lastRan = entry.lastStartedAtMs ?? 0;
          const interval = Math.max(entry.config.intervalMs || 60_000, 15_000);
          if (now - lastRan >= interval && now >= entry.nextEligibleAtMs && now >= entry.cooldownUntilMs) {
            void this.runNow(id, false);
          }
        }
      }
    }, VISIBILITY_RESUME_DEBOUNCE_MS);
  };

  private handleOnline = (): void => {
    if (this.onlineTimer) {
      clearTimeout(this.onlineTimer);
    }
    this.onlineTimer = setTimeout(() => {
      this.onlineTimer = null;
      if (isBrowserOffline() || isTabHidden()) return;
      for (const [id, entry] of this.tasks.entries()) {
        if (entry.paused) continue;
        if (entry.status === 'paused_offline') {
          entry.status = 'idle';
          if (entry.config.resumeOnVisible && Date.now() >= entry.cooldownUntilMs) {
            void this.runNow(id, false);
          }
        }
      }
    }, VISIBILITY_RESUME_DEBOUNCE_MS);
  };

  public registerTask(config: BackgroundTaskConfig): () => void {
    this.ensureGlobalListeners();
    const existing = this.tasks.get(config.id);
    if (existing) {
      existing.refCount += 1;
      existing.config = config;
      return () => this.releaseTask(config.id);
    }

    const entry: InternalTaskEntry = {
      config,
      refCount: 1,
      status: config.paused ? 'paused_manual' : isTabHidden() && !config.runWhenHidden ? 'paused_hidden' : 'idle',
      inFlight: null,
      intervalTimer: null,
      initialTimer: null,
      paused: Boolean(config.paused),
      runCount: 0,
      successCount: 0,
      failureCount: 0,
      consecutiveFailures: 0,
      coalescedCount: 0,
      lastStartedAtMs: null,
      lastFinishedAtMs: null,
      lastDurationMs: null,
      lastError: null,
      nextEligibleAtMs: 0,
      cooldownUntilMs: 0,
    };

    this.tasks.set(config.id, entry);
    this.scheduleTimers(entry);

    return () => this.releaseTask(config.id);
  }

  private scheduleTimers(entry: InternalTaskEntry): void {
    if (entry.initialTimer) {
      clearTimeout(entry.initialTimer);
      entry.initialTimer = null;
    }
    if (entry.intervalTimer) {
      clearInterval(entry.intervalTimer);
      entry.intervalTimer = null;
    }

    if (entry.paused) return;

    if (typeof entry.config.initialDelayMs === 'number' && entry.config.initialDelayMs >= 0) {
      entry.initialTimer = setTimeout(() => {
        entry.initialTimer = null;
        void this.runNow(entry.config.id, false);
      }, entry.config.initialDelayMs);
    }

    if (entry.config.intervalMs > 0) {
      entry.intervalTimer = setInterval(() => {
        void this.runNow(entry.config.id, false);
      }, entry.config.intervalMs);
    }
  }

  private releaseTask(id: string): void {
    const entry = this.tasks.get(id);
    if (!entry) return;
    entry.refCount -= 1;
    if (entry.refCount <= 0) {
      this.unregister(id);
    }
  }

  public unregister(id: string): void {
    const entry = this.tasks.get(id);
    if (!entry) return;
    if (entry.initialTimer) clearTimeout(entry.initialTimer);
    if (entry.intervalTimer) clearInterval(entry.intervalTimer);
    entry.initialTimer = null;
    entry.intervalTimer = null;
    this.tasks.delete(id);
    this.teardownGlobalListenersIfIdle();
  }

  public pauseTask(id: string): void {
    const entry = this.tasks.get(id);
    if (!entry) return;
    entry.paused = true;
    entry.status = 'paused_manual';
    if (entry.initialTimer) {
      clearTimeout(entry.initialTimer);
      entry.initialTimer = null;
    }
    if (entry.intervalTimer) {
      clearInterval(entry.intervalTimer);
      entry.intervalTimer = null;
    }
  }

  public resumeTask(id: string): void {
    const entry = this.tasks.get(id);
    if (!entry) return;
    entry.paused = false;
    entry.status = 'idle';
    entry.nextEligibleAtMs = 0;
    entry.cooldownUntilMs = 0;
    this.scheduleTimers(entry);
  }

  public async runNow(id: string, force = false): Promise<BackgroundRunResult> {
    const entry = this.tasks.get(id);
    if (!entry) {
      return { executed: false, coalesced: false, skippedReason: 'unregistered' };
    }

    if (entry.inFlight) {
      entry.coalescedCount += 1;
      const res = await entry.inFlight;
      return { executed: false, coalesced: true, error: res.error };
    }

    const now = Date.now();
    if (!force) {
      if (entry.paused) {
        entry.status = 'paused_manual';
        return { executed: false, coalesced: false, skippedReason: 'paused_manual' };
      }
      if (!entry.config.runWhenHidden && isTabHidden()) {
        entry.status = 'paused_hidden';
        return { executed: false, coalesced: false, skippedReason: 'paused_hidden' };
      }
      if (!entry.config.runWhenOffline && isBrowserOffline()) {
        entry.status = 'paused_offline';
        return { executed: false, coalesced: false, skippedReason: 'paused_offline' };
      }
      if (now < entry.cooldownUntilMs) {
        entry.status = 'cooldown';
        return { executed: false, coalesced: false, skippedReason: 'cooldown' };
      }
      if (now < entry.nextEligibleAtMs) {
        return { executed: false, coalesced: false, skippedReason: 'backoff' };
      }
    }

    const runnerPromise = (async (): Promise<BackgroundRunResult> => {
      const startedAt = Date.now();
      entry.status = 'running';
      entry.runCount += 1;
      entry.lastStartedAtMs = startedAt;

      try {
        await entry.config.run();
        const finishedAt = Date.now();
        entry.lastFinishedAtMs = finishedAt;
        entry.lastDurationMs = finishedAt - startedAt;
        entry.successCount += 1;
        entry.consecutiveFailures = 0;
        entry.nextEligibleAtMs = 0;
        entry.cooldownUntilMs = 0;
        entry.lastError = null;
        entry.status = 'ok';
        return { executed: true, coalesced: false };
      } catch (err) {
        const finishedAt = Date.now();
        entry.lastFinishedAtMs = finishedAt;
        entry.lastDurationMs = finishedAt - startedAt;
        entry.failureCount += 1;
        entry.consecutiveFailures += 1;
        entry.lastError = sanitizeClientError(err);

        const base = entry.config.backoffBaseMs ?? DEFAULT_BACKOFF_BASE_MS;
        const max = entry.config.maxBackoffMs ?? DEFAULT_MAX_BACKOFF_MS;
        const threshold = entry.config.failureThreshold ?? DEFAULT_FAILURE_THRESHOLD;
        const cooldown = entry.config.cooldownMs ?? DEFAULT_COOLDOWN_MS;

        if (entry.consecutiveFailures >= threshold) {
          entry.cooldownUntilMs = finishedAt + cooldown;
          entry.nextEligibleAtMs = entry.cooldownUntilMs;
          entry.status = 'cooldown';
        } else {
          const backoffMs = Math.min(max, base * 2 ** Math.max(0, entry.consecutiveFailures - 1));
          entry.nextEligibleAtMs = finishedAt + backoffMs;
          entry.status = 'error';
        }

        return { executed: true, coalesced: false, error: entry.lastError };
      } finally {
        entry.inFlight = null;
      }
    })();

    entry.inFlight = runnerPromise;
    return runnerPromise;
  }

  public getTaskSnapshots(): BackgroundTaskSnapshot[] {
    const out: BackgroundTaskSnapshot[] = [];
    for (const entry of this.tasks.values()) {
      out.push({
        id: entry.config.id,
        label: entry.config.label || entry.config.id,
        intervalMs: entry.config.intervalMs,
        status: entry.status,
        refCount: entry.refCount,
        isRunning: entry.inFlight !== null,
        paused: entry.paused,
        runWhenHidden: Boolean(entry.config.runWhenHidden),
        runCount: entry.runCount,
        successCount: entry.successCount,
        failureCount: entry.failureCount,
        consecutiveFailures: entry.consecutiveFailures,
        coalescedCount: entry.coalescedCount,
        lastStartedAt: entry.lastStartedAtMs ? new Date(entry.lastStartedAtMs).toISOString() : null,
        lastFinishedAt: entry.lastFinishedAtMs ? new Date(entry.lastFinishedAtMs).toISOString() : null,
        lastDurationMs: entry.lastDurationMs,
        lastError: entry.lastError,
        nextEligibleAt: entry.nextEligibleAtMs ? new Date(entry.nextEligibleAtMs).toISOString() : null,
        cooldownUntil: entry.cooldownUntilMs ? new Date(entry.cooldownUntilMs).toISOString() : null,
      });
    }
    return out.sort((a, b) => a.id.localeCompare(b.id));
  }

  public getSummary() {
    const snapshots = this.getTaskSnapshots();
    return {
      totalTasks: snapshots.length,
      runningTasks: snapshots.filter((t) => t.isRunning).length,
      cooldownTasks: snapshots.filter((t) => t.status === 'cooldown').length,
      pausedTasks: snapshots.filter((t) => t.status.startsWith('paused_')).length,
      tabHidden: isTabHidden(),
      offline: isBrowserOffline(),
      tasks: snapshots,
    };
  }

  public disposeAll(): void {
    for (const id of Array.from(this.tasks.keys())) {
      this.unregister(id);
    }
  }
}

export const backgroundCoordinator = new BackgroundCoordinator();
