import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import {
  UserPlus,
  Activity,
  Flame,
  TrendingUp,
  Download,
  RefreshCw,
  BarChart3,
  Layers,
  Trophy,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchRawDatabaseAnalyticsSnapshot,
  buildRealAnalyticsSummary,
  type RawDatabaseAnalyticsSnapshot,
  type DailyRegistrationSessionPoint,
  type BettingMarketTrend,
  type LeagueBettingVolume,
} from '@/services/realUserAnalyticsService';
import {
  subscribeToLiveUserPresence,
  type LivePresenceSnapshot,
} from '@/services/realUserTelemetryService';

export type { DailyRegistrationSessionPoint, BettingMarketTrend, LeagueBettingVolume };

interface AdminAnalyticsSummaryProps {
  className?: string;
  onNavigateTab?: (tab: string) => void;
}

type Timeframe = 7 | 14 | 30;
type ActiveChartTab = 'registrations-sessions' | 'betting-markets' | 'league-trends';

export const AdminAnalyticsSummary: React.FC<AdminAnalyticsSummaryProps> = ({
  className = '',
  onNavigateTab,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>(14);
  const [activeChartTab, setActiveChartTab] = useState<ActiveChartTab>('registrations-sessions');
  const [loading, setLoading] = useState<boolean>(true);
  const [dailySeries, setDailySeries] = useState<DailyRegistrationSessionPoint[]>([]);
  const [marketTrends, setMarketTrends] = useState<BettingMarketTrend[]>([]);
  const [leagueTrends, setLeagueTrends] = useState<LeagueBettingVolume[]>([]);
  const [liveSessionCount, setLiveSessionCount] = useState<number>(0);
  const [connectedTables, setConnectedTables] = useState<string[]>([]);
  const [lastSynced, setLastSynced] = useState<Date>(new Date());

  const rawSnapshotRef = useRef<RawDatabaseAnalyticsSnapshot | null>(null);
  const livePresenceRef = useRef<LivePresenceSnapshot[]>([]);

  const applyBundle = useCallback((snapshot: RawDatabaseAnalyticsSnapshot) => {
    const bundle = buildRealAnalyticsSummary(snapshot);
    setDailySeries(bundle.dailySeries);
    setMarketTrends(bundle.marketTrends);
    setLeagueTrends(bundle.leagueTrends);
    setLiveSessionCount(bundle.liveSessionCount);
    setConnectedTables(bundle.connectedTables);
    setLastSynced(new Date());
  }, []);

  const fetchAnalyticsSummary = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await fetchRawDatabaseAnalyticsSnapshot(livePresenceRef.current);
      rawSnapshotRef.current = snapshot;
      applyBundle(snapshot);
    } catch (err) {
      console.error('Failed to load AdminAnalyticsSummary:', err);
    } finally {
      setLoading(false);
    }
  }, [applyBundle]);

  useEffect(() => {
    fetchAnalyticsSummary();
    let cleanup: (() => void) | undefined;
    let active = true;

    subscribeToLiveUserPresence((snaps) => {
      if (!active) return;
      livePresenceRef.current = snaps;
      if (rawSnapshotRef.current) {
        const updated = { ...rawSnapshotRef.current, livePresence: snaps };
        rawSnapshotRef.current = updated;
        applyBundle(updated);
      } else {
        setLiveSessionCount(snaps.length);
      }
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
  }, [fetchAnalyticsSummary, applyBundle]);

  const filteredSeries = useMemo(() => {
    return dailySeries.slice(-timeframe);
  }, [dailySeries, timeframe]);

  const summaryKPIs = useMemo(() => {
    const totalNewRegistrations = filteredSeries.reduce(
      (acc, d) => acc + d.newRegistrations,
      0
    );
    const totalActiveSessions = filteredSeries.reduce(
      (acc, d) => acc + d.activeSessions,
      0
    );
    const avgDailySessions =
      filteredSeries.length > 0
        ? Math.round(totalActiveSessions / filteredSeries.length)
        : 0;
    const totalBetsTracked = filteredSeries.reduce((acc, d) => acc + d.betsTracked, 0);
    const topMarket = marketTrends[0] || null;
    const avgDailyRegistrations =
      filteredSeries.length > 0
        ? (totalNewRegistrations / timeframe).toFixed(1)
        : '0.0';

    return {
      totalNewRegistrations,
      avgDailyRegistrations,
      totalActiveSessions,
      avgDailySessions,
      totalBetsTracked,
      topMarket,
    };
  }, [filteredSeries, marketTrends, timeframe]);

  const hasRegistrationActivity =
    summaryKPIs.totalNewRegistrations > 0 ||
    summaryKPIs.totalActiveSessions > 0 ||
    summaryKPIs.totalBetsTracked > 0;

  const handleExportAnalyticsCSV = () => {
    try {
      const headers = [
        'Date',
        'Weekday',
        'New_User_Registrations',
        'Active_User_Sessions',
        'VIP_Conversions',
        'Bet_Slips_Tracked',
        'Matchday_Peak',
      ];
      const rows = filteredSeries.map((d) => [
        d.date,
        d.weekday,
        d.newRegistrations,
        d.activeSessions,
        d.vipConversions,
        d.betsTracked,
        d.isMatchdayPeak ? 'YES' : 'NO',
      ]);

      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `predictpro-analytics-summary-${timeframe}d-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${timeframe}-day Analytics Summary to CSV.`);
    } catch (err) {
      console.error('Export error:', err);
      toast.error('Could not export Analytics Summary CSV.');
    }
  };

  return (
    <Card className={`border-slate-800 bg-slate-900/90 shadow-lg overflow-hidden ${className}`}>
      <CardHeader className="pb-4 border-b border-slate-800/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Supabase Live Telemetry · Realtime Presence</span>
            </div>
            <CardTitle className="text-lg sm:text-xl font-bold text-white mt-1">
              Analytics Summary: Registrations, Sessions &amp; Betting Trends
            </CardTitle>
            <CardDescription className="text-xs text-slate-400 mt-0.5">
              Verified counts of new user signups, active sessions, and betting market picks across PredictPro.guru.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950/80 p-0.5">
              {([7, 14, 30] as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    timeframe === tf
                      ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tf}D
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportAnalyticsCSV}
              disabled={filteredSeries.length === 0}
              className="h-8 text-xs border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchAnalyticsSummary}
              disabled={loading}
              className="h-8 w-8 p-0 border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200"
              title="Sync with Supabase"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>New Registrations ({timeframe}d)</span>
              <UserPlus className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums mt-1.5">
              {summaryKPIs.totalNewRegistrations > 0
                ? `+${summaryKPIs.totalNewRegistrations.toLocaleString()}`
                : '0'}
            </div>
            <div className="text-[11px] text-emerald-400 font-mono tabular-nums mt-0.5">
              {summaryKPIs.avgDailyRegistrations}/day signup velocity
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Active Sessions ({timeframe}d)</span>
              <Activity className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums mt-1.5">
              {summaryKPIs.totalActiveSessions.toLocaleString()}
            </div>
            <div className="text-[11px] text-cyan-400 font-mono tabular-nums mt-0.5">
              {liveSessionCount} live now · {summaryKPIs.avgDailySessions.toLocaleString()} avg/day
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Most Popular Market</span>
              <Flame className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-lg sm:text-xl font-bold text-amber-400 mt-1.5 truncate">
              {summaryKPIs.topMarket ? summaryKPIs.topMarket.shortName : 'None yet'}
            </div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
              {summaryKPIs.topMarket
                ? `${summaryKPIs.topMarket.sharePercent}% share · ${summaryKPIs.topMarket.winRatePercent}% won`
                : '0 recorded picks'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>User Picks &amp; Tips Tracked</span>
              <TrendingUp className="h-4 w-4 text-violet-400" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white font-mono tabular-nums mt-1.5">
              {summaryKPIs.totalBetsTracked.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
              Synced {lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3">
          {[
            {
              id: 'registrations-sessions',
              label: '1. Registrations & Active Sessions',
              icon: Activity,
            },
            {
              id: 'betting-markets',
              label: '2. Popular Betting Markets & Win Rates',
              icon: Layers,
            },
            {
              id: 'league-trends',
              label: '3. Top Leagues by Pick Volume',
              icon: Trophy,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeChartTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveChartTab(tab.id as ActiveChartTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-6">
        {loading ? (
          <div className="h-[320px] flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
            <RefreshCw className="h-6 w-6 animate-spin text-emerald-400" />
            <span>Querying Supabase profiles, user predictions, telemetry, and subscriptions...</span>
          </div>
        ) : activeChartTab === 'registrations-sessions' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    New User Registrations vs. Active Sessions ({timeframe} Days)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Left axis: Daily Active Users (Area) · Right axis: New Signups &amp; VIP Upgrades (Bars/Line)
                  </p>
                </div>
              </div>

              {!hasRegistrationActivity ? (
                <div className="h-[300px] flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-lg p-6 text-xs text-slate-400">
                  <Activity className="h-7 w-7 text-slate-500 mb-2" />
                  <p className="font-semibold text-slate-200">
                    No registrations or tracked sessions in the last {timeframe} days
                  </p>
                  <p className="mt-1 max-w-sm">
                    Real registrations, telemetry heartbeats, and VIP conversions will render here automatically.
                  </p>
                </div>
              ) : (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={filteredSeries}
                      margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="activeSessionsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="displayDate" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis
                        yAxisId="sessions"
                        orientation="left"
                        allowDecimals={false}
                        stroke="#06b6d4"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        yAxisId="regs"
                        orientation="right"
                        allowDecimals={false}
                        stroke="#10b981"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip content={<RegistrationSessionTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Area
                        yAxisId="sessions"
                        type="monotone"
                        dataKey="activeSessions"
                        name="Active Sessions"
                        stroke="#06b6d4"
                        strokeWidth={2.2}
                        fillOpacity={1}
                        fill="url(#activeSessionsGrad)"
                      />
                      <Bar
                        yAxisId="regs"
                        dataKey="newRegistrations"
                        name="New User Registrations"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                        barSize={18}
                      />
                      <Line
                        yAxisId="regs"
                        type="monotone"
                        dataKey="vipConversions"
                        name="VIP Upgrades"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#f59e0b' }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-amber-400" />
                  Popular Betting Trends
                </h3>
                <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                  By Pick Share
                </span>
              </div>

              {marketTrends.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-lg px-3">
                  No market selections recorded yet across predictions or user picks.
                </div>
              ) : (
                <div className="space-y-3">
                  {marketTrends.slice(0, 5).map((m) => (
                    <div key={m.market} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200 truncate">{m.shortName}</span>
                        <span className="font-mono tabular-nums text-slate-300">
                          <strong className="text-white">{m.sharePercent}%</strong> ·{' '}
                          <span className="text-emerald-400">{m.winRatePercent}% won</span>
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${m.sharePercent > 0 ? Math.max(4, m.sharePercent) : 0}%`,
                            backgroundColor: m.color,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono tabular-nums">
                        <span>{m.selectionsCount.toLocaleString()} selections</span>
                        <span>{m.avgOdds > 0 ? `Avg Odds ${m.avgOdds.toFixed(2)}` : 'Odds N/A'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {onNavigateTab && (
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('user-analysis')}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                  >
                    Open Full User Cohort Analysis &rarr;
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : activeChartTab === 'betting-markets' ? (
          marketTrends.length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-xl p-6 text-xs text-slate-400">
              <Layers className="h-7 w-7 text-slate-500 mb-2" />
              <p className="font-semibold text-slate-200">No betting market selections in database</p>
              <p className="mt-1">
                Market shares and settled win rates populate once match predictions or user tips exist.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
                <h3 className="text-sm font-bold text-white mb-1">
                  Betting Market Popularity &amp; Selection Volume
                </h3>
                <p className="text-xs text-slate-400 mb-3">
                  Real distribution of user picks, community tips, and match predictions.
                </p>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={marketTrends}
                      margin={{ top: 10, right: 12, left: -12, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="shortName" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis
                        allowDecimals={false}
                        stroke="#64748b"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#1e293b',
                          borderRadius: '8px',
                          fontSize: '12px',
                          color: '#f8fafc',
                        }}
                      />
                      <Bar dataKey="selectionsCount" name="Total Selections" radius={[6, 6, 0, 0]}>
                        {marketTrends.map((entry) => (
                          <Cell key={entry.market} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Market Conversion &amp; Historical Accuracy
                </h3>
                <div className="divide-y divide-slate-800/70">
                  {marketTrends.map((m) => (
                    <div
                      key={m.market}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: m.color }}
                          />
                          <span>{m.market}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                          {m.selectionsCount.toLocaleString()} picks ·{' '}
                          {m.avgOdds > 0 ? `Avg ${m.avgOdds.toFixed(2)} odds` : 'Odds N/A'}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-emerald-400 font-bold">{m.winRatePercent}% Won</div>
                        <div className="text-[11px] text-slate-400">{m.sharePercent}% share</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        ) : leagueTrends.length === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-xl p-6 text-xs text-slate-400">
            <Trophy className="h-7 w-7 text-slate-500 mb-2" />
            <p className="font-semibold text-slate-200">No league volume recorded yet</p>
            <p className="mt-1">
              League breakdowns populate from tracked fixtures, user predictions, and competition history.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4">
              <h3 className="text-sm font-bold text-white mb-1">
                Top Football Leagues by Pick &amp; Fixture Volume
              </h3>
              <p className="text-xs text-slate-400 mb-3">
                Competitions generating the highest recorded user and model activity.
              </p>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={leagueTrends}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" allowDecimals={false} stroke="#64748b" fontSize={11} />
                    <YAxis
                      dataKey="league"
                      type="category"
                      stroke="#cbd5e1"
                      fontSize={11}
                      width={145}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#1e293b',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar
                      dataKey="slipInclusions"
                      name="Total Picks & Fixtures"
                      fill="#10b981"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Competition Breakdown &amp; Preferred Markets
              </h3>
              <div className="divide-y divide-slate-800/70">
                {leagueTrends.map((lg) => (
                  <div
                    key={lg.league}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{lg.league}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Top Market: <span className="text-emerald-400">{lg.popularMarket}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="font-bold text-white">
                        {lg.slipInclusions.toLocaleString()} picks
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {lg.matchesTracked} fixtures analyzed
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Connected to Supabase ({connectedTables.join(', ') || 'profiles, predictions, subscriptions'}) + Realtime Presence
            </span>
          </div>
          {onNavigateTab && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('predictions')}
                className="text-cyan-400 hover:underline font-medium cursor-pointer"
              >
                Manage Match Predictions &rarr;
              </button>
              <span className="text-slate-600">·</span>
              <button
                type="button"
                onClick={() => onNavigateTab('users')}
                className="text-emerald-400 hover:underline font-medium cursor-pointer"
              >
                Manage Users &amp; Coins &rarr;
              </button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyRegistrationSessionPoint }>;
}

function RegistrationSessionTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950/95 p-3.5 shadow-xl text-xs space-y-2 min-w-[210px]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-white">
          <Calendar className="h-3.5 w-3.5 text-emerald-400" />
          <span>
            {item.weekday}, {item.displayDate}
          </span>
        </div>
        {item.isMatchdayPeak && (
          <span className="text-[10px] font-semibold text-amber-400">Matchday</span>
        )}
      </div>

      <div className="space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400 font-sans">Active Sessions:</span>
          <span className="font-bold text-cyan-400">{item.activeSessions.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400 font-sans">New Registrations:</span>
          <span className="font-bold text-emerald-400">
            {item.newRegistrations > 0 ? `+${item.newRegistrations}` : '0'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400 font-sans">VIP Conversions:</span>
          <span className="font-bold text-amber-400">{item.vipConversions}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800 text-[11px]">
          <span className="text-slate-400 font-sans">Picks &amp; Tips:</span>
          <span className="text-slate-200">{item.betsTracked.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

export default AdminAnalyticsSummary;
