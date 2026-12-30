import { Suspense, startTransition, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { GlobalMatchdayCommandRibbon } from '@/components/GlobalMatchdayCommandRibbon';
import { Hero } from '@/components/Hero';
import { HomeViewTabs, HomeViewMode } from '@/components/HomeViewTabs';
import { SavedFavoritesBar } from '@/components/SavedFavoritesBar';
import { MatchdayReturnStrip } from '@/components/MatchdayReturnStrip';
import { WeeklyAccuracyRecapCard } from '@/components/WeeklyAccuracyRecapCard';
import { TelegramPromoBanner } from '@/components/TelegramPromoBanner';
import { RetentionDigestStrip } from '@/components/RetentionDigestStrip';
import { PredictionsDashboard } from '@/components/PredictionsDashboard';
import { AdBannerCardFooter, AdBannerInFeed, AdBannerMobile } from '@/components/AdBanner';
import { ErrorBoundary } from '@/components/ErrorBoundary';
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

function SectionSuspenseFallback({ label, minHeightClass = 'min-h-[160px]' }: { label: string; minHeightClass?: string }) {
  return (
    <div
      className={`container mx-auto max-w-7xl px-4 sm:px-6 py-6 ${minHeightClass} flex items-center justify-center`}
      role="status"
      aria-live="polite"
    >
      <div className="w-full rounded-xl border border-border/60 bg-card/60 px-4 py-5 text-center space-y-1.5">
        <p className="text-xs font-semibold text-foreground">{label}</p>
        <p className="text-[11px] text-muted-foreground">Preparing football statistics module…</p>
      </div>
    </div>
  );
}

function DeferredSection({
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
          className={`container mx-auto max-w-7xl px-4 sm:px-6 py-4 ${minHeightClass}`}
          aria-hidden="true"
        >
          <div className="h-full min-h-[120px] w-full rounded-xl border border-border/50 bg-card/50 animate-pulse" />
        </div>
      )}
    </div>
  );
}

const HOME_SCHEMA = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'PredictPro Intelligence | Global Football Statistics & Analytics',
    alternateName: ['PredictPro', 'PredictPro Intelligence'],
    url: 'https://www.predictpro.guru',
    description:
      'Explore international football through team statistics, player performance, expected goals, match analysis and AI-powered football education.',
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
      'Understand Football Beyond the Scoreline. International football intelligence and educational analytics across team statistics, player performance, Expected Goals (xG), and transparent statistical modeling.',
  },
];

