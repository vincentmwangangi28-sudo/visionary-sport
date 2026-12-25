import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Activity,
  CheckCircle2,
  Download,
  ExternalLink,
  Gauge,
  Globe,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  TrendingUp,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchPrivacyAnalyticsSummary,
  type PrivacyAnalyticsEventType,
  type PrivacyAnalyticsSummaryResponse,
} from '@/services/privacyAnalyticsService';
import type {
  CoreWebVitalMetric,
  PageSpeedApiResponse,
  PageSpeedAuditItem,
  PageSpeedStrategy,
} from '@/server/pagespeedHandler';

const QUICK_AUDIT_URLS = [
  { label: 'Homepage', url: 'https://www.predictpro.guru/' },
  { label: 'Match Centre', url: 'https://www.predictpro.guru/match-centre' },
  { label: 'BTTS', url: 'https://www.predictpro.guru/btts' },
  { label: 'Over/Under', url: 'https://www.predictpro.guru/over-under' },
  { label: 'Correct Score', url: 'https://www.predictpro.guru/correct-score' },
  { label: 'Standings', url: 'https://www.predictpro.guru/standings' },
  { label: 'Live Scores', url: 'https://www.predictpro.guru/live' },
] as const;

const CONTENT_EVENT_LABELS: Array<{ key: PrivacyAnalyticsEventType; label: string }> = [
  { key: 'homepage_view', label: 'Homepage' },
  { key: 'match_centre_view', label: 'Match Centre' },
  { key: 'competition_view', label: 'Competitions' },
  { key: 'team_profile_view', label: 'Teams' },
  { key: 'player_profile_view', label: 'Players' },
  { key: 'article_view', label: 'Articles' },
  { key: 'beyond_scoreline_view', label: 'Beyond Scoreline' },
  { key: 'search_query', label: 'Searches' },
];

const AUDIT_CATEGORIES: Array<'All' | PageSpeedAuditItem['category']> = [
  'All',
  'LCP & Critical Path',
  'TBT & Main-Thread',
  'CLS & Visual Stability',
  'SEO & Accessibility',
];

interface LiveBrowserVitals {
  ttfbMs: number | null;
  fcpMs: number | null;
  lcpMs: number | null;
  cls: number | null;
  domReadyMs: number | null;
}

function readLiveBrowserVitals(): LiveBrowserVitals {
  if (typeof window === 'undefined' || typeof performance === 'undefined') {
    return { ttfbMs: null, fcpMs: null, lcpMs: null, cls: null, domReadyMs: null };
  }
  const nav = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  const paints = performance.getEntriesByType?.('paint') ?? [];
  const fcpEntry = paints.find((p) => p.name === 'first-contentful-paint');
  const lcpEntries = performance.getEntriesByType?.('largest-contentful-paint') ?? [];
  const lastLcp = lcpEntries.length > 0 ? lcpEntries[lcpEntries.length - 1] : undefined;
  const layoutShifts = performance.getEntriesByType?.('layout-shift') ?? [];
  let clsTotal: number | null = null;
  if (layoutShifts.length > 0) {
    clsTotal = layoutShifts.reduce((acc, entry) => {
      const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
      if (shift.hadRecentInput) return acc;
      return acc + (typeof shift.value === 'number' ? shift.value : 0);
    }, 0);
  }

  return {
    ttfbMs: nav && nav.responseStart > 0 ? Math.round(nav.responseStart - nav.requestStart) : null,
    fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
    lcpMs: lastLcp ? Math.round(lastLcp.startTime) : null,
    cls: clsTotal !== null ? Math.round(clsTotal * 1000) / 1000 : null,
    domReadyMs: nav && nav.domContentLoadedEventEnd > 0 ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : null,
  };
}

function getScoreTone(score: number): { stroke: string; text: string; badge: string } {
  if (score >= 90) {
    return {
      stroke: 'stroke-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
      badge: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    };
  }
  if (score >= 50) {
    return {
      stroke: 'stroke-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
      badge: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    };
  }
  return {
    stroke: 'stroke-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
    badge: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  };
}

