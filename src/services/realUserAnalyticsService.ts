import { supabase } from '@/integrations/supabase/client';
import { PRIMARY_ADMIN_EMAIL } from '@/hooks/useAdmin';
import type { DevicePlatform } from '@/hooks/usePWAInstall';
import type { LivePresenceSnapshot } from '@/services/realUserTelemetryService';

export type UserRFMSegment =
  | 'Champion'
  | 'Power Analyst'
  | 'Engaged Member'
  | 'New Explorer'
  | 'At-Risk / Dormant';

export interface AnalyzedUserRecord {
  id: string;
  email: string;
  full_name: string;
  role: string;
  coins: number;
  subscription_tier: 'free' | 'vip' | 'pro' | 'admin';
  subscription_status: 'active' | 'expired' | 'none';
  visit_count: number;
  pwa_installed: boolean;
  device_platform: DevicePlatform | 'unknown';
  country: string;
  favorite_feature: string;
  avg_session_minutes: number;
  predictions_viewed: number;
  predictions_won: number;
  accas_built: number;
  total_spend_kes: number;
  referrals_count: number;
  contest_entries_count: number;
  community_tips_count: number;
  spin_count: number;
  engagement_score: number;
  rfm_segment: UserRFMSegment;
  created_at: string;
  last_active_at: string;
  is_online_now: boolean;
  live_route?: string;
}

export interface CohortWeekRow {
  cohortLabel: string;
  cohortSize: number;
  w0: number | null;
  w1: number | null;
  w2: number | null;
  w3: number | null;
  w4: number | null;
  w5: number | null;
  w6: number | null;
}

export interface ActivityVelocityPoint {
  date: string;
  dau: number;
  returningPower: number;
  newSignups: number;
}

export interface RealUserAnalysisBundle {
  users: AnalyzedUserRecord[];
  liveGuestsCount: number;
  totalTrackedVisitors: number;
  livePresenceCount: number;
  activityVelocitySeries: ActivityVelocityPoint[];
  featureAdoptionData: Array<{ feature: string; users: number }>;
  cohortRows: CohortWeekRow[];
  connectedTables: string[];
}

export interface DailyRegistrationSessionPoint {
  date: string;
  displayDate: string;
  weekday: string;
  newRegistrations: number;
  activeSessions: number;
  vipConversions: number;
  betsTracked: number;
  isMatchdayPeak: boolean;
}

export interface BettingMarketTrend {
  market: string;
  shortName: string;
  selectionsCount: number;
  sharePercent: number;
  winRatePercent: number;
  avgOdds: number;
  color: string;
}

export interface LeagueBettingVolume {
  league: string;
  matchesTracked: number;
  slipInclusions: number;
  popularMarket: string;
}

export interface RealAnalyticsSummaryBundle {
  dailySeries: DailyRegistrationSessionPoint[];
  marketTrends: BettingMarketTrend[];
  leagueTrends: LeagueBettingVolume[];
  liveSessionCount: number;
  connectedTables: string[];
}

export interface DailyTrendPoint {
  date: string;
  displayDate: string;
  weekday: string;
  activeUsers: number;
  predictionsCount: number;
  predictionsWon: number;
  predictionsLost: number;
  accuracyRate: number;
  isMatchdayPeak: boolean;
}

export interface RawDatabaseAnalyticsSnapshot {
  profiles: Array<{
    id: string;
    email: string;
    full_name: string | null;
    coins: number;
    created_at: string;
    updated_at: string;
  }>;
  subscriptions: Array<{
    user_id: string;
    plan: string;
    status: string;
    price_kes: number;
    created_at: string;
  }>;
  transactions: Array<{
    user_id: string;
    amount: number;
    status: string | null;
    type: string;
    created_at: string;
  }>;
  userPredictions: Array<{
    user_id: string;
    prediction_id: string;
    user_choice: string;
    is_correct: boolean | null;
    created_at: string;
  }>;
  predictionsUnlocked: Array<{
    user_id: string;
    prediction_id: string;
    coins_spent: number;
    created_at: string;
  }>;
  predictionsHistory: Array<{
    user_id: string;
    is_correct: boolean | null;
    competition: string | null;
    prediction: string;
    created_at: string;
  }>;
  referrals: Array<{
    referrer_id: string;
    referred_id: string;
    created_at: string;
  }>;
  contestEntries: Array<{
    user_id: string;
    score: number;
    created_at: string;
  }>;
  spinEntries: Array<{
    user_id: string;
    spun_at: string;
  }>;
  communityTips: Array<{
    id: string;
    user_id: string;
    prediction: string;
    odds: number | null;
    result: string | null;
    likes: number | null;
    created_at: string | null;
  }>;
  userRoles: Array<{
    user_id: string;
    role: string;
  }>;
  telemetrySessions: Array<{
    visitor_key: string;
    user_id: string | null;
    visit_count: number;
    pwa_installed: boolean;
    device_platform: string;
    country: string | null;
    favorite_feature: string | null;
    last_route: string | null;
    features_used: Record<string, number> | null;
    first_seen_at: string;
    last_seen_at: string;
  }>;
  predictions: Array<{
    id: string;
    league: string;
    prediction: string;
    result: string | null;
    confidence: number;
    match_date: string;
    created_at: string;
  }>;
  livePresence: LivePresenceSnapshot[];
  nowMs?: number;
}

