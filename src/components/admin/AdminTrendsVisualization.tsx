import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  LineChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Users,
  Target,
  Download,
  RefreshCw,
  Calendar,
  Award,
  BarChart3,
  Flame,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchRawDatabaseAnalyticsSnapshot,
  buildRealTrendsData,
  type DailyTrendPoint,
} from '@/services/realUserAnalyticsService';
import { subscribeToLiveUserPresence } from '@/services/realUserTelemetryService';

export type { DailyTrendPoint };

interface AdminTrendsVisualizationProps {
  className?: string;
  onViewPredictions?: () => void;
}

type ViewMode = 'dual' | 'dau' | 'accuracy';
type Timeframe = 7 | 14 | 30;

export function AdminTrendsVisualization({
  className = '',
  onViewPredictions,
}: AdminTrendsVisualizationProps) {
  const [data, setData] = useState<DailyTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<Timeframe>(30);
  const [viewMode, setViewMode] = useState<ViewMode>('dual');

  const loadTrendData = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await fetchRawDatabaseAnalyticsSnapshot();
      setData(buildRealTrendsData(snapshot));
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrendData();
    let cleanup: (() => void) | undefined;
    let active = true;

    subscribeToLiveUserPresence((snaps) => {
      if (!active || snaps.length === 0) return;
      setData((prev) => {
        if (prev.length === 0) return prev;
        const lastIdx = prev.length - 1;
        const updated = [...prev];
        updated[lastIdx] = {
          ...updated[lastIdx],
          activeUsers: Math.max(updated[lastIdx].activeUsers, snaps.length),
        };
        return updated;
      });
    })
      .then((unsub) => {
        if (active) cleanup = unsub;
        else unsub();
      })
      .catch(() => {});

    return () => {
      active = false;
      cleanup?.();
    };
  }, [loadTrendData]);

  const filteredData = useMemo(() => {
    return data.slice(-timeframe);
  }, [data, timeframe]);

  const stats = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        avgDau: 0,
        peakDau: 0,
        peakDauDate: '',
        avgAccuracy: 0,
        bestAccuracy: 0,
        totalEvaluated: 0,
        totalWon: 0,
      };
    }

    const totalUsers = filteredData.reduce((acc, p) => acc + p.activeUsers, 0);
    const avgDau = Math.round(totalUsers / filteredData.length);

    let peakDau = 0;
    let peakDauDate = '';
    let bestAccuracy = 0;
    let totalEvaluated = 0;
    let totalWon = 0;

    filteredData.forEach((p) => {
      if (p.activeUsers > peakDau) {
        peakDau = p.activeUsers;
        peakDauDate = `${p.weekday}, ${p.displayDate}`;
      }
      if (p.predictionsCount > 0 && p.accuracyRate > bestAccuracy) {
        bestAccuracy = p.accuracyRate;
      }
      totalEvaluated += p.predictionsCount;
      totalWon += p.predictionsWon;
    });

    const avgAccuracy =
      totalEvaluated > 0 ? Math.round((totalWon / totalEvaluated) * 1000) / 10 : 0;

    return {
      avgDau,
      peakDau,
      peakDauDate,
      avgAccuracy,
      bestAccuracy,
      totalEvaluated,
      totalWon,
    };
  }, [filteredData]);

  const hasAnySignal = stats.peakDau > 0 || stats.totalEvaluated > 0;

  const handleExportCSV = () => {
    if (data.length === 0) return;
    const headers = [
      'Date',
      'Weekday',
      'Active_Users_DAU',
      'Predictions_Total',
      'Predictions_Won',
      'Predictions_Lost',
      'Accuracy_Rate_Percent',
    ];
    const rows = data.map((d) => [
      d.date,
      d.weekday,
      d.activeUsers,
      d.predictionsCount,
      d.predictionsWon,
      d.predictionsLost,
      `${d.accuracyRate}%`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `predictpro_30day_trends_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('30-Day performance report exported as CSV');
  };

  return (
    <Card className={`overflow-hidden border-border/80 shadow-sm ${className}`}>
      <CardHeader className="pb-4 border-b border-border/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Daily Active Users &amp; Prediction Accuracy (Last 30 Days)
              </CardTitle>
              <Badge
                variant="outline"
                className="text-[10px] text-emerald-500 border-emerald-500/30 bg-emerald-500/5"
              >
                Verified Telemetry
              </Badge>
            </div>
            <CardDescription className="text-xs mt-1 text-muted-foreground">
              Exact daily active member/telemetry counts alongside settled prediction win rates from Supabase.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('dual')}
                className={`px-2.5 py-1 rounded-md transition-colors text-xs font-medium ${
                  viewMode === 'dual'
                    ? 'bg-background text-foreground shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Dual View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('dau')}
                className={`px-2.5 py-1 rounded-md transition-colors text-xs font-medium ${
                  viewMode === 'dau'
                    ? 'bg-background text-foreground shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                DAU Only
              </button>
              <button
                type="button"
                onClick={() => setViewMode('accuracy')}
                className={`px-2.5 py-1 rounded-md transition-colors text-xs font-medium ${
                  viewMode === 'accuracy'
                    ? 'bg-background text-foreground shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Accuracy Only
              </button>
            </div>

            <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
              {([7, 14, 30] as Timeframe[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeframe(t)}
                  className={`px-2.5 py-1 rounded-md transition-colors text-xs font-medium ${
                    timeframe === t
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t}D
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              disabled={data.length === 0}
              className="h-8 gap-1.5 text-xs"
              title="Download CSV report"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={loadTrendData}
              disabled={loading}
              className="h-8 w-8 p-0"
              title="Refresh visualization"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
          <div className="p-3 rounded-xl border bg-muted/20">
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Avg Daily Users</span>
              <Users className="h-3.5 w-3.5 text-violet-500" />
            </div>
            <div className="text-lg sm:text-xl font-bold mt-1 text-foreground font-mono tabular-nums">
              {stats.avgDau.toLocaleString()}
            </div>
            <div className="text-[10px] text-muted-foreground font-mono tabular-nums">
              Across {timeframe} days
            </div>
          </div>

          <div className="p-3 rounded-xl border bg-muted/20">
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Peak DAU Surge</span>
              <Flame className="h-3.5 w-3.5 text-amber-500" />
            </div>
            <div className="text-lg sm:text-xl font-bold mt-1 text-foreground font-mono tabular-nums">
              {stats.peakDau.toLocaleString()}
            </div>
            <div className="text-[10px] text-muted-foreground truncate" title={stats.peakDauDate}>
              {stats.peakDau > 0 ? stats.peakDauDate : 'No daily spikes yet'}
            </div>
          </div>

          <div className="p-3 rounded-xl border bg-muted/20">
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Settled Win Rate</span>
              <Target className="h-3.5 w-3.5 text-emerald-500" />
            </div>
            <div className="text-lg sm:text-xl font-bold mt-1 text-emerald-500 font-mono tabular-nums">
              {stats.avgAccuracy}%
            </div>
            <div className="text-[10px] text-muted-foreground">
              {stats.totalEvaluated > 0 ? 'Target benchmark: 80%' : 'Awaiting settled fixtures'}
            </div>
          </div>

          <div className="p-3 rounded-xl border bg-muted/20">
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Peak Day Accuracy</span>
              <Award className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="text-lg sm:text-xl font-bold mt-1 text-primary font-mono tabular-nums">
              {stats.bestAccuracy}%
            </div>
            <div className="text-[10px] text-muted-foreground font-mono tabular-nums">
              {stats.totalWon}/{stats.totalEvaluated} predictions won
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-4">
        {loading ? (
          <div className="h-[320px] flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
            <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            <span>Querying daily user activity and settled prediction records...</span>
          </div>
        ) : !hasAnySignal ? (
          <div className="h-[260px] flex flex-col items-center justify-center text-center gap-2 rounded-xl border border-dashed border-border/70 p-6">
            <BarChart3 className="h-8 w-8 text-muted-foreground/60" />
            <div className="text-sm font-semibold text-foreground">
              No daily user or settled prediction records in the last {timeframe} days
            </div>
            <p className="text-xs text-muted-foreground max-w-md">
              Charts populate automatically from live member activity, client telemetry heartbeats, and settled predictions in Supabase.
            </p>
          </div>
        ) : (
          <div className="w-full h-[320px] sm:h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              {viewMode === 'dual' ? (
                <ComposedChart
                  data={filteredData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="dauGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="dau"
                    orientation="left"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#8b5cf6' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`
                    }
                  />
                  <YAxis
                    yAxisId="acc"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#10b981' }}
                    tickLine={false}
                    axisLine={false}
                    unit="%"
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
                  <ReferenceLine
                    yAxisId="acc"
                    y={80}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Target (80%)',
                      position: 'insideTopRight',
                      fill: '#f59e0b',
                      fontSize: 10,
                      offset: 5,
                    }}
                  />
                  <Area
                    yAxisId="dau"
                    type="monotone"
                    dataKey="activeUsers"
                    name="Daily Active Users (DAU)"
                    fill="url(#dauGradient)"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                  />
                  <Line
                    yAxisId="acc"
                    type="monotone"
                    dataKey="accuracyRate"
                    name="Prediction Accuracy (%)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#10b981', strokeWidth: 1.5, stroke: '#ffffff' }}
                    activeDot={{ r: 5, fill: '#10b981' }}
                  />
                </ComposedChart>
              ) : viewMode === 'dau' ? (
                <AreaChart
                  data={filteredData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="dauOnlyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#8b5cf6' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`
                    }
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="activeUsers"
                    name="Daily Active Users (DAU)"
                    fill="url(#dauOnlyGradient)"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              ) : (
                <LineChart
                  data={filteredData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#10b981' }}
                    tickLine={false}
                    axisLine={false}
                    unit="%"
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine
                    y={80}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'AI Target (80%)',
                      position: 'insideTopRight',
                      fill: '#f59e0b',
                      fontSize: 10,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracyRate"
                    name="Prediction Accuracy (%)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#10b981', strokeWidth: 1.5, stroke: '#ffffff' }}
                    activeDot={{ r: 6, fill: '#10b981' }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-violet-500 inline-block" />
              Active Users (DAU)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
              Prediction Accuracy
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500 inline-block" />
              80% Benchmark
            </span>
          </div>

          {onViewPredictions && (
            <button
              type="button"
              onClick={onViewPredictions}
              className="text-primary hover:underline font-medium text-left sm:text-right"
            >
              Inspect individual prediction outcomes &rarr;
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface TooltipPayloadItem {
  name: string;
  value: number;
  dataKey: string;
  payload: DailyTrendPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;

  const item = payload[0].payload as DailyTrendPoint;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-border/80 bg-background/95 p-3.5 shadow-xl backdrop-blur-md text-xs space-y-2 min-w-[200px]">
      <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          <span>
            {item.weekday}, {item.displayDate}
          </span>
        </div>
        {item.isMatchdayPeak && (
          <Badge
            variant="outline"
            className="text-[9px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-500 border-amber-500/30"
          >
            Matchday
          </Badge>
        )}
      </div>

      <div className="space-y-1.5 pt-0.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground font-sans">
            <span className="h-2 w-2 rounded-full bg-violet-500" />
            Active Users (DAU):
          </span>
          <span className="font-bold text-foreground">{item.activeUsers.toLocaleString()}</span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground font-sans">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Accuracy Rate:
          </span>
          <span className="font-bold text-emerald-500">{item.accuracyRate}%</span>
        </div>

        <div className="flex items-center justify-between gap-4 text-[10px] text-muted-foreground pt-1 border-t border-border/30">
          <span className="font-sans">Evaluated Match Picks:</span>
          <span>
            <strong className="text-emerald-500">{item.predictionsWon}W</strong> -{' '}
            <strong className="text-rose-500">{item.predictionsLost}L</strong> (
            {item.predictionsCount} total)
          </span>
        </div>
      </div>
    </div>
  );
}
