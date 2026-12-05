import { Suspense, startTransition, useEffect, useRef, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { GlobalMatchdayCommandRibbon } from '@/components/GlobalMatchdayCommandRibbon';
import { Hero } from '@/components/Hero';
import { HomeViewTabs, HomeViewMode } from '@/components/HomeViewTabs';
import { PredictionsDashboard } from '@/components/PredictionsDashboard';
import { SEO } from '@/components/SEO';
import { lazyWithRetry } from '@/lib/lazyWithRetry';

const Footer = lazyWithRetry(() =>
  import('@/components/Footer').then((m) => ({ default: m.Footer }))
);
const DailyTopFiveBestBets = lazyWithRetry(() =>
  import('@/components/DailyTopFiveBestBets').then((m) => ({ default: m.DailyTopFiveBestBets }))
);

const FooterFAQ = lazyWithRetry(() =>
  import('@/components/FooterFAQ').then((m) => ({ default: m.FooterFAQ }))
);
const LiveMatches = lazyWithRetry(() =>
  import('@/components/LiveMatches').then((m) => ({ default: m.LiveMatches }))
);
const TeamNewsInjuryUpdates = lazyWithRetry(() =>
  import('@/components/TeamNewsInjuryUpdates').then((m) => ({ default: m.TeamNewsInjuryUpdates }))
);
const PastResultsArchive = lazyWithRetry(() =>
  import('@/components/PastResultsArchive').then((m) => ({ default: m.PastResultsArchive }))
);
const LiveApiIntelligenceSuite = lazyWithRetry(() =>
  import('@/components/LiveApiIntelligenceSuite').then((m) => ({ default: m.LiveApiIntelligenceSuite }))
);
const HomeProToolsGrid = lazyWithRetry(() =>
  import('@/components/HomeProToolsGrid').then((m) => ({ default: m.HomeProToolsGrid }))
);
const FeaturedIntelligenceSection = lazyWithRetry(() =>
  import('@/components/FeaturedIntelligenceSection').then((m) => ({ default: m.FeaturedIntelligenceSection }))
);

function DeferredSection({
  children,
  minHeightClass = 'min-h-[280px]',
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

    if (typeof IntersectionObserver !== 'undefined' && hostRef.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal();
            observer.disconnect();
          }
        },
        { rootMargin: '320px 0px' }
      );
      observer.observe(hostRef.current);
      return () => observer.disconnect();
    }

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'touchstart', 'scroll'];
    const onInteract = () => reveal();
    events.forEach((evt) => window.addEventListener(evt, onInteract, { once: true, passive: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onInteract));
    };
  }, [visible]);

  return (
    <div ref={hostRef} className={visible ? undefined : minHeightClass}>
      {visible ? children : null}
    </div>
  );
}

const HOME_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'PredictPro — Football Match Statistics, Live Scores & xG',
    alternateName: ['PredictPro', 'PredictPro Intelligence'],
    url: 'https://www.predictpro.guru',
    description:
      'Football match statistics, live scores, league standings, Expected Goals (xG) models, and Bivariate Poisson probability analysis across global leagues.',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://www.predictpro.guru/football-explorer?q={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SportsOrganization',
    name: 'PredictPro Intelligence',
    url: 'https://www.predictpro.guru',
    sport: 'Association Football',
    description:
      'Football intelligence platform delivering Expected Goals (xG) telemetry, bivariate Poisson score distributions, live scores, team and player analytics, and transparent statistical models.',
  },
];