const MARKET_COLORS = [
  '#10b981',
  '#06b6d4',
  '#8b5cf6',
  '#f59e0b',
  '#3b82f6',
  '#ec4899',
  '#14b8a6',
];

export function classifyPredictionMarket(predictionText: string): string {
  const norm = (predictionText || '').toLowerCase();
  if (norm.includes('over 2.5') || norm.includes('o2.5') || norm.includes('under 2.5')) {
    return 'Over / Under 2.5 Goals';
  }
  if (norm.includes('btts') || norm.includes('both teams') || norm.includes('gg')) {
    return 'BTTS (Both Teams To Score)';
  }
  if (norm.includes('1x') || norm.includes('x2') || norm.includes('double chance') || norm.includes('12')) {
    return 'Double Chance (1X / X2)';
  }
  if (norm.includes('over 1.5') || norm.includes('o1.5')) {
    return 'Over 1.5 Goals Banker';
  }
  if (norm.includes('score') || norm.includes('ht/ft') || /\d+\s*-\s*\d+/.test(norm)) {
    return 'Correct Score & HT/FT';
  }
  if (norm.includes('acca') || norm.includes('multi')) {
    return 'Weekly Long Bet Acca';
  }
  return '1X2 Match Winner (Home/Away)';
}

function getShortMarketName(fullMarket: string): string {
  switch (fullMarket) {
    case '1X2 Match Winner (Home/Away)':
      return '1X2 Winner';
    case 'Over / Under 2.5 Goals':
      return 'Over 2.5 Goals';
    case 'BTTS (Both Teams To Score)':
      return 'BTTS / GG';
    case 'Double Chance (1X / X2)':
      return 'Double Chance';
    case 'Over 1.5 Goals Banker':
      return 'Over 1.5 Goals';
    case 'Correct Score & HT/FT':
      return 'Correct Score';
    case 'Weekly Long Bet Acca':
      return 'Weekly Acca';
    default:
      return fullMarket;
  }
}

export function computeRealEngagementAndSegment(params: {
  visitCount: number;
  pwaInstalled: boolean;
  isPaidOrAdmin: boolean;
  daysSinceActive: number;
  totalActions: number;
  totalSpendKes: number;
}): { score: number; segment: UserRFMSegment } {
  const { visitCount, pwaInstalled, isPaidOrAdmin, daysSinceActive, totalActions, totalSpendKes } = params;

  // Recency (0-35)
  let recencyScore = 0;
  if (daysSinceActive <= 1) recencyScore = 35;
  else if (daysSinceActive <= 3) recencyScore = 29;
  else if (daysSinceActive <= 7) recencyScore = 22;
  else if (daysSinceActive <= 14) recencyScore = 14;
  else if (daysSinceActive <= 30) recencyScore = 7;
  else recencyScore = 2;

  // Frequency (0-35) grounded in real sessions + interactions
  const effectiveInteractions = visitCount + totalActions;
  const frequencyScore = Math.min(35, Math.round(Math.log2(effectiveInteractions + 1) * 7));

  // Monetary & Platform commitment (0-30)
  let monetaryScore = 0;
  if (isPaidOrAdmin) monetaryScore += 15;
  if (totalSpendKes > 0) monetaryScore += Math.min(8, Math.round(totalSpendKes / 250));
  if (pwaInstalled) monetaryScore += 7;

  const totalScore = Math.max(0, Math.min(100, recencyScore + frequencyScore + monetaryScore));

  let segment: UserRFMSegment = 'Engaged Member';
  if (daysSinceActive > 14 && totalScore < 45) {
    segment = 'At-Risk / Dormant';
  } else if (totalScore >= 80 && (isPaidOrAdmin || effectiveInteractions >= 12)) {
    segment = 'Champion';
  } else if (totalScore >= 60 || totalActions >= 5 || visitCount >= 8) {
    segment = 'Power Analyst';
  } else if (visitCount <= 3 && totalActions <= 2 && daysSinceActive <= 7) {
    segment = 'New Explorer';
  }

  return { score: totalScore, segment };
}

