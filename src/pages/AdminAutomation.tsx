import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { PRIMARY_ADMIN_EMAIL, PRIMARY_ADMIN_NAME, useAdmin } from '@/hooks/useAdmin';
import { toast } from 'sonner';
import type {
  AiOperationalAnalysis,
  AutomationOverviewPayload,
} from '@/server/automationEngine';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  HeartPulse,
  Lock,
  LogIn,
  LogOut,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

type ActiveSection = 'jobs' | 'logs' | 'reports' | 'quality' | 'ai';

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

function StatusIndicator({
  tone,
  label,
}: {
  tone: 'ok' | 'warn' | 'error' | 'muted';
  label: string;
}) {
  const dotClass =
    tone === 'ok'
      ? 'bg-[#16C784]'
      : tone === 'warn'
      ? 'bg-[#F5B942]'
      : tone === 'error'
      ? 'bg-rose-400'
      : 'bg-[#64748B]';

  const textClass =
    tone === 'ok'
      ? 'text-[#16C784]'
      : tone === 'warn'
      ? 'text-[#F5B942]'
      : tone === 'error'
      ? 'text-rose-400'
      : 'text-[#94A3B8]';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${textClass}`}>
      <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function mapJobTone(status: string): 'ok' | 'warn' | 'error' | 'muted' {
  if (status === 'success') return 'ok';
  if (status === 'partial' || status === 'running' || status === 'paused_budget') return 'warn';
  if (status === 'error') return 'error';
  return 'muted';
}

function mapJobStatusText(status: string): string {
  switch (status) {
    case 'success':
      return 'Healthy';
    case 'partial':
      return 'Partial';
    case 'running':
      return 'Running';
    case 'paused_budget':
      return 'Budget Paused';
    case 'skipped':
      return 'Skipped';
    case 'error':
      return 'Failed';
    default:
      return 'Idle';
  }
}

export default function AdminAutomation() {
  const { user, session, loading: authLoading, signOut, signInWithGoogle } = useAuth();
  const { isAdmin, designatedAdminName, designatedAdminEmail, checking: adminChecking } = useAdmin();
  const accessToken = session?.access_token ?? null;

  const [overview, setOverview] = useState<AutomationOverviewPayload | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AiOperationalAnalysis | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('jobs');
  const [jobSearch, setJobSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [logFilter, setLogFilter] = useState<'all' | 'errors'>('all');

  const fetchOverview = useCallback(async () => {
    if (!isAdmin || !accessToken) return;
    setLoadingData(true);
    setApiError(null);
    try {
      const res = await fetch('/api/automation?action=overview', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setOverview(json.data as AutomationOverviewPayload);
    } catch (err: any) {
      setApiError(err?.message || 'Unable to load automation telemetry.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, accessToken]);

  useEffect(() => {
    if (isAdmin && accessToken) {
      fetchOverview();
    }
  }, [isAdmin, accessToken, fetchOverview]);

  const runAdminAction = useCallback(
    async (
      actionKey: string,
      payload: Record<string, unknown>,
      successMessage: string
    ) => {
      if (!accessToken) {
        toast.error('Active Supabase JWT session is required for backend actions.');
        return;
      }
      setBusyAction(actionKey);
      setApiError(null);
      try {
        const res = await fetch('/api/automation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.error || json?.data?.log?.errorMessage || `HTTP ${res.status}`);
        }
        if (json.data?.overview) {
          setOverview(json.data.overview as AutomationOverviewPayload);
        } else {
          await fetchOverview();
        }
        if (json.data?.analysis) {
          setAiAnalysis(json.data.analysis as AiOperationalAnalysis);
        }
        toast.success(successMessage);
      } catch (err: any) {
        const msg = err?.message || 'Operation failed.';
        setApiError(msg);
        toast.error(msg);
      } finally {
        setBusyAction(null);
      }
    },
    [accessToken, fetchOverview]
  );

  const filteredJobs = useMemo(() => {
    if (!overview?.jobs) return [];
    const q = jobSearch.trim().toLowerCase();
    return overview.jobs.filter((j) => {
      const catOk = categoryFilter === 'All' || j.category === categoryFilter;
      const queryOk =
        !q ||
        j.name.toLowerCase().includes(q) ||
        j.id.toLowerCase().includes(q) ||
        j.purpose.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [overview?.jobs, jobSearch, categoryFilter]);

  if (authLoading || adminChecking) {
    return (
      <div className="min-h-screen bg-[#080D12] text-[#F1F5F9] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#16C784]" />
          <p className="text-xs text-[#94A3B8]">Verifying Administrator Privileges...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#080D12] text-[#F1F5F9]">
        <SEO
          title="Automation Control Restricted | PredictPro"
          description="Protected autonomous operations dashboard."
          noIndex={true}
        />
        <Navbar />
        <main className="container mx-auto px-4 py-28 max-w-lg flex flex-col items-center justify-center">
          <div className="w-full rounded-xl border border-rose-500/30 bg-[#101820] p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-400 mx-auto flex items-center justify-center">
              <Lock className="h-6 w-6" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                Access Restricted
              </p>
              <h1 className="text-xl font-bold tracking-tight text-[#F1F5F9]">
                Automation Operations Terminal Locked
              </h1>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Autonomous cron orchestration, smart live-match controls, error recovery logs, and
                system heartbeats are restricted exclusively to sole administrator{' '}
                <strong className="text-[#F1F5F9]">{designatedAdminName}</strong> ({designatedAdminEmail}).
              </p>
            </div>

            {user ? (
              <div className="p-3.5 rounded-lg border border-rose-500/20 bg-rose-500/5 text-xs text-left space-y-1">
                <p className="text-[#94A3B8]">
                  Signed in as: <span className="font-mono text-[#F1F5F9]">{user.email}</span>
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  Only {PRIMARY_ADMIN_EMAIL} may access /admin/automation.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg border border-[#1E2B38] bg-[#141E27] text-xs text-[#94A3B8]">
                Authentication required. Sign in as {designatedAdminName} ({designatedAdminEmail}).
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              {!user ? (
                <>
                  <Link to="/auth?mode=login" className="block w-full">
                    <Button className="w-full gap-2 text-xs font-bold bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90">
                      <LogIn className="h-4 w-4" />
                      Sign In as {designatedAdminName}
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => signInWithGoogle().catch(() => {})}
                    className="w-full gap-2 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Continue with Google ({PRIMARY_ADMIN_EMAIL})
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  className="w-full gap-2 text-xs border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                  onClick={() => signOut()}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out &amp; Switch Account
                </Button>
              )}
              <Link to="/" className="block w-full">
                <Button variant="ghost" className="w-full text-xs text-[#94A3B8]">
                  Return to Match Intelligence
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const sys = overview?.systemStatus;
  const smart = overview?.smartLiveScheduler;
  const freshness = overview?.dataFreshness;

  return (
    <div className="min-h-screen bg-[#080D12] text-[#F1F5F9]">
      <SEO
        title="Automation Operations | PredictPro Admin"
        description="24/7 autonomous football data operations, smart live-match scheduler, error recovery, and system health monitor."
        noIndex={true}
      />
      <Navbar />

      <main id="main-content" className="container mx-auto px-4 py-24 pb-20 max-w-7xl space-y-6">
        {/* Top Command Bar */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1E2B38] pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
              <Link to="/admin" className="inline-flex items-center gap-1 hover:text-[#16C784]">
                <ArrowLeft className="h-3.5 w-3.5" /> Admin Console
              </Link>
              <span>·</span>
              <Link to="/admin/data-control" className="hover:text-[#16C784]">
                Data Control Hub
              </Link>
              <span>·</span>
              <span className="text-[#16C784] font-medium inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> {PRIMARY_ADMIN_NAME}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
              Autonomous Operations &amp; Cron Monitor
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Central job orchestration, smart live-match polling, exponential-backoff error recovery,
              API daily budget guardrails, and system heartbeat telemetry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchOverview}
              disabled={loadingData || !accessToken}
              className="gap-1.5 text-xs border-[#1E2B38] bg-[#101820] text-[#F1F5F9] hover:bg-[#141E27]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              Refresh Overview
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                runAdminAction(
                  'health_check',
                  { action: 'health_check' },
                  'System health heartbeat recorded.'
                )
              }
              disabled={busyAction !== null || !accessToken}
              className="gap-1.5 text-xs border-[#1E2B38] bg-[#101820] text-[#F1F5F9] hover:bg-[#141E27]"
            >
              <HeartPulse className="h-3.5 w-3.5 text-[#16C784]" />
              Record Heartbeat
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() =>
                runAdminAction(
                  'daily_report',
                  { action: 'daily_report' },
                  'Daily automation report compiled.'
                )
              }
              disabled={busyAction !== null || !accessToken}
              className="gap-1.5 text-xs font-semibold bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90"
            >
              <FileText className="h-3.5 w-3.5" />
              Generate Daily Report
            </Button>
          </div>
        </header>

        {!accessToken && (
          <div className="p-4 rounded-xl border border-[#F5B942]/30 bg-[#F5B942]/10 text-xs flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#F1F5F9]">Live Session Token Required</p>
              <p className="text-[#94A3B8] mt-0.5">
                Sign in with a verified Supabase session for {PRIMARY_ADMIN_EMAIL} to read live
                server telemetry and authorize manual job triggers.
              </p>
            </div>
          </div>
        )}

        {apiError && (
          <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs flex items-start gap-3">
            <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-300">Automation API Error</p>
              <p className="text-[#94A3B8] mt-0.5 font-mono">{apiError}</p>
            </div>
          </div>
        )}

        {/* 1. System Status Strip (Single Elevation Hairline Cards) */}
        <section aria-label="System status" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Website</span>
              <Server className="h-4 w-4 text-[#94A3B8]" />
            </div>
            <StatusIndicator
              tone={sys?.websiteAvailable === false ? 'error' : 'ok'}
              label={sys?.websiteAvailable === false ? 'Unavailable' : 'Available'}
            />
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              predictpro.guru
            </p>
          </div>

          <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Backend API</span>
              <Cpu className="h-4 w-4 text-[#94A3B8]" />
            </div>
            <StatusIndicator
              tone={sys?.backendAvailable === false ? 'error' : 'ok'}
              label={sys?.backendAvailable === false ? 'Unavailable' : 'Operational'}
            />
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              /api/automation · /api/engine
            </p>
          </div>

          <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Database</span>
              <Database className="h-4 w-4 text-[#94A3B8]" />
            </div>
            <StatusIndicator
              tone={
                sys?.databaseStatus === 'connected'
                  ? 'ok'
                  : sys?.databaseStatus === 'error'
                  ? 'error'
                  : 'warn'
              }
              label={
                sys?.databaseStatus === 'connected'
                  ? 'Connected'
                  : sys?.databaseStatus === 'error'
                  ? 'Connection Error'
                  : 'Unconfigured Env'
              }
            />
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              {sys?.databaseLatencyMs !== null && sys?.databaseLatencyMs !== undefined
                ? `Latency ${sys.databaseLatencyMs} ms`
                : 'Awaiting DB env'}
            </p>
          </div>

          <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Football API</span>
              <Radio className="h-4 w-4 text-[#94A3B8]" />
            </div>
            <StatusIndicator
              tone={
                sys?.footballApiStatus === 'operational'
                  ? 'ok'
                  : sys?.footballApiStatus === 'cooldown'
                  ? 'warn'
                  : 'error'
              }
              label={
                sys?.footballApiStatus === 'operational'
                  ? 'Operational'
                  : sys?.footballApiStatus === 'cooldown'
                  ? 'Rate-Limit Cooldown'
                  : 'Degraded'
              }
            />
            <p className="text-[11px] text-[#94A3B8]">ESPN v2 Primary</p>
          </div>

          <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Automation Engine</span>
              <Activity className="h-4 w-4 text-[#94A3B8]" />
            </div>
            <StatusIndicator
              tone={
                sys?.overall === 'critical'
                  ? 'error'
                  : sys?.overall === 'degraded' || sys?.heartbeatStale
                  ? 'warn'
                  : 'ok'
              }
              label={
                sys?.overall === 'critical'
                  ? 'Critical'
                  : sys?.heartbeatStale
                  ? 'Stale Heartbeat'
                  : sys?.overall === 'degraded'
                  ? 'Degraded'
                  : 'Running'
              }
            />
            <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
              {sys?.heartbeatAgeMinutes !== null && sys?.heartbeatAgeMinutes !== undefined
                ? `Heartbeat ${sys.heartbeatAgeMinutes}m ago`
                : 'No heartbeat recorded'}
            </p>
          </div>
        </section>

        {/* 2. Smart Live-Match Scheduler + Data Freshness */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F1F5F9]">
                  Smart Live-Match Scheduler
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Polls live scores only when provider confirms active matches in play.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  runAdminAction(
                    'evaluate_live_window',
                    { action: 'evaluate_live_window' },
                    'Smart live-match schedule re-evaluated.'
                  )
                }
                disabled={busyAction !== null || !accessToken}
                className="h-8 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9] shrink-0"
              >
                Re-evaluate
              </Button>
            </div>

            <div className="flex items-center justify-between border-t border-[#1E2B38] pt-3">
              <StatusIndicator
                tone={
                  smart?.mode === 'active_live'
                    ? 'ok'
                    : smart?.mode === 'standby_upcoming_soon'
                    ? 'warn'
                    : 'muted'
                }
                label={
                  smart?.mode === 'active_live'
                    ? 'Active Live Mode (2m)'
                    : smart?.mode === 'standby_upcoming_soon'
                    ? 'Standby Near Kickoff (5m)'
                    : 'Parked Idle (15m)'
                }
              />
              <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                Live: {smart?.activeLiveCount ?? 0} · Imminent: {smart?.imminentCount ?? 0}
              </span>
            </div>

            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {smart?.reason || 'Awaiting live window check.'}
            </p>
            <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
              Evaluated: {formatTimestamp(smart?.evaluatedAt)}
            </p>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F1F5F9]">Data Freshness Timestamps</h2>
              <span className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                Updated {formatTimestamp(overview?.generatedAt)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 border-t border-[#1E2B38] pt-3 text-xs">
              <div>
                <p className="text-[#94A3B8]">Upcoming Fixtures</p>
                <p className="font-mono tabular-nums text-[#F1F5F9] mt-0.5">
                  {formatTimestamp(freshness?.latestFixtureSyncAt)}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Live Match Sync</p>
                <p className="font-mono tabular-nums text-[#F1F5F9] mt-0.5">
                  {formatTimestamp(freshness?.latestLiveUpdateAt)}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Completed Results</p>
                <p className="font-mono tabular-nums text-[#F1F5F9] mt-0.5">
                  {formatTimestamp(freshness?.latestCompletedResultAt)}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Team Statistics</p>
                <p className="font-mono tabular-nums text-[#F1F5F9] mt-0.5">
                  {formatTimestamp(freshness?.latestTeamStatsAt)}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Player Statistics</p>
                <p className="font-mono tabular-nums text-[#F1F5F9] mt-0.5">
                  {formatTimestamp(freshness?.latestPlayerStatsAt)}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Competition Standings</p>
                <p className="font-mono tabular-nums text-[#F1F5F9] mt-0.5">
                  {formatTimestamp(freshness?.latestCompetitionUpdateAt)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. API Usage & Cost Control Budgets */}
        <section className="rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">API Usage &amp; Daily Cost Guardrails</h2>
              <p className="text-xs text-[#94A3B8]">
                Daily provider quotas protect free/paid tiers and pause non-critical requests cleanly on limit.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#94A3B8]">
              Resets daily at 00:00 UTC
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#1E2B38] pt-3">
            {(overview?.apiBudgets ?? []).map((b) => (
              <div key={b.providerId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#F1F5F9] truncate">{b.label}</span>
                  <span className="font-mono tabular-nums text-[#94A3B8]">
                    {b.requestsToday}/{b.dailyLimit}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#1E2B38] overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      b.status === 'limit_reached'
                        ? 'bg-rose-400'
                        : b.status === 'approaching_limit'
                        ? 'bg-[#F5B942]'
                        : b.configured
                        ? 'bg-[#16C784]'
                        : 'bg-[#64748B]'
                    }`}
                    style={{ width: `${Math.max(2, b.utilizationPct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                  <span>
                    {b.configured
                      ? b.status === 'limit_reached'
                        ? 'Budget reached'
                        : b.status === 'approaching_limit'
                        ? 'Approaching cap'
                        : 'Within budget'
                      : 'Key not configured'}
                  </span>
                  <span className="font-mono tabular-nums">{b.utilizationPct}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Sub-navigation Tabs */}
        <nav
          aria-label="Automation workspace views"
          className="flex items-center gap-1 border-b border-[#1E2B38] overflow-x-auto"
        >
          {(
            [
              { id: 'jobs', label: 'Cron Jobs Monitor' },
              { id: 'logs', label: 'Execution History & Alerts' },
              { id: 'reports', label: 'Daily Reports & Plan Notes' },
              { id: 'quality', label: 'Data Quality & DB Backup' },
              { id: 'ai', label: 'AI Operations Assistant' },
            ] as Array<{ id: ActiveSection; label: string }>
          ).map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-3.5 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#16C784] text-[#16C784]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* SECTION A: CRON JOB MONITOR */}
        {activeSection === 'jobs' && (
          <section className="rounded-xl border border-[#1E2B38] bg-[#101820] overflow-hidden">
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E2B38]">
              <div className="relative flex-1 max-w-sm">
                <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  aria-label="Filter automation jobs"
                  placeholder="Search jobs by name or ID..."
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#1E2B38] bg-[#0B1219] text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#16C784]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['All', 'Data Sync', 'Analytics', 'Quality & DB', 'Health & Reporting'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                        categoryFilter === cat
                          ? 'bg-[#16C784] text-[#080D12] font-semibold'
                          : 'bg-[#141E27] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1E2B38] bg-[#0B1219] text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    <th className="py-3 px-4 font-semibold">Job &amp; Schedule</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Last Execution</th>
                    <th className="py-3 px-3 font-semibold">Last Success</th>
                    <th className="py-3 px-3 font-semibold">Next Scheduled</th>
                    <th className="py-3 px-3 font-semibold text-right">Duration</th>
                    <th className="py-3 px-3 font-semibold text-right">Records</th>
                    <th className="py-3 px-4 font-semibold text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2B38]">
                  {filteredJobs.map((job) => {
                    const isBusy = busyAction === `run_${job.id}` || busyAction === `toggle_${job.id}`;
                    return (
                      <tr key={job.id} className="hover:bg-[#141E27]/60 align-top">
                        <td className="py-3 px-4 min-w-[240px]">
                          <p className="font-semibold text-[#F1F5F9]">{job.name}</p>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5">
                            {job.scheduleDescription} · <span className="font-mono">{job.id}</span>
                          </p>
                          {job.lastError && (
                            <p className="text-[11px] text-rose-400 font-mono mt-1 break-words max-w-md">
                              [{job.errorCategory}] {job.lastError}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusIndicator
                            tone={job.enabled ? mapJobTone(job.status) : 'muted'}
                            label={job.enabled ? mapJobStatusText(job.status) : 'Paused'}
                          />
                          {job.persistentErrorFlagged && (
                            <p className="text-[11px] text-rose-400 mt-1">
                              Max retries ({job.retryPolicy.maxRetries}) reached
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums text-[#94A3B8]">
                          {formatTimestamp(job.lastRunAt)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums text-[#94A3B8]">
                          {formatTimestamp(job.lastSuccessAt)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono tabular-nums text-[#94A3B8]">
                          {job.enabled ? formatTimestamp(job.nextScheduledAt) : 'Disabled'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-right font-mono tabular-nums text-[#F1F5F9]">
                          {job.lastDurationMs > 0 ? `${job.lastDurationMs} ms` : '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-right font-mono tabular-nums text-[#16C784]">
                          {job.recordsProcessed.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                runAdminAction(
                                  `run_${job.id}`,
                                  {
                                    action: job.status === 'error' ? 'retry_job' : 'run_job',
                                    jobId: job.id,
                                  },
                                  `Executed ${job.name}.`
                                )
                              }
                              disabled={isBusy || !accessToken}
                              className="h-7 px-2.5 text-[11px] border-[#1E2B38] bg-[#141E27] text-[#F1F5F9] hover:bg-[#1E2B38]"
                            >
                              {job.status === 'error' ? (
                                <RotateCcw className="h-3 w-3 mr-1" />
                              ) : (
                                <Play className="h-3 w-3 mr-1" />
                              )}
                              {job.status === 'error' ? 'Retry' : 'Run'}
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                runAdminAction(
                                  `toggle_${job.id}`,
                                  {
                                    action: 'toggle_job',
                                    jobId: job.id,
                                    enabled: !job.enabled,
                                  },
                                  `${job.name} ${job.enabled ? 'paused' : 'resumed'}.`
                                )
                              }
                              disabled={isBusy || !accessToken}
                              className="h-7 px-2 text-[11px] border-[#1E2B38] bg-[#141E27] text-[#94A3B8] hover:text-[#F1F5F9]"
                              aria-label={job.enabled ? `Pause ${job.name}` : `Resume ${job.name}`}
                            >
                              {job.enabled ? (
                                <Pause className="h-3 w-3" />
                              ) : (
                                <Play className="h-3 w-3 text-[#16C784]" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredJobs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-xs text-[#94A3B8]">
                        {overview ? 'No automation jobs match your filter.' : 'Loading job registry...'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* SECTION B: EXECUTION HISTORY & ALERTS */}
        {activeSection === 'logs' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 rounded-xl border border-[#1E2B38] bg-[#101820] overflow-hidden">
              <div className="p-4 border-b border-[#1E2B38] flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#F1F5F9]">
                  Execution History &amp; Error Logs
                </h2>
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-md border border-[#1E2B38] bg-[#0B1219] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setLogFilter('all')}
                      className={`px-2.5 py-1 rounded transition-colors ${
                        logFilter === 'all'
                          ? 'bg-[#16C784] text-[#080D12] font-semibold'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      All Runs ({(overview?.executionHistory ?? []).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLogFilter('errors')}
                      className={`px-2.5 py-1 rounded transition-colors ${
                        logFilter === 'errors'
                          ? 'bg-rose-500/20 text-rose-300 font-semibold'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      Failed Jobs ({(overview?.errorLogs ?? []).length})
                    </button>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2B38] bg-[#0B1219] text-[11px] uppercase text-[#94A3B8]">
                      <th className="py-2.5 px-4">Job</th>
                      <th className="py-2.5 px-3">Trigger</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Records</th>
                      <th className="py-2.5 px-3 text-right">Duration</th>
                      <th className="py-2.5 px-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2B38]">
                    {(logFilter === 'errors'
                      ? overview?.errorLogs ?? []
                      : overview?.executionHistory ?? []
                    ).map((log) => (
                      <tr key={log.id} className="hover:bg-[#141E27]/60">
                        <td className="py-2.5 px-4">
                          <p className="font-medium text-[#F1F5F9]">{log.jobName}</p>
                          {log.errorMessage && (
                            <p className="text-[11px] text-rose-400 font-mono mt-0.5">
                              [{log.errorCategory}] {log.errorMessage}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#94A3B8]">{log.trigger}</td>
                        <td className="py-2.5 px-3">
                          <StatusIndicator
                            tone={mapJobTone(log.status)}
                            label={mapJobStatusText(log.status)}
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#F1F5F9]">
                          {log.recordsProcessed}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#94A3B8]">
                          {log.durationMs} ms
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[#94A3B8] whitespace-nowrap">
                          {formatTimestamp(log.finishedAt)}
                        </td>
                      </tr>
                    ))}
                    {(logFilter === 'errors'
                      ? overview?.errorLogs ?? []
                      : overview?.executionHistory ?? []
                    ).length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-[#94A3B8]">
                          {logFilter === 'errors'
                            ? 'No failed job reports recorded.'
                            : 'No execution runs recorded yet. Trigger any job from the Cron Jobs Monitor.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-[#1E2B38] bg-[#101820] p-4 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#F5B942]" />
                    Operational Alerts
                  </h2>
                  <span className="text-xs font-mono text-[#94A3B8]">1h dedup</span>
                </div>
                <p className="text-[11px] text-[#94A3B8] font-mono">
                  Channels:{' '}
                  {[
                    overview?.notificationChannels?.telegramConfigured ? 'Telegram (live)' : 'Telegram (off)',
                    overview?.notificationChannels?.emailConfigured ? 'Email (live)' : 'Email (off)',
                    overview?.notificationChannels?.webhookConfigured ? 'Webhook (live)' : 'Webhook (off)',
                  ].join(' · ')}
                </p>
              </div>

              <div className="space-y-2.5 divide-y divide-[#1E2B38]">
                {(overview?.alerts ?? []).map((alert) => (
                  <div key={alert.id} className="pt-2.5 first:pt-0 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <StatusIndicator
                        tone={alert.severity === 'critical' ? 'error' : 'warn'}
                        label={alert.title}
                      />
                      {!alert.acknowledged ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            runAdminAction(
                              `ack_${alert.id}`,
                              { action: 'acknowledge_alert', alertId: alert.id },
                              'Alert acknowledged.'
                            )
                          }
                          disabled={busyAction !== null || !accessToken}
                          className="h-6 px-2 text-[11px] border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                        >
                          Acknowledge
                        </Button>
                      ) : (
                        <span className="text-[11px] text-[#16C784] inline-flex items-center gap-1">
                          <Check className="h-3 w-3" /> Acked
                        </span>
                      )}
                    </div>
                    <p className="text-[#94A3B8] leading-relaxed">{alert.message}</p>
                    <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                      Channel: {alert.channel} · {formatTimestamp(alert.createdAt)}
                    </p>
                  </div>
                ))}
                {(overview?.alerts ?? []).length === 0 && (
                  <p className="py-6 text-center text-xs text-[#94A3B8]">
                    No active operational alerts triggered.
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* SECTION C: DAILY REPORTS & HOSTING PLAN NOTES */}
        {activeSection === 'reports' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F1F5F9]">Daily Automation Reports</h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    runAdminAction(
                      'daily_report',
                      { action: 'daily_report' },
                      'Daily report refreshed.'
                    )
                  }
                  disabled={busyAction !== null || !accessToken}
                  className="h-7 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                >
                  Compile Report
                </Button>
              </div>

              <div className="divide-y divide-[#1E2B38]">
                {(overview?.dailyReports ?? []).map((rep) => (
                  <div key={rep.id} className="py-3 first:pt-0 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F1F5F9] font-mono">
                        UTC Date: {rep.reportDate}
                      </span>
                      <span className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                        {formatTimestamp(rep.generatedAt)}
                      </span>
                    </div>
                    <p className="text-[#94A3B8] font-mono tabular-nums">
                      Executed: {rep.jobsExecuted} · Succeeded: {rep.successfulJobs} · Failed:{' '}
                      {rep.failedJobs} · Skipped: {rep.skippedJobs} · Records Updated:{' '}
                      {rep.recordsUpdated}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">
                      API Errors: {rep.apiErrors} · DB Errors: {rep.databaseErrors}
                    </p>
                    {rep.outstandingIssues.length > 0 && (
                      <ul className="list-disc pl-4 text-[11px] text-[#F5B942] space-y-0.5">
                        {rep.outstandingIssues.map((issue, idx) => (
                          <li key={idx}>{issue}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                {(overview?.dailyReports ?? []).length === 0 && (
                  <p className="py-6 text-center text-xs text-[#94A3B8]">
                    Click Compile Report above to generate today&apos;s automation summary.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-3 text-xs">
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Hosting, Scheduler &amp; Plan Constraints
              </h2>
              <div className="space-y-2 border-t border-[#1E2B38] pt-3 text-[#94A3B8]">
                <p>
                  <strong className="text-[#F1F5F9]">Primary Host:</strong>{' '}
                  {overview?.hostingAndScheduler.primaryHost}
                </p>
                <p>
                  <strong className="text-[#F1F5F9]">Database:</strong>{' '}
                  {overview?.hostingAndScheduler.databaseProvider}
                </p>
                <p>
                  <strong className="text-[#F1F5F9]">Render Plan &amp; Sleep Policy:</strong>{' '}
                  {overview?.hostingAndScheduler.renderPlanNotice}
                </p>
                <p>
                  <strong className="text-[#F1F5F9]">Vercel Plan Restriction:</strong>{' '}
                  {overview?.hostingAndScheduler.vercelPlanNotice}
                </p>
                <p>
                  <strong className="text-[#F1F5F9]">Supabase pg_cron:</strong>{' '}
                  {overview?.hostingAndScheduler.supabasePgCronNotice}
                </p>
                <p className="text-[#F5B942]">
                  {overview?.hostingAndScheduler.uptimeLimitationNotice}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* SECTION D: DATA QUALITY AUDIT & NON-DESTRUCTIVE DB BACKUP */}
        {activeSection === 'quality' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#F1F5F9]">
                    Data Quality &amp; Asset Integrity Audit
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Scans fixtures, teams, stats, and public crest URLs safely.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    runAdminAction(
                      'quality_audit',
                      { action: 'quality_audit' },
                      'Data quality audit completed.'
                    )
                  }
                  disabled={busyAction !== null || !accessToken}
                  className="h-8 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                >
                  Run Quality Audit
                </Button>
              </div>

              {overview?.latestQualityAudit ? (
                <div className="space-y-2.5 border-t border-[#1E2B38] pt-3 text-xs">
                  <p className="font-mono tabular-nums text-[#94A3B8]">
                    Audited: {formatTimestamp(overview.latestQualityAudit.auditedAt)} · Fixtures:{' '}
                    {overview.latestQualityAudit.fixturesChecked} · Issues:{' '}
                    {overview.latestQualityAudit.issuesCount}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[#94A3B8] font-mono tabular-nums">
                    <span>Missing Logos: {overview.latestQualityAudit.missingLogos.length}</span>
                    <span>
                      Missing Player Photos: {overview.latestQualityAudit.missingPlayerImages?.length ?? 0}
                    </span>
                    <span>
                      Incomplete Competitions: {overview.latestQualityAudit.missingCompetitionInfo?.length ?? 0}
                    </span>
                    <span>
                      Duplicate Fixtures: {overview.latestQualityAudit.duplicateFixtureIds.length}
                    </span>
                    <span>
                      Inconsistent Teams: {overview.latestQualityAudit.inconsistentTeams.length}
                    </span>
                    <span>
                      Broken Image URLs: {overview.latestQualityAudit.brokenImageUrls.length} /{' '}
                      {overview.latestQualityAudit.checkedImageUrlsCount}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-[#94A3B8] border-t border-[#1E2B38]">
                  Run Quality Audit to verify logos, stats, and fixture consistency.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#F1F5F9]">
                    Non-Destructive DB Maintenance &amp; Backup Plan
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Read-only auditing; never drops or deletes production football records.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    runAdminAction(
                      'db_audit',
                      { action: 'db_audit' },
                      'Non-destructive DB audit completed.'
                    )
                  }
                  disabled={busyAction !== null || !accessToken}
                  className="h-8 text-xs border-[#1E2B38] bg-[#141E27] text-[#F1F5F9]"
                >
                  Run DB Audit
                </Button>
              </div>

              {overview?.latestDbAudit ? (
                <div className="space-y-3 border-t border-[#1E2B38] pt-3 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
                    <span>Audited: {formatTimestamp(overview.latestDbAudit.auditedAt)}</span>
                    <span>
                      Query Latency:{' '}
                      {overview.latestDbAudit.queryLatencyMs !== null
                        ? `${overview.latestDbAudit.queryLatencyMs} ms`
                        : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[11px]">
                    {overview.latestDbAudit.tableCounts.map((t) => (
                      <div key={t.table} className="flex items-center justify-between">
                        <span className="text-[#94A3B8]">{t.table}</span>
                        <span className="tabular-nums text-[#F1F5F9]">
                          {t.count !== null ? t.count.toLocaleString() : 'Cache'}
                        </span>
                      </div>
                    ))}
                  </div>
                  {(overview.latestDbAudit.unusualGrowthDetected?.length ?? 0) > 0 && (
                    <div className="border-t border-[#1E2B38] pt-2 text-[11px] text-[#F5B942] space-y-1">
                      <p className="font-semibold">Unusual Growth Warnings:</p>
                      {overview.latestDbAudit.unusualGrowthDetected.map((note, idx) => (
                        <p key={idx}>{note}</p>
                      ))}
                    </div>
                  )}
                  <div className="border-t border-[#1E2B38] pt-2 text-[11px] text-[#94A3B8] space-y-1">
                    <p>
                      <strong className="text-[#F1F5F9]">Backup Strategy:</strong>{' '}
                      {overview.latestDbAudit.backupPlan.recommendedStrategy}
                    </p>
                    <p>
                      <strong className="text-[#F1F5F9]">RPO / RTO:</strong>{' '}
                      {overview.latestDbAudit.backupPlan.rpoTarget} ·{' '}
                      {overview.latestDbAudit.backupPlan.rtoTarget}
                    </p>
                    <p className="text-[#16C784]">
                      {overview.latestDbAudit.backupPlan.nonDestructivePolicy}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="py-6 text-center text-xs text-[#94A3B8] border-t border-[#1E2B38]">
                  Run DB Audit to inspect PostgreSQL table counts and backup safeguards.
                </p>
              )}
            </div>
          </section>
        )}

        {/* SECTION E: SAFE READ-ONLY AI OPERATIONS ASSISTANT */}
        {activeSection === 'ai' && (
          <section className="rounded-xl border border-[#1E2B38] bg-[#101820] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#16C784]" />
                  Safe Read-Only AI Operational Diagnostics
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Explains recent errors, summarizes system health, notes missing data, and suggests
                  maintenance without ever modifying database state or security policies.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  runAdminAction(
                    'ai_analyze',
                    { action: 'ai_analyze' },
                    'Operational diagnostic summary generated.'
                  )
                }
                disabled={busyAction !== null || !accessToken}
                className="gap-1.5 text-xs font-semibold bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90 shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {busyAction === 'ai_analyze' ? 'Analyzing...' : 'Run AI Diagnostics'}
              </Button>
            </div>

            {aiAnalysis ? (
              <div className="space-y-4 border-t border-[#1E2B38] pt-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusIndicator
                    tone={aiAnalysis.available ? 'ok' : 'warn'}
                    label={aiAnalysis.label}
                  />
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    Model: {aiAnalysis.model} · {formatTimestamp(aiAnalysis.generatedAt)}
                  </span>
                </div>

                <p className="text-sm text-[#F1F5F9] leading-relaxed">{aiAnalysis.healthSummary}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#1E2B38] pt-3">
                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-[#F1F5F9]">Error Explanations</h3>
                    <ul className="list-disc pl-4 text-[#94A3B8] space-y-1">
                      {aiAnalysis.errorExplanations.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-[#F1F5F9]">Missing Data Observations</h3>
                    <ul className="list-disc pl-4 text-[#94A3B8] space-y-1">
                      {aiAnalysis.missingDataObservations.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-[#F1F5F9]">Suggested Maintenance</h3>
                    <ul className="list-disc pl-4 text-[#94A3B8] space-y-1">
                      {aiAnalysis.suggestedMaintenanceActions.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-[#1E2B38] bg-[#0B1219] flex items-center gap-2 text-[11px] text-[#94A3B8]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16C784] shrink-0" />
                  <span>{aiAnalysis.guardrailNotice}</span>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-[#94A3B8] border-t border-[#1E2B38]">
                Click Run AI Diagnostics to generate an audited read-only health and error
                explanation report.
              </div>
            )}

            {(overview?.aiAnalysisHistory?.length ?? 0) > 0 && (
              <div className="border-t border-[#1E2B38] pt-4 space-y-2 text-xs">
                <h3 className="font-semibold text-[#F1F5F9]">Diagnostic Audit Trail</h3>
                <div className="divide-y divide-[#1E2B38]">
                  {(overview?.aiAnalysisHistory ?? []).slice(0, 6).map((entry, idx) => (
                    <div key={idx} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="text-[#94A3B8] leading-relaxed">{entry.summary}</span>
                      <span className="font-mono text-[11px] text-[#64748B] whitespace-nowrap">
                        {entry.actor} · {formatTimestamp(entry.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
