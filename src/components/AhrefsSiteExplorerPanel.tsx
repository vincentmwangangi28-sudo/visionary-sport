import React, { useCallback, useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Globe,
  RefreshCw,
  Search,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import type {
  AhrefsHistoryGrouping,
  AhrefsSiteExplorerResponse,
} from '@/server/ahrefsSiteExplorerHandler';

type ClientSiteExplorerResponse = Omit<AhrefsSiteExplorerResponse, 'statusCode'>;

const DEFAULT_TARGET = 'www.predictpro.guru/';
const DEFAULT_DATE_FROM = '2015-06-01';
const DEFAULT_DATE_TO = '2026-12-29';

type RangePreset = 'all' | '1y' | '90d';

function computePresetDates(preset: RangePreset): { dateFrom: string; dateTo: string } {
  if (preset === '90d') return { dateFrom: '2026-09-30', dateTo: DEFAULT_DATE_TO };
  if (preset === '1y') return { dateFrom: '2025-12-29', dateTo: DEFAULT_DATE_TO };
  return { dateFrom: DEFAULT_DATE_FROM, dateTo: DEFAULT_DATE_TO };
}

function formatNumber(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  return val.toLocaleString();
}

function formatTrafficValueUsd(cents: number | null | undefined): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) return '—';
  const dollars = cents / 100;
  return `$${dollars.toLocaleString(undefined, { maximumFractionDigits: dollars >= 100 ? 0 : 2 })}`;
}

