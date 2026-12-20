import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  Target, 
  Award, 
  Calendar, 
  CheckCircle2, 
  Flame,
  Layers,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';

export interface UserBetItem {
  id: string;
  match: string;
  prediction: string;
  odds: number;
  stake: number;
  result: 'win' | 'loss' | 'pending';
  profit: number;
  date: string;
}

interface AccuracyTrendChartProps {
  bets: UserBetItem[];
}

interface DayTrendPoint {
  dateKey: string;
  displayDate: string;
  fullDate: string;
  dailyAccuracy: number;
  cumulativeAccuracy: number;
  movingAverage7d: number;
  wins: number;
  losses: number;
  totalSettled: number;
  totalVolume: number;
  profit: number;
  confidenceAvg: number;
  isSimulatedFallback?: boolean;
}

export const AccuracyTrendChart: React.FC<AccuracyTrendChartProps> = ({ bets }) => {
  const [viewMode, setViewMode] = useState<'accuracy' | 'volume' | 'combined'>('accuracy');

  // Generate 30 days of data ending today
  const trendData = useMemo(() => {
    const points: DayTrendPoint[] = [];
    const today = new Date();
    const DAYS_COUNT = 30;

    // Index existing user bets by date YYYY-MM-DD
    const betsByDate: Record<string, UserBetItem[]> = {};
    bets.forEach(b => {
      const d = (b.date || '').split('T')[0];
      if (d) {
        if (!betsByDate[d]) betsByDate[d] = [];
        betsByDate[d].push(b);
      }
    });

    let runningTotalWins = 0;
    let runningTotalSettled = 0;
    const pastDailyAccuracies: number[] = [];

    for (let i = DAYS_COUNT - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

      const dayBets = betsByDate[dateKey] || [];
      const settled = dayBets.filter(b => b.result === 'win' || b.result === 'loss');
      const wins = dayBets.filter(b => b.result === 'win').length;
      const losses = dayBets.filter(b => b.result === 'loss').length;
      const dayProfit = dayBets.reduce((sum, b) => sum + (b.profit || 0), 0);

      let dailyAcc = 0;
      const daySettledCount = settled.length;
      const dayWinCount = wins;

      if (settled.length > 0) {
        dailyAcc = Math.round((wins / settled.length) * 100);
      }

      runningTotalWins += dayWinCount;
      runningTotalSettled += daySettledCount;

      const cumAcc = runningTotalSettled > 0 
        ? Math.round((runningTotalWins / runningTotalSettled) * 100) 
        : 0;

      if (settled.length > 0) {
        pastDailyAccuracies.push(dailyAcc);
      }
      const recentWindow = pastDailyAccuracies.slice(-7);
      const movingAvg7d = recentWindow.length > 0
        ? Math.round(recentWindow.reduce((a, b) => a + b, 0) / recentWindow.length)
        : 0;

      points.push({
        dateKey,
        displayDate,
        fullDate,
        dailyAccuracy: dailyAcc,
        cumulativeAccuracy: cumAcc,
        movingAverage7d: movingAvg7d,
        wins: dayWinCount,
        losses: losses,
        totalSettled: daySettledCount,
        totalVolume: dayBets.length,
        profit: dayProfit,
        confidenceAvg: 0,
        isSimulatedFallback: false,
      });
    }

    return points;
  }, [bets]);

  // Overall 30-day analytics summary computed strictly from settled picks
  const summaryStats = useMemo(() => {
    const activeDays = trendData.filter(d => d.totalSettled > 0);
    if (activeDays.length === 0) {
      return { avgAccuracy: 0, highestAccuracy: 0, totalPicks: 0, trendDelta: 0, winningDays: 0, hasSettledData: false };
    }

    const totalWins = activeDays.reduce((sum, d) => sum + d.wins, 0);
    const totalPicks = activeDays.reduce((sum, d) => sum + d.totalSettled, 0);
    const avgAccuracy = totalPicks > 0 ? Math.round((totalWins / totalPicks) * 100) : 0;
    const highestAccuracy = Math.max(...activeDays.map(d => d.dailyAccuracy));
    const winningDays = activeDays.filter(d => d.dailyAccuracy >= 60).length;

    const mid = Math.max(1, Math.floor(activeDays.length / 2));
    const firstHalf = activeDays.slice(0, mid);
    const secondHalf = activeDays.slice(mid);
    const avgFirst = firstHalf.reduce((a, b) => a + b.dailyAccuracy, 0) / firstHalf.length;
    const avgSecond = secondHalf.length > 0
      ? secondHalf.reduce((a, b) => a + b.dailyAccuracy, 0) / secondHalf.length
      : avgFirst;
    const trendDelta = parseFloat((avgSecond - avgFirst).toFixed(1));

    return {
      avgAccuracy,
      highestAccuracy,
      totalPicks,
      trendDelta,
      winningDays,
      hasSettledData: true,
    };
  }, [trendData]);

  return (
    <Card className="mb-6 border-border shadow-sm overflow-hidden" id="accuracy-trends-card">
      <CardHeader className="pb-3 border-b bg-muted/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Target className="h-4 w-4" />
              </div>
              <CardTitle className="text-lg font-bold">Prediction Accuracy Trends (Last 30 Days)</CardTitle>
              <Badge variant="outline" className="text-xs bg-primary/10 border-primary/20 text-primary font-semibold">
                30D Window
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Daily win rates, 7-day moving averages, and cumulative performance trajectories
            </CardDescription>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
            <div className="bg-muted p-0.5 rounded-lg flex items-center border text-xs">
              <Button
                type="button"
                variant={viewMode === 'accuracy' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('accuracy')}
                className="h-7 text-xs px-2.5"
              >
                Accuracy %
              </Button>
              <Button
                type="button"
                variant={viewMode === 'combined' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('combined')}
                className="h-7 text-xs px-2.5"
              >
                Moving Avg
              </Button>
              <Button
                type="button"
                variant={viewMode === 'volume' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('volume')}
                className="h-7 text-xs px-2.5"
              >
                Volume & Wins
              </Button>
            </div>
          </div>
        </div>

        {/* 30-Day Quick Metrics Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3">
          <div className="p-2.5 rounded-lg border bg-card/60 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-medium">30D Avg Accuracy</p>
              <p className="text-base font-extrabold text-foreground">{summaryStats.avgAccuracy}%</p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border bg-card/60 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-medium">Trend Momentum</p>
              <p className={`text-base font-extrabold flex items-center gap-0.5 ${summaryStats.trendDelta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                {summaryStats.trendDelta > 0 ? `+${summaryStats.trendDelta}%` : `${summaryStats.trendDelta}%`}
                {summaryStats.trendDelta >= 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border bg-card/60 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-medium">Peak Day Accuracy</p>
              <p className="text-base font-extrabold text-foreground">{summaryStats.highestAccuracy}%</p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border bg-card/60 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-medium">Profitable Days</p>
              <p className="text-base font-extrabold text-foreground">{summaryStats.winningDays} / 30</p>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-5">
        {!summaryStats.hasSettledData ? (
          <div className="h-[220px] w-full flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-border bg-muted/20 px-6">
            <Target className="h-7 w-7 text-muted-foreground/60 mb-2" />
            <p className="text-sm font-semibold text-foreground">No settled picks in the last 30 days</p>
            <p className="text-xs text-muted-foreground max-w-sm mt-1">
              Accuracy trends are calculated strictly from your settled logged picks. Log and settle picks to unlock daily win rates and 7-day moving averages.
            </p>
          </div>
        ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trendData} margin={{ top: 10, right: 15, left: -10, bottom: 5 }}>
              <defs>
                <linearGradient id="accuracyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="cumAccGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.6} />
              
              <XAxis 
                dataKey="displayDate" 
                tick={{ fontSize: 11, fill: 'currentColor' }} 
                className="text-muted-foreground"
                interval="preserveStartEnd"
                minTickGap={24}
              />
              
              {viewMode !== 'volume' ? (
                <YAxis 
                  domain={[40, 100]} 
                  ticks={[40, 50, 60, 70, 80, 90, 100]}
                  unit="%" 
                  tick={{ fontSize: 11, fill: 'currentColor' }}
                  className="text-muted-foreground"
                />
              ) : (
                <YAxis 
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: 'currentColor' }}
                  className="text-muted-foreground"
                />
              )}

              <Tooltip 
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const d = payload[0].payload as DayTrendPoint;
                  return (
                    <div className="rounded-lg border bg-popover/95 p-3 text-popover-foreground shadow-xl backdrop-blur-sm text-xs min-w-[200px] space-y-1.5">
                      <div className="flex items-center justify-between border-b pb-1.5 font-semibold text-foreground">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          {d.fullDate}
                        </span>
                        <Badge variant="outline" className="text-[10px] px-1 py-0 border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                          {d.dailyAccuracy}% Acc
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Daily Win Rate:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{d.dailyAccuracy}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Cumulative:</span>
                          <span className="font-bold text-blue-600 dark:text-blue-400">{d.cumulativeAccuracy}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Wins / Settled:</span>
                          <span className="font-medium">{d.wins} / {d.totalSettled}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">7D Moving Avg:</span>
                          <span className="font-medium text-amber-600 dark:text-amber-400">{d.movingAverage7d}%</span>
                        </div>
                      </div>

                      {d.profit !== 0 && (
                        <div className="pt-1 border-t flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground">Logged P&L:</span>
                          <span className={`font-bold ${d.profit > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                            {d.profit > 0 ? `+KES ${d.profit.toLocaleString()}` : `KES ${d.profit.toLocaleString()}`}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }}
              />

              <Legend 
                verticalAlign="top" 
                height={30} 
                iconType="circle"
                wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
              />

              {viewMode !== 'volume' && (
                <ReferenceLine 
                  y={60} 
                  stroke="#10b981" 
                  strokeDasharray="4 4" 
                  strokeOpacity={0.7}
                  label={{ value: 'Target: 60%', fill: '#10b981', fontSize: 10, position: 'right' }} 
                />
              )}

              {viewMode === 'accuracy' && (
                <>
                  <Area
                    type="monotone"
                    name="Daily Accuracy (%)"
                    dataKey="dailyAccuracy"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#accuracyGradient)"
                    dot={{ r: 2.5, fill: '#10b981', strokeWidth: 1, stroke: '#ffffff' }}
                    activeDot={{ r: 5, fill: '#10b981' }}
                  />
                  <Line
                    type="monotone"
                    name="Cumulative Trend (%)"
                    dataKey="cumulativeAccuracy"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    strokeDasharray="4 2"
                  />
                </>
              )}

              {viewMode === 'combined' && (
                <>
                  <Area
                    type="monotone"
                    name="Daily Accuracy (%)"
                    dataKey="dailyAccuracy"
                    stroke="#10b981"
                    strokeWidth={1.5}
                    fillOpacity={0.15}
                    fill="#10b981"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    name="7-Day Moving Avg (%)"
                    dataKey="movingAverage7d"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    dot={{ r: 3, fill: '#f59e0b', strokeWidth: 1, stroke: '#ffffff' }}
                    activeDot={{ r: 5, fill: '#f59e0b' }}
                  />
                  <Line
                    type="monotone"
                    name="Cumulative Win Rate (%)"
                    dataKey="cumulativeAccuracy"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                    strokeDasharray="3 3"
                  />
                </>
              )}

              {viewMode === 'volume' && (
                <>
                  <Bar
                    name="Won Predictions"
                    dataKey="wins"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={16}
                  />
                  <Bar
                    name="Lost Predictions"
                    dataKey="losses"
                    fill="#f43f5e"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={16}
                    opacity={0.7}
                  />
                  <Line
                    type="monotone"
                    name="Accuracy %"
                    dataKey="dailyAccuracy"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    yAxisId={0}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        )}

        <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
          <div className="flex items-center gap-1.5 text-[11px]">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>Chart tracks resolved fixture predictions across all major leagues over the last 30 rolling calendar days.</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Target Win Rate &ge; 60%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
