import { Fragment, useState, useEffect, useMemo, useRef, startTransition, Suspense } from 'react';
import { usePredictions } from '@/hooks/usePredictions';
import { useLiveFixturesOverlay } from '@/hooks/useLiveFixturesOverlay';
import { useUserPreferences, RiskProfile } from '@/hooks/useUserPreferences';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { useGeoRegion } from '@/hooks/useGeoRegion';
import { GeoRegionSelector } from '@/components/GeoRegionSelector';
import { PredictionCard } from '@/components/PredictionCard';
import { PredictionListSkeleton } from '@/components/PredictionCardSkeleton';
import { DateFilterType } from '@/components/LeagueDateFilterBar';
import { TeamLogo } from '@/components/TeamLogo';
import { AdBannerInFeed, AdBannerSidebar, AdBannerSkyscraper } from '@/components/AdBanner';
import { hapticService } from '@/services/hapticService';
import { Skeleton } from '@/components/ui/skeleton';
import {
  matchesDateFilter,
  calculateDateFilterCounts,
  isPlayedOrPastMatch,
  sortMatchesByDatePriority,
} from '@/lib/dateFilterUtils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  LayoutGrid,
  List,
  AlignJustify,
  Search,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-react';
import { LEAGUE_HUBS } from '@/data/leagueHubs';

interface PredictionsDashboardProps {
  initialLeague?: string;
  defaultLeague?: string;
  initialDateFilter?: DateFilterType;
}

type QuickFilter = 'all' | 'recommended' | 'high_confidence' | 'value_bets' | 'pinned' | 'today';

function getLeagueCountry(leagueName: string): string {
  const lower = leagueName.toLowerCase();
  if (lower.includes('premier league') && !lower.includes('fkf') && !lower.includes('kenya')) return 'England';
  if (lower.includes('champions league') && !lower.includes('caf')) return 'Europe';
  if (lower.includes('europa') || lower.includes('conference')) return 'Europe';
  if (lower.includes('la liga') || lower.includes('spain')) return 'Spain';
  if (lower.includes('serie a') || lower.includes('italy')) return 'Italy';
  if (lower.includes('bundesliga') || lower.includes('germany')) return 'Germany';
  if (lower.includes('ligue 1') || lower.includes('france')) return 'France';
  if (lower.includes('fkf') || lower.includes('kenya') || lower.includes('kpl')) return 'Kenya';
  if (lower.includes('caf') || lower.includes('afcon')) return 'Africa';
  if (lower.includes('mls') || lower.includes('usa')) return 'USA';
  return 'International';
}