export const AhrefsSiteExplorerPanel: React.FC = () => {
  const { session } = useAuth();
  const [data, setData] = useState<ClientSiteExplorerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [preset, setPreset] = useState<RangePreset>('all');
  const [grouping, setGrouping] = useState<AhrefsHistoryGrouping>('daily');
  const [showCurl, setShowCurl] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const fetchSiteExplorer = useCallback(
    async (
      opts?: { preset?: RangePreset; grouping?: AhrefsHistoryGrouping; force?: boolean },
      showToast = false
    ) => {
      const activePreset = opts?.preset ?? preset;
      const activeGrouping = opts?.grouping ?? grouping;
      const forceRefresh = opts?.force ?? false;
      const { dateFrom, dateTo } = computePresetDates(activePreset);

      setLoading(true);
      setRequestError(null);

      try {
        const params = new URLSearchParams({
          endpoint: 'site-explorer-overview',
          target: DEFAULT_TARGET,
          date_from: dateFrom,
          date_to: dateTo,
          date: dateTo,
          history_grouping: activeGrouping,
        });
        if (forceRefresh) params.set('refresh', 'true');

        const headers: Record<string, string> = { Accept: 'application/json' };
        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`;
        }

        const res = await fetch(`/api/ahrefs-analytics?${params.toString()}`, { headers });
        const json = (await res.json().catch(() => null)) as ClientSiteExplorerResponse | null;

        if (!json) {
          setRequestError('Invalid response received from /api/ahrefs-analytics.');
          return;
        }

        setData(json);

        if (showToast) {
          if (json.status === 'missing_credentials') {
            toast.info('Add AHREFS_API_KEY in server environment variables to enable live data.');
          } else if (json.success) {
            toast.success(`Synced Ahrefs Site Explorer v3 (${json.latencyMs}ms)`);
          } else {
            toast.error(json.error || 'Ahrefs Site Explorer sync failed.');
          }
        }
      } catch {
        setRequestError('Network error while contacting Ahrefs Site Explorer endpoint.');
        if (showToast) toast.error('Network error while syncing Ahrefs Site Explorer.');
      } finally {
        setLoading(false);
      }
    },
    [preset, grouping, session?.access_token]
  );

  useEffect(() => {
    void fetchSiteExplorer(undefined, false);
  }, [fetchSiteExplorer]);

  const handlePresetChange = (next: RangePreset) => {
    setPreset(next);
    void fetchSiteExplorer({ preset: next, grouping }, true);
  };

  const handleGroupingChange = (next: AhrefsHistoryGrouping) => {
    setGrouping(next);
    void fetchSiteExplorer({ preset, grouping: next }, true);
  };

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(`Copied ${label} cURL command`);
  };

  const handleExportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ahrefs-site-explorer-${data.dateFrom}-to-${data.dateTo}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported Ahrefs Site Explorer JSON report');
  };

  const snapshot = data?.metricsSnapshot ?? null;
  const metricsHistory = data?.metricsHistory ?? [];
  const keywordsHistory = data?.keywordsHistory ?? [];
  const pagesHistory = data?.pagesHistory ?? [];
  const isMissingCredentials = data?.status === 'missing_credentials';
  const hasAnySeriesData =
    metricsHistory.length > 0 || keywordsHistory.length > 0 || pagesHistory.length > 0;

  return (
    <Card className="border-sky-500/30 bg-card mb-8 overflow-hidden shadow-xs">
      <CardHeader className="pb-3 border-b border-border/60 bg-gradient-to-r from-sky-500/10 via-background to-primary/5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <Badge className="bg-sky-500/15 text-sky-500 border-sky-500/30 text-[11px] font-bold">
                <Globe className="w-3 h-3 mr-1" /> Ahrefs Site Explorer v3
              </Badge>
              <Badge variant="outline" className="text-[11px] font-mono">
                {data?.target || DEFAULT_TARGET}
              </Badge>
              {isMissingCredentials ? (
                <Badge
                  variant="outline"
                  className="text-[11px] font-semibold text-amber-500 border-amber-500/40"
                >
                  <AlertTriangle className="w-3 h-3 mr-1" /> AHREFS_API_KEY Required
                </Badge>
              ) : data?.success ? (
                <Badge
                  variant="outline"
                  className="text-[11px] font-semibold text-emerald-500 border-emerald-500/40"
                >
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  {data.status === 'partial' ? 'Partial Live Data' : 'Live API Connected'}
                  {data.cached ? ' · Cached' : ''}
                </Badge>
              ) : null}
            </div>
            <CardTitle className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
              <Search className="h-5 w-5 text-sky-500" />
              <span>Site Explorer — Traffic, Ranked Keywords &amp; Indexed Pages History</span>
            </CardTitle>
            <CardDescription className="text-xs mt-0.5 font-mono">
              4 live endpoints: metrics-history · pages-history · keywords-history · metrics ({data?.dateFrom || DEFAULT_DATE_FROM} → {data?.dateTo || DEFAULT_DATE_TO})
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="inline-flex rounded-lg border border-border/70 bg-muted/40 p-0.5">
              {(['all', '1y', '90d'] as RangePreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePresetChange(p)}
                  className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded-md transition-colors ${
                    preset === p
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p === 'all' ? 'All Time' : p.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-border/70 bg-muted/40 p-0.5">
              {(['daily', 'weekly', 'monthly'] as AhrefsHistoryGrouping[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGroupingChange(g)}
                  className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md capitalize transition-colors ${
                    grouping === g
                      ? 'bg-sky-500 text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowCurl((prev) => !prev)}
              className="h-8 text-xs font-semibold gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              cURL
              {showCurl ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleExportJson}
              disabled={!data}
              className="h-8 text-xs font-semibold gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </Button>

            <Button
              size="sm"
              onClick={() => void fetchSiteExplorer({ force: true }, true)}
              disabled={loading}
              className="h-8 text-xs font-bold gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Syncing...' : 'Sync Live'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-5">
        {isMissingCredentials && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                Server credential required for live Ahrefs Site Explorer data
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All 4 Ahrefs v3 endpoints are connected on the backend without fabricated numbers.
                Add <code className="font-mono font-semibold text-foreground">AHREFS_API_KEY</code>{' '}
                to your Cloudflare Worker or server environment variables and redeploy, then click{' '}
                <strong>Sync Live</strong>.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowCurl(true)}
              className="shrink-0 text-xs font-semibold gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" /> View cURL Setup
            </Button>
          </div>
        )}

        {(requestError || (!isMissingCredentials && data && !data.success && data.error)) && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3.5 text-xs text-destructive font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{requestError || data?.error}</span>
          </div>
        )}

        {/* Snapshot KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted-foreground">
              <span>Organic Traffic</span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="text-2xl font-black font-mono tabular-nums text-foreground mt-1">
              {formatNumber(snapshot?.org_traffic)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
              {snapshot ? `as of ${data?.metricsDate}` : 'Awaiting live API'}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted-foreground">
              <span>Organic Value</span>
              <BarChart3 className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="text-2xl font-black font-mono tabular-nums text-foreground mt-1">
              {formatTrafficValueUsd(snapshot?.org_cost)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
              org_cost (USD)
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted-foreground">
              <span>Organic Keywords</span>
              <Search className="w-3.5 h-3.5 text-sky-500" />
            </div>
            <div className="text-2xl font-black font-mono tabular-nums text-foreground mt-1">
              {formatNumber(snapshot?.org_keywords)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
              Top 3: {formatNumber(snapshot?.org_keywords_1_3)}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted-foreground">
              <span>Paid Traffic</span>
              <Globe className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-2xl font-black font-mono tabular-nums text-foreground mt-1">
              {formatNumber(snapshot?.paid_traffic)}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
              Paid KW: {formatNumber(snapshot?.paid_keywords)}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase text-muted-foreground">
              <span>Pages History</span>
              <FileText className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="text-2xl font-black font-mono tabular-nums text-foreground mt-1">
              {pagesHistory.length > 0
                ? formatNumber(pagesHistory[pagesHistory.length - 1]?.pages)
                : '—'}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
              {pagesHistory.length} data pts
            </div>
          </div>
        </div>

        {/* Live Charts */}
        {hasAnySeriesData && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {metricsHistory.length > 0 && (
              <div className="rounded-xl border border-border/60 bg-muted/10 p-4">
                <div className="mb-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    Organic &amp; Paid Traffic History (metrics-history)
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {metricsHistory.length} {grouping} points · {data?.target}
                  </p>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metricsHistory} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="org_traffic"
                        name="Organic Traffic"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.2}
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="paid_traffic"
                        name="Paid Traffic"
                        stroke="#f59e0b"
                        fill="#f59e0b"
                        fillOpacity={0.15}
                        strokeWidth={1.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {keywordsHistory.length > 0 && (
              <div className="rounded-xl border border-border/60 bg-muted/10 p-4">
                <div className="mb-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    Ranked Keywords Tier Breakdown (keywords-history)
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    top3 · top4_10 · top11_20 · top21_50 · top51_plus
                  </p>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={keywordsHistory} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                      <Area type="monotone" dataKey="top3" stackId="kw" name="Top 3" stroke="#10b981" fill="#10b981" fillOpacity={0.65} />
                      <Area type="monotone" dataKey="top4_10" stackId="kw" name="Top 4–10" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.55} />
                      <Area type="monotone" dataKey="top11_20" stackId="kw" name="Top 11–20" stroke="#6366f1" fill="#6366f1" fillOpacity={0.45} />
                      <Area type="monotone" dataKey="top21_50" stackId="kw" name="Top 21–50" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.35} />
                      <Area type="monotone" dataKey="top51_plus" stackId="kw" name="Top 51+" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.25} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {pagesHistory.length > 0 && (
              <div className="rounded-xl border border-border/60 bg-muted/10 p-4 xl:col-span-2">
                <div className="mb-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                    Pages History (pages-history)
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {pagesHistory.length} {grouping} points · {data?.target}
                  </p>
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={pagesHistory} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          borderColor: 'hsl(var(--border))',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="pages"
                        name="Organic Pages"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-endpoint status strip when live calls were attempted */}
        {data && data.endpointStatus.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px] font-mono">
            {data.endpointStatus.map((ep) => (
              <div
                key={ep.endpoint}
                className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                  ep.ok
                    ? 'border-emerald-500/30 bg-emerald-500/5 text-foreground'
                    : 'border-destructive/30 bg-destructive/5 text-destructive'
                }`}
              >
                <span className="font-bold truncate">{ep.endpoint}</span>
                <span className="shrink-0 tabular-nums">
                  {ep.ok ? `${ep.rowCount} rows` : ep.httpStatus ? `HTTP ${ep.httpStatus}` : 'Err'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Copyable cURL commands for all 4 endpoints (YOUR_API_KEY placeholder only) */}
        {showCurl && data?.curlCommands && (
          <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              Connected Ahrefs API v3 cURL Commands (Replace YOUR_API_KEY)
            </div>
            {(
              [
                ['metrics-history', data.curlCommands.metricsHistory],
                ['pages-history', data.curlCommands.pagesHistory],
                ['keywords-history', data.curlCommands.keywordsHistory],
                ['metrics', data.curlCommands.metrics],
              ] as const
            ).map(([label, cmd]) => (
              <div key={label} className="rounded-lg border border-border/60 bg-background overflow-hidden">
                <div className="px-3 py-1.5 bg-muted/40 border-b border-border/50 flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold text-foreground">{label}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopy(label, cmd)}
                    className="h-6 px-2 text-[11px] gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </Button>
                </div>
                <pre className="p-3 text-[11px] font-mono text-muted-foreground overflow-x-auto whitespace-pre">
                  {cmd}
                </pre>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
