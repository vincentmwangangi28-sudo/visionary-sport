import { supabase } from '@/integrations/supabase/client';

export interface VerifiedLeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string | null;
  settledPicks: number;
  wins: number;
  losses: number;
  accuracy: number;
  streak: number;
  contestScore: number;
  communityTips: number;
  communityLikes: number;
  badge: string;
  sourceLabel: 'Settled Picks' | 'Contest & Picks' | 'Settled Community Tips';
}

export interface RawLeaderboardRpcRow {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  settled_picks: number;
  wins: number;
  losses: number;
  accuracy_pct: number;
  current_streak: number;
  contest_score: number;
  community_tips_count: number;
  community_likes: number;
}

function getRankBadge(rank: number): string {
  if (rank === 1) return '🏆';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  if (rank <= 10) return '⭐';
  return '📈';
}

export function mapVerifiedRpcRowsToLeaderboard(
  rows: RawLeaderboardRpcRow[]
): VerifiedLeaderboardEntry[] {
  const sorted = [...(rows || [])]
    .filter((r) => (r.settled_picks ?? 0) > 0 || (r.contest_score ?? 0) > 0)
    .sort((a, b) => {
      if ((b.settled_picks > 0 ? 1 : 0) !== (a.settled_picks > 0 ? 1 : 0)) {
        return (b.settled_picks > 0 ? 1 : 0) - (a.settled_picks > 0 ? 1 : 0);
      }
      if (Number(b.accuracy_pct) !== Number(a.accuracy_pct)) {
        return Number(b.accuracy_pct) - Number(a.accuracy_pct);
      }
      if ((b.wins ?? 0) !== (a.wins ?? 0)) {
        return (b.wins ?? 0) - (a.wins ?? 0);
      }
      return (b.contest_score ?? 0) - (a.contest_score ?? 0);
    });

  return sorted.map((r, index) => {
    const rank = index + 1;
    return {
      rank,
      userId: r.user_id,
      name: r.display_name || 'PredictPro Analyst',
      avatarUrl: r.avatar_url,
      settledPicks: Number(r.settled_picks ?? 0),
      wins: Number(r.wins ?? 0),
      losses: Number(r.losses ?? 0),
      accuracy: Math.round(Number(r.accuracy_pct ?? 0) * 10) / 10,
      streak: Number(r.current_streak ?? 0),
      contestScore: Number(r.contest_score ?? 0),
      communityTips: Number(r.community_tips_count ?? 0),
      communityLikes: Number(r.community_likes ?? 0),
      badge: getRankBadge(rank),
      sourceLabel: (r.contest_score ?? 0) > 0 && (r.settled_picks ?? 0) === 0
        ? 'Contest & Picks'
        : 'Settled Picks',
    };
  });
}

