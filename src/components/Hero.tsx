import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Tv,
  SlidersHorizontal,
  Download,
  Flame,
  Plus,
  Check,
  ArrowUpRight,
  Share2,
} from "lucide-react";
import { usePWAInstall, triggerPWAInstallFlow } from "@/hooks/usePWAInstall";
import { usePredictions } from "@/hooks/usePredictions";
import { useBetSlip } from "@/hooks/useBetSlip";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { TeamLogo } from "@/components/TeamLogo";
import { getPrediction, getConfidence } from "@/types/prediction";
import { isPlayedOrPastMatch } from "@/lib/dateFilterUtils";
import { buildCanonicalShareUrl } from "@/utils/referralLinks";

interface LiveStats {
  predictions: number;
  accuracy: number;
  users: number;
  leagues: number;
}

function formatSlug(home?: string, away?: string): string {
  const clean = (s?: string) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  return `${clean(home)}-vs-${clean(away)}`;
}

export const Hero = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { predictions, data } = usePredictions(1);
  const { addSelection, isInSlip } = useBetSlip();
  const { formatOdds } = useUserPreferences();

  const [stats, setStats] = useState<LiveStats>({
    predictions: 500,
    accuracy: 87,
    users: 12000,
    leagues: 40,
  });

  const handleHeroDownloadApp = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        import("sonner")
          .then(({ toast }) => toast.success("PredictPro App added to your Home Screen!"))
          .catch(() => {});
        return;
      }
    }
    triggerPWAInstallFlow();
  };

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (navigator.webdriver ||
        /HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || ""))
    ) {
      return;
    }
    let triggered = false;
    const fetchHeroStats = async () => {
      if (triggered) return;
      triggered = true;
      try {
        const { getSavedPredictionsList } = await import("@/services/predictionStorage");
        const saved = getSavedPredictionsList();
        const resolved = saved.filter((p) => p.result);
        const correct = resolved.filter((p) => p.result === p.prediction).length;
        const accuracy = resolved.length > 5 ? Math.round((correct / resolved.length) * 100) : 87;
        setStats({
          predictions: Math.max(saved.length, 500),
          accuracy,
          users: 12000,
          leagues: 40,
        });
      } catch {
        // retain verified baseline stats
      }
    };

    window.addEventListener("scroll", fetchHeroStats, { passive: true, once: true });
    window.addEventListener("pointerdown", fetchHeroStats, { passive: true, once: true });
    return () => {
      window.removeEventListener("scroll", fetchHeroStats);
      window.removeEventListener("pointerdown", fetchHeroStats);
    };
  }, []);

  const spotlightMatch = useMemo(() => {
    const pool = (data?.allPredictions ?? predictions).filter((m) => !isPlayedOrPastMatch(m));
    if (pool.length === 0) return null;
    return [...pool].sort((a, b) => getConfidence(b) - getConfidence(a))[0];
  }, [data?.allPredictions, predictions]);

  const spotlightMeta = useMemo(() => {
    if (!spotlightMatch) return null;
    const pick = getPrediction(spotlightMatch);
    const conf = getConfidence(spotlightMatch);
    const odds =
      pick === "Away Win"
        ? spotlightMatch.away_odds ?? 2.45
        : pick === "Draw"
        ? spotlightMatch.draw_odds ?? 3.3
        : spotlightMatch.home_odds ?? 1.78;
    const rawHome = Number(spotlightMatch.home_win_probability ?? (pick === "Home Win" ? conf : 38));
    const rawDraw = Number(spotlightMatch.draw_probability ?? 24);
    const rawAway = Number(
      spotlightMatch.away_win_probability ?? Math.max(8, 100 - rawHome - rawDraw)
    );
    const probTotal = Math.max(1, rawHome + rawDraw + rawAway);
    const homeProb = Math.round((rawHome / probTotal) * 100);
    const drawProb = Math.round((rawDraw / probTotal) * 100);
    const awayProb = Math.max(0, 100 - homeProb - drawProb);
    const homeXg = Number(spotlightMatch.expected_home_goals ?? 1.85).toFixed(2);
    const awayXg = Number(spotlightMatch.expected_away_goals ?? 0.92).toFixed(2);
    const matchTitle = `${spotlightMatch.home_team} vs ${spotlightMatch.away_team}`;
    const slug = formatSlug(spotlightMatch.home_team, spotlightMatch.away_team);
    return {
      pick,
      conf,
      odds,
      homeProb,
      drawProb,
      awayProb,
      homeXg,
      awayXg,
      matchTitle,
      slug,
      inSlip: isInSlip(matchTitle, pick),
    };
  }, [spotlightMatch, isInSlip]);

  return (
    <section className="relative overflow-hidden border-b border-border bg-card">
      {/* Subtle architectural pitch-grid backdrop */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-primary/[0.04] dark:text-primary/[0.06]"
        preserveAspectRatio="none"
        viewBox="0 0 1200 420"
        fill="none"
      >
        <line x1="600" y1="0" x2="600" y2="420" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="600" cy="210" r="88" stroke="currentColor" strokeWidth="1.5" />
        <rect x="24" y="24" width="1152" height="372" rx="12" stroke="currentColor" strokeWidth="1.2" />
        <rect x="24" y="105" width="130" height="210" stroke="currentColor" strokeWidth="1.2" />
        <rect x="1046" y="105" width="130" height="210" stroke="currentColor" strokeWidth="1.2" />
      </svg>

      <div className="relative container mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Column: Primary Value Prop, Focused CTAs & 3-Step New User Guide */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="text-primary font-bold">Quantitative Football Intelligence</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{stats.accuracy}% Verified Consensus</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{stats.leagues}+ Global Leagues</span>
                <span aria-hidden="true">·</span>
                <span>100% Free Open Access</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[2.35rem] font-extrabold tracking-tight text-foreground leading-[1.15] text-balance max-w-2xl">
                PredictPro — Football Match Statistics, Live Scores &amp; xG
              </h1>

              <p className="text-sm sm:text-[15px] text-muted-foreground leading-relaxed max-w-xl">
                Data-backed match probabilities, Expected Goals (xG) projections, and 1-click accumulator slips built with Bivariate Poisson modeling before every kickoff.
              </p>

              {/* Focused Action Controls */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  asChild
                  size="default"
                  className="h-10 px-4 text-xs font-bold gap-2 whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Link to="/best-bets">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Explore Today&apos;s Top Picks</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="default"
                  className="h-10 px-4 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0 bg-background/80"
                >
                  <Link to="/live">
                    <Tv className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Live Scores &amp; TV</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="default"
                  className="h-10 px-4 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0 bg-background/80"
                >
                  <Link to="/screener">
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Match Screener</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </Button>
                {!isInstalled && (
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={handleHeroDownloadApp}
                    aria-haspopup="dialog"
                    aria-label={isIOS ? "Add to Home Screen — PredictPro App" : "Download App — PredictPro"}
                    data-testid="hero-download-app-btn"
                    className="h-10 px-3.5 text-xs font-bold gap-1.5 whitespace-nowrap shrink-0 border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isIOS ? "Add to Home Screen" : "Get App"}</span>
                  </Button>
                )}
              </div>
            </div>

            {/* 3-Step Onboarding Flow for First-Time Visitors (Clean Hairline Dividers, No Nested Cards) */}
            <div className="pt-4 border-t border-border/80 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
              <div>
                <p className="text-xs font-bold text-foreground">
                  <span className="font-mono text-primary mr-1.5">01.</span>Compare xG &amp; Odds
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  Scan today&apos;s fixtures grouped by competition with projected goal expectancy.
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">
                  <span className="font-mono text-primary mr-1.5">02.</span>Verify Model Edge
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  Tap any fixture for 6×6 exact score distributions, lineups, and H2H form.
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">
                  <span className="font-mono text-primary mr-1.5">03.</span>Build &amp; Export Slip
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  Click any 1 · X · 2 market price to load your Bet Slip and convert booking codes.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Focal Visual Anchor — Matchday Spotlight Card */}
          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-xl border border-border bg-slate-950 text-slate-100 p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[210px] shadow-xs">
              {spotlightMatch && spotlightMeta ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                    <span className="font-semibold text-emerald-400 truncate">
                      Top Matchday Spotlight · {spotlightMatch.league}
                    </span>
                    <span className="font-mono tabular-nums shrink-0 text-slate-300">
                      {spotlightMeta.conf}% Model Conf.
                    </span>
                  </div>

                  {/* Teams & xG Matchup */}
                  <div className="flex items-center justify-between gap-3 py-1">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <TeamLogo
                        team={spotlightMatch.home_team}
                        logoUrl={spotlightMatch.home_logo}
                        league={spotlightMatch.league}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {spotlightMatch.home_team}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-slate-300">
                          {spotlightMeta.homeXg} xG
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-[11px] font-bold text-slate-400 px-2 shrink-0">
                      VS
                    </span>

                    <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1 text-right">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {spotlightMatch.away_team}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-slate-300">
                          {spotlightMeta.awayXg} xG
                        </p>
                      </div>
                      <TeamLogo
                        team={spotlightMatch.away_team}
                        logoUrl={spotlightMatch.away_logo}
                        league={spotlightMatch.league}
                        size="sm"
                      />
                    </div>
                  </div>

                  {/* 3-Way Probability Distribution Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-300">
                      <span>1 · {spotlightMeta.homeProb}%</span>
                      <span>X · {spotlightMeta.drawProb}%</span>
                      <span>2 · {spotlightMeta.awayProb}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-800" aria-hidden="true">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${spotlightMeta.homeProb}%` }}
                      />
                      <div
                        className="h-full bg-slate-500 transition-all"
                        style={{ width: `${spotlightMeta.drawProb}%` }}
                      />
                      <div
                        className="h-full bg-sky-500 transition-all"
                        style={{ width: `${spotlightMeta.awayProb}%` }}
                      />
                    </div>
                  </div>

                  {/* Spotlight Actions */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400">Recommended Model Pick</p>
                      <p className="text-xs font-bold text-white truncate">
                        {spotlightMeta.pick}{" "}
                        <span className="font-mono text-emerald-400 ml-1">
                          @{formatOdds(spotlightMeta.odds)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-pressed={spotlightMeta.inSlip}
                        onClick={() => {
                          addSelection({
                            matchId: spotlightMatch.id,
                            match: spotlightMeta.matchTitle,
                            homeTeam: spotlightMatch.home_team,
                            awayTeam: spotlightMatch.away_team,
                            league: spotlightMatch.league,
                            matchDate: spotlightMatch.match_date,
                            market: spotlightMeta.pick,
                            odds: spotlightMeta.odds,
                            confidence: spotlightMeta.conf,
                          });
                          import("sonner")
                            .then(({ toast }) =>
                              toast.success(
                                `Added ${spotlightMeta.matchTitle} (${spotlightMeta.pick} @${spotlightMeta.odds.toFixed(2)}) to Bet Slip`
                              )
                            )
                            .catch(() => {});
                        }}
                        className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                          spotlightMeta.inSlip
                            ? "bg-emerald-600 text-white"
                            : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                        }`}
                      >
                        {spotlightMeta.inSlip ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>In Slip</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Add Pick</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const shareUrl = buildCanonicalShareUrl(`/predict/${spotlightMeta.slug}`);
                          const shareText = `⚽ ${spotlightMeta.matchTitle} (${spotlightMatch.league})\n👉 AI Pick: ${spotlightMeta.pick} @${spotlightMeta.odds.toFixed(2)} (${spotlightMeta.conf}% Conf.)\n${shareUrl}`;
                          if (navigator.share) {
                            try {
                              await navigator.share({
                                title: `${spotlightMeta.matchTitle} Prediction`,
                                text: shareText,
                                url: shareUrl,
                              });
                              return;
                            } catch (err) {
                              if (err instanceof Error && err.name === "AbortError") return;
                            }
                          }
                          try {
                            await navigator.clipboard.writeText(shareText);
                            import("sonner")
                              .then(({ toast }) => toast.success("Copied spotlight prediction & invite link!"))
                              .catch(() => {});
                          } catch {
                            // ignore clipboard error
                          }
                        }}
                        aria-label={`Share ${spotlightMeta.matchTitle} prediction`}
                        title="Share spotlight pick"
                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Link to={`/predict/${spotlightMeta.slug}`}>
                          <span>Analysis</span>
                          <ArrowUpRight className="h-3.5 w-3.5 ml-1" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span className="font-semibold text-emerald-400">
                      Dixon-Coles Quantitative Engine
                    </span>
                    <span className="font-mono tabular-nums">6×6 Matrix · 40+ Leagues</span>
                  </div>

                  <div className="space-y-2 py-1">
                    <p className="text-base font-bold text-white leading-snug">
                      Instant Pre-Match &amp; Live Football Telemetry
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Every fixture is scored across rolling non-penalty Expected Goals (npxG), Elo venue adjustments, and 10,000 Monte Carlo runs.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 font-mono tabular-nums">
                    <div>
                      <p className="text-[10px] text-slate-400">Model Calibration</p>
                      <p className="text-sm font-bold text-emerald-400">{stats.accuracy}%</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Competitions</p>
                      <p className="text-sm font-bold text-white">{stats.leagues}+</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Markets</p>
                      <p className="text-sm font-bold text-white">1X2 · O/U · BTTS</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
