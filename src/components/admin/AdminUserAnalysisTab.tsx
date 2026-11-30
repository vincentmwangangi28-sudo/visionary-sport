import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Users,
  Activity,
  TrendingUp,
  Smartphone,
  Crown,
  Download,
  RefreshCw,
  Search,
  Globe,
  BarChart3,
  Clock,
  CheckCircle2,
  Eye,
  Zap,
  Layers,
  Monitor,
  Apple,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { toast } from 'sonner';
import {
  fetchRawDatabaseAnalyticsSnapshot,
  buildRealUserAnalysis,
  type RawDatabaseAnalyticsSnapshot,
  type RealUserAnalysisBundle,
  type AnalyzedUserRecord,
  type UserRFMSegment,
} from '@/services/realUserAnalyticsService';
import {
  subscribeToLiveUserPresence,
  type LivePresenceSnapshot,
} from '@/services/realUserTelemetryService';

export type { UserRFMSegment, AnalyzedUserRecord };

export const AdminUserAnalysisTab: React.FC = () => {
  const [bundle, setBundle] = useState<RealUserAnalysisBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [segmentFilter, setSegmentFilter] = useState<
    'all' | 'champions' | 'live' | 'vip' | 'pwa' | 'at_risk'
  >('all');
  const [selectedUser, setSelectedUser] = useState<AnalyzedUserRecord | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  const rawSnapshotRef = useRef<RawDatabaseAnalyticsSnapshot | null>(null);
  const livePresenceRef = useRef<LivePresenceSnapshot[]>([]);

  const loadUserAnalysisData = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await fetchRawDatabaseAnalyticsSnapshot(livePresenceRef.current);
      rawSnapshotRef.current = snapshot;
      setBundle(buildRealUserAnalysis(snapshot));
      setLastRefreshedAt(new Date());
    } catch (err) {
      console.error('Error loading user analysis data:', err);
      toast.error('Failed to load real-time user analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUserAnalysisData();

    let cleanup: (() => void) | undefined;
    let active = true;

    subscribeToLiveUserPresence((snaps) => {
      if (!active) return;
      livePresenceRef.current = snaps;
      if (rawSnapshotRef.current) {
        const nextSnapshot = { ...rawSnapshotRef.current, livePresence: snaps };
        rawSnapshotRef.current = nextSnapshot;
        setBundle(buildRealUserAnalysis(nextSnapshot));
        setLastRefreshedAt(new Date());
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
  }, [loadUserAnalysisData]);

  const users = useMemo(() => bundle?.users ?? [], [bundle]);
  const activityVelocitySeries = useMemo(
    () => bundle?.activityVelocitySeries ?? [],
    [bundle]
  );
  const featureAdoptionData = useMemo(
    () => bundle?.featureAdoptionData ?? [],
    [bundle]
  );
  const cohortRows = useMemo(() => bundle?.cohortRows ?? [], [bundle]);

  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const nowMs = Date.now();

    const liveOnlineUsers = users.filter((u) => u.is_online_now).length;
    const liveGuestsCount = bundle?.liveGuestsCount ?? 0;
    const livePresenceCount = bundle?.livePresenceCount ?? 0;

    const dauCount = users.filter(
      (u) => nowMs - new Date(u.last_active_at).getTime() <= 24 * 3600 * 1000
    ).length;
    const wauCount = users.filter(
      (u) => nowMs - new Date(u.last_active_at).getTime() <= 7 * 24 * 3600 * 1000
    ).length;
    const mauCount = users.filter(
      (u) => nowMs - new Date(u.last_active_at).getTime() <= 30 * 24 * 3600 * 1000
    ).length;

    const stickinessRatio =
      mauCount > 0 ? Math.min(100, Math.round((dauCount / mauCount) * 100)) : 0;

    const newUsers7d = users.filter(
      (u) => nowMs - new Date(u.created_at).getTime() <= 7 * 24 * 3600 * 1000
    ).length;

    const vipUsersCount = users.filter(
      (u) => u.subscription_tier === 'vip' || u.subscription_tier === 'pro' || u.role === 'admin'
    ).length;
    const vipConversionRate =
      totalUsers > 0 ? Math.round((vipUsersCount / totalUsers) * 100) : 0;

    const pwaInstalledCount = users.filter((u) => u.pwa_installed).length;
    const pwaInstallRate =
      totalUsers > 0 ? Math.round((pwaInstalledCount / totalUsers) * 100) : 0;

    const avgEngagementScore =
      totalUsers > 0
        ? Math.round(users.reduce((acc, u) => acc + u.engagement_score, 0) / totalUsers)
        : 0;

    const avgVisitsPerUser =
      totalUsers > 0
        ? (users.reduce((acc, u) => acc + u.visit_count, 0) / totalUsers).toFixed(1)
        : '0.0';

    const engagedMultiVisitCount = users.filter(
      (u) => u.visit_count >= 3 || u.pwa_installed || u.predictions_viewed > 0
    ).length;

    const atRiskCount = users.filter((u) => u.rfm_segment === 'At-Risk / Dormant').length;
    const championsCount = users.filter(
      (u) => u.rfm_segment === 'Champion' || u.rfm_segment === 'Power Analyst'
    ).length;

    const androidCount = users.filter((u) => u.device_platform === 'android').length;
    const iosCount = users.filter((u) => u.device_platform === 'ios').length;
    const desktopCount = users.filter(
      (u) =>
        u.device_platform === 'windows' ||
        u.device_platform === 'mac' ||
        u.device_platform === 'linux' ||
        u.device_platform === 'desktop'
    ).length;

    const androidPct = totalUsers > 0 ? Math.round((androidCount / totalUsers) * 100) : 0;
    const iosPct = totalUsers > 0 ? Math.round((iosCount / totalUsers) * 100) : 0;
    const desktopPct = totalUsers > 0 ? Math.round((desktopCount / totalUsers) * 100) : 0;

    const totalTrackedVisitors = bundle?.totalTrackedVisitors ?? 0;

    return {
      totalUsers,
      liveOnlineUsers,
      liveGuestsCount,
      livePresenceCount,
      dauCount,
      wauCount,
      mauCount,
      stickinessRatio,
      newUsers7d,
      vipUsersCount,
      vipConversionRate,
      pwaInstalledCount,
      pwaInstallRate,
      avgEngagementScore,
      avgVisitsPerUser,
      engagedMultiVisitCount,
      atRiskCount,
      championsCount,
      androidCount,
      iosCount,
      desktopCount,
      androidPct,
      iosPct,
      desktopPct,
      totalTrackedVisitors,
    };
  }, [users, bundle]);

  const hasVelocityActivity = useMemo(
    () =>
      activityVelocitySeries.some(
        (d) => d.dau > 0 || d.returningPower > 0 || d.newSignups > 0
      ),
    [activityVelocitySeries]
  );

  const hasNonEmptyCohorts = useMemo(
    () => cohortRows.some((r) => r.cohortSize > 0),
    [cohortRows]
  );

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (segmentFilter === 'champions') {
        if (u.rfm_segment !== 'Champion' && u.rfm_segment !== 'Power Analyst') return false;
      } else if (segmentFilter === 'live') {
        if (!u.is_online_now) return false;
      } else if (segmentFilter === 'vip') {
        if (u.subscription_tier === 'free') return false;
      } else if (segmentFilter === 'pwa') {
        if (!u.pwa_installed) return false;
      } else if (segmentFilter === 'at_risk') {
        if (u.rfm_segment !== 'At-Risk / Dormant') return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.country.toLowerCase().includes(q) ||
          u.favorite_feature.toLowerCase().includes(q) ||
          u.rfm_segment.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [users, segmentFilter, searchQuery]);

  const handleExportUserAnalysisCSV = () => {
    try {
      const headers = [
        'User ID',
        'Full Name',
        'Email',
        'Role',
        'Tier',
        'RFM Segment',
        'Engagement Score (0-100)',
        'Total Visits',
        'Avg Session Mins',
        'Predictions Viewed',
        'Predictions Won',
        'Accas & Tips',
        'Total Spend (KES)',
        'Referrals',
        'Contest Entries',
        'PWA Installed',
        'Device OS',
        'Country',
        'Favorite Feature',
        'Coins Balance',
        'Last Active ISO',
      ];

      const rows = filteredUsers.map((u) => [
        u.id,
        `"${u.full_name.replace(/"/g, '""')}"`,
        u.email,
        u.role,
        u.subscription_tier.toUpperCase(),
        u.rfm_segment,
        u.engagement_score,
        u.visit_count,
        u.avg_session_minutes,
        u.predictions_viewed,
        u.predictions_won,
        u.accas_built,
        u.total_spend_kes,
        u.referrals_count,
        u.contest_entries_count,
        u.pwa_installed ? 'YES' : 'NO',
        u.device_platform.toUpperCase(),
        u.country,
        `"${u.favorite_feature}"`,
        u.coins,
        u.last_active_at,
      ]);

      const csvString = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `predictpro-user-analysis-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${filteredUsers.length} user behavioral profiles to CSV.`);
    } catch (error) {
      console.error('CSV export error:', error);
      toast.error('Failed to export User Analysis CSV.');
    }
  };

  const renderRetentionCell = (val: number | null) => {
    if (val === null) {
      return (
        <td className="px-3 py-2.5 text-center text-xs text-slate-600 font-mono tabular-nums">
          —
        </td>
      );
    }
    const bgClass =
      val >= 80
        ? 'bg-emerald-500/25 text-emerald-200 font-bold'
        : val >= 65
        ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
        : val >= 50
        ? 'bg-cyan-500/15 text-cyan-300'
        : 'bg-slate-800/80 text-slate-300';

    return (
      <td className={`px-3 py-2.5 text-center text-xs font-mono tabular-nums rounded ${bgClass}`}>
        {val}%
      </td>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div>
          <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Activity className="h-4 w-4" />
            <span>Multi-Table Telemetry · Realtime Presence · Cohort Retention</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
            User Analysis &amp; Behavioral Intelligence
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Exact RFM scoring, funnel progression, device OS distribution, and live WebSocket presence across all connected Supabase tables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-slate-400 font-mono tabular-nums mr-1">
            Synced {lastRefreshedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={loadUserAnalysisData}
            disabled={loading}
            className="border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </Button>
          <Button
            size="sm"
            onClick={handleExportUserAnalysisCSV}
            disabled={filteredUsers.length === 0}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Export Analysis CSV
          </Button>
        </div>
      </div>

      {/* 6 Executive User KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Registered Users</span>
              <Users className="h-4 w-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2 font-mono tabular-nums">
              {metrics.totalUsers.toLocaleString()}
            </div>
            <p className="text-[11px] text-emerald-400 mt-1 font-mono tabular-nums">
              {metrics.newUsers7d > 0 ? `+${metrics.newUsers7d}` : '0'} new in last 7d
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Live Sessions (Now)</span>
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="text-2xl font-bold text-emerald-400 mt-2 font-mono tabular-nums">
              {metrics.liveOnlineUsers + metrics.liveGuestsCount}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {metrics.livePresenceCount} WebSocket · {metrics.dauCount} DAU
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>DAU/MAU Stickiness</span>
              <TrendingUp className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2 font-mono tabular-nums">
              {metrics.stickinessRatio}%
            </div>
            <p className="text-[11px] text-cyan-400 mt-1 font-mono tabular-nums">
              Avg {metrics.avgVisitsPerUser} visits / user
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>VIP Conversion Rate</span>
              <Crown className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-amber-400 mt-2 font-mono tabular-nums">
              {metrics.vipConversionRate}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {metrics.vipUsersCount} VIP / Pro / Admin
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>PWA App Penetration</span>
              <Smartphone className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-purple-300 mt-2 font-mono tabular-nums">
              {metrics.pwaInstallRate}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {metrics.pwaInstalledCount} device installs
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/90 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Avg Engagement Index</span>
              <Zap className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white mt-2 font-mono tabular-nums">
              {metrics.avgEngagementScore}
              <span className="text-xs text-slate-500 font-normal"> / 100</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {metrics.championsCount} power · {metrics.atRiskCount} at-risk
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Funnel + 14-Day Activity Velocity Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 bg-slate-900/90 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              User Lifecycle Conversion Funnel
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Verified progression from tracked visitors &amp; telemetry to active VIP subscribers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              {
                stage: '1. Tracked Visitors & Telemetry Sessions',
                count: metrics.totalTrackedVisitors,
                pct: metrics.totalTrackedVisitors > 0 ? 100 : 0,
                barColor: 'bg-slate-500',
                subtext: `${metrics.liveGuestsCount} live guest(s) + recorded anonymous & member sessions`,
              },
              {
                stage: '2. Registered Accounts',
                count: metrics.totalUsers,
                pct:
                  metrics.totalTrackedVisitors > 0
                    ? Math.min(
                        100,
                        Math.round((metrics.totalUsers / metrics.totalTrackedVisitors) * 100)
                      )
                    : 0,
                barColor: 'bg-blue-500',
                subtext: 'Supabase profiles persisted via email or Google OAuth',
              },
              {
                stage: '3. Active Engaged (3+ Visits / PWA / Picks)',
                count: metrics.engagedMultiVisitCount,
                pct:
                  metrics.totalUsers > 0
                    ? Math.round((metrics.engagedMultiVisitCount / metrics.totalUsers) * 100)
                    : 0,
                barColor: 'bg-emerald-500',
                subtext: 'Members who unlocked predictions, entered contests, or installed PWA',
              },
              {
                stage: '4. Active VIP / Pro / Admin Tiers',
                count: metrics.vipUsersCount,
                pct: metrics.vipConversionRate,
                barColor: 'bg-amber-500',
                subtext: 'Verified active plans from Supabase subscriptions & user roles',
              },
            ].map((item) => (
              <div key={item.stage} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{item.stage}</span>
                  <span className="font-mono tabular-nums text-white font-bold">
                    {item.count.toLocaleString()}{' '}
                    <span className="text-slate-400 font-normal">({item.pct}%)</span>
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.barColor} rounded-full transition-all duration-500`}
                    style={{ width: `${item.pct > 0 ? Math.max(4, item.pct) : 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">{item.subtext}</p>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
              <span>Account → Engaged Activation Rate</span>
              <span className="font-mono tabular-nums font-bold text-emerald-400">
                {metrics.totalUsers > 0
                  ? Math.round((metrics.engagedMultiVisitCount / metrics.totalUsers) * 100)
                  : 0}
                %
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 bg-slate-900/90 border-slate-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-cyan-400" />
              14-Day User Activity &amp; Acquisition Velocity
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Exact Daily Active Users (DAU), Power Analysts, and New Signups across 14 days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!hasVelocityActivity ? (
              <div className="h-[260px] flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-lg p-6 text-xs text-slate-400">
                <BarChart3 className="h-7 w-7 text-slate-500 mb-2" />
                <p className="font-semibold text-slate-200">
                  No user activity or signups recorded in the past 14 days
                </p>
                <p className="mt-1 max-w-sm">
                  Counts update automatically from profile timestamps, telemetry heartbeats, and user picks.
                </p>
              </div>
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={activityVelocitySeries}
                    margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dauGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="powerGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                    <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#1e293b',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="dau"
                      name="Daily Active Users"
                      stroke="#10b981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#dauGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="returningPower"
                      name="Power Analysts & VIP"
                      stroke="#06b6d4"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#powerGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="newSignups"
                      name="New Signups"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fillOpacity={0.15}
                      fill="#f59e0b"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cohort Retention Matrix + Device/Feature Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 bg-slate-900/90 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-400" />
              Weekly Signup Cohort Retention Heatmap
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Real weekly retention measured across member registration dates and subsequent activity timestamps.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {!hasNonEmptyCohorts ? (
              <div className="py-12 text-center border border-dashed border-slate-800 rounded-lg px-4 text-xs text-slate-400">
                <Clock className="h-6 w-6 mx-auto mb-2 text-slate-500" />
                <p className="font-semibold text-slate-200">No weekly signup cohorts yet</p>
                <p className="mt-1">
                  Weekly retention percentages appear here as members register across consecutive Monday cohorts.
                </p>
              </div>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Signup Cohort</th>
                    <th className="py-2 px-2 text-right">Users</th>
                    <th className="py-2 px-2 text-center">W0</th>
                    <th className="py-2 px-2 text-center">W1</th>
                    <th className="py-2 px-2 text-center">W2</th>
                    <th className="py-2 px-2 text-center">W3</th>
                    <th className="py-2 px-2 text-center">W4</th>
                    <th className="py-2 px-2 text-center">W5</th>
                    <th className="py-2 px-2 text-center">W6</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {cohortRows.map((row) => (
                    <tr key={row.cohortLabel}>
                      <td className="py-2.5 pr-3 text-xs font-medium text-slate-200 whitespace-nowrap font-mono">
                        {row.cohortLabel}
                      </td>
                      <td className="py-2.5 px-2 text-right text-xs font-mono tabular-nums text-slate-400">
                        {row.cohortSize}
                      </td>
                      {renderRetentionCell(row.w0)}
                      {renderRetentionCell(row.w1)}
                      {renderRetentionCell(row.w2)}
                      {renderRetentionCell(row.w3)}
                      {renderRetentionCell(row.w4)}
                      {renderRetentionCell(row.w5)}
                      {renderRetentionCell(row.w6)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 bg-slate-900/90 border-slate-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-blue-400" />
              Platform OS &amp; Real Feature Adoption
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Captured browser/device OS distribution and observed user product usage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center justify-between">
                <span>Device &amp; Operating System Split</span>
                <span className="text-slate-400 font-mono tabular-nums">
                  {metrics.pwaInstallRate}% PWA Installed
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-slate-800/70 border border-slate-700/60 rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                    <Smartphone className="h-3.5 w-3.5" />
                    Android
                  </div>
                  <div className="text-lg font-bold text-white font-mono tabular-nums mt-1">
                    {metrics.androidPct}%
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {metrics.androidCount} users
                  </div>
                </div>

                <div className="bg-slate-800/70 border border-slate-700/60 rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-semibold">
                    <Apple className="h-3.5 w-3.5" />
                    iOS / iPhone
                  </div>
                  <div className="text-lg font-bold text-white font-mono tabular-nums mt-1">
                    {metrics.iosPct}%
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {metrics.iosCount} users
                  </div>
                </div>

                <div className="bg-slate-800/70 border border-slate-700/60 rounded-lg p-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-purple-400 font-semibold">
                    <Monitor className="h-3.5 w-3.5" />
                    Desktop
                  </div>
                  <div className="text-lg font-bold text-white font-mono tabular-nums mt-1">
                    {metrics.desktopPct}%
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {metrics.desktopCount} users
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Observed Feature Adoption
              </div>
              {featureAdoptionData.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-lg">
                  No feature usage telemetry captured yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {featureAdoptionData.slice(0, 5).map((f) => {
                    const pct =
                      metrics.totalUsers > 0
                        ? Math.min(100, Math.round((f.users / metrics.totalUsers) * 100))
                        : 0;
                    return (
                      <div key={f.feature} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200 truncate">{f.feature}</span>
                          <span className="text-slate-400 font-mono tabular-nums">
                            {f.users} {f.users === 1 ? 'user' : 'users'} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500/80 rounded-full"
                            style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Individual User Behavioral RFM Table */}
      <Card className="bg-slate-900/90 border-slate-800">
        <CardHeader className="pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-400" />
                Individual User Behavioral RFM Explorer ({filteredUsers.length})
              </CardTitle>
              <CardDescription className="text-xs text-slate-400 mt-0.5">
                Multi-table Recency, Frequency &amp; Spend analysis joined with live WebSocket presence.
              </CardDescription>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, country, feature..."
                className="pl-9 bg-slate-950/90 border-slate-800 text-xs text-white h-9"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3">
            {[
              { id: 'all', label: `All Users (${users.length})` },
              {
                id: 'champions',
                label: `Champions & Power (${metrics.championsCount})`,
              },
              { id: 'live', label: `Online Now (${metrics.liveOnlineUsers})` },
              { id: 'vip', label: `VIP / Pro (${metrics.vipUsersCount})` },
              { id: 'pwa', label: `App Installed (${metrics.pwaInstalledCount})` },
              { id: 'at_risk', label: `At-Risk / Dormant (${metrics.atRiskCount})` },
            ].map((tab) => {
              const active = segmentFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setSegmentFilter(
                      tab.id as 'all' | 'champions' | 'live' | 'vip' | 'pwa' | 'at_risk'
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-lg border border-slate-800 overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-950/80">
                <TableRow className="border-slate-800">
                  <TableHead className="text-xs text-slate-400">User &amp; Country</TableHead>
                  <TableHead className="text-xs text-slate-400">RFM Segment &amp; Tier</TableHead>
                  <TableHead className="text-xs text-slate-400">Engagement Index</TableHead>
                  <TableHead className="text-xs text-slate-400 text-right">
                    Sessions &amp; Picks
                  </TableHead>
                  <TableHead className="text-xs text-slate-400">Top Feature / Route</TableHead>
                  <TableHead className="text-xs text-slate-400">Device &amp; App</TableHead>
                  <TableHead className="text-xs text-slate-400">Last Active</TableHead>
                  <TableHead className="text-xs text-slate-400 text-right">Dossier</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow className="border-slate-800">
                    <TableCell colSpan={8} className="text-center py-10 text-xs text-slate-400">
                      <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-400" />
                      Querying Supabase tables &amp; Realtime Presence...
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.length === 0 ? (
                  <TableRow className="border-slate-800">
                    <TableCell colSpan={8} className="text-center py-10 text-sm text-slate-400">
                      {users.length === 0
                        ? 'No registered user profiles returned by Supabase yet.'
                        : 'No user behavioral records match the current filter criteria.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((u) => {
                    const scoreColor =
                      u.engagement_score >= 80
                        ? 'text-emerald-400'
                        : u.engagement_score >= 55
                        ? 'text-cyan-400'
                        : 'text-amber-400';

                    const barColor =
                      u.engagement_score >= 80
                        ? 'bg-emerald-500'
                        : u.engagement_score >= 55
                        ? 'bg-cyan-500'
                        : 'bg-amber-500';

                    return (
                      <TableRow
                        key={u.id}
                        className="border-slate-800/80 hover:bg-slate-800/40 transition-colors"
                      >
                        <TableCell className="py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative">
                              <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-emerald-400">
                                {u.full_name.slice(0, 2).toUpperCase()}
                              </div>
                              {u.is_online_now && (
                                <span
                                  title="Online now"
                                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900"
                                />
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <span>{u.full_name}</span>
                                {u.role === 'admin' && (
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {u.email} · {u.country}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-3">
                          <div className="text-xs font-semibold text-slate-200">
                            {u.rfm_segment}
                          </div>
                          <div className="text-[11px] text-slate-400 uppercase tracking-wider font-mono tabular-nums">
                            {u.subscription_tier.toUpperCase()} · {u.coins.toLocaleString()} coins
                          </div>
                        </TableCell>

                        <TableCell className="py-3">
                          <div className="w-28 space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                              <span className={`font-bold ${scoreColor}`}>
                                {u.engagement_score}/100
                              </span>
                              <span className="text-[10px] text-slate-400">
                                ~{u.avg_session_minutes}m
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${barColor} rounded-full`}
                                style={{ width: `${u.engagement_score}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-3 text-right font-mono tabular-nums">
                          <div className="text-xs font-bold text-white">
                            {u.visit_count} {u.visit_count === 1 ? 'visit' : 'visits'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {u.predictions_viewed} picks · KES {u.total_spend_kes.toLocaleString()}
                          </div>
                        </TableCell>

                        <TableCell className="py-3">
                          <div className="text-xs text-slate-300">{u.favorite_feature}</div>
                          {u.live_route && (
                            <div className="text-[10px] font-mono text-emerald-400">
                              Live on {u.live_route}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="py-3">
                          <div className="text-xs text-slate-200 capitalize">
                            {u.device_platform}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {u.pwa_installed ? (
                              <span className="text-emerald-400">PWA Installed</span>
                            ) : (
                              <span>Web Browser</span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-3">
                          <div className="text-xs font-mono tabular-nums text-slate-300">
                            {u.is_online_now ? (
                              <span className="text-emerald-400 font-semibold">Active Now</span>
                            ) : (
                              new Date(u.last_active_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            Joined{' '}
                            {new Date(u.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        </TableCell>

                        <TableCell className="py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedUser(u)}
                            className="h-7 px-2.5 text-xs text-emerald-400 hover:text-emerald-300 hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Inspect
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Individual User Behavioral Dossier Modal */}
      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-lg">
          {selectedUser && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <span>{selectedUser.full_name}</span>
                  <span className="text-xs font-mono uppercase text-emerald-400">
                    · {selectedUser.rfm_segment}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-400">
                  {selectedUser.email} · {selectedUser.country} ·{' '}
                  {selectedUser.device_platform.toUpperCase()}
                  {selectedUser.live_route ? ` · Live on ${selectedUser.live_route}` : ''}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3">
                    <div className="text-[11px] text-slate-400">Engagement Score</div>
                    <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-0.5">
                      {selectedUser.engagement_score}/100
                    </div>
                  </div>
                  <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3">
                    <div className="text-[11px] text-slate-400">Total Visits</div>
                    <div className="text-xl font-bold text-white font-mono tabular-nums mt-0.5">
                      {selectedUser.visit_count}
                    </div>
                  </div>
                  <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-3">
                    <div className="text-[11px] text-slate-400">Total Spend</div>
                    <div className="text-xl font-bold text-cyan-400 font-mono tabular-nums mt-0.5">
                      KES {selectedUser.total_spend_kes.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Primary Feature Affinity</span>
                    <span className="font-semibold text-white">
                      {selectedUser.favorite_feature}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Predictions Tracked / Won</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {selectedUser.predictions_won} won / {selectedUser.predictions_viewed} tracked
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Contests, Community Tips &amp; Spins</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {selectedUser.contest_entries_count} contests ·{' '}
                      {selectedUser.community_tips_count} tips · {selectedUser.spin_count} spins
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Verified Referrals</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {selectedUser.referrals_count} invited
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">PWA Native App Status</span>
                    <span className="font-semibold text-emerald-400">
                      {selectedUser.pwa_installed ? 'Installed on Device' : 'Web Browser Only'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Subscription &amp; Coin Balance</span>
                    <span className="font-mono tabular-nums text-amber-400">
                      {selectedUser.subscription_tier.toUpperCase()} ·{' '}
                      {selectedUser.coins.toLocaleString()} Coins
                    </span>
                  </div>
                </div>

                <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-lg p-3 text-xs text-emerald-200 flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-emerald-300">
                      Recommended Lifecycle Action
                    </div>
                    <p className="text-slate-300 mt-0.5">
                      {selectedUser.rfm_segment === 'At-Risk / Dormant'
                        ? 'Send weekend matchday banker alert or bonus coin voucher to reactivate session streak.'
                        : selectedUser.subscription_tier === 'free' &&
                          selectedUser.engagement_score >= 60
                        ? 'High-intent active analyst — prime candidate for VIP Jackpot or Acca Pro upgrade.'
                        : 'High-retention member — maintain live match alerts and weekly acca slip continuity.'}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUserAnalysisTab;
