import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { AdBannerCardFooter } from "@/components/AdBanner";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { TelegramPromoBanner } from "@/components/TelegramPromoBanner";
import { TeamLogo } from "@/components/TeamLogo";
import { CompetitionLogo } from "@/components/CompetitionLogo";
import { FormIndicator } from "@/components/FormIndicator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENT_SEASON_STANDINGS } from "@/data/standingsData";
import { useEngineFixtures, useEngineStandings } from "@/hooks/useFootballEngine";
import { slugifyEntity, type CanonicalStandingRow } from "@/lib/footballEngineTypes";
import { ArrowRight, Calendar, Flag, Globe, Shield, Trophy } from "lucide-react";

const FEATURED_KPL_CLUBS = [
  { name: "Gor Mahia", slug: "gor-mahia" },
  { name: "Tusker FC", slug: "tusker" },
  { name: "AFC Leopards", slug: "afc-leopards" },
  { name: "Kenya Police", slug: "kenya-police" },
  { name: "Bandari", slug: "bandari" },
  { name: "KCB", slug: "kcb" },
];

export default function KPLPredictions() {
  const { data: standingsRes, isLoading: standingsLoading } = useEngineStandings("ken.1");
  const { data: fixturesRes, isLoading: fixturesLoading } = useEngineFixtures({
    league: "ken.1",
    status: "all",
    limit: 24,
  });

  const tableRows = useMemo<CanonicalStandingRow[]>(() => {
    const live = standingsRes?.data?.rows || [];
    if (live.length > 0) return live;
    return (CURRENT_SEASON_STANDINGS[276] || []).map((r) => ({
      position: r.position,
      teamId: slugifyEntity(r.team),
      team: r.team,
      logo: null,
      played: r.played,
      won: r.won,
      drawn: r.drawn,
      lost: r.lost,
      gf: r.gf,
      ga: r.ga,
      gd: r.gf - r.ga,
      points: r.points,
      pointsPerGame: r.played > 0 ? Number((r.points / r.played).toFixed(2)) : 0,
      goalsPerGame: r.played > 0 ? Number((r.gf / r.played).toFixed(2)) : 0,
      concededPerGame: r.played > 0 ? Number((r.ga / r.played).toFixed(2)) : 0,
      form: Array.isArray(r.form) ? r.form.join("") : String(r.form || ""),
    }));
  }, [standingsRes]);

  const fixtures = useMemo(() => fixturesRes?.data || [], [fixturesRes]);

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col justify-between">
      <SEO
        title="Kenyan Premier League (KPL) Stats & Form | PredictPro"
        description="Explore verified FKF Kenyan Premier League (ken.1) standings, Gor Mahia & AFC Leopards form trends, scoring rates, and matchday statistical profiles."
        canonical="/kpl-predictions"
        keywords="kenyan premier league analytics, fkf premier league standings, gor mahia vs afc leopards stats, tusker fc form, kenya football data"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'What FKF Kenyan Premier League data is tracked on PredictPro?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'PredictPro tracks live FKF Premier League (ken.1) standings, recent club form strings, goals scored and conceded per game, and upcoming matchday dossiers for clubs including Gor Mahia, AFC Leopards, Tusker FC, Kenya Police, Bandari, and KCB.',
              },
            },
            {
              '@type': 'Question',
              name: 'How often are Kenyan Premier League standings updated?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Standings and fixture dossiers sync continuously through PredictPro’s Central Football Data Engine with fallback verified season tables when live feeds are between matchweeks.',
              },
            },
          ],
        }}
      />
      <Navbar />

      <main id="main-content" className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 pb-20 space-y-6">
        <Breadcrumbs currentTitle="FKF Kenyan Premier League" />

        {/* Hero Banner */}
        <section className="rounded-2xl border border-[#16C784]/35 bg-gradient-to-br from-[#101820] to-[#141E27] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#16C784]">
              <CompetitionLogo league="ken.1" size="sm" />
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kenya · FKF Premier League (ken.1)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Kenyan Premier League (FKF Premier League) Analytics Hub
            </h1>
            <p className="text-[#A7B2BE] text-xs sm:text-sm leading-relaxed">
              Live standings, goal-difference efficiency, club scoring rates, and statistical match dossiers powered by PredictPro&apos;s Central Football Data Engine for Kenya&apos;s top division.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {FEATURED_KPL_CLUBS.map((club) => (
                <Link
                  key={club.slug}
                  to={`/teams/${club.slug}`}
                  className="px-2.5 py-1 rounded-lg bg-[#080D12] border border-white/15 text-[11px] font-semibold text-white hover:border-[#16C784] transition-colors"
                >
                  {club.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/football-explorer?league=ken.1"
              className="px-3.5 py-2 rounded-lg bg-[#16C784] text-[#080D12] font-bold text-xs inline-flex items-center gap-1.5 hover:bg-[#16C784]/90"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Open in Data Explorer</span>
            </Link>
            <Link
              to="/live-centre"
              className="px-3.5 py-2 rounded-lg border border-white/15 bg-[#101820] text-white font-semibold text-xs hover:border-[#16C784]"
            >
              Live Football Centre
            </Link>
          </div>
        </section>

        {/* Live & Upcoming KPL Match Dossiers */}
        <Card className="border-white/10 bg-[#141E27] text-white">
          <CardHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between">
            <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#16C784]" />
              <span>FKF Premier League Fixtures &amp; Results</span>
            </CardTitle>
            <span className="text-[11px] font-mono text-[#A7B2BE]">
              {fixtures.length} matches in active window
            </span>
          </CardHeader>
          <CardContent className="p-4">
            {fixturesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-20 bg-white/10 rounded-xl" />
                ))}
              </div>
            ) : fixtures.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#A7B2BE] border border-dashed border-white/15 rounded-xl bg-[#101820]">
                No Kenyan Premier League fixtures are currently scheduled in the active provider matchday window. Explore the verified table below or open full club analytics.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {fixtures.slice(0, 9).map((m) => (
                  <Link
                    key={m.id}
                    to={`/match-centre?id=${encodeURIComponent(m.id)}`}
                    className="p-3 rounded-xl border border-white/10 bg-[#101820] hover:border-[#16C784]/50 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#A7B2BE]">
                      <span>{m.kickoffAt.slice(0, 10)}</span>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-white/15 text-[#16C784]"
                      >
                        {m.status === "live"
                          ? `LIVE ${m.minute || ""}'`
                          : m.status === "finished"
                          ? "FINAL"
                          : "SCHEDULED"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <TeamLogo team={m.homeTeam} logoUrl={m.homeLogo} league="Kenyan Premier League" size="xs" />
                        <span className="truncate">{m.homeTeam}</span>
                      </div>
                      <span className="font-mono text-[#F5B942] shrink-0">
                        {m.homeScore !== null && m.awayScore !== null ? `${m.homeScore}-${m.awayScore}` : "vs"}
                      </span>
                      <div className="flex items-center justify-end gap-1.5 min-w-0">
                        <span className="truncate">{m.awayTeam}</span>
                        <TeamLogo team={m.awayTeam} logoUrl={m.awayLogo} league="Kenyan Premier League" size="xs" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#A7B2BE] pt-1 border-t border-white/5">
                      <span>
                        Poisson: {m.probabilities.homeWinPct}% / {m.probabilities.drawPct}% / {m.probabilities.awayWinPct}%
                      </span>
                      <span className="text-[#16C784]">Dossier →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Full FKF Premier League Standings Table */}
        <Card className="border-white/10 bg-[#141E27] text-white overflow-hidden">
          <CardHeader className="p-4 border-b border-white/10 flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#F5B942]" />
              <span>FKF Kenyan Premier League Table &amp; Scoring Rates</span>
            </CardTitle>
            <span className="text-[11px] font-mono text-[#A7B2BE]">
              {standingsRes?.data?.source === "live_espn"
                ? "Source: Live Engine (ken.1)"
                : "Source: Verified KPL Season Table"}
            </span>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {standingsLoading && tableRows.length === 0 ? (
              <div className="p-4 space-y-2">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-9 bg-white/10" />
                ))}
              </div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#101820] border-b border-white/10 text-[#A7B2BE]">
                    <th className="py-2.5 px-4 text-left">#</th>
                    <th className="py-2.5 px-3 text-left">Club</th>
                    <th className="py-2.5 px-3 text-right">MP</th>
                    <th className="py-2.5 px-3 text-right">W-D-L</th>
                    <th className="py-2.5 px-3 text-right">GF / GA</th>
                    <th className="py-2.5 px-3 text-right">GF/gm</th>
                    <th className="py-2.5 px-3 text-right">GD</th>
                    <th className="py-2.5 px-3 text-center hidden md:table-cell">Form</th>
                    <th className="py-2.5 px-4 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {tableRows.map((row) => (
                    <tr key={row.team} className="hover:bg-white/5">
                      <td className="py-2.5 px-4 font-bold text-[#16C784]">{row.position}</td>
                      <td className="py-2.5 px-3 font-sans font-bold text-white">
                        <Link
                          to={`/teams/${row.teamId}`}
                          className="inline-flex items-center gap-2 hover:text-[#16C784]"
                        >
                          <TeamLogo team={row.team} logoUrl={row.logo} league="Kenyan Premier League" size="xs" />
                          <span>{row.team}</span>
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-right">{row.played}</td>
                      <td className="py-2.5 px-3 text-right text-[#A7B2BE]">
                        {row.won}-{row.drawn}-{row.lost}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {row.gf} / {row.ga}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#16C784] font-semibold">
                        {row.goalsPerGame.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {row.gd >= 0 ? `+${row.gd}` : row.gd}
                      </td>
                      <td className="py-2.5 px-3 text-center hidden md:table-cell">
                        <div className="flex justify-center">
                          <FormIndicator form={row.form} size="xs" emptyLabel="—" />
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-black text-[#F5B942]">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        {/* Analytical Next Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-5 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#16C784]">
                Team Comparison &amp; Splits
              </span>
              <h2 className="text-base font-bold">Compare KPL Clubs Side by Side</h2>
              <p className="text-xs text-[#A7B2BE]">
                Inspect Gor Mahia, Tusker FC, AFC Leopards, and Kenya Police side by side with goal difference, home/away splits, and recent matchday metrics.
              </p>
              <Link
                to="/teams/gor-mahia"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#16C784] hover:underline pt-1"
              >
                <span>Open Club Analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-5 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5B942]">
                Player Scouting &amp; Rates
              </span>
              <h2 className="text-base font-bold flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-[#F5B942]" />
                <span>Kenyan &amp; International Player Centre</span>
              </h2>
              <p className="text-xs text-[#A7B2BE]">
                Review verified appearances, minutes played, goals, and per-90 rates across KPL and international squads.
              </p>
              <Link
                to="/player-centre"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B942] hover:underline pt-1"
              >
                <span>Open Player Centre</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        </div>
        <TelegramPromoBanner
          shareUrl="https://www.predictpro.guru/kpl-predictions"
          shareTitle="FKF Kenyan Premier League standings & club form analytics on PredictPro"
          campaign="kpl_kenya"
          message="Follow KPL matchday previews on Telegram or share this hub on WhatsApp."
        />
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border/60" />
      </main>
      <Footer />
    </div>
  );
}