const Index = () => {
  const [activeMode, setActiveMode] = useState<HomeViewMode>('predictions');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="PredictPro — Football Match Statistics, Live Scores & xG"
        description="Football match statistics, live scores, league standings, Expected Goals (xG) models, and Bivariate Poisson probability analysis across global leagues."
        keywords="football match statistics, expected goals xg, premier league statistics, live football scores, league standings xpts, poisson football analytics, football intelligence"
        canonical="/"
        structuredData={HOME_SCHEMA[0]}
      />

      <Navbar />
      <GlobalMatchdayCommandRibbon />
      <Hero />

      {/* Workspace Mode Tabs (Match Centre | Team & Player Telemetry | Live Centre | Team News | Results | All Views) */}
      <div className="border-b border-border bg-card/90 md:sticky md:top-16 z-30 backdrop-blur">
        <HomeViewTabs
          activeMode={activeMode}
          onModeChange={(nextMode) => startTransition(() => setActiveMode(nextMode))}
        />
      </div>

      <main id="main-content" className="flex-1 w-full">
        {/* Live, Upcoming & Completed Football Scoreboard */}
        {(activeMode === 'predictions' || activeMode === 'live' || activeMode === 'all') && (
          <div className="cv-auto">
            <Suspense fallback={<div className="min-h-[220px]" aria-hidden="true" />}>
              <LiveMatches />
            </Suspense>
          </div>
        )}

        {/* Featured Matchday Probabilities (Bivariate Poisson Statistical Overview) */}
        {(activeMode === 'predictions' || activeMode === 'all') && (
          <DeferredSection minHeightClass="min-h-[240px]">
            <Suspense fallback={<div className="min-h-[240px]" aria-hidden="true" />}>
              <DailyTopFiveBestBets />
            </Suspense>
          </DeferredSection>
        )}

        {/* Featured Football Intelligence & Beyond the Scoreline Promo */}
        {(activeMode === 'predictions' || activeMode === 'all') && (
          <DeferredSection minHeightClass="min-h-[320px]">
            <Suspense fallback={<div className="min-h-[320px]" aria-hidden="true" />}>
              <FeaturedIntelligenceSection />
            </Suspense>
          </DeferredSection>
        )}

        {/* Primary Matchday Fixtures & Statistical Dashboard */}
        {(activeMode === 'predictions' || activeMode === 'all') && (
          <section
            id="section-predictions"
            aria-label="Matchday Fixtures and Statistical Models"
            className="container mx-auto max-w-7xl px-4 sm:px-6 py-6"
          >
            <PredictionsDashboard />
          </section>
        )}

        {/* Team & Player Telemetry Suite */}
        {(activeMode === 'api_suite' || activeMode === 'all') && (
          <section
            id="section-api-intelligence"
            aria-label="Football Team and Player Statistical Telemetry"
            className="container mx-auto max-w-7xl px-4 sm:px-6 py-6"
          >
            <DeferredSection minHeightClass="min-h-[320px]">
              <Suspense fallback={<div className="min-h-[320px]" aria-hidden="true" />}>
                <LiveApiIntelligenceSuite />
              </Suspense>
            </DeferredSection>
          </section>
        )}

        {/* Team News & Availability Updates View */}
        {(activeMode === 'news' || activeMode === 'all') && (
          <section className="container mx-auto max-w-7xl px-4 sm:px-6 py-6">
            <Suspense fallback={<div className="min-h-[220px]" aria-hidden="true" />}>
              <TeamNewsInjuryUpdates />
            </Suspense>
          </section>
        )}

        {/* Past Results Archive View */}
        {(activeMode === 'archive' || activeMode === 'all') && (
          <section className="container mx-auto max-w-7xl px-4 sm:px-6 py-6">
            <Suspense fallback={<div className="min-h-[220px]" aria-hidden="true" />}>
              <PastResultsArchive />
            </Suspense>
          </section>
        )}

        {/* Featured Football Intelligence Modules Grid */}
        <DeferredSection minHeightClass="min-h-[420px]">
          <Suspense fallback={<div className="min-h-[420px]" aria-hidden="true" />}>
            <HomeProToolsGrid />
          </Suspense>
        </DeferredSection>

        {/* Contained FAQ Section */}
        <div className="cv-auto container mx-auto max-w-7xl px-4 sm:px-6">
          <DeferredSection minHeightClass="min-h-[240px]">
            <Suspense fallback={<div className="min-h-[240px]" aria-hidden="true" />}>
              <FooterFAQ />
            </Suspense>
          </DeferredSection>
        </div>
      </main>

      <DeferredSection minHeightClass="min-h-[320px]">
        <Suspense fallback={<div className="min-h-[320px]" aria-hidden="true" />}>
          <Footer />
        </Suspense>
      </DeferredSection>
    </div>
  );
};

export default Index;
