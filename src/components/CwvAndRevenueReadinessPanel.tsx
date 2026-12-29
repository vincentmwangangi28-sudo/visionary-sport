import React, { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, CheckCircle2, DollarSign, Gauge, PauseCircle } from 'lucide-react';

interface MonetagZoneRow {
  zoneId: string;
  format: string;
  status: 'active' | 'paused';
  impressions: number;
  profitUsd: number;
  cpmUsd: number;
  profitSharePct: number;
  note: string;
}

/**
 * Verified Monetag zone performance directly from uploaded CSV stats (2).csv
 * Total: 11,603 impressions | $3.321 profit | $0.2862 blended CPM
 */
const VERIFIED_MONETAG_ZONES: MonetagZoneRow[] = [
  {
    zoneId: '#12512694',
    format: 'MultiTag child (#325033)',
    status: 'active',
    impressions: 1507,
    profitUsd: 1.745,
    cpmUsd: 1.158,
    profitSharePct: 52.5,
    note: 'Priority #1 — mounted first in v5 loader',
  },
  {
    zoneId: '#12557974',
    format: 'Vignette overlay',
    status: 'active',
    impressions: 1497,
    profitUsd: 0.859,
    cpmUsd: 0.574,
    profitSharePct: 25.9,
    note: 'Priority #2 — 50% vignette rotation weight',
  },
  {
    zoneId: '#12557973',
    format: 'Vignette overlay',
    status: 'active',
    impressions: 1602,
    profitUsd: 0.399,
    cpmUsd: 0.249,
    profitSharePct: 12.0,
    note: 'Priority #4 — 25% vignette rotation weight',
  },
  {
    zoneId: '#12512697',
    format: 'MultiTag child (#325033)',
    status: 'active',
    impressions: 997,
    profitUsd: 0.303,
    cpmUsd: 0.304,
    profitSharePct: 9.1,
    note: 'Active via MultiTag #325033',
  },
  {
    zoneId: '#12557975',
    format: 'Vignette overlay',
    status: 'active',
    impressions: 11,
    profitUsd: 0.004,
    cpmUsd: 0.372,
    profitSharePct: 0.1,
    note: 'Priority #3 — 25% vignette rotation weight',
  },
  {
    zoneId: '#12512790 + #12557959',
    format: 'In-Page push (nap5k)',
    status: 'paused',
    impressions: 4631,
    profitUsd: 0.011,
    cpmUsd: 0.002,
    profitSharePct: 0.3,
    note: 'Paused — saves main-thread INP & CLS',
  },
  {
    zoneId: '#12557967',
    format: 'Direct tag (5gvci)',
    status: 'paused',
    impressions: 0,
    profitUsd: 0,
    cpmUsd: 0,
    profitSharePct: 0,
    note: 'Paused — 0 impressions recorded',
  },
];

interface LiveSessionCwv {
  cls: number | null;
  inpMs: number | null;
  lcpMs: number | null;
}

function getMetricTone(kind: 'cls' | 'inp' | 'lcp', val: number | null): string {
  if (val === null) return 'text-muted-foreground';
  if (kind === 'cls') return val <= 0.1 ? 'text-emerald-500' : val <= 0.25 ? 'text-amber-500' : 'text-destructive';
  if (kind === 'inp') return val <= 200 ? 'text-emerald-500' : val <= 500 ? 'text-amber-500' : 'text-destructive';
  return val <= 2500 ? 'text-emerald-500' : val <= 4000 ? 'text-amber-500' : 'text-destructive';
}