function getMondayWeekStartMs(ms: number): number {
  const d = new Date(ms);
  const utcDay = d.getUTCDay(); // 0=Sun .. 6=Sat
  const diffToMon = (utcDay + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - diffToMon);
}

export function buildRealUserAnalysis(raw: RawDatabaseAnalyticsSnapshot): RealUserAnalysisBundle {
  const nowMs = raw.nowMs ?? Date.now();
  const fifteenMinsMs = 15 * 60 * 1000;

  const subByUser = new Map<string, { plan: string; status: string }>();
  raw.subscriptions.forEach((s) => {
    if (s.user_id && s.status === 'active') {
      subByUser.set(s.user_id, { plan: (s.plan || 'vip').toLowerCase(), status: s.status });
    }
  });

  const roleByUser = new Map<string, string>();
  raw.userRoles.forEach((r) => {
    if (r.user_id) {
      roleByUser.set(r.user_id, r.role);
    }
  });

  const spendByUser = new Map<string, number>();
  const activityDatesByUser = new Map<string, string[]>();
  const pushActivity = (uid: string | null | undefined, iso: string | null | undefined) => {
    if (!uid || !iso) return;
    const arr = activityDatesByUser.get(uid) || [];
    arr.push(iso);
    activityDatesByUser.set(uid, arr);
  };

  raw.transactions.forEach((tx) => {
    if (!tx.user_id) return;
    pushActivity(tx.user_id, tx.created_at);
    if (!tx.status || tx.status === 'completed' || tx.status === 'success') {
      spendByUser.set(tx.user_id, (spendByUser.get(tx.user_id) || 0) + (Number(tx.amount) || 0));
    }
  });

  const picksCountByUser = new Map<string, number>();
  const picksWonByUser = new Map<string, number>();
  raw.userPredictions.forEach((up) => {
    if (!up.user_id) return;
    pushActivity(up.user_id, up.created_at);
    picksCountByUser.set(up.user_id, (picksCountByUser.get(up.user_id) || 0) + 1);
    if (up.is_correct === true) {
      picksWonByUser.set(up.user_id, (picksWonByUser.get(up.user_id) || 0) + 1);
    }
  });

  raw.predictionsHistory.forEach((ph) => {
    if (!ph.user_id) return;
    pushActivity(ph.user_id, ph.created_at);
    picksCountByUser.set(ph.user_id, (picksCountByUser.get(ph.user_id) || 0) + 1);
    if (ph.is_correct === true) {
      picksWonByUser.set(ph.user_id, (picksWonByUser.get(ph.user_id) || 0) + 1);
    }
  });

  const unlockedByUser = new Map<string, number>();
  raw.predictionsUnlocked.forEach((pu) => {
    if (!pu.user_id) return;
    pushActivity(pu.user_id, pu.created_at);
    unlockedByUser.set(pu.user_id, (unlockedByUser.get(pu.user_id) || 0) + 1);
  });

  const referralsByUser = new Map<string, number>();
  raw.referrals.forEach((ref) => {
    if (!ref.referrer_id) return;
    pushActivity(ref.referrer_id, ref.created_at);
    referralsByUser.set(ref.referrer_id, (referralsByUser.get(ref.referrer_id) || 0) + 1);
  });

  const contestsByUser = new Map<string, number>();
  raw.contestEntries.forEach((ce) => {
    if (!ce.user_id) return;
    pushActivity(ce.user_id, ce.created_at);
    contestsByUser.set(ce.user_id, (contestsByUser.get(ce.user_id) || 0) + 1);
  });

  const spinsByUser = new Map<string, number>();
  raw.spinEntries.forEach((sp) => {
    if (!sp.user_id) return;
    pushActivity(sp.user_id, sp.spun_at);
    spinsByUser.set(sp.user_id, (spinsByUser.get(sp.user_id) || 0) + 1);
  });

  const tipsByUser = new Map<string, number>();
  raw.communityTips.forEach((ct) => {
    if (!ct.user_id) return;
    pushActivity(ct.user_id, ct.created_at);
    tipsByUser.set(ct.user_id, (tipsByUser.get(ct.user_id) || 0) + 1);
  });

  // Telemetry indexed by user_id
  const telemetryByUser = new Map<string, RawDatabaseAnalyticsSnapshot['telemetrySessions'][number]>();
  const anonTelemetrySessions: RawDatabaseAnalyticsSnapshot['telemetrySessions'] = [];
  raw.telemetrySessions.forEach((ts) => {
    if (ts.user_id) {
      pushActivity(ts.user_id, ts.last_seen_at);
      const existing = telemetryByUser.get(ts.user_id);
      if (!existing || new Date(ts.last_seen_at).getTime() > new Date(existing.last_seen_at).getTime()) {
        telemetryByUser.set(ts.user_id, ts);
      }
    } else {
      anonTelemetrySessions.push(ts);
    }
  });

  // Live WebSocket presence indexed by userId
  const presenceByUserId = new Map<string, LivePresenceSnapshot>();
  let liveGuestsCount = 0;
  raw.livePresence.forEach((snap) => {
    if (snap.userId) {
      presenceByUserId.set(snap.userId, snap);
    } else {
      liveGuestsCount += 1;
    }
  });

  const users: AnalyzedUserRecord[] = raw.profiles.map((p) => {
    const emailLower = (p.email || '').toLowerCase();
    const isPrimaryAdmin = emailLower === PRIMARY_ADMIN_EMAIL.toLowerCase();
    const dbRole = roleByUser.get(p.id) || (isPrimaryAdmin ? 'admin' : 'user');
    const sub = subByUser.get(p.id);

    let subTier: 'free' | 'vip' | 'pro' | 'admin' = 'free';
    if (isPrimaryAdmin || dbRole === 'admin') subTier = 'admin';
    else if (sub?.plan?.includes('pro')) subTier = 'pro';
    else if (sub || dbRole === 'premium') subTier = 'vip';

    const telemetry = telemetryByUser.get(p.id);
    const liveSnap = presenceByUserId.get(p.id);

    const picksCount = picksCountByUser.get(p.id) || 0;
    const picksWon = picksWonByUser.get(p.id) || 0;
    const unlockedCount = unlockedByUser.get(p.id) || 0;
    const refsCount = referralsByUser.get(p.id) || 0;
    const contestsCount = contestsByUser.get(p.id) || 0;
    const spinsCount = spinsByUser.get(p.id) || 0;
    const tipsCount = tipsByUser.get(p.id) || 0;
    const spendKes = spendByUser.get(p.id) || 0;

    const visitCount = Math.max(1, telemetry?.visit_count ?? 1);
    const pwaInstalled = Boolean(liveSnap?.pwaInstalled || telemetry?.pwa_installed);
    const devicePlatform = ((liveSnap?.platform && liveSnap.platform !== 'unknown'
      ? liveSnap.platform
      : telemetry?.device_platform) || 'unknown') as DevicePlatform | 'unknown';
    const country =
      (liveSnap?.country && liveSnap.country !== 'Unknown' ? liveSnap.country : telemetry?.country) ||
      'Not captured';

    // Determine real favorite feature from telemetry features_used OR real DB activity
    let favoriteFeature = liveSnap?.feature || telemetry?.favorite_feature || '';
    if (!favoriteFeature && telemetry?.features_used) {
      const topEntry = Object.entries(telemetry.features_used).sort((a, b) => b[1] - a[1])[0];
      if (topEntry) favoriteFeature = topEntry[0];
    }
    if (!favoriteFeature) {
      if (unlockedCount > 0) favoriteFeature = 'VIP Prediction Unlocks';
      else if (contestsCount > 0) favoriteFeature = 'Contests & Pick\'Em';
      else if (tipsCount > 0) favoriteFeature = 'Community Tipster Hub';
      else if (picksCount > 0) favoriteFeature = 'Match Predictions & Picks';
      else if (spinsCount > 0) favoriteFeature = 'Daily Rewards Wheel';
      else favoriteFeature = 'Account Registered';
    }

    // Most recent real timestamp across profile update, telemetry heartbeat, and user activity
    const candidateTimestamps = [
      p.updated_at,
      p.created_at,
      telemetry?.last_seen_at,
      ...(activityDatesByUser.get(p.id) || []),
    ]
      .filter(Boolean)
      .map((iso) => new Date(iso as string).getTime())
      .filter((ms) => Number.isFinite(ms));

    const lastActiveMs = liveSnap
      ? nowMs
      : candidateTimestamps.length > 0
      ? Math.max(...candidateTimestamps)
      : new Date(p.created_at).getTime();
    const lastActiveIso = new Date(lastActiveMs).toISOString();
    const daysSinceActive = Math.max(0, Math.floor((nowMs - lastActiveMs) / 86400000));
    const isOnlineNow = Boolean(liveSnap) || nowMs - lastActiveMs <= fifteenMinsMs;

    const totalActions = picksCount + unlockedCount + contestsCount + tipsCount + refsCount + spinsCount;
    const { score, segment } = computeRealEngagementAndSegment({
      visitCount,
      pwaInstalled,
      isPaidOrAdmin: subTier !== 'free',
      daysSinceActive,
      totalActions,
      totalSpendKes: spendKes,
    });

    // Session minutes: 0 if only registered with 1 visit and no recorded actions, otherwise scaled conservatively from real interactions
    const avgSessionMinutes =
      totalActions === 0 && visitCount <= 1
        ? 1
        : Math.min(45, Math.max(2, Math.round(visitCount * 0.8 + totalActions * 1.5)));

    return {
      id: p.id,
      email: p.email || '',
      full_name: p.full_name?.trim() || p.email?.split('@')[0] || 'PredictPro Member',
      role: dbRole,
      coins: Number(p.coins ?? 0),
      subscription_tier: subTier,
      subscription_status: subTier !== 'free' ? 'active' : 'none',
      visit_count: visitCount,
      pwa_installed: pwaInstalled,
      device_platform: devicePlatform,
      country,
      favorite_feature: favoriteFeature,
      avg_session_minutes: avgSessionMinutes,
      predictions_viewed: picksCount + unlockedCount,
      predictions_won: picksWon,
      accas_built: contestsCount + tipsCount,
      total_spend_kes: spendKes,
      referrals_count: refsCount,
      contest_entries_count: contestsCount,
      community_tips_count: tipsCount,
      spin_count: spinsCount,
      engagement_score: score,
      rfm_segment: segment,
      created_at: p.created_at,
      last_active_at: lastActiveIso,
      is_online_now: isOnlineNow,
      live_route: liveSnap?.route,
    };
  });

  // 14-Day Real Activity Velocity Series (exact counts per day)
  const signupsByDay = new Map<string, number>();
  const activeUsersByDay = new Map<string, Set<string>>();
  const powerUsersByDay = new Map<string, Set<string>>();

  const addActiveDay = (iso: string | null | undefined, actorKey: string, isPower = false) => {
    if (!iso) return;
    const dayKey = iso.slice(0, 10);
    if (!activeUsersByDay.has(dayKey)) activeUsersByDay.set(dayKey, new Set());
    activeUsersByDay.get(dayKey)!.add(actorKey);
    if (isPower) {
      if (!powerUsersByDay.has(dayKey)) powerUsersByDay.set(dayKey, new Set());
      powerUsersByDay.get(dayKey)!.add(actorKey);
    }
  };

  users.forEach((u) => {
    const createdKey = u.created_at.slice(0, 10);
    signupsByDay.set(createdKey, (signupsByDay.get(createdKey) || 0) + 1);

    const isPowerUser =
      u.rfm_segment === 'Champion' ||
      u.rfm_segment === 'Power Analyst' ||
      u.subscription_tier !== 'free';

    addActiveDay(u.created_at, u.id, isPowerUser);
    addActiveDay(u.last_active_at, u.id, isPowerUser);
    (activityDatesByUser.get(u.id) || []).forEach((actIso) => {
      addActiveDay(actIso, u.id, isPowerUser);
    });
  });

  anonTelemetrySessions.forEach((ts) => {
    addActiveDay(ts.last_seen_at, ts.visitor_key, false);
  });

  const activityVelocitySeries: ActivityVelocityPoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(nowMs - i * 86400000);
    const isoDay = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dau = activeUsersByDay.get(isoDay)?.size ?? 0;
    const returningPower = powerUsersByDay.get(isoDay)?.size ?? 0;
    const newSignups = signupsByDay.get(isoDay) ?? 0;
    activityVelocitySeries.push({ date: label, dau, returningPower, newSignups });
  }

  // Real Feature Adoption aggregated strictly from actual users
  const featureCounts = new Map<string, number>();
  users.forEach((u) => {
    featureCounts.set(u.favorite_feature, (featureCounts.get(u.favorite_feature) || 0) + 1);
  });
  const featureAdoptionData = Array.from(featureCounts.entries())
    .map(([feature, count]) => ({ feature, users: count }))
    .sort((a, b) => b.users - a.users);

  // Real 6-Week Signup Cohort Retention Matrix
  const currentWeekStart = getMondayWeekStartMs(nowMs);
  const weekMs = 7 * 86400000;
  const cohortRows: CohortWeekRow[] = [];

  for (let weeksAgo = 6; weeksAgo >= 1; weeksAgo--) {
    const cohortStart = currentWeekStart - weeksAgo * weekMs;
    const cohortEnd = cohortStart + weekMs;
    const cohortUsers = users.filter((u) => {
      const cMs = new Date(u.created_at).getTime();
      return cMs >= cohortStart && cMs < cohortEnd;
    });

    const cohortDate = new Date(cohortStart);
    const cohortLabel = `Wk of ${cohortDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })}`;
    const size = cohortUsers.length;

    const pctAtWeekOffset = (offset: number): number | null => {
      if (offset > weeksAgo) return null; // week hasn't occurred yet
      if (size === 0) return null;
      if (offset === 0) return 100;
      const windowStart = cohortStart + offset * weekMs;
      const retained = cohortUsers.filter((u) => {
        const activeList = [u.last_active_at, ...(activityDatesByUser.get(u.id) || [])];
        return activeList.some((iso) => {
          const ms = new Date(iso).getTime();
          return ms >= windowStart;
        });
      }).length;
      return Math.round((retained / size) * 100);
    };

    cohortRows.push({
      cohortLabel,
      cohortSize: size,
      w0: size > 0 ? 100 : null,
      w1: pctAtWeekOffset(1),
      w2: pctAtWeekOffset(2),
      w3: pctAtWeekOffset(3),
      w4: pctAtWeekOffset(4),
      w5: pctAtWeekOffset(5),
      w6: pctAtWeekOffset(6),
    });
  }

  const totalTrackedVisitors = users.length + anonTelemetrySessions.length + liveGuestsCount;
  const livePresenceCount = raw.livePresence.length;

  const connectedTables = [
    'profiles',
    'subscriptions',
    'transactions',
    'user_predictions',
    'predictions_unlocked',
    'predictions_history',
    'referrals',
    'contest_entries',
    'spin_wheel_entries',
    'community_tips',
    'user_roles',
    'user_telemetry_sessions',
  ];

  return {
    users,
    liveGuestsCount,
    totalTrackedVisitors,
    livePresenceCount,
    activityVelocitySeries,
    featureAdoptionData,
    cohortRows,
    connectedTables,
  };
}