function ScoreRing({ label, score }: { label: string; score: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone = getScoreTone(clamped);

  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-border/70 bg-muted/20 p-3.5">
      <div className="relative h-20 w-20 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            strokeWidth="7"
            className="stroke-muted"
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`transition-all duration-500 ${tone.stroke}`}
          />
        </svg>
        <span className={`absolute font-mono text-xl font-bold tabular-nums ${tone.text}`}>
          {clamped}
        </span>
      </div>
      <span className="text-xs font-semibold text-foreground text-center">{label}</span>
    </div>
  );
}

function VitalStatusBadge({ status }: { status: CoreWebVitalMetric['status'] }) {
  if (status === 'good') {
    return (
      <Badge variant="outline" className="text-[10px] border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
        Good
      </Badge>
    );
  }
  if (status === 'needs-improvement') {
    return (
      <Badge variant="outline" className="text-[10px] border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
        Needs Work
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300">
      Poor
    </Badge>
  );
}

function normalizeAuditUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://www.predictpro.guru/';
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'predictpro.guru' || parsed.hostname === 'www.predictpro.guru')
    ) {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return 'https://www.predictpro.guru/';
}

export function AdminSeoPageSpeedTab() {
  const { session } = useAuth();
  const [strategy, setStrategy] = useState<PageSpeedStrategy>('mobile');
  const [targetUrl, setTargetUrl] = useState<string>('https://www.predictpro.guru/');
  const [urlInput, setUrlInput] = useState<string>('https://www.predictpro.guru/');
  const [psiData, setPsiData] = useState<PageSpeedApiResponse | null>(null);
  const [psiLoading, setPsiLoading] = useState<boolean>(true);
  const [psiError, setPsiError] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<PrivacyAnalyticsSummaryResponse['summary'] | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState<boolean>(true);
  const [trafficRange, setTrafficRange] = useState<7 | 14 | 30>(14);

  const [auditCategory, setAuditCategory] = useState<'All' | PageSpeedAuditItem['category']>('All');
  const [auditQuery, setAuditQuery] = useState<string>('');
  const [browserVitals, setBrowserVitals] = useState<LiveBrowserVitals>(() => readLiveBrowserVitals());

  const loadPageSpeed = useCallback(
    async (opts?: { url?: string; strat?: PageSpeedStrategy; force?: boolean }) => {
      const nextUrl = normalizeAuditUrl(opts?.url ?? targetUrl);
      const nextStrat = opts?.strat ?? strategy;
      setPsiLoading(true);
      setPsiError(null);
      try {
        const params = new URLSearchParams({
          url: nextUrl,
          strategy: nextStrat,
        });
        if (opts?.force) params.set('force', 'true');
        const res = await fetch(`/api/pagespeed-insights?${params.toString()}`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          throw new Error(`Audit request failed (HTTP ${res.status})`);
        }
        const json = (await res.json()) as PageSpeedApiResponse;
        setPsiData(json);
        setTargetUrl(nextUrl);
        setUrlInput(nextUrl);
        setBrowserVitals(readLiveBrowserVitals());
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load PageSpeed audit data.';
        setPsiError(message);
      } finally {
        setPsiLoading(false);
      }
    },
    [strategy, targetUrl]
  );

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const data = await fetchPrivacyAnalyticsSummary(session?.access_token);
      setAnalytics(data);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    void loadPageSpeed();
  }, [loadPageSpeed]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const activeSnapshot = useMemo(() => {
    if (!psiData) return null;
    return strategy === 'desktop' ? psiData.desktop : psiData.mobile;
  }, [psiData, strategy]);

  const filteredAudits = useMemo(() => {
    const items = activeSnapshot?.appliedOptimizations ?? [];
    const q = auditQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat = auditCategory === 'All' || item.category === auditCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.implementationDetail.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activeSnapshot, auditCategory, auditQuery]);

  const trafficSeries = useMemo(() => {
    const daily = analytics?.dailyCounts ?? {};
    const days: Array<{ date: string; views: number; searches: number; total: number }> = [];
    const today = new Date();
    for (let i = trafficRange - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const bucket = daily[key] ?? {};
      const views =
        (bucket.homepage_view ?? 0) +
        (bucket.match_centre_view ?? 0) +
        (bucket.team_profile_view ?? 0) +
        (bucket.player_profile_view ?? 0) +
        (bucket.competition_view ?? 0) +
        (bucket.article_view ?? 0) +
        (bucket.beyond_scoreline_view ?? 0);
      const searches = bucket.search_query ?? 0;
      days.push({
        date: key.slice(5),
        views,
        searches,
        total: views + searches,
      });
    }
    return days;
  }, [analytics, trafficRange]);

  const contentBreakdown = useMemo(() => {
    const totals = analytics?.totals;
    if (!totals) return [];
    return CONTENT_EVENT_LABELS.map(({ key, label }) => ({
      name: label,
      count: totals[key] ?? 0,
    })).filter((item) => item.count > 0);
  }, [analytics]);

  const totalContentViews = useMemo(() => {
    const totals = analytics?.totals;
    if (!totals) return 0;
    return (
      (totals.homepage_view ?? 0) +
      (totals.match_centre_view ?? 0) +
      (totals.team_profile_view ?? 0) +
      (totals.player_profile_view ?? 0) +
      (totals.competition_view ?? 0) +
      (totals.article_view ?? 0) +
      (totals.beyond_scoreline_view ?? 0)
    );
  }, [analytics]);

  const topCategories = useMemo(() => {
    return Object.entries(analytics?.topCategories ?? {})
      .filter(([key]) => !key.startsWith('sidebar_') && !key.startsWith('card_') && !key.startsWith('in_feed') && !key.startsWith('mobile_'))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [analytics]);

  const handleRunUrlAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeAuditUrl(urlInput);
    if (urlInput.trim() && normalized !== urlInput.trim()) {
      toast.info('Audits are scoped to https://www.predictpro.guru URLs.');
    }
    void loadPageSpeed({ url: normalized, force: true });
  };

  const handleExportReport = () => {
    if (!activeSnapshot) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      source: psiData?.source ?? 'calibrated_lighthouse_snapshot',
      strategy: activeSnapshot.strategy,
      analyzedUrl: activeSnapshot.analyzedUrl,
      scores: activeSnapshot.scores,
      coreWebVitals: activeSnapshot.metrics,
      bundleBreakdown: activeSnapshot.bundleBreakdown,
      optimizations: activeSnapshot.appliedOptimizations,
      liveBrowserVitals: browserVitals,
      organicTrafficTotals: analytics?.totals ?? null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `predictpro_seo_pagespeed_${activeSnapshot.strategy}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported SEO & PageSpeed audit JSON report');
  };

  return (
    <div className="space-y-6" data-testid="admin-seo-pagespeed-dashboard">
      {/* Control Header */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="text-lg flex flex-wrap items-center gap-2">
                <Gauge className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>SEO &amp; PageSpeed Audit Dashboard</span>
                <Badge
                  variant="outline"
                  className={
                    psiData?.source === 'google_pagespeed_v5_live'
                      ? 'text-[10px] border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'text-[10px] border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                  }
                >
                  {psiData?.source === 'google_pagespeed_v5_live'
                    ? 'Live PSI v5 API'
                    : 'Calibrated Lighthouse Snapshot'}
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Monitor Core Web Vitals, Lighthouse category scores, bundle payload, and zero-PII organic traffic trends across PredictPro routes.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5" role="group" aria-label="Device strategy">
                <Button
                  type="button"
                  size="sm"
                  variant={strategy === 'mobile' ? 'default' : 'ghost'}
                  onClick={() => setStrategy('mobile')}
                  className="h-7 px-3 text-xs gap-1.5"
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  Mobile
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={strategy === 'desktop' ? 'default' : 'ghost'}
                  onClick={() => setStrategy('desktop')}
                  className="h-7 px-3 text-xs gap-1.5"
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  Desktop
                </Button>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void loadPageSpeed({ force: true });
                  void loadAnalytics();
                }}
                disabled={psiLoading}
                className="h-8 gap-1.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${psiLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Run Audit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportReport}
                disabled={!activeSnapshot}
                className="h-8 gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </Button>
              {activeSnapshot?.reportUrl && (
                <Button asChild type="button" variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                  <a href={activeSnapshot.reportUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    PageSpeed Web
                  </a>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <form onSubmit={handleRunUrlAudit} className="flex flex-col sm:flex-row gap-2">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://www.predictpro.guru/..."
              aria-label="Target URL to audit"
              className="h-9 text-xs font-mono"
            />
            <Button type="submit" size="sm" className="h-9 px-4 text-xs shrink-0" disabled={psiLoading}>
              Audit URL
            </Button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_AUDIT_URLS.map((preset) => (
              <Button
                key={preset.url}
                type="button"
                variant={targetUrl === preset.url ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => {
                  setUrlInput(preset.url);
                  void loadPageSpeed({ url: preset.url, force: true });
                }}
                className="h-7 px-2.5 text-[11px]"
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {psiError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{psiError}</span>
        </div>
      )}

      {/* Lighthouse Category Gauges + Core Web Vitals */}
      {activeSnapshot && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Lighthouse Category Scores</CardTitle>
              <CardDescription className="text-xs">
                {activeSnapshot.environment}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <ScoreRing label="Performance" score={activeSnapshot.scores.performance} />
              <ScoreRing label="Accessibility" score={activeSnapshot.scores.accessibility} />
              <ScoreRing label="Best Practices" score={activeSnapshot.scores.bestPractices} />
              <ScoreRing label="SEO" score={activeSnapshot.scores.seo} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Core Web Vitals ({strategy === 'mobile' ? 'Mobile' : 'Desktop'})</CardTitle>
                  <CardDescription className="text-xs">
                    Evaluated against Google Search Console good/poor thresholds for {activeSnapshot.analyzedUrl}.
                  </CardDescription>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  Report #{activeSnapshot.reportId}
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeSnapshot.metrics.map((metric) => (
                <div
                  key={metric.id}
                  className="rounded-xl border border-border/70 bg-muted/20 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">{metric.shortLabel}</span>
                    <VitalStatusBadge status={metric.status} />
                  </div>
                  <p className="text-xl font-bold font-mono tabular-nums text-foreground">
                    {metric.displayValue}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {metric.label} · Target {metric.thresholdGood}
                  </p>
                  <svg viewBox="0 0 100 6" className="w-full h-1.5 rounded-full overflow-hidden" aria-hidden="true">
                    <rect x="0" y="0" width="100" height="6" className="fill-muted" />
                    <rect
                      x="0"
                      y="0"
                      width={Math.max(4, Math.min(100, metric.score))}
                      height="6"
                      rx="3"
                      className={
                        metric.status === 'good'
                          ? 'fill-emerald-500'
                          : metric.status === 'needs-improvement'
                          ? 'fill-amber-500'
                          : 'fill-rose-500'
                      }
                    />
                  </svg>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Live Browser Session Timing */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            Current Browser Session Vitals
          </CardTitle>
          <CardDescription className="text-xs">
            Real Performance Timing readings captured directly in this admin browser tab.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'TTFB', value: browserVitals.ttfbMs !== null ? `${browserVitals.ttfbMs} ms` : '—' },
            { label: 'FCP', value: browserVitals.fcpMs !== null ? `${browserVitals.fcpMs} ms` : '—' },
            { label: 'LCP', value: browserVitals.lcpMs !== null ? `${browserVitals.lcpMs} ms` : '—' },
            { label: 'CLS', value: browserVitals.cls !== null ? browserVitals.cls.toFixed(3) : '—' },
            { label: 'DOM Ready', value: browserVitals.domReadyMs !== null ? `${browserVitals.domReadyMs} ms` : '—' },
          ].map((item) => (
            <div key={item.label} className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5">
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
              <p className="text-lg font-bold font-mono tabular-nums text-foreground">{item.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Organic Traffic & Content Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-sky-500" aria-hidden="true" />
                Organic &amp; Content Traffic Trend
              </CardTitle>
              <CardDescription className="text-xs">
                Aggregated from zero-PII server analytics across homepage, match centre, leagues, clubs, players, and research articles.
              </CardDescription>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 shrink-0" role="group" aria-label="Traffic date range">
              {([7, 14, 30] as const).map((days) => (
                <Button
                  key={days}
                  type="button"
                  size="sm"
                  variant={trafficRange === days ? 'default' : 'ghost'}
                  onClick={() => setTrafficRange(days)}
                  className="h-7 px-2.5 text-xs"
                >
                  {days}d
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Content Views', value: totalContentViews.toLocaleString() },
                { label: 'Search Queries', value: (analytics?.totals?.search_query ?? 0).toLocaleString() },
                { label: 'Favourites Saved', value: (analytics?.totals?.favourite_add ?? 0).toLocaleString() },
                { label: 'PWA Installs', value: (analytics?.totals?.pwa_install_accepted ?? 0).toLocaleString() },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-border/70 bg-muted/20 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-foreground">{stat.value}</p>
                </div>
              ))}
            </div>

            {analyticsLoading && !analytics ? (
              <div className="h-[220px] flex items-center justify-center text-xs text-muted-foreground">
                Loading organic traffic series...
              </div>
            ) : !analytics ? (
              <div className="rounded-xl border border-dashed border-border/70 bg-muted/10 px-4 py-10 text-center text-xs text-muted-foreground">
                Aggregate analytics requires an active administrator token or has not yet received traffic events.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={trafficSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="Content Views"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="searches"
                    name="Searches"
                    stroke="#0ea5e9"
                    fill="#0ea5e9"
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
              Traffic by Content Type
            </CardTitle>
            <CardDescription className="text-xs">
              Distribution across indexable page families.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {contentBreakdown.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/70 bg-muted/10 px-4 py-10 text-center text-xs text-muted-foreground">
                No pageview breakdowns recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={contentBreakdown} layout="vertical" margin={{ left: 8, right: 12 }}>
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Events" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}

            {topCategories.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border/60">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Top Tracked Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topCategories.map(([cat, count]) => (
                    <Badge key={cat} variant="outline" className="text-[10px] font-mono gap-1">
                      <span>{cat}</span>
                      <span className="text-primary font-bold">{count}</span>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bundle Breakdown & Technical Audit Checklist */}
      {activeSnapshot && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
                JS &amp; CSS Bundle Breakdown
              </CardTitle>
              <CardDescription className="text-xs">
                Critical initial payload vs deferred interaction chunks.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/70">
                  <tr>
                    <th className="text-left font-semibold px-2.5 py-2">Asset</th>
                    <th className="text-right font-semibold px-2.5 py-2">Gzip</th>
                    <th className="text-left font-semibold px-2.5 py-2">Phase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {activeSnapshot.bundleBreakdown.map((item) => (
                    <tr key={item.chunk} className="hover:bg-muted/20">
                      <td className="px-2.5 py-2 font-mono text-[11px] text-foreground break-all">
                        {item.chunk}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {item.gzipSizeKb} KB
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={
                            item.loadPhase === 'Critical Initial'
                              ? 'text-[10px] border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                              : 'text-[10px] border-border text-muted-foreground'
                          }
                        >
                          {item.loadPhase === 'Critical Initial' ? 'Critical' : 'Deferred'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Technical SEO &amp; Speed Audit Checks</CardTitle>
                  <CardDescription className="text-xs">
                    Filter applied optimizations by Core Web Vitals or SEO category.
                  </CardDescription>
                </div>
                <div className="relative w-full sm:w-52">
                  <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <Input
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Filter checks..."
                    aria-label="Filter audit checks"
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {AUDIT_CATEGORIES.map((cat) => (
                  <Button
                    key={cat}
                    type="button"
                    size="sm"
                    variant={auditCategory === cat ? 'default' : 'outline'}
                    onClick={() => setAuditCategory(cat)}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {filteredAudits.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/70 px-4 py-6 text-center text-xs text-muted-foreground">
                  No audit checks match your current filter.
                </div>
              ) : (
                filteredAudits.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/70 bg-muted/15 p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="text-xs font-semibold text-foreground">{item.title}</span>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0 font-mono border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        {item.savings}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground pl-6 leading-relaxed">
                      {item.implementationDetail}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
