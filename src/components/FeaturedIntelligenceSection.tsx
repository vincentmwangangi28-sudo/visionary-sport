import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Film,
  LineChart,
  PlayCircle,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { usePredictions } from '@/hooks/usePredictions';
import { FALLBACK_STANDINGS } from '@/data/standingsData';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { EpisodeThumbnail } from '@/components/EpisodeThumbnail';

const BEYOND_EPISODE_PREVIEWS = [
  { number: '01', title: 'THE xG DETECTIVE', duration: '08:40' },
  { number: '02', title: 'FORM VS REPUTATION', duration: '09:15' },
  { number: '03', title: 'RIVALRY REWIND', duration: '07:55' },
  { number: '04', title: 'INSIDE THE NUMBERS', duration: '10:10' },
  { number: '05', title: 'THE PREDICTPRO MATCH LAB', duration: '11:05' },
];

export const FeaturedIntelligenceSection: React.FC = () => {
  const { data, predictions } = usePredictions(1);

  const metrics = useMemo(() => {
    const fixtures = data?.allPredictions ?? predictions ?? [];
    const activeCount = fixtures.length;
    const withXg = fixtures.filter(
      (f) => f.expected_home_goals != null && f.expected_away_goals != null
    );
    const avgXg =
      withXg.length > 0
        ? (
            withXg.reduce(
              (acc, f) =>
                acc + Number(f.expected_home_goals || 0) + Number(f.expected_away_goals || 0),
              0
            ) / withXg.length
          ).toFixed(2)
        : null;

    const leagueCounts = new Map<string, number>();
    for (const f of fixtures) {
      if (f.league) {
        leagueCounts.set(f.league, (leagueCounts.get(f.league) || 0) + 1);
      }
    }
    const topCompetitions = [...leagueCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const allStandingRows = Object.values(FALLBACK_STANDINGS).flat();
    const topScoringClub = [...allStandingRows].sort(
      (a, b) => b.gf / Math.max(1, b.played) - a.gf / Math.max(1, a.played)
    )[0];
    const tightestDefenseClub = [...allStandingRows].sort(
      (a, b) => a.ga / Math.max(1, a.played) - b.ga / Math.max(1, b.played)
    )[0];

    return {
      activeCount,
      xgCoverageCount: withXg.length,
      avgXg,
      topCompetitions,
      topScoringClub,
      tightestDefenseClub,
      standingsLeaguesCount: Object.keys(FALLBACK_STANDINGS).length,
    };
  }, [data?.allPredictions, predictions]);

  return (
    <section
      aria-label="Featured Football Intelligence and Educational Series"
      className="container mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="text-emerald-800 dark:text-[#16C784]">PredictPro Intelligence Desk</span>
            <span className="text-muted-foreground" aria-hidden="true">·</span>
            <span className="text-amber-800 dark:text-[#F5B942]">Verified Statistical Snapshots</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
            Featured Football Intelligence
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Team performance metrics, expected goals (xG) trends, competition benchmarks, and educational breakdowns — grounded transparently in verified match data.
          </p>
        </div>

        <Link
          to="/model-transparency"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-[#16C784] hover:underline shrink-0"
        >
          <span>Inspect Model Transparency</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* 4 Intelligence Pillar Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Team Performance Insights */}
        <article className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between gap-4 hover:border-[#16C784]/50 transition-colors">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-[#16C784]">
                Team Intelligence
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-800 dark:text-[#16C784]" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              Attacking &amp; Defensive Leaders
            </h3>
            <div className="space-y-2 text-xs">
              <div className="rounded-lg bg-muted/40 border border-border/60 p-2.5 flex items-center gap-2.5">
                {metrics.topScoringClub && (
                  <TeamLogo
                    team={metrics.topScoringClub.team}
                    logoUrl={metrics.topScoringClub.logo}
                    size="sm"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground">Highest Scoring Rate</p>
                  <p className="font-bold text-foreground truncate">
                    {metrics.topScoringClub
                      ? `${metrics.topScoringClub.team} (${(
                          metrics.topScoringClub.gf / Math.max(1, metrics.topScoringClub.played)
                        ).toFixed(2)} GF/gm)`
                      : 'Loading standings…'}
                  </p>
                </div>
              </div>
              <div className="rounded-lg bg-muted/40 border border-border/60 p-2.5 flex items-center gap-2.5">
                {metrics.tightestDefenseClub && (
                  <TeamLogo
                    team={metrics.tightestDefenseClub.team}
                    logoUrl={metrics.tightestDefenseClub.logo}
                    size="sm"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground">Lowest Conceded Rate</p>
                  <p className="font-bold text-foreground truncate">
                    {metrics.tightestDefenseClub
                      ? `${metrics.tightestDefenseClub.team} (${(
                          metrics.tightestDefenseClub.ga /
                          Math.max(1, metrics.tightestDefenseClub.played)
                        ).toFixed(2)} GA/gm)`
                      : 'Loading standings…'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <Link
            to="/teams"
            className="inline-flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-[#16C784] hover:underline pt-1"
          >
            <span>Open Team Profiles</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </article>

        {/* 2. Expected Goals (xG) Analysis */}
        <article className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between gap-4 hover:border-[#16C784]/50 transition-colors">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-[#F5B942]">
                Expected Goals (xG)
              </span>
              <BarChart3 className="h-4 w-4 text-amber-800 dark:text-[#F5B942]" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              Matchday xG Telemetry Coverage
            </h3>
            <div className="rounded-lg bg-muted/40 border border-border/60 p-3 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">Avg Projected Match xG</span>
                <span className="font-mono tabular-nums text-lg font-extrabold text-foreground">
                  {metrics.avgXg ?? '—'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-[#16C784]"
                  style={{
                    width: `${
                      metrics.activeCount > 0
                        ? Math.round((metrics.xgCoverageCount / metrics.activeCount) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="text-[11px] font-mono tabular-nums text-muted-foreground">
                {metrics.xgCoverageCount}/{metrics.activeCount} active fixtures include direct xG telemetry
              </p>
            </div>
          </div>
          <Link
            to="/match-centre"
            className="inline-flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-[#16C784] hover:underline pt-1"
          >
            <span>Open Match Centre</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </article>

        {/* 3. Competition Statistics & Trends */}
        <article className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between gap-4 hover:border-[#16C784]/50 transition-colors">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-[#16C784]">
                Competitions
              </span>
              <Trophy className="h-4 w-4 text-emerald-800 dark:text-[#16C784]" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              Active League Slate &amp; KPL
            </h3>
            <div className="space-y-1.5">
              {metrics.topCompetitions.length > 0 ? (
                metrics.topCompetitions.map(([league, count]) => (
                  <div
                    key={league}
                    className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-0"
                  >
                    <span className="inline-flex items-center gap-2 text-foreground font-medium truncate pr-2">
                      <CompetitionLogo league={league} size="xs" />
                      <span className="truncate">{league}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-amber-800 dark:text-[#F5B942] font-semibold shrink-0">
                      {count} {count === 1 ? 'match' : 'matches'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">
                  {metrics.standingsLeaguesCount} supported competitions indexed in Global Explorer.
                </p>
              )}
            </div>
          </div>
          <Link
            to="/football-explorer"
            className="inline-flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-[#16C784] hover:underline pt-1"
          >
            <span>Explore Competitions</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </article>

        {/* 4. Player Analytics & AI Research */}
        <article className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between gap-4 hover:border-[#16C784]/50 transition-colors">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-[#F5B942]">
                Players &amp; AI Research
              </span>
              <Users className="h-4 w-4 text-amber-800 dark:text-[#F5B942]" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              Verified Player Metrics &amp; Analyst
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Compare verified goals, assists, shots per 90, and xG/xA profiles without fabricated filler, or query our AI Football Analyst for plain-language explanations.
            </p>
            <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-muted-foreground">
              <LineChart className="h-3.5 w-3.5 text-emerald-800 dark:text-[#16C784] shrink-0" aria-hidden="true" />
              <span>Zero synthetic player stats</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <Link
              to="/player-centre"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-[#16C784] hover:underline"
            >
              <span>Player Centre</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
            <Link
              to="/football-assistant"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-[#F5B942] hover:underline"
            >
              <span>AI Analyst</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>

      {/* Beyond the Scoreline Educational Video Series Promo with Authentic Episode Thumbnails */}
      <div className="rounded-2xl border border-[#F5B942]/30 bg-card p-5 sm:p-6 relative overflow-hidden space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#16C784]/[0.07] via-transparent to-[#F5B942]/[0.08]"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-[#F5B942]">
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Educational Video &amp; Analytics Series</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-foreground">
              Beyond the Scoreline — Understanding Football Through Data
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Five interactive episodes examining why Expected Goals (xG) expose short-term finishing variance, how recent form separates from club reputation, and how tactical trends shape football results.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/beyond-the-scoreline"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16C784] text-[#080D12] font-bold text-xs hover:brightness-110 transition-all"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>Explore Beyond the Scoreline</span>
            </Link>
            <Link
              to="/methodology"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-border bg-background/70 text-foreground font-semibold text-xs hover:bg-muted transition-colors"
            >
              <TrendingUp className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
              <span>Read Methodology</span>
            </Link>
          </div>
        </div>

        {/* 5 Custom Episode Artwork Strip */}
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {BEYOND_EPISODE_PREVIEWS.map((ep) => (
            <Link
              key={ep.number}
              to="/beyond-the-scoreline"
              className="group block focus:outline-none"
            >
              <EpisodeThumbnail
                episodeNumber={ep.number}
                title={ep.title}
                duration={ep.duration}
                variant="compact"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedIntelligenceSection;