export function buildRealAnalyticsSummary(
  raw: RawDatabaseAnalyticsSnapshot
): RealAnalyticsSummaryBundle {
  const nowMs = raw.nowMs ?? Date.now();

  const regByDate: Record<string, number> = {};
  const activeActorsByDate: Record<string, Set<string>> = {};
  const vipByDate: Record<string, number> = {};
  const picksByDate: Record<string, number> = {};

  const trackActiveActor = (iso: string | null | undefined, actorId: string) => {
    if (!iso || !actorId) return;
    const key = iso.slice(0, 10);
    if (!activeActorsByDate[key]) activeActorsByDate[key] = new Set();
    activeActorsByDate[key].add(actorId);
  };

  raw.profiles.forEach((p) => {
    if (p.created_at) {
      const k = p.created_at.slice(0, 10);
      regByDate[k] = (regByDate[k] || 0) + 1;
      trackActiveActor(p.created_at, p.id);
    }
    trackActiveActor(p.updated_at, p.id);
  });

  raw.telemetrySessions.forEach((ts) => {
    trackActiveActor(ts.last_seen_at, ts.user_id || ts.visitor_key);
  });

  raw.subscriptions.forEach((s) => {
    if (s.created_at && s.status === 'active') {
      const k = s.created_at.slice(0, 10);
      vipByDate[k] = (vipByDate[k] || 0) + 1;
    }
  });

  const incrementPick = (iso: string | null | undefined, uid: string) => {
    if (!iso) return;
    const k = iso.slice(0, 10);
    picksByDate[k] = (picksByDate[k] || 0) + 1;
    trackActiveActor(iso, uid);
  };

  raw.userPredictions.forEach((up) => incrementPick(up.created_at, up.user_id));
  raw.predictionsHistory.forEach((ph) => incrementPick(ph.created_at, ph.user_id));
  raw.predictionsUnlocked.forEach((pu) => incrementPick(pu.created_at, pu.user_id));
  raw.communityTips.forEach((ct) => incrementPick(ct.created_at, ct.user_id));

  const dailySeries: DailyRegistrationSessionPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(nowMs - i * 86400000);
    const isoKey = d.toISOString().slice(0, 10);
    const dayOfWeek = d.getDay();
    const isMatchdayPeak = dayOfWeek === 0 || dayOfWeek === 6 || dayOfWeek === 2 || dayOfWeek === 3;
    dailySeries.push({
      date: isoKey,
      displayDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      newRegistrations: regByDate[isoKey] || 0,
      activeSessions: activeActorsByDate[isoKey]?.size || 0,
      vipConversions: vipByDate[isoKey] || 0,
      betsTracked: picksByDate[isoKey] || 0,
      isMatchdayPeak,
    });
  }

  // Real Betting Market Trends from predictions + user_predictions + community_tips
  const predictionById = new Map<string, RawDatabaseAnalyticsSnapshot['predictions'][number]>();
  raw.predictions.forEach((p) => predictionById.set(p.id, p));

  const marketBuckets = new Map<
    string,
    { count: number; won: number; settled: number; oddsSum: number; oddsCount: number }
  >();
  const leagueBuckets = new Map<
    string,
    { matches: number; userPicks: number; marketCounts: Record<string, number> }
  >();

  const recordMarketOutcome = (
    marketText: string,
    leagueName: string | null | undefined,
    won: boolean | null,
    oddsVal: number | null,
    isUserAction: boolean
  ) => {
    const market = classifyPredictionMarket(marketText);
    const entry = marketBuckets.get(market) || {
      count: 0,
      won: 0,
      settled: 0,
      oddsSum: 0,
      oddsCount: 0,
    };
    entry.count += 1;
    if (won === true) {
      entry.won += 1;
      entry.settled += 1;
    } else if (won === false) {
      entry.settled += 1;
    }
    if (oddsVal && Number.isFinite(oddsVal) && oddsVal > 1) {
      entry.oddsSum += oddsVal;
      entry.oddsCount += 1;
    }
    marketBuckets.set(market, entry);

    const lg = (leagueName || '').trim();
    if (lg) {
      const lEntry = leagueBuckets.get(lg) || { matches: 0, userPicks: 0, marketCounts: {} };
      if (isUserAction) lEntry.userPicks += 1;
      else lEntry.matches += 1;
      lEntry.marketCounts[market] = (lEntry.marketCounts[market] || 0) + 1;
      leagueBuckets.set(lg, lEntry);
    }
  };

  raw.predictions.forEach((row) => {
    const r = (row.result || '').toLowerCase();
    const won = r === 'won' || r === 'win' ? true : r === 'lost' || r === 'loss' ? false : null;
    recordMarketOutcome(row.prediction, row.league, won, null, false);
  });

  raw.userPredictions.forEach((up) => {
    const linked = predictionById.get(up.prediction_id);
    recordMarketOutcome(
      up.user_choice || linked?.prediction || '',
      linked?.league,
      up.is_correct,
      null,
      true
    );
  });

  raw.predictionsHistory.forEach((ph) => {
    recordMarketOutcome(ph.prediction, ph.competition, ph.is_correct, null, true);
  });

  raw.communityTips.forEach((ct) => {
    const r = (ct.result || '').toLowerCase();
    const won = r === 'won' || r === 'win' ? true : r === 'lost' || r === 'loss' ? false : null;
    recordMarketOutcome(ct.prediction, null, won, ct.odds, true);
  });

  const totalSelections = Array.from(marketBuckets.values()).reduce((sum, m) => sum + m.count, 0);
  const marketTrends: BettingMarketTrend[] = Array.from(marketBuckets.entries())
    .map(([market, b], idx) => ({
      market,
      shortName: getShortMarketName(market),
      selectionsCount: b.count,
      sharePercent: totalSelections > 0 ? Math.round((b.count / totalSelections) * 100) : 0,
      winRatePercent: b.settled > 0 ? Math.round((b.won / b.settled) * 100) : 0,
      avgOdds: b.oddsCount > 0 ? Number((b.oddsSum / b.oddsCount).toFixed(2)) : 0,
      color: MARKET_COLORS[idx % MARKET_COLORS.length],
    }))
    .sort((a, b) => b.selectionsCount - a.selectionsCount);

  const leagueTrends: LeagueBettingVolume[] = Array.from(leagueBuckets.entries())
    .map(([league, l]) => {
      const topMarketEntry = Object.entries(l.marketCounts).sort((a, b) => b[1] - a[1])[0];
      return {
        league,
        matchesTracked: l.matches,
        slipInclusions: l.userPicks + l.matches,
        popularMarket: topMarketEntry ? getShortMarketName(topMarketEntry[0]) : 'N/A',
      };
    })
    .sort((a, b) => b.slipInclusions - a.slipInclusions)
    .slice(0, 6);

  const fifteenMinsMs = 15 * 60 * 1000;
  const recentTelemetryCount = raw.telemetrySessions.filter(
    (t) => nowMs - new Date(t.last_seen_at).getTime() <= fifteenMinsMs
  ).length;
  const liveSessionCount = Math.max(raw.livePresence.length, recentTelemetryCount);

  return {
    dailySeries,
    marketTrends,
    leagueTrends,
    liveSessionCount,
    connectedTables: ['profiles', 'predictions', 'user_predictions', 'subscriptions', 'user_telemetry_sessions'],
  };
}

