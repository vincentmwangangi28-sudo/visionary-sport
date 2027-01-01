import { Suspense, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Download } from 'lucide-react';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { triggerPWAInstallFlow } from '@/hooks/usePWAInstall';
import { useFestiveMood } from '@/hooks/useFestiveMood';
import { HollyAccent, SantaHatMark } from '@/components/ChristmasAtmosphere';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { isMonetagExcludedRoute } from '@/services/monetagService';

const SEOInternalLinkMesh = lazyWithRetry(() =>
  import('@/components/SEOInternalLinkMesh').then((m) => ({ default: m.SEOInternalLinkMesh }))
);

export const Footer = () => {
  const { pathname } = useLocation();
  const showFooterAd = !isMonetagExcludedRoute(pathname);
  const { festiveEnabled } = useFestiveMood();
  const [showMesh, setShowMesh] = useState(
    () =>
      import.meta.env.MODE === 'test' ||
      (typeof navigator !== 'undefined' &&
        !navigator.webdriver &&
        !/HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || '') &&
        /googlebot|ahrefsbot|bingbot|yandex|duckduckbot|slurp|applebot/i.test(
          navigator.userAgent || ''
        ))
  );

  useEffect(() => {
    if (showMesh) return;
    if (
      typeof window !== 'undefined' &&
      (navigator.webdriver ||
        /HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || ''))
    ) {
      return;
    }
    let mounted = false;
    const enable = () => {
      if (mounted) return;
      mounted = true;
      setShowMesh(true);
    };
    window.addEventListener('scroll', enable, { passive: true, once: true });
    window.addEventListener('pointerdown', enable, { passive: true, once: true });
    return () => {
      window.removeEventListener('scroll', enable);
      window.removeEventListener('pointerdown', enable);
    };
  }, [showMesh]);

  return (
    <footer className="cv-auto border-t border-border bg-card mt-16 pb-20 md:pb-8">
      {showFooterAd && (
        <div className="container mx-auto max-w-7xl px-4 pt-6">
          <AdBannerCardFooter className="!my-0 !py-2 !border-t-0 !bg-transparent" />
        </div>
      )}
      <div className="container mx-auto max-w-7xl px-4 py-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 space-y-3">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="relative h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-2xs">
                {festiveEnabled && (
                  <SantaHatMark className="absolute -top-2.5 -left-1.5 h-4 w-5 -rotate-12" />
                )}
                <Activity className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-foreground">
                Predict<span className="text-primary">Pro</span>
              </span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">
              Understand Football Beyond the Scoreline. Independent football statistics, live match data, Expected Goals (xG) analysis, and transparent statistical research.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => triggerPWAInstallFlow()}
                data-testid="footer-download-app-btn"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-900 dark:text-emerald-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Install PredictPro App</span>
              </button>
            </div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1">
              <p className="font-semibold text-foreground">Editorial &amp; Research Desk</p>
              <p>
                Contact:{' '}
                <Link to="/contact" className="text-primary hover:underline">
                  editorial@predictpro.guru
                </Link>
              </p>
            </div>
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Intelligence
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/" className="hover:text-foreground transition-colors">Home</Link></li>
                <li><Link to="/live" className="hover:text-foreground transition-colors">Live Centre</Link></li>
                <li><Link to="/match-centre" className="hover:text-foreground transition-colors">Match Centre</Link></li>
                <li><Link to="/teams" className="hover:text-foreground transition-colors">Teams</Link></li>
                <li><Link to="/player-centre" className="hover:text-foreground transition-colors">Players</Link></li>
                <li><Link to="/football-explorer" className="hover:text-foreground transition-colors">Competitions Explorer</Link></li>
                <li><Link to="/highlights" className="hover:text-foreground transition-colors">Match Highlights</Link></li>
                <li><Link to="/streaks" className="hover:text-foreground transition-colors">Form Streaks Radar</Link></li>
                <li><Link to="/football-assistant" className="hover:text-foreground transition-colors">AI Football Analyst</Link></li>
                <li><Link to="/statistics" className="hover:text-foreground transition-colors">Statistics Hub</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Competitions
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/premier-league-predictions" className="hover:text-foreground transition-colors">Premier League (EPL)</Link></li>
                <li><Link to="/champions-league-predictions" className="hover:text-foreground transition-colors">UEFA Champions League</Link></li>
                <li><Link to="/europa-league-predictions" className="hover:text-foreground transition-colors">UEFA Europa League</Link></li>
                <li><Link to="/la-liga-predictions" className="hover:text-foreground transition-colors">Spanish LaLiga</Link></li>
                <li><Link to="/serie-a-predictions" className="hover:text-foreground transition-colors">Italian Serie A</Link></li>
                <li><Link to="/bundesliga-predictions" className="hover:text-foreground transition-colors">German Bundesliga</Link></li>
                <li><Link to="/eredivisie-predictions" className="hover:text-foreground transition-colors">Dutch Eredivisie</Link></li>
                <li><Link to="/primeira-liga-predictions" className="hover:text-foreground transition-colors">Portuguese Primeira Liga</Link></li>
                <li><Link to="/turkish-super-lig-predictions" className="hover:text-foreground transition-colors">Turkish Süper Lig</Link></li>
                <li><Link to="/scottish-premiership-predictions" className="hover:text-foreground transition-colors">Scottish Premiership</Link></li>
                <li><Link to="/copa-libertadores-predictions" className="hover:text-foreground transition-colors">Copa Libertadores</Link></li>
                <li><Link to="/carabao-cup-predictions" className="hover:text-foreground transition-colors">Carabao Cup</Link></li>
                <li><Link to="/kpl-predictions" className="hover:text-foreground transition-colors">FKF Kenyan Premier League</Link></li>
                <li><Link to="/afcon-predictions" className="hover:text-foreground transition-colors">AFCON &amp; African Football</Link></li>
                <li><Link to="/mls-predictions" className="hover:text-foreground transition-colors">Major League Soccer (MLS)</Link></li>
                <li><Link to="/tournaments" className="hover:text-foreground transition-colors font-semibold text-primary">All Competitions →</Link></li>
                <li><Link to="/directory" className="hover:text-foreground transition-colors font-semibold text-primary">Search All Leagues &amp; Markets →</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Markets &amp; Education
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/beyond-the-scoreline" className="hover:text-foreground transition-colors font-semibold text-primary">Beyond the Scoreline</Link></li>
                <li><Link to="/model-transparency" className="hover:text-foreground transition-colors font-semibold text-primary">Model Transparency</Link></li>
                <li><Link to="/methodology" className="hover:text-foreground transition-colors">Data Methodology</Link></li>
                <li><Link to="/poisson-calculator" className="hover:text-foreground transition-colors">Poisson 6×6 Simulator</Link></li>
                <li><Link to="/odds-converter" className="hover:text-foreground transition-colors">Odds &amp; Probability Converter</Link></li>
                <li><Link to="/margin-calculator" className="hover:text-foreground transition-colors">Margin &amp; No-Vig Calculator</Link></li>
                <li><Link to="/btts" className="hover:text-foreground transition-colors">BTTS Predictions</Link></li>
                <li><Link to="/over-under-predictions" className="hover:text-foreground transition-colors">Over/Under Goals Models</Link></li>
                <li><Link to="/double-chance-predictions" className="hover:text-foreground transition-colors">Double Chance</Link></li>
                <li><Link to="/draw-predictions" className="hover:text-foreground transition-colors">Draw Predictions</Link></li>
                <li><Link to="/asian-handicap-predictions" className="hover:text-foreground transition-colors">Asian Handicap</Link></li>
                <li><Link to="/clean-sheet-predictions" className="hover:text-foreground transition-colors">Clean Sheet Models</Link></li>
                <li><Link to="/correct-score" className="hover:text-foreground transition-colors">Exact Score Matrices</Link></li>
                <li><Link to="/winning-margin-predictions" className="hover:text-foreground transition-colors">Winning Margin</Link></li>
                <li><Link to="/score-draw-predictions" className="hover:text-foreground transition-colors">Score Draw</Link></li>
                <li><Link to="/xpts-standings" className="hover:text-foreground transition-colors">Expected Points (xPTS)</Link></li>
                <li><Link to="/h2h" className="hover:text-foreground transition-colors">Head-to-Head Analysis</Link></li>
                <li><Link to="/archive" className="hover:text-foreground transition-colors">Historical Match Archive</Link></li>
                <li><Link to="/blog" className="hover:text-foreground transition-colors">Football Research Guides</Link></li>
                <li><Link to="/directory" className="hover:text-foreground transition-colors font-semibold text-primary">Full Directory →</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Pro &amp; Legal
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/shop" className="hover:text-foreground transition-colors font-semibold text-primary">Ad-Free Pro Supporter</Link></li>
                <li><Link to="/about" className="hover:text-foreground transition-colors">About PredictPro</Link></li>
                <li><Link to="/editorial-policy" className="hover:text-foreground transition-colors">Editorial Policy</Link></li>
                <li><Link to="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
                <li><Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
                <li><Link to="/cookies" className="hover:text-foreground transition-colors">Cookie Policy</Link></li>
                <li><Link to="/educational-disclaimer" className="hover:text-foreground transition-colors">Educational Disclaimer</Link></li>
                <li><Link to="/sitemap" className="hover:text-foreground transition-colors">HTML Sitemap</Link></li>
              </ul>
            </div>
          </div>
        </div>

        {showMesh && (
          <Suspense fallback={null}>
            <SEOInternalLinkMesh />
          </Suspense>
        )}

        <div className="pt-6 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <p className="leading-relaxed max-w-3xl">
            <strong className="text-foreground">Educational Disclaimer:</strong> PredictPro Intelligence (predictpro.guru) is an independent football statistics, data journalism, and educational analytics platform. We do not provide wagering, betting, bookmaker, or gambling services. All statistical models carry inherent uncertainty and are presented strictly for educational and analytical research.
          </p>
          <div className="shrink-0 space-y-1 sm:text-right">
            {festiveEnabled && (
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/90">
                <HollyAccent className="h-3.5 w-5" />
                <span>Season&apos;s greetings from PredictPro</span>
              </p>
            )}
            <p className="font-mono text-[11px]">
              © {new Date().getFullYear()} PredictPro Intelligence. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
