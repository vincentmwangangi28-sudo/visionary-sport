import { useEffect, useState } from 'react';

export interface DailyVisitStreakState {
  currentStreak: number;
  bestStreak: number;
  totalVisitsDays: number;
}

export interface LastViewedMatch {
  slug: string;
  label: string;
  league?: string;
  viewedAt: string;
}

const STREAK_KEY = 'predictpro_visit_streak_v1';
const LAST_MATCH_KEY = 'predictpro_last_viewed_match_v1';

interface StoredStreak {
  lastDate: string;
  currentStreak: number;
  bestStreak: number;
  totalVisitsDays: number;
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isYesterday(prevKey: string, todayKey: string): boolean {
  const [py, pm, pd] = prevKey.split('-').map(Number);
  const [ty, tm, td] = todayKey.split('-').map(Number);
  if (!py || !pm || !pd || !ty || !tm || !td) return false;
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.round((todayUtc - prevUtc) / 86_400_000);
  return diffDays === 1;
}

export function recordDailyVisit(): DailyVisitStreakState {
  const fallback: DailyVisitStreakState = {
    currentStreak: 1,
    bestStreak: 1,
    totalVisitsDays: 1,
  };
  if (typeof window === 'undefined') return fallback;

  const todayKey = getLocalDateKey();
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    const parsed: Partial<StoredStreak> | null = raw ? JSON.parse(raw) : null;

    if (parsed && parsed.lastDate === todayKey) {
      return {
        currentStreak: Math.max(1, Number(parsed.currentStreak) || 1),
        bestStreak: Math.max(1, Number(parsed.bestStreak) || 1),
        totalVisitsDays: Math.max(1, Number(parsed.totalVisitsDays) || 1),
      };
    }

    const prevStreak = parsed ? Math.max(1, Number(parsed.currentStreak) || 1) : 0;
    const prevBest = parsed ? Math.max(1, Number(parsed.bestStreak) || 1) : 0;
    const prevTotal = parsed ? Math.max(0, Number(parsed.totalVisitsDays) || 0) : 0;

    const nextStreak =
      parsed && typeof parsed.lastDate === 'string' && isYesterday(parsed.lastDate, todayKey)
        ? prevStreak + 1
        : 1;
    const nextBest = Math.max(prevBest, nextStreak);
    const nextTotal = prevTotal + 1;

    const payload: StoredStreak = {
      lastDate: todayKey,
      currentStreak: nextStreak,
      bestStreak: nextBest,
      totalVisitsDays: nextTotal,
    };
    window.localStorage.setItem(STREAK_KEY, JSON.stringify(payload));
    return {
      currentStreak: nextStreak,
      bestStreak: nextBest,
      totalVisitsDays: nextTotal,
    };
  } catch {
    return fallback;
  }
}

export function recordLastViewedMatch(match: Omit<LastViewedMatch, 'viewedAt'>): void {
  if (typeof window === 'undefined' || !match.slug || !match.label) return;
  try {
    const entry: LastViewedMatch = {
      slug: match.slug,
      label: match.label,
      league: match.league,
      viewedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(LAST_MATCH_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage errors
  }
}

export function readLastViewedMatch(): LastViewedMatch | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastViewedMatch>;
    if (!parsed.slug || !parsed.label) return null;
    return {
      slug: String(parsed.slug),
      label: String(parsed.label),
      league: parsed.league ? String(parsed.league) : undefined,
      viewedAt: parsed.viewedAt ? String(parsed.viewedAt) : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function useDailyVisitStreak() {
  const [streak, setStreak] = useState<DailyVisitStreakState>({
    currentStreak: 1,
    bestStreak: 1,
    totalVisitsDays: 1,
  });
  const [lastMatch, setLastMatch] = useState<LastViewedMatch | null>(null);

  useEffect(() => {
    setStreak(recordDailyVisit());
    setLastMatch(readLastViewedMatch());
  }, []);

  return { streak, lastMatch };
}