export async function fetchVerifiedLeaderboard(
  limit = 100
): Promise<VerifiedLeaderboardEntry[]> {
  // 1. Primary path: SECURITY DEFINER RPC aggregating settled user_predictions,
  //    predictions_history, settled community_tips, and contest_entries across all users.
  try {
    const { data, error } = await supabase.rpc('get_verified_prediction_leaderboard', {
      limit_count: limit,
    });
    if (!error && Array.isArray(data) && data.length > 0) {
      return mapVerifiedRpcRowsToLeaderboard(data as RawLeaderboardRpcRow[]);
    }
  } catch {
    // Fall through to direct public table/view queries if RPC isn't deployed yet
  }

  // 2. Fallback path using publicly readable tables & views (NO synthetic formulas or demo names)
  const aggregated = new Map<
    string,
    {
      name: string;
      avatarUrl?: string | null;
      wins: number;
      losses: number;
      streak: number;
      contestScore: number;
      communityTips: number;
      communityLikes: number;
      events: Array<{ isWon: boolean; at: string }>;
    }
  >();

  const ensureUser = (uid: string, name?: string | null, avatarUrl?: string | null) => {
    const existing = aggregated.get(uid);
    if (existing) {
      if (name && name.trim() && existing.name === 'PredictPro Analyst') {
        existing.name = name.trim();
      }
      if (avatarUrl && !existing.avatarUrl) {
        existing.avatarUrl = avatarUrl;
      }
      return existing;
    }
    const created = {
      name: name?.trim() || 'PredictPro Analyst',
      avatarUrl: avatarUrl || null,
      wins: 0,
      losses: 0,
      streak: 0,
      contestScore: 0,
      communityTips: 0,
      communityLikes: 0,
      events: [] as Array<{ isWon: boolean; at: string }>,
    };
    aggregated.set(uid, created);
    return created;
  };

  try {
    const [tipsRes, viewRes, myPicksRes, myHistoryRes] = await Promise.all([
      supabase
        .from('community_tips')
        .select('user_id, likes, result, created_at, profiles(full_name, avatar_url)')
        .limit(200),
      supabase
        .from('leaderboard_view')
        .select('user_id, full_name, score, rank')
        .order('rank', { ascending: true })
        .limit(limit),
      supabase
        .from('user_predictions')
        .select('user_id, is_correct, created_at')
        .not('is_correct', 'is', null)
        .limit(200),
      supabase
        .from('predictions_history')
        .select('user_id, is_correct, match_date, created_at')
        .not('is_correct', 'is', null)
        .limit(200),
    ]);

    if (Array.isArray(tipsRes.data)) {
      tipsRes.data.forEach((tip: any) => {
        if (!tip.user_id) return;
        const entry = ensureUser(
          tip.user_id,
          tip.profiles?.full_name,
          tip.profiles?.avatar_url
        );
        entry.communityTips += 1;
        entry.communityLikes += Number(tip.likes ?? 0);
        const r = String(tip.result || '').toLowerCase();
        if (r === 'won' || r === 'win') {
          entry.wins += 1;
          entry.events.push({ isWon: true, at: tip.created_at || '' });
        } else if (r === 'lost' || r === 'loss') {
          entry.losses += 1;
          entry.events.push({ isWon: false, at: tip.created_at || '' });
        }
      });
    }

    if (Array.isArray(myPicksRes.data)) {
      myPicksRes.data.forEach((pick) => {
        if (!pick.user_id || pick.is_correct === null) return;
        const entry = ensureUser(pick.user_id);
        if (pick.is_correct) entry.wins += 1;
        else entry.losses += 1;
        entry.events.push({ isWon: pick.is_correct, at: pick.created_at });
      });
    }

    if (Array.isArray(myHistoryRes.data)) {
      myHistoryRes.data.forEach((hist) => {
        if (!hist.user_id || hist.is_correct === null) return;
        const entry = ensureUser(hist.user_id);
        if (hist.is_correct) entry.wins += 1;
        else entry.losses += 1;
        entry.events.push({ isWon: hist.is_correct, at: hist.match_date || hist.created_at });
      });
    }

    if (Array.isArray(viewRes.data)) {
      viewRes.data.forEach((row) => {
        if (!row.user_id) return;
        const entry = ensureUser(row.user_id, row.full_name);
        entry.contestScore = Math.max(entry.contestScore, Number(row.score ?? 0));
      });
    }
  } catch {
    return [];
  }

  const rpcRows: RawLeaderboardRpcRow[] = Array.from(aggregated.entries())
    .map(([userId, v]) => {
      const settledPicks = v.wins + v.losses;
      const sortedEvents = [...v.events].sort(
        (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
      );
      let streak = 0;
      for (const ev of sortedEvents) {
        if (ev.isWon) streak += 1;
        else break;
      }
      return {
        user_id: userId,
        display_name: v.name,
        avatar_url: v.avatarUrl ?? null,
        settled_picks: settledPicks,
        wins: v.wins,
        losses: v.losses,
        accuracy_pct: settledPicks > 0 ? Math.round((v.wins / settledPicks) * 1000) / 10 : 0,
        current_streak: streak,
        contest_score: v.contestScore,
        community_tips_count: v.communityTips,
        community_likes: v.communityLikes,
      };
    })
    .filter((r) => r.settled_picks > 0 || r.contest_score > 0);

  return mapVerifiedRpcRowsToLeaderboard(rpcRows).slice(0, limit);
}
