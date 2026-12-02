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
  const faqSchema = useMemo(
    () => ({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }),
    [faqs]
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

        <PredictionsDashboard initialLeague={leagueFilterName} />

        {/* FAQ */}
        <section className="pt-4 border-t border-border space-y-3">
          <h2 className="text-lg font-extrabold tracking-tight">{breadcrumbLabel} Analytical FAQ</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((f) => (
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
