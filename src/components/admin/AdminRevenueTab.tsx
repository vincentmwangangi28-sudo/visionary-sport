import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  DollarSign,
  TrendingUp,
  Users,
  ShoppingCart,
  Download,
  Eye,
  RefreshCw,
  Trash2,
  ShieldAlert,
  Globe,
  FileSpreadsheet,
  Upload,
  SlidersHorizontal,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { EmptyState } from '@/components/EmptyState';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import {
  getAdTelemetrySnapshot,
  resetAdTelemetry,
  type AdTelemetrySnapshot,
} from '@/services/adsterraService';
import {
  getAdSenseConfig,
  saveAdSenseConfig,
  subscribeAdSenseConfig,
  type AdSenseConfig,
} from '@/services/adsenseService';
import {
  fetchPrivacyAnalyticsSummary,
  type PrivacyAnalyticsSummaryResponse,
} from '@/services/privacyAnalyticsService';
import {
  analyzeAdPerformanceCsv,
  compareAdNetworkReports,
  type AdCsvAnalysisReport,
  type AdCsvRowFlag,
  type AdNetworkComparisonReport,
} from '@/utils/adCsvAnalyzer';

interface DailyStat {
  date: string;
  revenue: number;
  transactions: number;
}

interface RevenueProps {
  stats: {
    mrr: number;
    totalRevenue: number;
    activeUsers: number;
    totalTransactions: number;
  };
  dailyData: DailyStat[];
  planBreakdown: { plan: string; count: number; revenue: number }[];
  fetching: boolean;
}

function formatSlotLabel(slotKey: string): string {
  return slotKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/(\d+)X(\d+)/i, '$1×$2');
}

