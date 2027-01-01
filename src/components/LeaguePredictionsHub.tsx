import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { PredictionsDashboard } from '@/components/PredictionsDashboard';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { LeagueNavigationStrip } from '@/components/LeagueNavigationStrip';
import { MarketQuickStrip } from '@/components/MarketQuickStrip';
import { Button } from '@/components/ui/button';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { matchesLeagueFilter } from '@/services/realtimeFootball';
import { computeFixtureMultiMarketMatrix } from '@/utils/poissonMultiMarket';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { Plus, Check, Share2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export interface LeagueHubFaqItem {
  q: string;
  a: string;
}

export interface LeaguePredictionsHubProps {
  canonicalPath: string;
  leagueFilterName: string;
  countryOrRegion: string;
  tierLabel: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  breadcrumbLabel: string;
  h1: string;
  lead: string;
  standingsLeagueId?: string;
  featuredClubs: string[];
  aiOverviewQuestion: string;
  aiOverviewAnswer: string;
  faqs: LeagueHubFaqItem[];
}

export const LeaguePredictionsHub: React.FC<LeaguePredictionsHubProps> = ({
  canonicalPath,
  leagueFilterName,
  countryOrRegion,
  tierLabel,
  seoTitle,
  seoDescription,
  seoKeywords,
  breadcrumbLabel,
  h1,
  lead,
  standingsLeagueId,
  featuredClubs,
  aiOverviewQuestion,
  aiOverviewAnswer,
  faqs,
}) => {
  const { predictions = [] } = usePredictions(7);
  const { addSelection, isSelected } = useBetSlip();

  const handleShareHub = async () => {
    const shareUrl = buildCanonicalShareUrl(canonicalPath);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: seoTitle,
          text: lead,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('League hub link copied to clipboard.');
    } catch {
      toast.info(shareUrl);
    }
  };

  const leagueMatrixRows = useMemo(() => {
    const matched = predictions.filter((m) => matchesLeagueFilter(m.league, leagueFilterName));
    return matched.slice(0, 12).map((match) => ({
      match,
      slug: match.slug || formatMatchSlug(match.home_team, match.away_team),
      matrix: computeFixtureMultiMarketMatrix(match),
    }));
  }, [predictions, leagueFilterName]);

  const leagueAverages = useMemo(() => {
    if (leagueMatrixRows.length === 0) return null;
    const count = leagueMatrixRows.length;
    const avgXg = (
      leagueMatrixRows.reduce((sum, r) => sum + r.matrix.lambdaH + r.matrix.lambdaA, 0) / count
    ).toFixed(2);
    const avgOver25 = Math.round(
      leagueMatrixRows.reduce((sum, r) => sum + r.matrix.over25Prob, 0) / count
    );
    const avgBtts = Math.round(
      leagueMatrixRows.reduce((sum, r) => sum + r.matrix.bttsYesProb, 0) / count
    );
    const avgTopProb = Math.round(
      leagueMatrixRows.reduce((sum, r) => sum + r.matrix.peak1X2Prob, 0) / count
    );
    return { count, avgXg, avgOver25, avgBtts, avgTopProb };
  }, [leagueMatrixRows]);

  const combinedFaqs = useMemo(() => {
    if (!leagueAverages) return faqs;
    const dynamicItem: LeagueHubFaqItem = {
      q: `What are the current ${breadcrumbLabel} scoring and BTTS averages?`,
      a: `Across the next ${leagueAverages.count} tracked ${breadcrumbLabel} fixtures, the bivariate Poisson model projects an average of ${leagueAverages.avgXg} total expected goals (xG) per match, with Over 2.5 Goals averaging ${leagueAverages.avgOver25}% and Both Teams to Score (BTTS Yes) averaging ${leagueAverages.avgBtts}%.`,
    };
    return [...faqs, dynamicItem];
  }, [faqs, leagueAverages, breadcrumbLabel]);

  const faqSchema = useMemo(
    () => ({
      '@type': 'FAQPage',
      mainEntity: combinedFaqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }),
    [combinedFaqs]
  );

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonical={canonicalPath}
        keywords={seoKeywords}
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: breadcrumbLabel, item: canonicalPath },
        ]}
        structuredData={faqSchema}
      />

      <Navbar />
      <LeagueNavigationStrip currentPath={canonicalPath} />
      <MarketQuickStrip />

      <main className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 space-y-6" id="main-content">
        <Breadcrumbs
          items={[
            { label: 'Predictions Hub', href: '/' },
            { label: breadcrumbLabel },
          ]}
        />

        <header className="rounded-xl border border-border bg-slate-950 text-white p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">
              <span>{countryOrRegion}</span>
              <span aria-hidden="true">·</span>
              <span>{tierLabel}</span>
            </div>
            <h1 data-speakable="true" className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {h1}
            </h1>
            <p data-speakable="true" className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {lead}
            </p>
            <div className="text-[11px] font-mono text-slate-400 pt-1">
              Tracked Clubs: {featuredClubs.join(' · ')}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to={standingsLeagueId ? `/standings?league=${standingsLeagueId}` : '/standings'}>
              <Button size="sm" className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">
                Standings &amp; xPTS
              </Button>
            </Link>
            <Link to="/xpts-standings">
              <Button
                variant="outline"
                size="sm"
                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white text-xs"
              >
                xPTS Justice Table
              </Button>
            </Link>
            <Link to="/football-explorer">
              <Button
                variant="outline"
                size="sm"
                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white text-xs gap-1"
              >
                <span>Data Explorer</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShareHub}
              className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white text-xs gap-1.5"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share</span>
            </Button>
          </div>
        </header>

        {/* Speakable AI Overview Summary */}
        <section
          data-speakable="true"
          data-ai-citation-block="true"
          className="rounded-xl border border-border bg-card p-4 space-y-1.5"
        >
          <h2 className="text-sm font-extrabold text-foreground">{aiOverviewQuestion}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{aiOverviewAnswer}</p>
        </section>

        {/* Live League Slate Averages (1px hairline dividers, tabular-nums) */}
        {leagueAverages && (
          <section
            aria-label={`${breadcrumbLabel} current slate averages`}
            data-testid="league-slate-averages"
            className="rounded-xl border border-border bg-card grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-border"
          >
            <div className="px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Avg Total xG
              </div>
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground mt-0.5">
                {leagueAverages.avgXg}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Avg Over 2.5
              </div>
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-emerald-800 dark:text-emerald-300 mt-0.5">
                {leagueAverages.avgOver25}%
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Avg BTTS Yes
              </div>
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground mt-0.5">
                {leagueAverages.avgBtts}%
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Avg 1X2 Peak
              </div>
              <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground mt-0.5">
                {leagueAverages.avgTopProb}%
              </div>
            </div>
          </section>
        )}

        {/* Inline League Multi-Market Bivariate Poisson Matrix */}
        {leagueMatrixRows.length > 0 && (
          <section
            aria-label={`${breadcrumbLabel} Multi-Market Poisson Matrix`}
            data-testid="league-multimarket-matrix"
            className="rounded-xl border border-border bg-card overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/30">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
                {breadcrumbLabel} Multi-Market Poisson Matrix ({leagueMatrixRows.length} Fixtures)
              </h2>
              <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                xG · 1X2 · O/U 2.5 · BTTS · Double Chance · Best +EV
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/15 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 px-4">Fixture</th>
                    <th className="py-2.5 px-3 text-right">xG (H–A)</th>
                    <th className="py-2.5 px-3 text-right">1X2 Pick</th>
                    <th className="py-2.5 px-3 text-right">O/U 2.5</th>
                    <th className="py-2.5 px-3 text-right">BTTS Yes</th>
                    <th className="py-2.5 px-3 text-right">Double Chance</th>
                    <th className="py-2.5 px-4 text-right">Best +EV Pick</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {leagueMatrixRows.map(({ match, slug, matrix }) => {
                    const selected = isSelected(match.id, matrix.bestEvPick.selection);
                    return (
                      <tr key={match.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-2.5 px-4 min-w-[210px]">
                          <Link
                            to={`/predict/${slug}`}
                            className="font-bold text-foreground hover:text-primary transition-colors block truncate max-w-[260px]"
                          >
                            {match.home_team} vs {match.away_team}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                          {matrix.lambdaH.toFixed(2)} – {matrix.lambdaA.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          {matrix.peak1X2Label} · {matrix.peak1X2Prob}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {matrix.over25Prob >= 53 ? `O2.5 ${matrix.over25Prob}%` : `U2.5 ${matrix.under25Prob}%`}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {matrix.bttsYesProb}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                          {matrix.dcBestSelection} · {matrix.dcBestProb}%
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <div className="text-right font-mono tabular-nums">
                              <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                                {matrix.bestEvPick.selection}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {matrix.bestEvPick.probability}% · @{matrix.bestEvPick.marketOdds.toFixed(2)} (+{matrix.bestEvPick.edgePct}% EV)
                              </span>
                            </div>
                            <Button
                              size="sm"
                              variant={selected ? 'default' : 'outline'}
                              onClick={() => {
                                addSelection({
                                  matchId: match.id,
                                  match: `${match.home_team} vs ${match.away_team}`,
                                  homeTeam: match.home_team,
                                  awayTeam: match.away_team,
                                  league: match.league,
                                  kickoff: match.match_date,
                                  market: matrix.bestEvPick.market,
                                  selection: matrix.bestEvPick.selection,
                                  odds: matrix.bestEvPick.marketOdds,
                                  confidence: matrix.bestEvPick.probability,
                                });
                                toast.success(`Added ${matrix.bestEvPick.selection} to Bet Slip`);
                              }}
                              className="h-7 px-2 text-[11px] font-semibold gap-1 shrink-0"
                            >
                              {selected ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                              <span>{selected ? 'Added' : 'Slip'}</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <AdBannerInFeed feedStyle="compact" />

        <PredictionsDashboard initialLeague={leagueFilterName} />

        <section className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3.5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">Explore Deeper {breadcrumbLabel} Markets &amp; Tools</span>
              <Link to="/directory" className="text-primary font-semibold hover:underline">
                Full 115+ Leagues &amp; Markets Directory →
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-muted-foreground">
              <Link to="/btts" className="hover:text-primary transition-colors">BTTS Models</Link>
              <Link to="/over-under-predictions" className="hover:text-primary transition-colors">Over / Under 2.5</Link>
              <Link to="/asian-handicap-predictions" className="hover:text-primary transition-colors">Asian Handicap</Link>
              <Link to="/double-chance-predictions" className="hover:text-primary transition-colors">Double Chance</Link>
              <Link to="/correct-score" className="hover:text-primary transition-colors">Correct Score</Link>
              <Link to="/clean-sheet-predictions" className="hover:text-primary transition-colors">Clean Sheets</Link>
              <Link to="/odds-converter" className="hover:text-primary transition-colors">Odds Converter</Link>
              <Link to="/margin-calculator" className="hover:text-primary transition-colors">Margin Calculator</Link>
              <Link to="/poisson-calculator" className="hover:text-primary transition-colors">Poisson Simulator</Link>
              <Link to="/match-centre" className="hover:text-primary transition-colors">Match Centre</Link>
              <Link to="/teams" className="hover:text-primary transition-colors">Team Profiles</Link>
            </div>
          </div>
          <AdBannerCardFooter />
        </section>

        {/* FAQ */}
        <section className="pt-4 border-t border-border space-y-3">
          <h2 className="text-lg font-extrabold tracking-tight">{breadcrumbLabel} Analytical FAQ</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {combinedFaqs.map((f) => (
              <div key={f.q} className="rounded-xl border border-border bg-card p-4 space-y-1.5">
                <h3 className="font-bold text-sm text-foreground">{f.q}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
