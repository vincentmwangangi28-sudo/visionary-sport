import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { backgroundCoordinator, type BackgroundTaskSnapshot } from '@/lib/backgroundCoordinator';
import type { SystemHealthSnapshot, ServiceHealthRecord } from '@/server/systemHealthRegistry';
import { toast } from 'sonner';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  HeartPulse,
  Pause,
  Play,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

function formatTimestamp(ts: string | null | undefined): string {
  if (!ts) return 'Never';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function StatusPill({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const isOk = normalized === 'healthy' || normalized === 'ok' || normalized === 'fresh' || normalized === 'cached';
  const isWarn =
    normalized === 'degraded' ||
    normalized === 'stale' ||
    normalized === 'running' ||
    normalized === 'cooldown' ||
    normalized.startsWith('paused_');
  const isErr = normalized === 'unavailable' || normalized === 'error';

  const dotClass = isOk
    ? 'bg-emerald-500'
    : isWarn
    ? 'bg-amber-500'
    : isErr
    ? 'bg-rose-500'
    : 'bg-slate-400';

  const textClass = isOk
    ? 'text-emerald-700 dark:text-emerald-400'
    : isWarn
    ? 'text-amber-700 dark:text-amber-400'
    : isErr
    ? 'text-rose-700 dark:text-rose-400'
    : 'text-muted-foreground';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium capitalize ${textClass}`}>
      <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{status.replace(/_/g, ' ')}</span>
    </span>
  );
}

const ENV_LABELS: Array<{ key: keyof SystemHealthSnapshot['environment']; label: string }> = [
  { key: 'hasBraveSearchKey', label: 'Brave Search API Key' },
  { key: 'hasTelegramBotToken', label: 'Telegram Bot Token' },
  { key: 'hasTelegramChatId', label: 'Telegram Target Chat ID' },
  { key: 'hasSupabaseUrl', label: 'Supabase Project URL' },
  { key: 'hasSupabasePublicKey', label: 'Supabase Publishable Key' },
  { key: 'hasSupabaseServiceKey', label: 'Supabase Service Role Key' },
  { key: 'hasCronSecret', label: 'Server Cron Secret' },
  { key: 'hasGeminiKey', label: 'Gemini API Key' },
  { key: 'hasAdsterraApiKey', label: 'Adsterra Publisher API Key' },
];

export default function AdminSystemHealth() {
  const { session } = useAuth();
  const accessToken = session?.access_token ?? null;

  const [snapshot, setSnapshot] = useState<SystemHealthSnapshot | null>(null);
  const [coordinatorSummary, setCoordinatorSummary] = useState(() => backgroundCoordinator.getSummary());
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [telegramDryRunResult, setTelegramDryRunResult] = useState<{
    ok: boolean;
    message: string;
    preview?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshCoordinator = useCallback(() => {
    setCoordinatorSummary(backgroundCoordinator.getSummary());
  }, []);

  const loadHealth = useCallback(
    async (withProbe = false) => {
      if (withProbe) setProbing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const headers: Record<string, string> = { Accept: 'application/json' };
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }

        const res = await fetch(`/api/system-health${withProbe ? '?probe=true' : ''}`, {
          headers,
        });
        const ct = res.headers.get('content-type') || '';
        const body = ct.includes('application/json') ? await res.json().catch(() => null) : null;

        if (!res.ok || !body?.success) {
          throw new Error(body?.error || `Health endpoint returned HTTP ${res.status}`);
        }

        setSnapshot(body as SystemHealthSnapshot);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach system health endpoint');
      } finally {
        setLoading(false);
        setProbing(false);
        refreshCoordinator();
      }
    },
    [accessToken, refreshCoordinator]
  );

  useEffect(() => {
    void loadHealth(false);
  }, [loadHealth]);

  const handleTelegramDryRun = async () => {
    if (!accessToken) {
      toast.error('Admin session token unavailable');
      return;
    }
    setTestingTelegram(true);
    try {
      const res = await fetch('/api/telegram-broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          action: 'broadcast',
          dryRun: true,
          message: 'PredictPro System Health verification dry-run payload check.',
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.success) {
        setTelegramDryRunResult({
          ok: true,
          message: body.message || 'Dry-run validation succeeded',
          preview: body.previewText,
        });
        toast.success('Telegram dry-run payload validated (zero external messages sent)');
      } else {
        setTelegramDryRunResult({
          ok: false,
          message: body?.error || `Validation failed (HTTP ${res.status})`,
        });
        toast.error(body?.error || 'Telegram dry-run check failed');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during dry-run';
      setTelegramDryRunResult({ ok: false, message: msg });
      toast.error(msg);
    } finally {
      setTestingTelegram(false);
      void loadHealth(false);
    }
  };

  const servicesList: ServiceHealthRecord[] = snapshot ? Object.values(snapshot.services) : [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="System Health & Telemetry Console | PredictPro Admin"
        description="Operational telemetry, upstream API diagnostics, cache hit rates, and client background coordinator inspection."
        noIndex={true}
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-7xl px-4 py-20 pb-24 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Link to="/admin" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground font-medium">System Health</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HeartPulse className="h-6 w-6 text-emerald-500" aria-hidden="true" />
              <span>System Health &amp; API Diagnostics</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Sanitized runtime telemetry across Football APIs, Privacy Analytics, Brave News Wire, Telegram Dispatcher, and client polling coordination.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loadHealth(false)}
              disabled={loading || probing}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh Snapshot</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => loadHealth(true)}
              disabled={probing}
              className="gap-1.5 text-xs"
            >
              <Activity className={`h-3.5 w-3.5 ${probing ? 'animate-pulse' : ''}`} aria-hidden="true" />
              <span>{probing ? 'Probing Database...' : 'Run Live Probe'}</span>
            </Button>
          </div>
        </div>

        {/* Error Notice */}
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Unable to retrieve server telemetry</p>
                <p className="mt-0.5 opacity-90">{errorMsg}</p>
              </div>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => loadHealth(false)} className="text-xs">
              Retry
            </Button>
          </div>
        )}

        {/* Top Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-border bg-card p-4 space-y-1">
            <p className="text-xs text-muted-foreground">Overall Platform Status</p>
            <div className="flex items-center justify-between pt-1">
              {snapshot ? (
                <StatusPill status={snapshot.overallStatus} />
              ) : (
                <span className="text-xs text-muted-foreground">{loading ? 'Loading…' : 'Unavailable'}</span>
              )}
              <Server className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
              Runtime: {snapshot?.runtime === 'vercel_serverless' ? 'Vercel Serverless' : 'Node Runtime'}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-1">
            <p className="text-xs text-muted-foreground">Cache Hit / Stale Telemetry</p>
            <p className="text-lg font-bold font-mono tabular-nums text-foreground">
              {snapshot ? `${snapshot.cache.hits} hits` : '—'}
            </p>
            <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
              {snapshot
                ? `${snapshot.cache.misses} misses · ${snapshot.cache.staleServes} stale serves`
                : 'Awaiting telemetry'}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-1">
            <p className="text-xs text-muted-foreground">Browser Background Coordinator</p>
            <p className="text-lg font-bold font-mono tabular-nums text-foreground">
              {coordinatorSummary.totalTasks} tasks
            </p>
            <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
              {coordinatorSummary.runningTasks} running · {coordinatorSummary.cooldownTasks} cooldown ·{' '}
              {coordinatorSummary.pausedTasks} paused
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-1">
            <p className="text-xs text-muted-foreground">Last Telemetry Check</p>
            <p className="text-sm font-bold font-mono tabular-nums text-foreground pt-1">
              {formatTimestamp(snapshot?.checkedAt)}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Tab state: {coordinatorSummary.tabHidden ? 'Hidden' : 'Visible'} ·{' '}
              {coordinatorSummary.offline ? 'Offline' : 'Online'}
            </p>
          </div>
        </div>

        {/* Backend Services Matrix */}
        <section aria-label="Backend Service Health Matrix" className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-bold text-foreground">Monitored Backend Endpoints &amp; Stores</h2>
            </div>
            <span className="text-[11px] font-mono text-muted-foreground tabular-nums">
              {servicesList.length} services
            </span>
          </div>

          {loading && !snapshot ? (
            <div className="p-6 text-xs text-muted-foreground">Loading backend health metrics…</div>
          ) : servicesList.length === 0 ? (
            <div className="p-6 text-xs text-muted-foreground">No service telemetry recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="py-2.5 px-4 font-semibold">Service</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Cache State</th>
                    <th className="py-2.5 px-3 font-semibold">Latency</th>
                    <th className="py-2.5 px-3 font-semibold">Success / Fail</th>
                    <th className="py-2.5 px-3 font-semibold">Last Success</th>
                    <th className="py-2.5 px-4 font-semibold">Diagnostics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {servicesList.map((svc) => (
                    <tr key={svc.service} className="hover:bg-muted/20">
                      <td className="py-2.5 px-4 font-medium text-foreground whitespace-nowrap">{svc.label}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusPill status={svc.status} />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusPill status={svc.cacheState} />
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                        {svc.lastLatencyMs != null ? `${svc.lastLatencyMs}ms` : '—'}
                        {svc.avgLatencyMs != null ? ` (avg ${svc.avgLatencyMs}ms)` : ''}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        <span className="text-emerald-700 dark:text-emerald-400">{svc.totalSuccesses}</span>
                        <span className="text-muted-foreground"> / </span>
                        <span className={svc.totalFailures > 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-muted-foreground'}>
                          {svc.totalFailures}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(svc.lastSuccessAt)}
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground max-w-xs truncate">
                        {svc.lastErrorMessage ? (
                          <span title={svc.lastErrorMessage}>
                            [{svc.lastErrorCategory || 'error'}] {svc.lastErrorMessage}
                          </span>
                        ) : (
                          <span>Nominal</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Bottom 2-Column Operational Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Server Environment Readiness (Boolean Only — Zero Secrets) */}
          <section aria-label="Server Configuration Presence" className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <h2 className="text-sm font-bold text-foreground">Environment Configuration Presence</h2>
              </div>
              <span className="text-[11px] text-muted-foreground">Booleans only · No credentials exposed</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ENV_LABELS.map((item) => {
                const isSet = snapshot ? snapshot.environment[item.key] : false;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-foreground">{item.label}</span>
                    {isSet ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Missing
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Telegram Safe Dry-Run Verification */}
          <section aria-label="Telegram Dispatch Verification" className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-sky-500" aria-hidden="true" />
                <h2 className="text-sm font-bold text-foreground">Telegram Broadcast Dry-Run Verification</h2>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleTelegramDryRun}
                disabled={testingTelegram}
                className="text-xs gap-1.5"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{testingTelegram ? 'Validating…' : 'Run Dry-Run Check'}</span>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Validates admin Bearer authorization, rate-limiting, payload sanitization, and message formatting on{' '}
              <code className="font-mono text-[11px] bg-muted px-1 py-0.5 rounded">/api/telegram-broadcast</code> without sending any subscriber notification.
            </p>

            {telegramDryRunResult && (
              <div
                className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                  telegramDryRunResult.ok
                    ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/5 text-rose-800 dark:text-rose-300'
                }`}
              >
                <p className="font-semibold">{telegramDryRunResult.message}</p>
                {telegramDryRunResult.preview && (
                  <p className="font-mono text-[11px] text-muted-foreground break-words">
                    Preview: {telegramDryRunResult.preview}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Client Background Coordinator Inspector */}
        <section aria-label="Client Background Task Coordinator" className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-bold text-foreground">Client Background Coordinator Tasks</h2>
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={refreshCoordinator} className="text-xs h-7 px-2">
              Refresh Tasks
            </Button>
          </div>

          {coordinatorSummary.tasks.length === 0 ? (
            <div className="p-6 text-xs text-muted-foreground">
              No active client background polling tasks are registered in this browser session.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="py-2.5 px-4 font-semibold">Task</th>
                    <th className="py-2.5 px-3 font-semibold">State</th>
                    <th className="py-2.5 px-3 font-semibold">Interval</th>
                    <th className="py-2.5 px-3 font-semibold">Runs / Coalesced</th>
                    <th className="py-2.5 px-3 font-semibold">Last Duration</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {coordinatorSummary.tasks.map((task: BackgroundTaskSnapshot) => (
                    <tr key={task.id} className="hover:bg-muted/20">
                      <td className="py-2.5 px-4 font-medium text-foreground">
                        <div>{task.label}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">{task.id}</div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusPill status={task.status} />
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                        {Math.round(task.intervalMs / 1000)}s
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        {task.runCount} ({task.coalescedCount} deduped)
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                        {task.lastDurationMs != null ? `${task.lastDurationMs}ms` : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {task.paused ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                backgroundCoordinator.resumeTask(task.id);
                                refreshCoordinator();
                              }}
                              className="h-7 px-2 text-[11px] gap-1"
                            >
                              <Play className="h-3 w-3" aria-hidden="true" />
                              Resume
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                backgroundCoordinator.pauseTask(task.id);
                                refreshCoordinator();
                              }}
                              className="h-7 px-2 text-[11px] gap-1"
                            >
                              <Pause className="h-3 w-3" aria-hidden="true" />
                              Pause
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              await backgroundCoordinator.runNow(task.id, true);
                              refreshCoordinator();
                            }}
                            className="h-7 px-2 text-[11px]"
                          >
                            Run
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