const Index = () => {
  const [activeMode, setActiveMode] = useState<HomeViewMode>('predictions');

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="PredictPro Intelligence | Global Football Statistics & Analytics"
        description="Explore international football through team statistics, player performance, expected goals, match analysis and AI-powered football education."
        keywords="predictpro intelligence, football statistics, expected goals xg, player performance, team form analysis, match analytics, football education"
        canonical="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@graph': HOME_SCHEMA.map((node) => {
            const copy = { ...node } as Record<string, unknown>;
            delete copy['@context'];
            return copy;
          }),
        }}
      />

      <Navbar />
      <ErrorBoundary compact>
        <GlobalMatchdayCommandRibbon />
      </ErrorBoundary>

      <main id="main-content" className="flex-1 w-full pb-16 md:pb-0">
        <ErrorBoundary compact>
          <Hero />
        </ErrorBoundary>

        {/* Workspace Mode Tabs (Match Centre | Team & Player Telemetry | Live Centre | Team News | Results | All Views) */}
        <div className="border-b border-border bg-card/90 md:sticky md:top-16 z-30 backdrop-blur">
          <HomeViewTabs
            activeMode={activeMode}
            onModeChange={(nextMode) => startTransition(() => setActiveMode(nextMode))}
          />
        </div>

        {/* Saved Favourites & Quick Matchday Alerts Strip */}
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 pt-2.5 space-y-2">
          <ErrorBoundary compact>
            <SavedFavoritesBar />
          </ErrorBoundary>
          <ErrorBoundary compact>
            <MatchdayReturnStrip />
          </ErrorBoundary>
          <div className="flex md:hidden items-center justify-between gap-2 text-xs font-semibold text-muted-foreground px-0.5 pt-0.5">
            <span className="shrink-0">Jump to:</span>
            <div className="flex items-center gap-3 overflow-x-auto scrollbar-none">
              <a href="#section-daily-top-5" className="text-primary hover:underline whitespace-nowrap py-1.5">Top 5</a>
              <a href="#section-predictions" className="hover:text-foreground whitespace-nowrap py-1.5">Match Grid</a>
              <Link to="/h2h" className="hover:text-foreground whitespace-nowrap py-1.5">H2H</Link>
              <Link to="/screener" className="hover:text-foreground whitespace-nowrap py-1.5">Screener</Link>
            </div>
          </div>
        </div>
        {/* Live, Upcoming & Completed Football Scoreboard */}
        {(activeMode === 'predictions' || activeMode === 'live' || activeMode === 'all') && (
          <ErrorBoundary compact>
            <Suspense fallback={<SectionSuspenseFallback label="Loading Live Football Centre" minHeightClass="min-h-[160px]" />}>
              <LiveMatches />
            </Suspense>
          </ErrorBoundary>
        )}

        {/* Featured Matchday Probabilities (Bivariate Poisson Statistical Overview) */}
        {(activeMode === 'predictions' || activeMode === 'all') && (
          <ErrorBoundary compact>
            <Suspense fallback={<SectionSuspenseFallback label="Loading Featured Matchday Probabilities" minHeightClass="min-h-[180px]" />}>
              <DailyTopFiveBestBets />
            </Suspense>
          </ErrorBoundary>
        )}

        {/* Primary Matchday Fixtures & Statistical Dashboard */}
        {(activeMode === 'predictions' || activeMode === 'all') && (
          <section
            id="section-predictions"
            aria-label="Matchday Fixtures and Statistical Models"
            className="container mx-auto max-w-7xl px-4 sm:px-6 py-4 min-h-[240px]"
          >
            <ErrorBoundary compact>
              <PredictionsDashboard />
            </ErrorBoundary>
          </section>
        )}

        {/* Below-the-fold Trust Recap, Alerts Funnel & Discovery Strip */}
        <DeferredSection minHeightClass="min-h-[160px]">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 py-2 space-y-2.5">
            <ErrorBoundary compact>
              <WeeklyAccuracyRecapCard />
            </ErrorBoundary>
            <ErrorBoundary compact>
              <TelegramPromoBanner />
            </ErrorBoundary>
            <ErrorBoundary compact>
              <RetentionDigestStrip />
            </ErrorBoundary>
          </div>
        </DeferredSection>

        {/* Featured Football Intelligence & Beyond the Scoreline Series */}
        {(activeMode === 'predictions' || activeMode === 'all') && (
          <ErrorBoundary compact>
            <DeferredSection minHeightClass="min-h-[220px]">
              <Suspense fallback={<SectionSuspenseFallback label="Loading Featured Football Intelligence" minHeightClass="min-h-[200px]" />}>
                <FeaturedIntelligenceSection />
              </Suspense>
            </DeferredSection>
          </ErrorBoundary>
        )}

        {/* Team & Player Telemetry Suite */}
        {(activeMode === 'api_suite' || activeMode === 'all') && (
          <section
            id="section-api-intelligence"
            aria-label="Football Team and Player Statistical Telemetry"
            className="container mx-auto max-w-7xl px-4 sm:px-6 py-6"
          >
            <ErrorBoundary compact>
              <DeferredSection minHeightClass="min-h-[240px]">
                <Suspense fallback={<SectionSuspenseFallback label="Loading Team and Player Telemetry" minHeightClass="min-h-[240px]" />}>
                  <LiveApiIntelligenceSuite />
                </Suspense>
              </DeferredSection>
            </ErrorBoundary>
          </section>
        )}

        {/* Team News & Availability Updates View */}
        {(activeMode === 'news' || activeMode === 'all') && (
          <section className="container mx-auto max-w-7xl px-4 sm:px-6 py-6">
            <ErrorBoundary compact>
              <DeferredSection minHeightClass="min-h-[180px]">
                <Suspense fallback={<SectionSuspenseFallback label="Loading Team Availability Updates" minHeightClass="min-h-[180px]" />}>
                  <TeamNewsInjuryUpdates />
                </Suspense>
              </DeferredSection>
            </ErrorBoundary>
          </section>
        )}

        {/* Past Results Archive View */}
        {(activeMode === 'archive' || activeMode === 'all') && (
          <section className="container mx-auto max-w-7xl px-4 sm:px-6 py-6">
            <ErrorBoundary compact>
              <DeferredSection minHeightClass="min-h-[180px]">
                <Suspense fallback={<SectionSuspenseFallback label="Loading Completed Match Archive" minHeightClass="min-h-[180px]" />}>
                  <PastResultsArchive />
                </Suspense>
              </DeferredSection>
            </ErrorBoundary>
          </section>
        )}

        {/* Featured Football Intelligence Modules Grid */}
        <ErrorBoundary compact>
          <DeferredSection minHeightClass="min-h-[240px]">
            <Suspense fallback={<SectionSuspenseFallback label="Loading Football Analytics Modules" minHeightClass="min-h-[240px]" />}>
              <HomeProToolsGrid />
            </Suspense>
          </DeferredSection>
        </ErrorBoundary>

        {/* Compact Mobile Display Banner (320x50) */}
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 pb-2 md:hidden">
          <ErrorBoundary compact>
            <AdBannerMobile />
          </ErrorBoundary>
        </div>

        {/* Balanced Desktop/Tablet Display Banner */}
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 pb-2 hidden md:block">
          <ErrorBoundary compact>
            <AdBannerCardFooter className="rounded-xl border border-border/60" />
          </ErrorBoundary>
        </div>

        {/* Internal SEO Discovery Cluster — Key Matchday & Market Hubs */}
        <section
          aria-label="Popular Football Analytics Hubs"
          className="container mx-auto max-w-7xl px-4 sm:px-6 pt-2 pb-4"
        >
          <div className="rounded-xl border border-border/70 bg-card/60 px-4 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2.5">
              Explore Matchday Hubs &amp; Markets
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
              {[
                { label: 'Live Scores', to: '/live' },
                { label: 'Standings & xPTS', to: '/standings' },
                { label: 'Upcoming Fixtures', to: '/upcoming' },
                { label: 'Match Centre', to: '/match-centre' },
                { label: 'BTTS Predictions', to: '/btts' },
                { label: 'Over / Under Goals', to: '/over-under-predictions' },
                { label: 'Draw Predictions', to: '/draw-predictions' },
                { label: 'Double Chance', to: '/double-chance-predictions' },
                { label: 'Correct Score', to: '/correct-score' },
                { label: 'Poisson Calculator', to: '/poisson-calculator' },
                { label: 'H2H Comparison', to: '/h2h' },
                { label: 'Asian Handicap', to: '/asian-handicap-predictions' },
                { label: 'Clean Sheets', to: '/clean-sheet-predictions' },
                { label: 'Winning Margin', to: '/winning-margin-predictions' },
                { label: 'Score Draw', to: '/score-draw-predictions' },
                { label: 'xPTS Standings', to: '/xpts-standings' },
                { label: 'Player Centre', to: '/player-centre' },
                { label: 'All Competitions', to: '/tournaments' },
                { label: 'Research Series', to: '/beyond-the-scoreline' },
                { label: 'Model Transparency', to: '/model-transparency' },
                { label: 'Match Alerts', to: '/alert-center' },
                { label: 'Research Guides', to: '/blog' },
                { label: 'Ad-Free Pro', to: '/shop' },
              ].map((hub) => (
                <Link
                  key={hub.to}
                  to={hub.to}
                  className="rounded-lg border border-border/60 bg-background/70 px-2.5 py-1.5 font-medium text-foreground/90 hover:border-primary/50 hover:text-primary transition-colors truncate"
                >
                  {hub.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* In-Feed Native Partner Placement */}
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <ErrorBoundary compact>
            <AdBannerInFeed feedStyle="card" />
          </ErrorBoundary>
        </div>

        {/* Contained FAQ Section */}
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <ErrorBoundary compact>
            <DeferredSection minHeightClass="min-h-[180px]">
              <Suspense fallback={<SectionSuspenseFallback label="Loading Methodology FAQ" minHeightClass="min-h-[180px]" />}>
                <FooterFAQ />
              </Suspense>
            </DeferredSection>
          </ErrorBoundary>
        </div>
      </main>

      <ErrorBoundary compact>
        <DeferredSection minHeightClass="min-h-[200px]">
          <Suspense fallback={<SectionSuspenseFallback label="Loading Site Navigation" minHeightClass="min-h-[200px]" />}>
            <Footer />
          </Suspense>
        </DeferredSection>
      </ErrorBoundary>
    </div>
  );
};

export default Index;