function buildLocalTelemetryCsv(snapshot: AdTelemetrySnapshot): string {
  const headers = [
    'Slot Format',
    'Requests',
    'Filled',
    'Unfilled',
    'Fill Rate (%)',
    'Viewable (MRC)',
    'Viewability (%)',
    'Fallbacks',
  ];
  const rows = snapshot.slots.map((s) => {
    const fillRate = s.requested > 0 ? ((s.filled / s.requested) * 100).toFixed(1) : '0.0';
    const viewability = s.filled > 0 ? ((s.viewable / s.filled) * 100).toFixed(1) : '0.0';
    return [
      `"${s.slotKey}"`,
      s.requested,
      s.filled,
      s.unfilled,
      fillRate,
      s.viewable,
      viewability,
      s.fallbackShown,
    ];
  });
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function AdMonetizationControlsCard() {
  const [config, setConfig] = useState<AdSenseConfig>(() => getAdSenseConfig());

  useEffect(() => {
    return subscribeAdSenseConfig((next) => setConfig(next));
  }, []);

  const updateFlag = useCallback(
    <K extends keyof AdSenseConfig>(key: K, value: AdSenseConfig[K], label: string) => {
      const next = saveAdSenseConfig({ [key]: value });
      setConfig(next);
      toast.success(label);
    },
    []
  );

  const networkBadges: Array<{ key: 'adsterraEnabled' | 'monetagEnabled' | 'monetagVignettesEnabled' | 'hilltopAdsEnabled' | 'hilltopPopEnabled'; label: string }> = [
    { key: 'adsterraEnabled', label: 'Adsterra' },
    { key: 'monetagEnabled', label: 'Monetag' },
    { key: 'monetagVignettesEnabled', label: 'Vignettes' },
    { key: 'hilltopAdsEnabled', label: 'HilltopAds' },
    { key: 'hilltopPopEnabled', label: 'Anti-Adblock Pop' },
  ];

  return (
    <Card
      className={config.adsenseReviewMode ? 'border-amber-500/50 bg-amber-500/5' : ''}
      data-testid="admin-ad-controls-card"
    >
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
              Ad Stack Controls &amp; AdSense Review Mode
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Changes take effect immediately in this browser and sync across open tabs.
            </p>
          </div>
          <Badge
            variant="outline"
            className={
              config.adsenseReviewMode
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            }
          >
            {config.adsenseReviewMode ? 'Review Mode Active (Ads Paused)' : 'Multi-Network Live'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border/70 bg-card px-4 py-3 flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span>AdSense Review Mode</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Pause all Adsterra, Monetag, and HilltopAds scripts, pops, vignettes, and banners in one click.
              </p>
            </div>
            <Switch
              checked={config.adsenseReviewMode}
              aria-label="Toggle AdSense Review Mode"
              onCheckedChange={(checked) =>
                updateFlag(
                  'adsenseReviewMode',
                  checked,
                  checked
                    ? 'AdSense Review Mode enabled — all third-party ads paused'
                    : 'AdSense Review Mode disabled — ad stack restored'
                )
              }
            />
          </div>

          <div className="rounded-xl border border-border/70 bg-card px-4 py-3 flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>Sponsor / House-Promo Fallback</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Replace unfilled banners with Telegram Matchday Alerts and direct sponsorship links.
              </p>
            </div>
            <Switch
              checked={config.sponsorFallbackEnabled}
              aria-label="Toggle Direct Sponsor House-Promo Fallback"
              onCheckedChange={(checked) =>
                updateFlag(
                  'sponsorFallbackEnabled',
                  checked,
                  checked
                    ? 'House-promo fallback enabled for unfilled slots'
                    : 'Partner fallback restored for unfilled slots'
                )
              }
            />
          </div>

          <div className="rounded-xl border border-border/70 bg-card px-4 py-3 flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                <span>Geo &amp; Device Softening</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Lighter vignette and pop pressure for mobile organic search and Tier-1 landing visits.
              </p>
            </div>
            <Switch
              checked={config.geoDeviceSofteningEnabled}
              aria-label="Toggle Geo and Device Ad Softening"
              onCheckedChange={(checked) =>
                updateFlag(
                  'geoDeviceSofteningEnabled',
                  checked,
                  checked ? 'Geo & device ad softening enabled' : 'Geo & device ad softening disabled'
                )
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-medium text-muted-foreground mr-1">Active toggles:</span>
          {networkBadges.map(({ key, label }) => {
            const active = config[key] && !config.adsenseReviewMode;
            return (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={active ? 'secondary' : 'outline'}
                disabled={config.adsenseReviewMode}
                onClick={() => updateFlag(key, !config[key], `${label} ${!config[key] ? 'enabled' : 'paused'}`)}
                className="h-7 px-2.5 text-[11px]"
              >
                {label}: {active ? 'On' : 'Off'}
              </Button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function AdSlotTelemetryCard() {
  const { session } = useAuth();
  const [snapshot, setSnapshot] = useState<AdTelemetrySnapshot>(() => getAdTelemetrySnapshot());
  const [aggregate, setAggregate] = useState<PrivacyAnalyticsSummaryResponse['summary'] | null>(null);
  const [loadingAggregate, setLoadingAggregate] = useState(false);

  const loadAggregate = useCallback(async () => {
    setLoadingAggregate(true);
    try {
      const summary = await fetchPrivacyAnalyticsSummary(session?.access_token);
      setAggregate(summary);
    } finally {
      setLoadingAggregate(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    void loadAggregate();
  }, [loadAggregate]);

  const handleRefresh = useCallback(() => {
    setSnapshot(getAdTelemetrySnapshot());
    void loadAggregate();
    toast.success('Ad slot telemetry refreshed');
  }, [loadAggregate]);

  const handleReset = useCallback(() => {
    resetAdTelemetry();
    setSnapshot(getAdTelemetrySnapshot());
    toast.success('Local ad slot telemetry cleared');
  }, []);

  const handleExportCsv = useCallback(() => {
    const csv = buildLocalTelemetryCsv(snapshot);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `predictpro_ad_telemetry_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported ad slot telemetry as CSV');
  }, [snapshot]);

  const siteWideSummary = useMemo(() => {
    const totals = aggregate?.totals;
    const requested = totals?.ad_requested ?? 0;
    const filled = totals?.ad_filled ?? 0;
    const unfilled = totals?.ad_unfilled ?? 0;
    const viewable = totals?.ad_viewable ?? 0;
    const fallback = totals?.ad_fallback ?? 0;
    const fillRatePct = requested > 0 ? (filled / requested) * 100 : 0;
    const viewabilityPct = filled > 0 ? (viewable / filled) * 100 : 0;
    const slotRows = Object.entries(aggregate?.adSlots ?? {})
      .map(([slotKey, row]) => ({ slotKey, ...row }))
      .sort((a, b) => b.requested - a.requested || a.slotKey.localeCompare(b.slotKey));

    return {
      requested,
      filled,
      unfilled,
      viewable,
      fallback,
      fillRatePct,
      viewabilityPct,
      slotRows,
    };
  }, [aggregate]);

  const { totals, slots } = snapshot;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
            Live Ad Slot Fill &amp; MRC Viewability
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Site-wide zero-PII aggregate counters across all visitors plus local browser diagnostics (MRC standard: &ge;50% visible for &ge;1s).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} className="h-8 gap-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loadingAggregate ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={slots.length === 0}
            className="h-8 gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Local CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={slots.length === 0}
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Local
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3" data-testid="sitewide-ad-telemetry">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              Site-Wide Aggregate (All Visitors)
            </h4>
            <Badge variant="outline" className="text-[10px] border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              Zero PII
            </Badge>
          </div>

          {!aggregate ? (
            <div className="rounded-lg border border-dashed border-border/70 bg-muted/10 px-4 py-4 text-xs text-muted-foreground">
              {loadingAggregate
                ? 'Loading site-wide aggregate ad telemetry...'
                : 'Site-wide aggregate endpoint requires an active administrator token or has not yet received ad telemetry events.'}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Requests', value: siteWideSummary.requested.toLocaleString() },
                  { label: 'Filled', value: siteWideSummary.filled.toLocaleString() },
                  { label: 'Fill Rate', value: `${siteWideSummary.fillRatePct.toFixed(1)}%` },
                  { label: 'MRC Viewable', value: siteWideSummary.viewable.toLocaleString() },
                  { label: 'Viewability', value: `${siteWideSummary.viewabilityPct.toFixed(1)}%` },
                  { label: 'Fallbacks', value: siteWideSummary.fallback.toLocaleString() },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5">
                    <p className="text-[11px] text-muted-foreground">{metric.label}</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-foreground">{metric.value}</p>
                  </div>
                ))}
              </div>

              {siteWideSummary.slotRows.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-border/70">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 text-muted-foreground border-b border-border/70">
                      <tr>
                        <th className="text-left font-semibold px-3 py-2">Slot Format</th>
                        <th className="text-right font-semibold px-3 py-2">Requests</th>
                        <th className="text-right font-semibold px-3 py-2">Filled</th>
                        <th className="text-right font-semibold px-3 py-2">Fill Rate</th>
                        <th className="text-right font-semibold px-3 py-2">Viewable</th>
                        <th className="text-right font-semibold px-3 py-2">Viewability</th>
                        <th className="text-right font-semibold px-3 py-2">Fallbacks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {siteWideSummary.slotRows.map((slot) => {
                        const fillRate = slot.requested > 0 ? (slot.filled / slot.requested) * 100 : 0;
                        const viewability = slot.filled > 0 ? (slot.viewable / slot.filled) * 100 : 0;
                        return (
                          <tr key={slot.slotKey} className="hover:bg-muted/20">
                            <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">
                              {formatSlotLabel(slot.slotKey)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{slot.requested}</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{slot.filled}</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{fillRate.toFixed(1)}%</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{slot.viewable}</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums">{viewability.toFixed(1)}%</td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">{slot.fallback}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-3 pt-2 border-t border-border/60">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            This Browser (Local Fallback)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Requests', value: totals.requested.toLocaleString() },
              { label: 'Filled', value: totals.filled.toLocaleString() },
              { label: 'Fill Rate', value: `${totals.fillRatePct.toFixed(1)}%` },
              { label: 'MRC Viewable', value: totals.viewable.toLocaleString() },
              { label: 'Viewability', value: `${totals.viewabilityPct.toFixed(1)}%` },
              { label: 'Fallbacks', value: totals.fallbackShown.toLocaleString() },
            ].map((metric) => (
              <div key={metric.label} className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5">
                <p className="text-[11px] text-muted-foreground">{metric.label}</p>
                <p className="text-lg font-bold font-mono tabular-nums text-foreground">{metric.value}</p>
              </div>
            ))}
          </div>

          {slots.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border/70 bg-muted/10 px-4 py-6 text-center text-xs text-muted-foreground">
              No live ad impressions recorded in this browser yet. Visit public matchday pages on the live domain to collect fill and viewability counters.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border/70">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/70">
                  <tr>
                    <th className="text-left font-semibold px-3 py-2">Slot Format</th>
                    <th className="text-right font-semibold px-3 py-2">Requests</th>
                    <th className="text-right font-semibold px-3 py-2">Filled</th>
                    <th className="text-right font-semibold px-3 py-2">Fill Rate</th>
                    <th className="text-right font-semibold px-3 py-2">Viewable</th>
                    <th className="text-right font-semibold px-3 py-2">Viewability</th>
                    <th className="text-right font-semibold px-3 py-2">Unfilled</th>
                    <th className="text-right font-semibold px-3 py-2">Fallbacks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {slots.map((slot) => {
                    const fillRate = slot.requested > 0 ? (slot.filled / slot.requested) * 100 : 0;
                    const viewability = slot.filled > 0 ? (slot.viewable / slot.filled) * 100 : 0;
                    return (
                      <tr key={slot.slotKey} className="hover:bg-muted/20">
                        <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">
                          {formatSlotLabel(slot.slotKey)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{slot.requested}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{slot.filled}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{fillRate.toFixed(1)}%</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{slot.viewable}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">{viewability.toFixed(1)}%</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">{slot.unfilled}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">{slot.fallbackShown}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

const CSV_SOURCE_LABELS: Record<AdCsvAnalysisReport['detectedSource'], string> = {
  monetag: 'Monetag Export',
  adsterra: 'Adsterra Export',
  hilltopads: 'HilltopAds Export',
  predictpro: 'PredictPro Telemetry',
  network_export: 'Custom CSV Export',
};

const CSV_FLAG_META: Record<AdCsvRowFlag, { label: string; className: string }> = {
  low_fill: {
    label: 'Low Fill',
    className: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  low_viewability: {
    label: 'Low Viewability',
    className: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  low_ecpm: {
    label: 'Low eCPM',
    className: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  top_earner: {
    label: 'Top Earner',
    className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
};

function AdCsvAnalyzerCard() {
  const [csvText, setCsvText] = useState('');
  const [report, setReport] = useState<AdCsvAnalysisReport | null>(null);
  const [comparison, setComparison] = useState<AdNetworkComparisonReport | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runAnalysis = useCallback((input: string) => {
    const result = analyzeAdPerformanceCsv(input);
    setReport(result);
    if (result.rows.length > 0) {
      toast.success(`Analyzed ${result.rows.length} row${result.rows.length === 1 ? '' : 's'}`);
    } else if (result.warnings.length > 0) {
      toast.error(result.warnings[0]);
    }
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      if (files.length === 0) return;
      try {
        if (files.length === 1) {
          const text = await files[0].text();
          setCsvText(text);
          setComparison(null);
          runAnalysis(text);
          return;
        }

        const loaded = await Promise.all(
          files.map(async (file) => {
            const text = await file.text();
            const parsed = analyzeAdPerformanceCsv(text);
            const fallbackName = file.name.replace(/\.csv$/i, '');
            const displayName =
              parsed.detectedSource === 'network_export'
                ? fallbackName
                : CSV_SOURCE_LABELS[parsed.detectedSource].replace(/\s+Export$/i, '');
            return { name: displayName, text, report: parsed };
          })
        );

        setCsvText(loaded[0].text);
        setReport(loaded[0].report);
        const cmp = compareAdNetworkReports(
          loaded.map((item) => ({ name: item.name, report: item.report }))
        );
        setComparison(cmp);
        toast.success(`Compared ${cmp.rows.length} ad network CSV exports`);
      } catch {
        toast.error('Could not read the selected CSV file(s).');
      } finally {
        e.target.value = '';
      }
    },
    [runAnalysis]
  );

  const handleAnalyzeLocal = useCallback(() => {
    const snapshot = getAdTelemetrySnapshot();
    if (snapshot.slots.length === 0) {
      toast.error('No local telemetry recorded yet. Paste or upload a network CSV instead.');
      return;
    }
    const localCsv = buildLocalTelemetryCsv(snapshot);
    setCsvText(localCsv);
    setComparison(null);
    runAnalysis(localCsv);
  }, [runAnalysis]);

  const handleClear = useCallback(() => {
    setCsvText('');
    setReport(null);
    setComparison(null);
  }, []);

  return (
    <Card data-testid="admin-ad-csv-analyzer">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />
            Ad Network CSV Analyzer
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Upload one or multiple exports from Adsterra, Monetag, HilltopAds, or PredictPro telemetry for head-to-head CPM comparison. Processed locally in your browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            multiple
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload ad network CSV files"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 gap-1.5 text-xs"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Upload CSV(s)
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAnalyzeLocal}
            className="h-8 gap-1.5 text-xs"
          >
            Analyze Local Data
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Zone,Impressions,Revenue,eCPM,Fill Rate,CTR&#10;300x250 Sidebar,14200,$8.52,$0.60,82%,0.45%"
            rows={4}
            className="font-mono text-xs"
            aria-label="Paste ad network CSV"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => runAnalysis(csvText)}
              disabled={!csvText.trim()}
              className="h-8 text-xs"
            >
              Analyze CSV
            </Button>
            {(csvText || report) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="h-8 text-xs text-muted-foreground"
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {comparison && comparison.rows.length >= 2 && (
          <div
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3"
            data-testid="network-comparison-panel"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                Head-to-Head Network Comparison
              </p>
              <span className="text-[11px] font-mono text-muted-foreground">
                Blended: {comparison.totalImpressions.toLocaleString()} imps · ${comparison.totalRevenue.toFixed(3)} ·{' '}
                {comparison.blendedEcpm !== null ? `$${comparison.blendedEcpm.toFixed(3)} CPM` : '—'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{comparison.insight}</p>
            <div className="overflow-x-auto rounded-lg border border-border/70 bg-card">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/70">
                  <tr>
                    <th className="text-left font-semibold px-3 py-2">Network</th>
                    <th className="text-right font-semibold px-3 py-2">Impressions</th>
                    <th className="text-right font-semibold px-3 py-2">Revenue</th>
                    <th className="text-right font-semibold px-3 py-2">Weighted CPM</th>
                    <th className="text-right font-semibold px-3 py-2">Rev Share</th>
                    <th className="text-right font-semibold px-3 py-2">vs Lowest CPM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {comparison.rows.map((net) => (
                    <tr key={net.networkName} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap flex items-center gap-2">
                        <span>{net.networkName}</span>
                        {net.isWinner && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                            Best CPM
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{net.impressions.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">${net.revenue.toFixed(3)}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {net.weightedEcpm !== null ? `$${net.weightedEcpm.toFixed(3)}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{net.revenueSharePct.toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {net.cpmRatioVsLowest !== null ? `${net.cpmRatioVsLowest.toFixed(1)}×` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {report && report.warnings.length > 0 && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              {report.warnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </div>
          </div>
        )}

        {report && report.rows.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="outline" className="text-[11px] border-primary/40 bg-primary/10 text-primary">
                Detected: {CSV_SOURCE_LABELS[report.detectedSource]}
              </Badge>
              {report.skippedSummaryRows > 0 && (
                <span className="text-[11px] text-muted-foreground">
                  Excluded {report.skippedSummaryRows} summary row{report.skippedSummaryRows === 1 ? '' : 's'} (no double-counting)
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Rows', value: report.rows.length.toLocaleString() },
                { label: 'Impressions', value: report.totals.impressions.toLocaleString() },
                {
                  label: 'Revenue',
                  value: report.totals.revenue > 0 ? `$${report.totals.revenue.toFixed(2)}` : '—',
                },
                {
                  label: 'Weighted eCPM',
                  value:
                    report.totals.weightedEcpm !== null
                      ? `$${report.totals.weightedEcpm.toFixed(2)}`
                      : '—',
                },
                {
                  label: 'Avg Fill Rate',
                  value:
                    report.totals.avgFillRatePct !== null
                      ? `${report.totals.avgFillRatePct.toFixed(1)}%`
                      : '—',
                },
                {
                  label: 'Avg Viewability',
                  value:
                    report.totals.avgViewabilityPct !== null
                      ? `${report.totals.avgViewabilityPct.toFixed(1)}%`
                      : '—',
                },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5">
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-foreground">{kpi.value}</p>
                </div>
              ))}
            </div>

            {report.recommendations.length > 0 && (
              <div className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 space-y-1.5">
                <p className="text-xs font-semibold text-foreground">Recommended Actions</p>
                <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                  {report.recommendations.map((rec) => (
                    <li key={rec}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-border/70">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/70">
                  <tr>
                    <th className="text-left font-semibold px-3 py-2">Slot / Geo</th>
                    <th className="text-right font-semibold px-3 py-2">Impressions</th>
                    <th className="text-right font-semibold px-3 py-2">Revenue</th>
                    <th className="text-right font-semibold px-3 py-2">eCPM</th>
                    <th className="text-right font-semibold px-3 py-2">Fill Rate</th>
                    <th className="text-right font-semibold px-3 py-2">Viewability</th>
                    <th className="text-right font-semibold px-3 py-2">CTR</th>
                    <th className="text-left font-semibold px-3 py-2">Flags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {report.rows.map((row, idx) => (
                    <tr key={`${row.label}-${idx}`} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium text-foreground whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.impressions.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.revenue !== null ? `$${row.revenue.toFixed(2)}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.ecpm !== null ? `$${row.ecpm.toFixed(2)}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.fillRatePct !== null ? `${row.fillRatePct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.viewabilityPct !== null ? `${row.viewabilityPct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.ctrPct !== null ? `${row.ctrPct.toFixed(2)}%` : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {row.flags.length === 0 ? (
                            <span className="text-muted-foreground">Healthy</span>
                          ) : (
                            row.flags.map((flag) => (
                              <Badge
                                key={flag}
                                variant="outline"
                                className={`text-[10px] px-1.5 py-0 ${CSV_FLAG_META[flag].className}`}
                              >
                                {CSV_FLAG_META[flag].label}
                              </Badge>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AdMonetizationSuite() {
  return (
    <div className="space-y-6">
      <AdMonetizationControlsCard />
      <AdSlotTelemetryCard />
      <AdCsvAnalyzerCard />
    </div>
  );
}

export function AdminRevenueTab({ stats, dailyData, planBreakdown, fetching }: RevenueProps) {
  if (fetching) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (stats.totalTransactions === 0) {
    return (
      <div className="space-y-6">
        <EmptyState
          icon={TrendingUp}
          title="No revenue data recorded yet"
          description="Transactions and M-Pesa payments will appear here once processed."
        />
        <AdMonetizationSuite />
      </div>
    );
  }

  const StatCard = ({ icon: Icon, label, value, sub }: { icon: typeof DollarSign; label: string; value: string; sub?: string }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div className="rounded-full bg-primary/10 p-3">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
            {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={DollarSign} label="MRR" value={`KES ${stats.mrr.toLocaleString()}`} sub="Monthly recurring revenue" />
        <StatCard icon={TrendingUp} label="Total Revenue" value={`KES ${stats.totalRevenue.toLocaleString()}`} sub="All time collected" />
        <StatCard icon={Users} label="Active Users" value={stats.activeUsers.toLocaleString()} sub="Last 30-day activity" />
        <StatCard icon={ShoppingCart} label="Transactions" value={stats.totalTransactions.toLocaleString()} sub="Completed payments" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Daily Revenue Trend (Last 30 Days)</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const headers = ['Date', 'Revenue (KES)', 'Transactions'];
                const rows = dailyData.map(d => [`"${d.date}"`, `"${d.revenue}"`, `"${d.transactions}"`]);
                const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `predictpro_revenue_daily_${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                toast.success('Exported daily revenue report as CSV');
              }}
              className="h-8 gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export Revenue CSV
            </Button>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`KES ${v.toLocaleString()}`, 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subscribers by Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={planBreakdown} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="plan" tick={{ fontSize: 12 }} width={70} />
                <Tooltip formatter={(v: number) => [v, 'Subscribers']} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <AdMonetizationSuite />
    </div>
  );
}
