import { useCallback, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DollarSign, TrendingUp, Users, ShoppingCart, Download, Eye, RefreshCw, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { EmptyState } from '@/components/EmptyState';
import { toast } from 'sonner';
import {
  getAdTelemetrySnapshot,
  resetAdTelemetry,
  type AdTelemetrySnapshot,
} from '@/services/adsterraService';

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

function AdSlotTelemetryCard() {
  const [snapshot, setSnapshot] = useState<AdTelemetrySnapshot>(() => getAdTelemetrySnapshot());

  const handleRefresh = useCallback(() => {
    setSnapshot(getAdTelemetrySnapshot());
    toast.success('Ad slot telemetry refreshed');
  }, []);

  const handleReset = useCallback(() => {
    resetAdTelemetry();
    setSnapshot(getAdTelemetrySnapshot());
    toast.success('Ad slot telemetry cleared');
  }, []);

  const handleExportCsv = useCallback(() => {
    const headers = ['Slot Format', 'Requests', 'Filled', 'Unfilled', 'Fill Rate (%)', 'Viewable (MRC)', 'Viewability (%)', 'Fallbacks'];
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
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `predictpro_ad_telemetry_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported ad slot telemetry as CSV');
  }, [snapshot]);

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
            Per-format local telemetry (MRC standard: &ge;50% visible for &ge;1s). Automated audit and preview hosts are excluded.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} className="h-8 gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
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
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={slots.length === 0}
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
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
      </CardContent>
    </Card>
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
        <AdSlotTelemetryCard />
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

      <AdSlotTelemetryCard />
    </div>
  );
}