export function buildRealTrendsData(raw: RawDatabaseAnalyticsSnapshot): DailyTrendPoint[] {
  const nowMs = raw.nowMs ?? Date.now();
  const predictionByDate: Record<string, { won: number; lost: number; total: number }> = {};

  raw.predictions.forEach((row) => {
    const rawDate = row.match_date || row.created_at;
    if (!rawDate) return;
    const key = rawDate.slice(0, 10);
    if (!predictionByDate[key]) predictionByDate[key] = { won: 0, lost: 0, total: 0 };
    const r = (row.result || '').toLowerCase();
    if (r === 'won' || r === 'win') {
      predictionByDate[key].won += 1;
      predictionByDate[key].total += 1;
    } else if (r === 'lost' || r === 'loss') {
      predictionByDate[key].lost += 1;
      predictionByDate[key].total += 1;
    }
  });

  const activeByDate: Record<string, Set<string>> = {};
  const addActor = (iso: string | null | undefined, key: string) => {
    if (!iso || !key) return;
    const dateKey = iso.slice(0, 10);
    if (!activeByDate[dateKey]) activeByDate[dateKey] = new Set();
    activeByDate[dateKey].add(key);
  };

  raw.profiles.forEach((p) => {
    addActor(p.created_at, p.id);
    addActor(p.updated_at, p.id);
  });
  raw.userPredictions.forEach((up) => addActor(up.created_at, up.user_id));
  raw.predictionsUnlocked.forEach((pu) => addActor(pu.created_at, pu.user_id));
  raw.telemetrySessions.forEach((ts) => addActor(ts.last_seen_at, ts.user_id || ts.visitor_key));

  const points: DailyTrendPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(nowMs - i * 86400000);
    const isoDate = d.toISOString().slice(0, 10);
    const dayOfWeek = d.getDay();
    const isMatchdayPeak = dayOfWeek === 0 || dayOfWeek === 6 || dayOfWeek === 2 || dayOfWeek === 3;
    const actualPicks = predictionByDate[isoDate];
    const total = actualPicks?.total ?? 0;
    const won = actualPicks?.won ?? 0;
    const lost = actualPicks?.lost ?? 0;
    const accuracyRate = total > 0 ? Math.round((won / total) * 100) : 0;

    points.push({
      date: isoDate,
      displayDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      activeUsers: activeByDate[isoDate]?.size ?? 0,
      predictionsCount: total,
      predictionsWon: won,
      predictionsLost: lost,
      accuracyRate,
      isMatchdayPeak,
    });
  }

  return points;
}

