import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Compass,
  BarChart3,
  ArrowUpRight,
  Share2,
} from "lucide-react";
import { usePredictions } from "@/hooks/usePredictions";
import { useFestiveMood } from "@/hooks/useFestiveMood";
import { TeamLogo } from "@/components/TeamLogo";
import { CompetitionLogo } from "@/components/CompetitionLogo";
import { StadiumHero } from "@/components/StadiumHero";
import { getConfidence } from "@/types/prediction";
import { isPlayedOrPastMatch } from "@/lib/dateFilterUtils";
import { buildCanonicalShareUrl } from "@/utils/referralLinks";

const FEATURED_HERO_COMPETITIONS = [
  "Premier League",
  "Champions League",
  "La Liga",
  "Kenyan Premier League",
  "CAF Champions League",
];

function formatSlug(home?: string, away?: string): string {
  const clean = (s?: string) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  return `${clean(home)}-vs-${clean(away)}`;
}

export const Hero = () => {
  const { predictions, data } = usePredictions(1);
  const { festiveEnabled } = useFestiveMood();

  const spotlightMatch = useMemo(() => {
    const pool = (data?.allPredictions ?? predictions).filter((m) => !isPlayedOrPastMatch(m));
    if (pool.length === 0) return null;
    return [...pool].sort((a, b) => getConfidence(b) - getConfidence(a))[0];
  }, [data?.allPredictions, predictions]);

  const spotlightMeta = useMemo(() => {
    if (!spotlightMatch) return null;
    const conf = getConfidence(spotlightMatch);
    const rawHome = Number(spotlightMatch.home_win_probability ?? 42);
    const rawDraw = Number(spotlightMatch.draw_probability ?? 26);
    const rawAway = Number(
      spotlightMatch.away_win_probability ?? Math.max(8, 100 - rawHome - rawDraw)
    );
    const probTotal = Math.max(1, rawHome + rawDraw + rawAway);
    const homeProb = Math.round((rawHome / probTotal) * 100);
    const drawProb = Math.round((rawDraw / probTotal) * 100);
    const awayProb = Math.max(0, 100 - homeProb - drawProb);
    const homeXg = spotlightMatch.expected_home_goals != null
      ? Number(spotlightMatch.expected_home_goals).toFixed(2)
      : "—";
    const awayXg = spotlightMatch.expected_away_goals != null
      ? Number(spotlightMatch.expected_away_goals).toFixed(2)
      : "—";
    const matchTitle = `${spotlightMatch.home_team} vs ${spotlightMatch.away_team}`;
    const slug = formatSlug(spotlightMatch.home_team, spotlightMatch.away_team);
    return {
      conf,
      homeProb,
      drawProb,
      awayProb,
      homeXg,
      awayXg,
      matchTitle,
      slug,
    };
  }, [spotlightMatch]);

  return (
    <StadiumHero priority>
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 py-5 sm:py-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
          <div className="lg:col-span-7 flex flex-col justify-center gap-3">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#A7B2BE]">
                <span className="text-[#16C784] font-bold">PredictPro Intelligence</span>
                <span aria-hidden="true">·</span>
                <span>Expected Goals (xG) &amp; Match Telemetry</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#F5B942] font-semibold">Transparent Statistical Models</span>
                {festiveEnabled && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-rose-300 font-semibold">Merry Christmas &amp; Festive Fixtures</span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[2.35rem] font-extrabold tracking-tight text-white leading-[1.08] text-balance max-w-2xl">
                UNDERSTAND FOOTBALL BEYOND THE SCORELINE.
              </h1>

              <p className="text-sm sm:text-base text-[#A7B2BE] leading-relaxed max-w-xl">
                Explore football through advanced statistics, expected goals, team performance, player analytics and AI-powered explanations.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  size="default"
                  className="h-10 px-5 text-xs font-bold gap-2 whitespace-nowrap shrink-0 bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90 shadow-xs"
                >
                  <Link to="/match-centre">
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Explore Matches</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="default"
                  className="h-10 px-4 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0 border-[#F5B942]/50 bg-[#101820]/85 hover:bg-[#141E27] text-white hover:text-white"
                >
                  <Link to="/football-explorer">
                    <Compass className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
                    <span>Discover Football Intelligence</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#A7B2BE]" aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              {/* Authentic Competition Crests Strip */}
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#A7B2BE]">
                {FEATURED_HERO_COMPETITIONS.map((comp) => (
                  <Link
                    key={comp}
                    to="/football-explorer"
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <CompetitionLogo league={comp} size="xs" />
                    <span className="font-medium">{comp}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-xl border border-white/10 bg-[#141E27]/95 backdrop-blur-xs text-white p-3.5 sm:p-4 flex flex-col justify-between gap-3 min-h-[196px] shadow-lg">
              {spotlightMatch && spotlightMeta ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#A7B2BE]">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#16C784] truncate">
                      <CompetitionLogo league={spotlightMatch.league} size="xs" />
                      <span className="truncate">{spotlightMatch.league}</span>
                    </span>
                    <span className="font-mono tabular-nums shrink-0 text-[#F5B942] font-semibold">
                      Scheduled · Model View
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-1">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <TeamLogo
                        team={spotlightMatch.home_team}
                        logoUrl={spotlightMatch.home_logo}
                        league={spotlightMatch.league}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {spotlightMatch.home_team}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-[#A7B2BE]">
                          {spotlightMeta.homeXg !== "—" ? `${spotlightMeta.homeXg} xG` : "xG Unavailable"}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-[11px] font-bold text-[#A7B2BE] px-2.5 py-1 rounded-md bg-[#101820] border border-white/10 shrink-0">
                      VS
                    </span>

                    <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1 text-right">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {spotlightMatch.away_team}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-[#A7B2BE]">
                          {spotlightMeta.awayXg !== "—" ? `${spotlightMeta.awayXg} xG` : "xG Unavailable"}
                        </p>
                      </div>
                      <TeamLogo
                        team={spotlightMatch.away_team}
                        logoUrl={spotlightMatch.away_logo}
                        league={spotlightMatch.league}
                        size="md"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                      <span>Home · {spotlightMeta.homeProb}%</span>
                      <span>Draw · {spotlightMeta.drawProb}%</span>
                      <span>Away · {spotlightMeta.awayProb}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#101820]" aria-hidden="true">
                      <div
                        className="h-full bg-[#16C784] transition-all"
                        style={{ width: `${spotlightMeta.homeProb}%` }}
                      />
                      <div
                        className="h-full bg-slate-500 transition-all"
                        style={{ width: `${spotlightMeta.drawProb}%` }}
                      />
                      <div
                        className="h-full bg-[#F5B942] transition-all"
                        style={{ width: `${spotlightMeta.awayProb}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#A7B2BE]">Model Probability Balance</p>
                      <p className="text-xs font-bold text-white truncate">
                        {spotlightMatch.home_team} {spotlightMeta.homeProb}% · Draw {spotlightMeta.drawProb}% · {spotlightMatch.away_team} {spotlightMeta.awayProb}%
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const shareUrl = buildCanonicalShareUrl(`/predict/${spotlightMeta.slug}`);
                          const shareText = `${spotlightMeta.matchTitle} (${spotlightMatch.league}) — Statistical Preview & xG\n${shareUrl}`;
                          if (navigator.share) {
                            try {
                              await navigator.share({
                                title: `${spotlightMeta.matchTitle} Analysis`,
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
                              .then(({ toast }) => toast.success("Copied match analysis link"))
                              .catch(() => {});
                          } catch {
                            // ignore clipboard error
                          }
                        }}
                        aria-label={`Share ${spotlightMeta.matchTitle} analysis`}
                        title="Share match analysis"
                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#A7B2BE] hover:text-white hover:bg-[#101820] transition-colors cursor-pointer shrink-0"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-xs font-semibold text-white hover:text-[#16C784] hover:bg-[#101820] whitespace-nowrap"
                      >
                        <Link to={`/predict/${spotlightMeta.slug}`}>
                          <span>Match Analysis</span>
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
                      PredictPro Statistical Engine
                    </span>
                    <span className="font-mono tabular-nums">Bivariate Poisson · xG</span>
                  </div>

                  <div className="space-y-2 py-1">
                    <p className="text-base font-bold text-white leading-snug">
                      Data-Driven Football Analysis &amp; Explanations
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Examine match probabilities, rolling Expected Goals (xG), team form, and transparent historical model calibration across global leagues.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 font-mono tabular-nums">
                    <div>
                      <p className="text-[10px] text-[#A7B2BE]">Methodology</p>
                      <p className="text-xs font-bold text-[#16C784]">Dixon-Coles</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#A7B2BE]">Telemetry</p>
                      <p className="text-xs font-bold text-white">xG &amp; Form</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#A7B2BE]">Transparency</p>
                      <p className="text-xs font-bold text-[#F5B942]">Brier Audited</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </StadiumHero>
  );
};