function DeferredFeedSection({
  children,
  minHeightClass = 'min-h-[200px]',
}: {
  children: React.ReactNode;
  minHeightClass?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () =>
      import.meta.env.MODE === 'test' ||
      (typeof navigator !== 'undefined' &&
        /googlebot|ahrefsbot|bingbot|yandex|duckduckbot|slurp|applebot/i.test(
          navigator.userAgent || ''
        ))
  );

  useEffect(() => {
    if (visible) return;
    let settled = false;
    const reveal = () => {
      if (settled) return;
      settled = true;
      setVisible(true);
    };

    let fallbackTimer: number | undefined;
    let idleId: number | undefined;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(reveal, { timeout: 4500 });
    } else {
      fallbackTimer = window.setTimeout(reveal, 4500);
    }

    let observer: IntersectionObserver | null = null;

    if (typeof IntersectionObserver !== 'undefined' && hostRef.current) {
      try {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              reveal();
              observer?.disconnect();
            }
          },
          { rootMargin: '250px 0px' }
        );
        observer.observe(hostRef.current);
      } catch {
        reveal();
      }
    }

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'touchstart', 'scroll'];
    const onInteract = () => reveal();
    events.forEach((evt) => window.addEventListener(evt, onInteract, { once: true, passive: true }));
    return () => {
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      observer?.disconnect();
      events.forEach((evt) => window.removeEventListener(evt, onInteract));
    };
  }, [visible]);

  return (
    <div ref={hostRef} className={visible ? undefined : minHeightClass}>
      {visible ? (
        children
      ) : (
        <div
          className={`w-full rounded-xl border border-border/50 bg-card/50 animate-pulse ${minHeightClass}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export const PredictionsDashboard = ({
  initialLeague,
  defaultLeague,
  initialDateFilter = 'all',
}: PredictionsDashboardProps = {}) => {
  const resolvedInitialLeague = initialLeague ?? defaultLeague;
  const [page, setPage] = useState(1);
  const [league, setLeague] = useState<string | undefined>(resolvedInitialLeague);
  const [standingsTab, setStandingsTab] = useState<'EPL' | 'LALIGA' | 'SERIEA' | 'BUNDESLIGA'>('EPL');
  const [liveStandingsMap, setLiveStandingsMap] = useState<
    Partial<
      Record<
        'EPL' | 'LALIGA' | 'SERIEA' | 'BUNDESLIGA',
        Array<{ rank: number; team: string; played: number; gd: string; xPts: number; pts: number }>
      >
    >
  >({});

  useEffect(() => {
    if (resolvedInitialLeague !== undefined) {
      setLeague(resolvedInitialLeague);
      setPage(1);
    }
  }, [resolvedInitialLeague]);

  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const { data: liveOverlayMatches } = useLiveFixturesOverlay();

  const liveScoreMap = useMemo(() => {
    const map: Record<
      string,
      {
        status: 'live' | 'halftime' | 'finished' | 'upcoming';
        minute?: string | number | null;
        home_score?: number | null;
        away_score?: number | null;
        match_events?: unknown[];
        match_stats?: unknown;
      }
    > = {};

    for (const m of liveOverlayMatches ?? []) {
      if (m.status === 'live' || m.status === 'halftime' || m.status === 'finished') {
        const key = `${String(m.home_team || '').toLowerCase()}|${String(m.away_team || '').toLowerCase()}`;
        map[key] = {
          status: m.status,
          minute: m.minute,
          home_score: m.home_score,
          away_score: m.away_score,
          match_events: m.match_events,
          match_stats: m.match_stats,
        };
      }
    }
    return map;
  }, [liveOverlayMatches]);

  useEffect(() => {
    if (!isDesktop) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }
    let cancelled = false;
    const loadStandings = async () => {
      try {
        let json: any = null;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
        try {
          const r = await fetch(`/api/football?type=standings&league=${standingsTab}`, {
            headers: { Accept: 'application/json' },
            ...(controller ? { signal: controller.signal } : {}),
          });
          if (r.ok && (r.headers.get('content-type') || '').includes('application/json')) {
            json = await r.json();
          }
        } catch {
          // Fall back to direct handler on static hosts or timeout
        } finally {
          if (timeoutId !== null) clearTimeout(timeoutId);
        }
        if (json?.offline || !Array.isArray(json?.standings) || json.standings.length === 0) {
          const { fetchRealtimeStandingsTable } = await import('@/services/realtimeFootball');
          const rows = await fetchRealtimeStandingsTable(Number(standingsTab) || 39);
          if (rows && rows.length > 0) {
            json = { standings: rows };
          }
        }
        if (cancelled || !Array.isArray(json?.standings) || json.standings.length === 0) return;
        setLiveStandingsMap((prev) => ({
          ...prev,
          [standingsTab]: json.standings.slice(0, 6),
        }));
      } catch {
        // leave empty if unavailable
      }
    };

    if (import.meta.env.MODE === 'test') {
      loadStandings();
      return () => {
        cancelled = true;
      };
    }

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(() => {
        if (!cancelled) loadStandings();
      }, { timeout: 2500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(idleId);
      };
    }

    const timer = window.setTimeout(() => {
      if (!cancelled) loadStandings();
    }, 2000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [standingsTab, isDesktop]);

  const [dateFilter, setDateFilter] = useState<DateFilterType>(initialDateFilter);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [enableRegionalSort, setEnableRegionalSort] = useState(true);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [collapsedLeagues, setCollapsedLeagues] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'card' | 'compact' | 'condensed'>(() => {
    try {
      const saved = localStorage.getItem('predictpro_view_mode');
      if (saved === 'card' || saved === 'compact' || saved === 'condensed') return saved;
    } catch {
      // Ignore restricted storage contexts
    }
    return 'compact';
  });

  const { preferences, setRiskProfile } = useUserPreferences();
  const { isLeaguePinned, isTeamPinned } = usePinnedFavorites();
  const { region, prioritizedLeagues, sortPredictions } = useGeoRegion();
  const { predictions, data, isLoading, isError, pageSize = 12, isFetching, refetch } = usePredictions(page, league);

  const allUpcomingPool = useMemo(() => {
    const rawPool = Array.isArray(data?.allPredictions)
      ? data.allPredictions
      : Array.isArray(predictions)
      ? predictions
      : [];
    const sorted = sortMatchesByDatePriority(rawPool.filter((p) => p && !isPlayedOrPastMatch(p)));
    return sorted.map((p) => {
      const home = String(p.home_team || '');
      const away = String(p.away_team || '');
      const key = `${home.toLowerCase()}|${away.toLowerCase()}`;
      const liveInfo = liveScoreMap[key];
      if (!liveInfo) return p;
      return {
        ...p,
        status: liveInfo.status === 'halftime' ? 'live' : liveInfo.status === 'live' ? 'live' : p.status,
        minute: liveInfo.minute ?? p.minute,
        home_score: liveInfo.home_score ?? p.home_score,
        away_score: liveInfo.away_score ?? p.away_score,
        match_events: liveInfo.match_events ?? p.match_events,
        match_stats: liveInfo.match_stats ?? p.match_stats,
        is_realtime: true,
      };
    });
  }, [data?.allPredictions, predictions, liveScoreMap]);

  const handleSetViewMode = (mode: 'card' | 'compact' | 'condensed') => {
    hapticService.selection();
    setViewMode(mode);
    try {
      localStorage.setItem('predictpro_view_mode', mode);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const handleDensityEvent = (e: Event) => {
      const customEvent = e as CustomEvent<'card' | 'compact' | 'condensed'>;
      if (customEvent.detail) {
        setViewMode(customEvent.detail);
      }
    };
    window.addEventListener('predictpro:set-density', handleDensityEvent);
    return () => window.removeEventListener('predictpro:set-density', handleDensityEvent);
  }, []);

  const dynamicLeagueTabs = useMemo(() => {
    const list: Array<{ id: string; name: string; country: string }> = [
      { id: 'All', name: 'All Competitions', country: `${allUpcomingPool.length}` },
    ];

    for (const pl of prioritizedLeagues) {
      if (!list.some((item) => item.name.toLowerCase() === pl.name.toLowerCase())) {
        list.push({
          id: pl.name,
          name: pl.name,
          country: getLeagueCountry(pl.name),
        });
      }
    }

    return list.slice(0, 11);
  }, [prioritizedLeagues, allUpcomingPool.length]);

  const dateCounts = useMemo(() => {
    return calculateDateFilterCounts(allUpcomingPool);
  }, [allUpcomingPool]);

  const filteredPredictions = useMemo(() => {
    const rawFiltered = allUpcomingPool.filter((p) => {
      if (isPlayedOrPastMatch(p)) return false;

      if (dateFilter !== 'all') {
        if (!matchesDateFilter(p.match_date, dateFilter)) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTeam =
          String(p.home_team || '').toLowerCase().includes(q) ||
          String(p.away_team || '').toLowerCase().includes(q) ||
          String(p.league || '').toLowerCase().includes(q);
        if (!matchesTeam) return false;
      }

      const conf = p.confidence_score ?? p.confidence ?? 60;
      if (preferences.riskProfile === 'conservative') {
        if (conf < 72) return false;
      } else if (preferences.riskProfile === 'aggressive') {
        const hasDecentOdds =
          (p.home_odds && p.home_odds >= 1.9) ||
          (p.away_odds && p.away_odds >= 1.9) ||
          (p.draw_odds && p.draw_odds >= 3.0);
        if (!hasDecentOdds && conf < 80) return false;
      }

      if (quickFilter === 'recommended') {
        const hasValueOdds = (p.home_odds && p.home_odds >= 1.8) || (p.away_odds && p.away_odds >= 1.8);
        if (conf < 74 && !(conf >= 65 && hasValueOdds)) return false;
      } else if (quickFilter === 'high_confidence') {
        if (conf < 80) return false;
      } else if (quickFilter === 'value_bets') {
        const hasHighOdds = (p.home_odds && p.home_odds >= 1.85) || (p.away_odds && p.away_odds >= 1.85);
        if (!hasHighOdds || conf < 70) return false;
      } else if (quickFilter === 'pinned') {
        if (!isTeamPinned(p.home_team) && !isTeamPinned(p.away_team) && !isLeaguePinned(p.league)) {
          return false;
        }
      } else if (quickFilter === 'today') {
        if (!matchesDateFilter(p.match_date, 'today')) return false;
      }

      return true;
    });

    if (enableRegionalSort && !league) {
      return sortPredictions(rawFiltered);
    }

    return sortMatchesByDatePriority(rawFiltered);
  }, [
    allUpcomingPool,
    dateFilter,
    searchQuery,
    quickFilter,
    preferences.riskProfile,
    enableRegionalSort,
    league,
    sortPredictions,
    isTeamPinned,
    isLeaguePinned,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPredictions.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedPredictions = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPredictions.slice(start, start + pageSize);
  }, [filteredPredictions, currentPage, pageSize]);

  const competitionGroups = useMemo(() => {
    const map = new Map<string, typeof paginatedPredictions>();
    for (const m of paginatedPredictions) {
      const key = m.league || 'Fixtures';
      const existing = map.get(key) || [];
      existing.push(m);
      map.set(key, existing);
    }
    return Array.from(map.entries()).map(([leagueName, matches]) => ({
      leagueName,
      country: getLeagueCountry(leagueName),
      hubUrl: LEAGUE_HUBS.find(
        (h) =>
          leagueName.toLowerCase().includes(h.shortName.toLowerCase()) ||
          h.name.toLowerCase().includes(leagueName.toLowerCase())
      )?.to,
      matches,
    }));
  }, [paginatedPredictions]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    const el = document.getElementById('predictions-feed-root') || document.getElementById('section-predictions');
    if (el) {
      const yOffset = -70;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row items-start gap-6 min-h-[420px] animate-fade-in" role="status" aria-live="polite">
        <aside className="w-full lg:w-[316px] shrink-0 space-y-5 hidden lg:block" aria-hidden="true">
          <Skeleton className="h-[340px] w-full rounded-xl" />
          <Skeleton className="h-[260px] w-full rounded-xl" />
        </aside>
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="rounded-xl border border-border bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">Matchday Fixtures &amp; Statistical Models</h2>
              <p className="text-xs text-muted-foreground">
                Synchronizing verified fixture schedules, Expected Goals (xG) telemetry, and Poisson distributions…
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Link to="/standings" className="text-primary font-semibold hover:underline">
                League Standings
              </Link>
              <span className="text-muted-foreground">·</span>
              <Link to="/methodology" className="text-primary font-semibold hover:underline">
                xG Methodology
              </Link>
            </div>
          </div>
          <PredictionListSkeleton count={4} viewMode={viewMode} />
        </div>
      </div>
    );
  }

  return (
    <div id="predictions-feed-root" className="flex flex-col lg:flex-row items-start gap-6">
      {/* =====================================================================
          LEFT SIDEBAR (316px): Competitions, Standings, Hubs & Sticky Partner
      ===================================================================== */}
      <aside className="w-full lg:w-[316px] shrink-0 space-y-5 hidden lg:block">
        {/* 1. Competitions Filter */}
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Competitions
            </h2>
          </div>
          <div className="p-1.5 space-y-0.5" role="group" aria-label="Filter fixtures by competition">
            {dynamicLeagueTabs.map((l) => {
              const isSelected = league === l.id || (l.id === 'All' && !league) || league === l.name;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    hapticService.selection();
                    startTransition(() => {
                      setLeague(l.id === 'All' ? undefined : l.id);
                      setPage(1);
                    });
                  }}
                  aria-pressed={isSelected}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors text-left cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'text-foreground hover:bg-muted font-medium'
                  }`}
                >
                  <span className="truncate">{l.name}</span>
                  {l.country && (
                    <span
                      className={`text-[11px] shrink-0 ${
                        isSelected ? 'text-primary-foreground font-mono' : 'text-muted-foreground'
                      }`}
                    >
                      {l.country}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. League Standings & Expected Points (xPTS) */}
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Standings &amp; xPTS
            </h2>
            <Link
              to="/standings"
              className="inline-flex items-center min-h-[24px] text-xs font-semibold text-primary hover:underline"
            >
              Full Table →
            </Link>
          </div>

          <div
            className="grid grid-cols-4 border-b border-border bg-muted/20 text-xs font-medium"
            role="tablist"
            aria-label="Standings league table selector"
          >
            {(
              [
                { id: 'EPL', label: 'EPL' },
                { id: 'LALIGA', label: 'LaLiga' },
                { id: 'SERIEA', label: 'Serie A' },
                { id: 'BUNDESLIGA', label: 'Bundes' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={standingsTab === tab.id}
                aria-label={`${tab.label} standings`}
                onClick={() => startTransition(() => setStandingsTab(tab.id))}
                className={`py-2 min-h-[32px] text-center border-b-2 transition-all select-none cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${
                  standingsTab === tab.id
                    ? 'border-primary text-primary font-bold bg-card'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-2.5">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border/60">
                  <th className="py-1.5 text-left font-medium w-5">#</th>
                  <th className="py-1.5 text-left font-medium">Club</th>
                  <th className="py-1.5 text-right font-medium font-mono">PL</th>
                  <th className="py-1.5 text-right font-medium font-mono">xPTS</th>
                  <th className="py-1.5 text-right font-semibold font-mono text-foreground">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {(liveStandingsMap[standingsTab] ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-5 text-center text-[11px] text-muted-foreground">
                      Loading live {standingsTab} standings...
                    </td>
                  </tr>
                ) : (
                  (liveStandingsMap[standingsTab] ?? []).map((row) => (
                    <tr key={row.team} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2 font-mono tabular-nums text-muted-foreground">{row.rank}</td>
                      <td className="py-2 font-medium text-foreground truncate max-w-[110px]">
                        <div className="flex items-center gap-1.5 truncate">
                          <TeamLogo team={row.team} size="xs" badgeOnly />
                          <span className="truncate">{row.team}</span>
                        </div>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-muted-foreground">{row.played}</td>
                      <td className="py-2 text-right font-mono tabular-nums text-primary font-medium">
                        {Number(row.xPts).toFixed(1)}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums font-bold text-foreground">{row.pts}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Intelligence & Research Hubs */}
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Intelligence &amp; Research
            </h2>
          </div>
          <div className="p-1.5 space-y-0.5 text-[13px]">
            {[
              { to: '/match-centre', label: 'Match Intelligence Centre' },
              { to: '/teams', label: 'Team Intelligence Profiles' },
              { to: '/player-centre', label: 'Player Intelligence Centre' },
              { to: '/football-explorer', label: 'Global Data Explorer' },
              { to: '/football-assistant', label: 'AI Football Analyst' },
              { to: '/model-transparency', label: 'Model Transparency' },
              { to: '/beyond-the-scoreline', label: 'Beyond the Scoreline' },
              { to: '/xpts-standings', label: 'xPTS Justice Tables' },
              { to: '/h2h', label: 'Head-to-Head Comparison' },
              { to: '/methodology', label: 'Data & xG Methodology' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between px-3 py-1.5 min-h-[28px] rounded-lg text-muted-foreground hover:text-primary hover:bg-muted/60 transition-colors font-medium"
              >
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* 4. Designated Sidebar Widgets (300x250 spotlight + sticky 160x600 skyscraper) */}
        <AdBannerSidebar />
        <div className="sticky top-20 hidden lg:flex justify-center">
          <AdBannerSkyscraper size="160x600" />
        </div>
      </aside>

      {/* =====================================================================
          MAIN MATCH CENTRE
      ===================================================================== */}
      <div className="flex-1 min-w-0 w-full space-y-4">
        {/* Unified Matchday Control Bar */}
        <div className="p-3.5 rounded-xl border border-border bg-card space-y-2.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Tier 1 Left: Date Tabs */}
            <div
              className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg overflow-x-auto no-scrollbar"
              role="tablist"
              aria-label="Filter fixtures by date"
            >
              {(
                [
                  { id: 'all', label: 'All Dates', count: dateCounts.all },
                  { id: 'today', label: 'Today', count: dateCounts.today },
                  { id: 'tomorrow', label: 'Tomorrow', count: dateCounts.tomorrow },
                  { id: 'weekend', label: 'Weekend', count: dateCounts.weekend },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  aria-selected={dateFilter === d.id}
                  aria-label={`${d.label} ${d.count} matches`}
                  onClick={() => {
                    hapticService.selection();
                    startTransition(() => {
                      setDateFilter(d.id);
                      setPage(1);
                    });
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 select-none cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    dateFilter === d.id
                      ? 'bg-card text-foreground font-semibold shadow-sm'
                      : 'text-muted-foreground hover:text-foreground font-medium'
                  }`}
                >
                  <span>{d.label}</span>
                  <span className="font-mono tabular-nums text-[10px] text-muted-foreground">
                    {d.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Right: Search + Density Controls */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <form
                role="search"
                action="/screener"
                method="get"
                aria-label="Filter football fixtures by club or competition"
                onSubmit={(e) => {
                  e.preventDefault();
                  setPage(1);
                }}
                className="relative flex-1 sm:w-56"
              >
                <label htmlFor="matchday-club-search" className="sr-only">
                  Search club or competition
                </label>
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="absolute left-2 top-1.5 h-6 w-6 inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <Input
                  id="matchday-club-search"
                  name="q"
                  type="search"
                  placeholder="Search club or league..."
                  aria-label="Search club or competition"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="pl-8 h-9 text-xs bg-background"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPage(1);
                    }}
                    aria-label="Clear search input"
                    className="absolute right-1.5 top-1 h-7 w-7 inline-flex items-center justify-center text-xs text-muted-foreground hover:text-foreground"
                  >
                    ✕
                  </button>
                )}
              </form>

              <div className="flex items-center gap-1 shrink-0">
                <div
                  className="flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-lg"
                  role="group"
                  aria-label="Change layout density"
                >
                  <Button
                    size="icon"
                    variant={viewMode === 'compact' ? 'secondary' : 'ghost'}
                    onClick={() => handleSetViewMode('compact')}
                    className="h-8 w-8"
                    title="Standard Match Rows"
                    aria-label="Switch to Compact View"
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon"
                    variant={viewMode === 'condensed' ? 'secondary' : 'ghost'}
                    onClick={() => handleSetViewMode('condensed')}
                    className="h-8 w-8"
                    title="Condensed Table"
                    aria-label="Switch to Condensed 1-Line View"
                  >
                    <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    size="icon"
                    variant={viewMode === 'card' ? 'secondary' : 'ghost'}
                    onClick={() => handleSetViewMode('card')}
                    className="h-8 w-8"
                    title="Cards"
                    aria-label="Switch to Card Grid View"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>

                <Button
                  size="icon"
                  variant={showAdvancedFilters ? 'secondary' : 'outline'}
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className="h-9 w-9 shrink-0"
                  aria-expanded={showAdvancedFilters}
                  title="Filter Options"
                  aria-label="Filter Options"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="h-9 w-9 text-muted-foreground hover:text-foreground shrink-0"
                  title="Refresh Fixtures"
                  aria-label="Refresh Fixtures"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>

          {/* Tier 2: Model Filter Chips + Quick Navigation */}
          <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg overflow-x-auto no-scrollbar"
              role="group"
              aria-label="Filter fixtures by model profile"
            >
              {(
                [
                  { id: 'all', label: 'All Matches' },
                  { id: 'recommended', label: 'Featured' },
                  { id: 'high_confidence', label: 'High Certainty (80%+)' },
                  { id: 'pinned', label: 'Pinned ★' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    hapticService.selection();
                    startTransition(() => {
                      setQuickFilter(tab.id);
                      setPage(1);
                    });
                  }}
                  aria-pressed={quickFilter === tab.id}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    quickFilter === tab.id
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-8 text-xs font-semibold gap-1.5 whitespace-nowrap"
              >
                <Link to="/match-centre">
                  <span>Open Match Centre</span>
                  <ArrowRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Mobile Competition Strip */}
          <div
            className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar pt-1"
            role="group"
            aria-label="Filter fixtures by competition"
          >
            {dynamicLeagueTabs.map((l) => {
              const isSelected = league === l.id || (l.id === 'All' && !league) || league === l.name;
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    startTransition(() => {
                      setLeague(l.id === 'All' ? undefined : l.id);
                      setPage(1);
                    });
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 border transition-all select-none cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary font-semibold'
                      : 'bg-background text-muted-foreground border-border'
                  }`}
                >
                  {l.name}
                </button>
              );
            })}
          </div>

          {showAdvancedFilters && (
            <div className="pt-2.5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-muted-foreground">Model Threshold:</span>
                <div
                  className="flex items-center gap-1 bg-muted p-1 rounded-md"
                  role="group"
                  aria-label="Model confidence risk profile"
                >
                  {(['conservative', 'balanced', 'aggressive'] as RiskProfile[]).map((profile) => (
                    <button
                      key={profile}
                      type="button"
                      aria-pressed={preferences.riskProfile === profile}
                      onClick={() => {
                        hapticService.selection();
                        setRiskProfile(profile);
                        setPage(1);
                      }}
                      className={`px-2.5 py-0.5 text-xs font-medium rounded capitalize transition-all select-none cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        preferences.riskProfile === profile
                          ? 'bg-card text-foreground shadow-sm font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {profile}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <GeoRegionSelector variant="compact" />
                <button
                  type="button"
                  role="switch"
                  aria-checked={enableRegionalSort}
                  onClick={() => setEnableRegionalSort((prev) => !prev)}
                  className="text-xs text-muted-foreground hover:text-foreground font-medium"
                >
                  {enableRegionalSort ? `Region: ${region.shortLabel}` : 'Chronological'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Competition-Grouped Match Tables */}
        {filteredPredictions.length === 0 ? (
          <div className="text-center py-10 space-y-4 bg-card rounded-xl border border-border p-6 sm:p-8">
            <div className="space-y-1.5">
              <h2 className="font-bold text-base text-foreground">
                {isError && allUpcomingPool.length === 0
                  ? 'Could Not Synchronize Fixture Feed'
                  : allUpcomingPool.length === 0
                  ? 'Live Fixture Feed Temporarily Unavailable'
                  : dateFilter === 'today' && !searchQuery && !league && dateCounts.today === 0
                  ? 'Today’s match slate has kicked off — upcoming fixtures are ready'
                  : 'No fixtures match your current filter'}
              </h2>
              <p className="text-xs text-muted-foreground max-w-lg mx-auto leading-relaxed">
                {allUpcomingPool.length === 0
                  ? 'External fixture data is currently unavailable or reconnecting. You can retry syncing live fixtures or continue exploring league tables, team profiles, and statistical models below.'
                  : `View all ${allUpcomingPool.length} upcoming fixtures across Tomorrow & Weekend slates.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {allUpcomingPool.length === 0 ? (
                <>
                  <Button
                    onClick={() => refetch()}
                    disabled={isFetching}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
                    {isFetching ? 'Syncing Fixtures…' : 'Retry Fixture Sync'}
                  </Button>
                  <Button asChild variant="secondary" size="sm" className="text-xs">
                    <Link to="/standings">League Standings</Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm" className="text-xs">
                    <Link to="/teams">Team Profiles</Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm" className="text-xs">
                    <Link to="/player-centre">Player Stats</Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm" className="text-xs">
                    <Link to="/poisson-calculator">Poisson Calculator</Link>
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => {
                    setLeague(undefined);
                    setDateFilter('all');
                    setQuickFilter('all');
                    setRiskProfile('balanced');
                    setSearchQuery('');
                    setPage(1);
                  }}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  {dateFilter !== 'all' ? `Show All Upcoming (${allUpcomingPool.length})` : 'Reset Filters'}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {(() => {
              const expandedGroupNames = competitionGroups
                .filter((g) => !collapsedLeagues[g.leagueName] && g.matches.length > 0)
                .map((g) => g.leagueName);
              const adGroupNames = new Set(
                expandedGroupNames.filter((_, gIdx) => gIdx === 0 || gIdx === 2 || gIdx === 4)
              );

              return competitionGroups.map((group) => {
                const isCollapsed = Boolean(collapsedLeagues[group.leagueName]);
                const shouldRenderInFeedAd = adGroupNames.has(group.leagueName);
                const inFeedInsertIdx = Math.min(2, group.matches.length - 1);
                const secondInFeedInsertIdx =
                  group.matches.length >= 10 && group.leagueName === expandedGroupNames[0]
                    ? 8
                    : -1;
                return (
              <div
                key={group.leagueName}
                className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs"
              >
                {/* Aligned Competition Header Bar with Collapse Toggle */}
                <div className="px-4 py-2.5 bg-muted/35 border-b border-border grid grid-cols-1 sm:grid-cols-[64px_1fr_130px_168px] items-center gap-3">
                  <div className="sm:col-span-2 flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedLeagues((prev) => ({
                            ...prev,
                            [group.leagueName]: !prev[group.leagueName],
                          }))
                        }
                        aria-expanded={!isCollapsed}
                        aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${group.leagueName} fixtures`}
                        className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                      >
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      <h2 className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                        {group.leagueName}
                      </h2>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {group.country ? `· ${group.country}` : ''} ·{' '}
                        <span className="font-mono tabular-nums">{group.matches.length}</span>
                      </span>
                      {group.hubUrl && (
                        <Link
                          to={group.hubUrl}
                          className="text-xs font-medium text-primary hover:underline ml-1 hidden md:inline"
                        >
                          Overview
                        </Link>
                      )}
                    </div>
                    {!isCollapsed && (
                      <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                        Proj. xG
                      </span>
                    )}
                  </div>

                  {!isCollapsed && (
                    <>
                      <div className="hidden sm:block text-right pr-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                        Forecast
                      </div>

                      <div className="hidden sm:grid grid-cols-3 gap-1.5 w-[168px] text-center text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                        <span>Home (1)</span>
                        <span>Draw (X)</span>
                        <span>Away (2)</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Match Rows */}
                {!isCollapsed && (viewMode === 'card' ? (
                  <div className="p-4 grid gap-4 sm:grid-cols-2">
                    {group.matches.map((p, idx) => (
                      <Fragment key={p.id}>
                        <PredictionCard prediction={p} viewMode="card" />
                        {shouldRenderInFeedAd &&
                          (idx === inFeedInsertIdx || idx === secondInFeedInsertIdx) && (
                          <AdBannerInFeed feedStyle="card" className="sm:col-span-2" />
                        )}
                      </Fragment>
                    ))}
                  </div>
                ) : (
                  <div className="divide-y divide-border/60">
                    {group.matches.map((p, idx) => (
                      <Fragment key={p.id}>
                        <PredictionCard
                          prediction={p}
                          viewMode={viewMode === 'condensed' ? 'condensed' : 'compact'}
                        />
                        {shouldRenderInFeedAd &&
                          (idx === inFeedInsertIdx || idx === secondInFeedInsertIdx) && (
                          <AdBannerInFeed
                            feedStyle={viewMode === 'condensed' ? 'condensed' : 'compact'}
                          />
                        )}
                      </Fragment>
                    ))}
                  </div>
                ))}
              </div>
              );
            });
            })()}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-border bg-card shadow-sm"
                aria-label="Fixtures pagination"
              >
                <span className="text-xs text-muted-foreground font-mono tabular-nums">
                  {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredPredictions.length)} of{' '}
                  {filteredPredictions.length}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage <= 1 || isFetching}
                    className="h-8 px-3 text-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Prev
                  </Button>
                  <span className="text-xs font-mono tabular-nums text-foreground font-semibold px-1">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage >= totalPages || isFetching}
                    className="h-8 px-3 text-xs"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
                  </Button>
                </div>
              </nav>
            )}
          </div>
        )}

        {/* Intelligence & Research Deep Links */}
        <DeferredFeedSection minHeightClass="min-h-[140px]">
          <div className="rounded-xl border border-border bg-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/football-explorer"
              className="group p-3.5 rounded-lg border border-border/70 hover:border-primary/40 bg-muted/20 transition-colors"
            >
              <p className="text-xs font-bold text-primary">Global Football Data Explorer</p>
              <p className="text-xs text-muted-foreground mt-1">
                Compare league scoring trends, Expected Goals (xG), and club tables across domestic and African competitions.
              </p>
            </Link>
            <Link
              to="/football-assistant"
              className="group p-3.5 rounded-lg border border-border/70 hover:border-primary/40 bg-muted/20 transition-colors"
            >
              <p className="text-xs font-bold text-primary">AI Football Research Analyst</p>
              <p className="text-xs text-muted-foreground mt-1">
                Explore tactical patterns, xG performance gaps, and verified team statistics with grounded explanations.
              </p>
            </Link>
            <Link
              to="/model-transparency"
              className="group p-3.5 rounded-lg border border-border/70 hover:border-primary/40 bg-muted/20 transition-colors"
            >
              <p className="text-xs font-bold text-primary">Model Transparency &amp; Calibration</p>
              <p className="text-xs text-muted-foreground mt-1">
                Inspect Brier scores, calibration curves, sample coverage, and documented limitations of our statistical models.
              </p>
            </Link>
          </div>
        </DeferredFeedSection>
      </div>
    </div>
  );
};
