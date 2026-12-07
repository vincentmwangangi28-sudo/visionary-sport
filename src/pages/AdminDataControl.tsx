import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { PRIMARY_ADMIN_EMAIL, PRIMARY_ADMIN_NAME, useAdmin } from '@/hooks/useAdmin';
import { useEngineCompetitions, useEngineDataControl, engineQueryKeys } from '@/hooks/useFootballEngine';
import { footballDataEngine } from '@/services/footballDataEngine';
import { toast } from 'sonner';
import {
  Database,
  ShieldCheck,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Clock,
  Activity,
  ImageOff,
  ArrowLeft,
  Server,
} from 'lucide-react';

function StatusBadge({ status }: { status: 'operational' | 'cooldown' | 'unconfigured' }) {
  if (status === 'operational') {
    return (
      <Badge className="bg-[#16C784]/15 text-[#16C784] border-[#16C784]/30 text-[10px]">
        Operational
      </Badge>
    );
  }
  if (status === 'cooldown') {
    return (
      <Badge className="bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/30 text-[10px]">
        Rate-Limit Cooldown
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] text-[#94A3B8] border-[#1E2B38]">
      Unconfigured
    </Badge>
  );
}

export default function AdminDataControl() {
  const { user, session, loading: authLoading, signOut, signInWithGoogle } = useAuth();
  const { isAdmin, designatedAdminName, designatedAdminEmail, checking: adminChecking } = useAdmin();
  const queryClient = useQueryClient();

  const accessToken = session?.access_token ?? null;
  const dataControlQuery = useEngineDataControl(accessToken, Boolean(isAdmin && accessToken));
  const competitionsQuery = useEngineCompetitions();
  const competitionsList = competitionsQuery.data?.data ?? [];

  const [selectedLeague, setSelectedLeague] = useState<string>('eng.1');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncBanner, setLastSyncBanner] = useState<{
    status: 'success' | 'partial' | 'failed';
    message: string;
  } | null>(null);

  if (authLoading || adminChecking) {
    return (
      <div className="min-h-screen bg-[#080D12] text-[#F1F5F9] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#16C784]" />
          <p className="text-xs text-[#94A3B8]">Verifying Administrator Access...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#080D12] text-[#F1F5F9]">
        <Navbar />
        <main className="container mx-auto px-4 py-28 max-w-lg flex flex-col items-center justify-center">
          <Card className="w-full text-center border-rose-500/30 bg-[#101820] text-[#F1F5F9] shadow-xl overflow-hidden">
            <div className="h-1.5 bg-rose-500 w-full" />
            <CardContent className="p-8 space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-400 mx-auto flex items-center justify-center">
                <Lock className="h-7 w-7" />
              </div>

              <div className="space-y-1.5">
                <Badge
                  variant="outline"
                  className="text-[11px] text-rose-400 border-rose-500/30 bg-rose-500/10 mb-1"
                >
                  Access Restricted
                </Badge>
                <h1 className="text-xl font-bold tracking-tight">Data Control Terminal Locked</h1>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Server-side football data synchronization, API diagnostics, and database telemetry are
                  restricted exclusively to sole administrator{' '}
                  <strong className="text-[#F1F5F9]">{designatedAdminName}</strong> ({designatedAdminEmail}).
                </p>
              </div>

              {user ? (
                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-xs text-left space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Current Account:</span>
                    <span className="text-[10px] text-rose-400 font-semibold uppercase tracking-wider">
                      Standard Member
                    </span>
                  </div>
                  <div className="font-semibold text-[#F1F5F9] font-mono truncate">{user.email}</div>
                  <div className="text-[11px] text-[#94A3B8]">
                    Only {designatedAdminName} ({designatedAdminEmail}) may access /admin/data-control.
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#141E27] text-xs text-[#94A3B8] border border-[#1E2B38]">
                  Authentication required. Sign in as {designatedAdminName} ({designatedAdminEmail}) to access
                  protected Data Control operations.
                </div>
              )}

              <div className="space-y-2.5 pt-2">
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
                    onClick={async () => {
                      await signOut();
                    }}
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
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const report = dataControlQuery.data?.data ?? null;
  const apiError =
    dataControlQuery.data && !dataControlQuery.data.success
      ? dataControlQuery.data.error
      : dataControlQuery.error instanceof Error
      ? dataControlQuery.error.message
      : null;

  const handleManualSync = async () => {
    if (!accessToken) {
      toast.error('Active Supabase JWT access token required for server sync.');
      return;
    }
    setSyncing(true);
    setLastSyncBanner(null);
    try {
      const res = await footballDataEngine.triggerEngineSync(selectedLeague, accessToken);
      if (res.status === 'success') {
        const msg = `Synced ${res.recordsSynced} records for ${selectedLeague}.`;
        setLastSyncBanner({ status: 'success', message: msg });
        toast.success(msg);
      } else if (res.status === 'partial') {
        const msg = `Partial sync (${res.recordsSynced} records): ${res.reason || 'Some tables failed.'}`;
        setLastSyncBanner({ status: 'partial', message: msg });
        toast.warning(msg);
      } else {
        const msg = res.reason || 'Synchronization failed.';
        setLastSyncBanner({ status: 'failed', message: msg });
        toast.error(msg);
      }
      await queryClient.invalidateQueries({ queryKey: engineQueryKeys.dataControl(true) });
    } catch (err: any) {
      const msg = err?.message || 'Protected sync call failed.';
      setLastSyncBanner({ status: 'failed', message: msg });
      toast.error(msg);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-[#F1F5F9]">
      <SEO
        title="Admin Data Control | PredictPro Intelligence"
        description="Protected Football Data Engine telemetry, provider credentials status, synchronization logs, and PostgreSQL record monitoring."
        noIndex={true}
      />

      <Navbar />

      <main id="main-content" className="container mx-auto px-4 py-24 pb-20 max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#16C784]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Admin Dashboard
              </Link>
              <Link
                to="/admin/automation"
                className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#16C784]"
              >
                · Automation Console
              </Link>
              <Badge className="bg-[#16C784]/15 text-[#16C784] border-[#16C784]/30 text-xs gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                {PRIMARY_ADMIN_NAME} (Sole Admin)
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Football Engine Data Control
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Server-protected provider health, synchronization history, failed job logs, competition coverage, and PostgreSQL table counts.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => dataControlQuery.refetch()}
            disabled={dataControlQuery.isFetching || !accessToken}
            className="gap-1.5 text-xs border-[#1E2B38] bg-[#101820] text-[#F1F5F9] self-start md:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${dataControlQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </Button>
        </div>

        {!accessToken && (
          <div className="p-4 rounded-xl border border-[#F5B942]/30 bg-[#F5B942]/10 text-xs flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#F1F5F9]">Live Supabase JWT Session Required</p>
              <p className="text-[#94A3B8] mt-0.5">
                Server endpoints validate your Supabase access token against {PRIMARY_ADMIN_EMAIL}. Please sign in with a live session to query /api/engine?action=data_control.
              </p>
            </div>
          </div>
        )}

        {apiError && (
          <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-300">Data Control Endpoint Error</p>
              <p className="text-[#94A3B8] mt-0.5 font-mono">{apiError}</p>
            </div>
          </div>
        )}

        {/* 4 Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Supported Competitions</span>
                <Radio className="h-4 w-4 text-[#16C784]" />
              </div>
              <p className="text-2xl font-black font-mono">
                {report?.supportedCompetitionsCount ?? (competitionsList.length || '—')}
              </p>
              <p className="text-[11px] text-[#94A3B8]">
                {report
                  ? `${report.missingAssetsSummary.competitionsMissingLogo} missing logos`
                  : 'Canonical engine catalog'}
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Last Successful Sync</span>
                <Clock className="h-4 w-4 text-[#16C784]" />
              </div>
              <p className="text-sm font-bold font-mono pt-1">
                {report?.lastSuccessfulSyncAt
                  ? new Date(report.lastSuccessfulSyncAt).toLocaleString()
                  : 'Never synced'}
              </p>
              <p className="text-[11px] text-[#94A3B8]">Verified DB/Engine write</p>
            </CardContent>
          </Card>

          <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Failed Sync Runs</span>
                <AlertTriangle className="h-4 w-4 text-rose-400" />
              </div>
              <p className="text-2xl font-black font-mono text-rose-400">
                {report?.failedSyncCount ?? 0}
              </p>
              <p className="text-[11px] text-[#94A3B8]">Honest error audit log</p>
            </CardContent>
          </Card>

          <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Cron Scheduler</span>
                <Activity className="h-4 w-4 text-[#F5B942]" />
              </div>
              <p className="text-lg font-black">
                {report?.cronDaemonStatus?.running ? 'Running' : 'Standby / Serverless'}
              </p>
              <p className="text-[11px] text-[#94A3B8] font-mono">
                {report?.cronDaemonStatus
                  ? `${report.cronDaemonStatus.totalRuns} runs / ${report.cronDaemonStatus.totalFails} fails`
                  : 'Triggered via Vercel Cron / Manual Sync'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Manual Protected Sync Control */}
        <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Server className="h-4 w-4 text-[#16C784]" />
              Protected Manual Database Synchronization
            </CardTitle>
            <CardDescription className="text-xs text-[#94A3B8]">
              Synchronizes competitions, standings, matches, and immutable model_evaluations into PostgreSQL. Requires server SUPABASE_SERVICE_ROLE_KEY.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <select
                aria-label="Select competition to synchronize"
                value={selectedLeague}
                onChange={(e) => setSelectedLeague(e.target.value)}
                className="h-9 rounded-lg border border-[#1E2B38] bg-[#141E27] px-3 text-xs text-[#F1F5F9]"
              >
                {(competitionsList.length > 0
                  ? competitionsList
                  : [
                      { espnCode: 'eng.1', name: 'Premier League', country: 'England' },
                      { espnCode: 'esp.1', name: 'La Liga', country: 'Spain' },
                      { espnCode: 'ita.1', name: 'Serie A', country: 'Italy' },
                      { espnCode: 'ger.1', name: 'Bundesliga', country: 'Germany' },
                      { espnCode: 'fra.1', name: 'Ligue 1', country: 'France' },
                      { espnCode: 'uefa.champions', name: 'Champions League', country: 'Europe' },
                      { espnCode: 'ken.1', name: 'Kenyan Premier League', country: 'Kenya' },
                    ]
                ).map((c) => (
                  <option key={c.espnCode} value={c.espnCode}>
                    {c.name} ({c.country}) — {c.espnCode}
                  </option>
                ))}
              </select>

              <Button
                onClick={handleManualSync}
                disabled={syncing || !accessToken}
                className="gap-1.5 text-xs font-bold bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Synchronizing...' : 'Run Protected Sync'}
              </Button>
            </div>

            {lastSyncBanner && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                  lastSyncBanner.status === 'success'
                    ? 'border-[#16C784]/30 bg-[#16C784]/10 text-[#16C784]'
                    : lastSyncBanner.status === 'partial'
                    ? 'border-[#F5B942]/30 bg-[#F5B942]/10 text-[#F5B942]'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {lastSyncBanner.status === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{lastSyncBanner.message}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Data Providers & PostgreSQL Table Counts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">Provider &amp; Credential Status</CardTitle>
              <CardDescription className="text-xs text-[#94A3B8]">
                Shows server environment presence only — secret keys are never transmitted to browsers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(report?.engineStatus?.providers ?? []).map((prov) => (
                <div
                  key={prov.id}
                  className="p-3 rounded-xl border border-[#1E2B38] bg-[#0B1219] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{prov.name}</span>
                    <StatusBadge status={prov.status} />
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">{prov.rateLimitNote}</p>
                  {!prov.configured && prov.requiredEnvVars.length > 0 && (
                    <p className="text-[10px] font-mono text-[#F5B942]">
                      Required env: {prov.requiredEnvVars.join(' / ')}
                    </p>
                  )}
                  {prov.cooldownRemainingSec > 0 && (
                    <p className="text-[10px] font-mono text-rose-400">
                      Cooldown remaining: {prov.cooldownRemainingSec}s
                    </p>
                  )}
                </div>
              ))}
              {!report && (
                <p className="text-xs text-[#94A3B8]">Awaiting Data Control telemetry payload...</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Database className="h-4 w-4 text-[#16C784]" />
                PostgreSQL Record Counts
              </CardTitle>
              <CardDescription className="text-xs text-[#94A3B8]">
                Live exact row counts from normalized Supabase football tables.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                {(report?.dbRecordCounts ?? []).map((row) => (
                  <div
                    key={row.table}
                    className="p-3 rounded-xl border border-[#1E2B38] bg-[#0B1219] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold truncate">{row.table}</p>
                      <p className="text-[10px] text-[#94A3B8] truncate">
                        {row.status === 'ok' ? 'Ready' : row.error || row.status}
                      </p>
                    </div>
                    <span className="text-base font-black font-mono text-[#16C784]">
                      {row.count !== null ? row.count.toLocaleString() : '—'}
                    </span>
                  </div>
                ))}
              </div>

              {report && (
                <div className="pt-2 flex items-center justify-between text-xs text-[#94A3B8] border-t border-[#1E2B38]">
                  <span className="flex items-center gap-1.5">
                    <ImageOff className="h-3.5 w-3.5 text-[#F5B942]" />
                    Missing competition logos
                  </span>
                  <span className="font-mono font-bold text-[#F1F5F9]">
                    {report.missingAssetsSummary.competitionsMissingLogo} /{' '}
                    {report.missingAssetsSummary.totalCompetitions}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Synchronization History & Failed Job Logs */}
        <Card className="border-[#1E2B38] bg-[#101820] text-[#F1F5F9]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold">Synchronization History &amp; Error Logs</CardTitle>
            <CardDescription className="text-xs text-[#94A3B8]">
              Audit trail combining Supabase data_sync_runs and server runtime execution logs. Failed runs are never reported as successful.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(report?.syncRuns ?? []).length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-[#1E2B38]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2B38] bg-[#0B1219] text-[11px] uppercase text-[#94A3B8]">
                      <th className="py-2.5 px-3">Job</th>
                      <th className="py-2.5 px-3">Provider</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Records</th>
                      <th className="py-2.5 px-3">Started</th>
                      <th className="py-2.5 px-3">Details / Error Log</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2B38]">
                    {report!.syncRuns.map((run) => (
                      <tr key={run.id} className="hover:bg-[#141E27]/60">
                        <td className="py-2.5 px-3 font-mono font-semibold">{run.jobName}</td>
                        <td className="py-2.5 px-3 text-[#94A3B8]">{run.provider}</td>
                        <td className="py-2.5 px-3">
                          <Badge
                            className={`text-[10px] ${
                              run.status === 'success'
                                ? 'bg-[#16C784]/15 text-[#16C784] border-[#16C784]/30'
                                : run.status === 'partial'
                                ? 'bg-[#F5B942]/15 text-[#F5B942] border-[#F5B942]/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {run.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">{run.recordsSynced}</td>
                        <td className="py-2.5 px-3 text-[#94A3B8] font-mono text-[11px]">
                          {new Date(run.startedAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-rose-300 max-w-xs truncate">
                          {run.errorMessage || 'OK'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center rounded-xl border border-dashed border-[#1E2B38] text-xs text-[#94A3B8]">
                No synchronization runs recorded yet. Trigger a protected sync above to test PostgreSQL persistence and audit logging.
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
