import { describe, it, expect, beforeEach } from 'vitest';
import {
  buildRealUserAnalysis,
  buildRealAnalyticsSummary,
  buildRealTrendsData,
  computeRealEngagementAndSegment,
  classifyPredictionMarket,
  type RawDatabaseAnalyticsSnapshot,
} from '@/services/realUserAnalyticsService';
import { mapVerifiedRpcRowsToLeaderboard } from '@/services/verifiedLeaderboardService';
import {
  classifyRouteToFeature,
  getOrCreateVisitorKey,
  inferCountryFromBrowser,
} from '@/services/realUserTelemetryService';

function createEmptySnapshot(nowMs = Date.UTC(2026, 10, 27, 12, 0, 0)): RawDatabaseAnalyticsSnapshot {
  return {
    profiles: [],
    subscriptions: [],
    transactions: [],
    userPredictions: [],
    predictionsUnlocked: [],
    predictionsHistory: [],
    referrals: [],
    contestEntries: [],
    spinEntries: [],
    communityTips: [],
    userRoles: [],
    telemetrySessions: [],
    predictions: [],
    livePresence: [],
    nowMs,
  };
}

describe('Real Multi-Table User Analytics & Verified Leaderboard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns exact zeros and empty arrays when Supabase tables are empty (no synthetic floors or fallback users)', () => {
    const empty = createEmptySnapshot();

    const userAnalysis = buildRealUserAnalysis(empty);
    expect(userAnalysis.users).toEqual([]);
    expect(userAnalysis.liveGuestsCount).toBe(0);
    expect(userAnalysis.totalTrackedVisitors).toBe(0);
    expect(userAnalysis.livePresenceCount).toBe(0);
    expect(userAnalysis.featureAdoptionData).toEqual([]);
    expect(userAnalysis.activityVelocitySeries).toHaveLength(14);
    expect(
      userAnalysis.activityVelocitySeries.every(
        (d) => d.dau === 0 && d.returningPower === 0 && d.newSignups === 0
      )
    ).toBe(true);
    expect(userAnalysis.cohortRows.every((c) => c.cohortSize === 0 && c.w0 === null)).toBe(true);

    const summary = buildRealAnalyticsSummary(empty);
    expect(summary.liveSessionCount).toBe(0);
    expect(summary.marketTrends).toEqual([]);
    expect(summary.leagueTrends).toEqual([]);
    expect(
      summary.dailySeries.every(
        (d) =>
          d.newRegistrations === 0 &&
          d.activeSessions === 0 &&
          d.vipConversions === 0 &&
          d.betsTracked === 0
      )
    ).toBe(true);

    const trends = buildRealTrendsData(empty);
    expect(trends).toHaveLength(30);
    expect(
      trends.every(
        (p) =>
          p.activeUsers === 0 &&
          p.predictionsCount === 0 &&
          p.predictionsWon === 0 &&
          p.predictionsLost === 0 &&
          p.accuracyRate === 0
      )
    ).toBe(true);

    expect(mapVerifiedRpcRowsToLeaderboard([])).toEqual([]);
  });

  it('aggregates all Supabase tables and live Realtime Presence accurately per user', () => {
    const nowMs = Date.UTC(2026, 10, 27, 12, 0, 0);
    const twoDaysAgo = new Date(nowMs - 2 * 86400000).toISOString();
    const tenDaysAgo = new Date(nowMs - 10 * 86400000).toISOString();
    const fortyDaysAgo = new Date(nowMs - 40 * 86400000).toISOString();

    const snapshot: RawDatabaseAnalyticsSnapshot = {
      ...createEmptySnapshot(nowMs),
      profiles: [
        {
          id: 'user-vip-1',
          email: 'kamau@predictpro.guru',
          full_name: 'David Kamau',
          coins: 450,
          created_at: tenDaysAgo,
          updated_at: twoDaysAgo,
        },
        {
          id: 'user-dormant-2',
          email: 'dormant@example.com',
          full_name: 'Alex Mwangi',
          coins: 20,
          created_at: fortyDaysAgo,
          updated_at: fortyDaysAgo,
        },
      ],
      subscriptions: [
        {
          user_id: 'user-vip-1',
          plan: 'pro_monthly',
          status: 'active',
          price_kes: 1500,
          created_at: tenDaysAgo,
        },
      ],
      transactions: [
        {
          user_id: 'user-vip-1',
          amount: 1500,
          status: 'completed',
          type: 'subscription',
          created_at: tenDaysAgo,
        },
      ],
      userPredictions: [
        {
          user_id: 'user-vip-1',
          prediction_id: 'pred-1',
          user_choice: 'Home Win',
          is_correct: true,
          created_at: twoDaysAgo,
        },
        {
          user_id: 'user-vip-1',
          prediction_id: 'pred-2',
          user_choice: 'Over 2.5 Goals',
          is_correct: false,
          created_at: twoDaysAgo,
        },
      ],
      predictionsUnlocked: [
        {
          user_id: 'user-vip-1',
          prediction_id: 'pred-1',
          coins_spent: 50,
          created_at: twoDaysAgo,
        },
      ],
      predictionsHistory: [],
      referrals: [
        {
          referrer_id: 'user-vip-1',
          referred_id: 'user-dormant-2',
          created_at: tenDaysAgo,
        },
      ],
      contestEntries: [
        {
          user_id: 'user-vip-1',
          score: 120,
          created_at: twoDaysAgo,
        },
      ],
      spinEntries: [
        {
          user_id: 'user-vip-1',
          spun_at: twoDaysAgo,
        },
      ],
      communityTips: [
        {
          id: 'tip-1',
          user_id: 'user-vip-1',
          prediction: 'BTTS Yes',
          odds: 1.85,
          result: 'won',
          likes: 7,
          created_at: twoDaysAgo,
        },
      ],
      userRoles: [],
      telemetrySessions: [
        {
          visitor_key: 'user:user-vip-1',
          user_id: 'user-vip-1',
          visit_count: 14,
          pwa_installed: true,
          device_platform: 'android',
          country: 'Kenya',
          favorite_feature: 'Accumulator & Acca Builder',
          last_route: '/accumulator',
          features_used: { 'Accumulator & Acca Builder': 10 },
          first_seen_at: tenDaysAgo,
          last_seen_at: twoDaysAgo,
        },
        {
          visitor_key: 'anon:guest-xyz',
          user_id: null,
          visit_count: 3,
          pwa_installed: false,
          device_platform: 'ios',
          country: 'Nigeria',
          favorite_feature: 'Daily Bankers & 1X2',
          last_route: '/',
          features_used: null,
          first_seen_at: twoDaysAgo,
          last_seen_at: new Date(nowMs - 5 * 60 * 1000).toISOString(),
        },
      ],
      predictions: [
        {
          id: 'pred-1',
          league: 'English Premier League',
          prediction: 'Over 2.5 Goals',
          result: 'won',
          confidence: 84,
          match_date: twoDaysAgo,
          created_at: twoDaysAgo,
        },
        {
          id: 'pred-2',
          league: 'UEFA Champions League',
          prediction: 'Home Win',
          result: 'lost',
          confidence: 76,
          match_date: twoDaysAgo,
          created_at: twoDaysAgo,
        },
      ],
      livePresence: [
        {
          presenceKey: 'user:user-vip-1',
          visitorKey: 'user:user-vip-1',
          userId: 'user-vip-1',
          displayName: 'David Kamau',
          isAuthenticated: true,
          platform: 'android',
          pwaInstalled: true,
          country: 'Kenya',
          route: '/accumulator',
          feature: 'Accumulator & Acca Builder',
          joinedAt: new Date(nowMs - 60000).toISOString(),
        },
        {
          presenceKey: 'anon:live-1',
          visitorKey: 'anon:live-1',
          isAuthenticated: false,
          platform: 'ios',
          pwaInstalled: false,
          country: 'Uganda',
          route: '/leaderboard',
          feature: 'Leaderboard & Tipsters',
          joinedAt: new Date(nowMs - 30000).toISOString(),
        },
      ],
    };

    const bundle = buildRealUserAnalysis(snapshot);
    expect(bundle.users).toHaveLength(2);
    expect(bundle.liveGuestsCount).toBe(1);
    expect(bundle.livePresenceCount).toBe(2);
    expect(bundle.totalTrackedVisitors).toBe(4); // 2 users + 1 anon telemetry + 1 live guest

    const vip = bundle.users.find((u) => u.id === 'user-vip-1')!;
    expect(vip.subscription_tier).toBe('pro');
    expect(vip.visit_count).toBe(14);
    expect(vip.pwa_installed).toBe(true);
    expect(vip.country).toBe('Kenya');
    expect(vip.total_spend_kes).toBe(1500);
    expect(vip.predictions_viewed).toBe(3); // 2 user_predictions + 1 predictions_unlocked
    expect(vip.predictions_won).toBe(1);
    expect(vip.referrals_count).toBe(1);
    expect(vip.contest_entries_count).toBe(1);
    expect(vip.community_tips_count).toBe(1);
    expect(vip.spin_count).toBe(1);
    expect(vip.is_online_now).toBe(true);
    expect(vip.live_route).toBe('/accumulator');
    expect(vip.rfm_segment).toBe('Champion');

    const dormant = bundle.users.find((u) => u.id === 'user-dormant-2')!;
    expect(dormant.subscription_tier).toBe('free');
    expect(dormant.is_online_now).toBe(false);
    expect(dormant.rfm_segment).toBe('At-Risk / Dormant');

    // Cohort retention for ~10 days ago (1 or 2 weeks ago depending on Monday boundary) should show size 1
    const nonZeroCohort = bundle.cohortRows.find((r) => r.cohortSize > 0);
    expect(nonZeroCohort).toBeDefined();
    expect(nonZeroCohort?.w0).toBe(100);

    // Summary & market classification check
    const summary = buildRealAnalyticsSummary(snapshot);
    expect(summary.marketTrends.length).toBeGreaterThanOrEqual(2);
    expect(summary.leagueTrends.map((l) => l.league)).toContain('English Premier League');
    expect(summary.liveSessionCount).toBeGreaterThanOrEqual(2);

    // Trends check: exact 50% accuracy on day with 1W / 1L
    const trends = buildRealTrendsData(snapshot);
    const twoDaysIso = twoDaysAgo.slice(0, 10);
    const point = trends.find((p) => p.date === twoDaysIso);
    expect(point).toBeDefined();
    expect(point?.predictionsCount).toBe(2);
    expect(point?.predictionsWon).toBe(1);
    expect(point?.predictionsLost).toBe(1);
    expect(point?.accuracyRate).toBe(50);
  });

  it('maps and sorts verified leaderboard rows strictly by settled accuracy, wins, and contest score', () => {
    const entries = mapVerifiedRpcRowsToLeaderboard([
      {
        user_id: 'u-contest-only',
        display_name: 'Contest Player',
        avatar_url: null,
        settled_picks: 0,
        wins: 0,
        losses: 0,
        accuracy_pct: 0,
        current_streak: 0,
        contest_score: 250,
        community_tips_count: 0,
        community_likes: 0,
      },
      {
        user_id: 'u-2',
        display_name: 'Sarah W.',
        avatar_url: null,
        settled_picks: 10,
        wins: 8,
        losses: 2,
        accuracy_pct: 80,
        current_streak: 3,
        contest_score: 100,
        community_tips_count: 4,
        community_likes: 12,
      },
      {
        user_id: 'u-1',
        display_name: 'Kevin M.',
        avatar_url: 'https://example.com/a.png',
        settled_picks: 12,
        wins: 10,
        losses: 2,
        accuracy_pct: 83.3,
        current_streak: 5,
        contest_score: 180,
        community_tips_count: 6,
        community_likes: 20,
      },
      {
        user_id: 'u-empty',
        display_name: 'Empty User',
        avatar_url: null,
        settled_picks: 0,
        wins: 0,
        losses: 0,
        accuracy_pct: 0,
        current_streak: 0,
        contest_score: 0,
        community_tips_count: 0,
        community_likes: 0,
      },
    ]);

    expect(entries).toHaveLength(3); // Empty user excluded
    expect(entries[0]).toMatchObject({
      rank: 1,
      userId: 'u-1',
      name: 'Kevin M.',
      accuracy: 83.3,
      wins: 10,
      losses: 2,
      streak: 5,
      badge: '🏆',
      sourceLabel: 'Settled Picks',
    });
    expect(entries[1]).toMatchObject({
      rank: 2,
      userId: 'u-2',
      badge: '🥈',
    });
    expect(entries[2]).toMatchObject({
      rank: 3,
      userId: 'u-contest-only',
      contestScore: 250,
      sourceLabel: 'Contest & Picks',
      badge: '🥉',
    });
  });

  it('classifies routes, markets, engagement scores, and visitor keys deterministically', () => {
    expect(classifyRouteToFeature('/accumulator')).toBe('Accumulator & Acca Builder');
    expect(classifyRouteToFeature('/leaderboard')).toBe('Leaderboard & Tipsters');
    expect(classifyRouteToFeature('/jackpot-predictions')).toBe('Jackpot Generator');
    expect(classifyPredictionMarket('Arsenal Over 2.5 Goals')).toBe('Over / Under 2.5 Goals');
    expect(classifyPredictionMarket('Both Teams To Score')).toBe('BTTS (Both Teams To Score)');

    expect(getOrCreateVisitorKey('abc-123')).toBe('user:abc-123');
    const anon1 = getOrCreateVisitorKey();
    const anon2 = getOrCreateVisitorKey();
    expect(anon1.startsWith('anon:')).toBe(true);
    expect(anon1).toBe(anon2);

    expect(typeof inferCountryFromBrowser()).toBe('string');

    const { score, segment } = computeRealEngagementAndSegment({
      visitCount: 2,
      pwaInstalled: false,
      isPaidOrAdmin: false,
      daysSinceActive: 2,
      totalActions: 1,
      totalSpendKes: 0,
    });
    expect(score).toBeGreaterThan(0);
    expect(segment).toBe('New Explorer');
  });
});