export const CwvAndRevenueReadinessPanel: React.FC = () => {
  const [cwv, setCwv] = useState<LiveSessionCwv>({ cls: null, inpMs: null, lcpMs: null });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;
    const observers: PerformanceObserver[] = [];
    let clsTotal = 0;

    try {
      const clsObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
          if (!shift.hadRecentInput && typeof shift.value === 'number') {
            clsTotal += shift.value;
          }
        }
        setCwv((prev) => ({ ...prev, cls: Number(clsTotal.toFixed(4)) }));
      });
      clsObs.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObs);
    } catch {
      // Unsupported entry type
    }

    try {
      const lcpObs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          setCwv((prev) => ({ ...prev, lcpMs: Math.round(last.startTime) }));
        }
      });
      lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObs);
    } catch {
      // Unsupported entry type
    }

    try {
      const inpObs = new PerformanceObserver((list) => {
        let maxDuration = 0;
        for (const entry of list.getEntries()) {
          if (entry.duration > maxDuration) maxDuration = entry.duration;
        }
        if (maxDuration > 0) {
          setCwv((prev) => ({
            ...prev,
            inpMs: Math.max(prev.inpMs ?? 0, Math.round(maxDuration)),
          }));
        }
      });
      inpObs.observe({ type: 'event', buffered: true });
      observers.push(inpObs);
    } catch {
      // Unsupported entry type
    }

    return () => {
      observers.forEach((o) => o.disconnect());
    };
  }, []);

  return (
    <Card className="border-emerald-500/30 bg-card mb-8 overflow-hidden shadow-xs">
      <CardHeader className="pb-3 border-b border-border/60 bg-gradient-to-r from-emerald-500/10 via-background to-primary/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold">
                <DollarSign className="w-3 h-3 mr-1" /> Monetag v5 Revenue Priority
              </Badge>
              <Badge variant="outline" className="text-[11px] font-mono">
                <Gauge className="w-3 h-3 mr-1" /> Live Browser CWV Observer
              </Badge>
            </div>
            <CardTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              Core Web Vitals &amp; Ad Revenue-Per-1K Readiness
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Verified CSV baseline (11,603 impressions · $3.321 profit · $0.2862 CPM) paired with real browser CLS, LCP, and interaction latency telemetry.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-5">
        {/* Live browser session CWV readings (real PerformanceObserver values only) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="text-[11px] font-bold uppercase text-muted-foreground">
              Session LCP
            </div>
            <div className={`text-2xl font-black font-mono tabular-nums mt-1 ${getMetricTone('lcp', cwv.lcpMs)}`}>
              {cwv.lcpMs !== null ? `${(cwv.lcpMs / 1000).toFixed(2)}s` : 'Measuring…'}
            </div>
            <div className="text-[11px] text-muted-foreground font-mono">Target: ≤ 2.50s</div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="text-[11px] font-bold uppercase text-muted-foreground">
              Session Max Interaction (INP)
            </div>
            <div className={`text-2xl font-black font-mono tabular-nums mt-1 ${getMetricTone('inp', cwv.inpMs)}`}>
              {cwv.inpMs !== null ? `${cwv.inpMs}ms` : 'Tap to measure'}
            </div>
            <div className="text-[11px] text-muted-foreground font-mono">Target: ≤ 200ms</div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
            <div className="text-[11px] font-bold uppercase text-muted-foreground">
              Session CLS
            </div>
            <div className={`text-2xl font-black font-mono tabular-nums mt-1 ${getMetricTone('cls', cwv.cls)}`}>
              {cwv.cls !== null ? cwv.cls.toFixed(3) : '0.000'}
            </div>
            <div className="text-[11px] text-muted-foreground font-mono">Target: ≤ 0.100</div>
          </div>
        </div>

        {/* Revenue Priority Matrix from real uploaded CSV */}
        <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-[10px] font-mono uppercase tracking-wider text-muted-foreground text-left">
                  <th className="py-2 px-3 font-bold">Zone / Format</th>
                  <th className="py-2 px-3 font-bold">Status</th>
                  <th className="py-2 px-3 font-bold text-right">Impr</th>
                  <th className="py-2 px-3 font-bold text-right">CPM</th>
                  <th className="py-2 px-3 font-bold text-right">Profit Share</th>
                  <th className="py-2 px-3 font-bold hidden md:table-cell">Optimization Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {VERIFIED_MONETAG_ZONES.map((row) => (
                  <tr key={row.zoneId} className="hover:bg-muted/20">
                    <td className="py-2 px-3">
                      <div className="font-mono font-bold text-foreground">{row.zoneId}</div>
                      <div className="text-[11px] text-muted-foreground">{row.format}</div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {row.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                          <PauseCircle className="w-3.5 h-3.5" /> Paused
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {row.impressions.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">
                      ${row.cpmUsd.toFixed(3)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      {row.profitSharePct.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-[11px] text-muted-foreground hidden md:table-cell">
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