async function safeSelect<T>(promise: Promise<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  try {
    const { data, error } = await promise;
    if (error || !Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

export async function fetchRawDatabaseAnalyticsSnapshot(
  livePresence: LivePresenceSnapshot[] = []
): Promise<RawDatabaseAnalyticsSnapshot> {
  const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86400000).toISOString();

  const [
    profiles,
    subscriptions,
    transactions,
    userPredictions,
    predictionsUnlocked,
    predictionsHistory,
    referrals,
    contestEntries,
    spinEntries,
    communityTips,
    userRoles,
    telemetrySessions,
    predictions,
  ] = await Promise.all([
    safeSelect(
      supabase
        .from('profiles')
        .select('id, email, full_name, coins, created_at, updated_at')
        .order('created_at', { ascending: false })
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['profiles'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('subscriptions')
        .select('user_id, plan, status, price_kes, created_at')
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['subscriptions'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('transactions')
        .select('user_id, amount, status, type, created_at')
        .order('created_at', { ascending: false })
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['transactions'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('user_predictions')
        .select('user_id, prediction_id, user_choice, is_correct, created_at')
        .limit(1000) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['userPredictions'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('predictions_unlocked')
        .select('user_id, prediction_id, coins_spent, created_at')
        .limit(1000) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['predictionsUnlocked'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('predictions_history')
        .select('user_id, is_correct, competition, prediction, created_at')
        .limit(1000) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['predictionsHistory'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('referrals')
        .select('referrer_id, referred_id, created_at')
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['referrals'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('contest_entries')
        .select('user_id, score, created_at')
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['contestEntries'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('spin_wheel_entries')
        .select('user_id, spun_at')
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['spinEntries'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('community_tips')
        .select('id, user_id, prediction, odds, result, likes, created_at')
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['communityTips'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('user_roles')
        .select('user_id, role')
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['userRoles'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('user_telemetry_sessions')
        .select(
          'visitor_key, user_id, visit_count, pwa_installed, device_platform, country, favorite_feature, last_route, features_used, first_seen_at, last_seen_at'
        )
        .limit(1000) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['telemetrySessions'] | null; error: unknown }>
    ),
    safeSelect(
      supabase
        .from('predictions')
        .select('id, league, prediction, result, confidence, match_date, created_at')
        .gte('created_at', thirtyDaysAgoIso)
        .limit(500) as unknown as Promise<{ data: RawDatabaseAnalyticsSnapshot['predictions'] | null; error: unknown }>
    ),
  ]);

  return {
    profiles,
    subscriptions,
    transactions,
    userPredictions,
    predictionsUnlocked,
    predictionsHistory,
    referrals,
    contestEntries,
    spinEntries,
    communityTips,
    userRoles,
    telemetrySessions,
    predictions,
    livePresence,
  };
}
