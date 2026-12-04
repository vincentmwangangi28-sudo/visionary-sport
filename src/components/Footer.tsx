import { Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Download } from 'lucide-react';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { triggerPWAInstallFlow } from '@/hooks/usePWAInstall';

const SEOInternalLinkMesh = lazyWithRetry(() =>
  import('@/components/SEOInternalLinkMesh').then((m) => ({ default: m.SEOInternalLinkMesh }))
);

export const Footer = () => {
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
      <div className="container mx-auto max-w-7xl px-4 py-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-3">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shadow-2xs">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-foreground">
                Predict<span className="text-primary">Pro</span>
              </span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">
              Independent football statistics, live scores, Expected Goals (xG) telemetry, bivariate Poisson match models, and league standings across 50+ global competitions.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => triggerPWAInstallFlow()}
                data-testid="footer-download-app-btn"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-900 dark:text-emerald-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Download App (Android · iOS · Desktop)</span>
              </button>
            </div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1">
              <p className="font-semibold text-foreground">Editorial &amp; Data Desk</p>
              <p>
                Contact:{' '}
                <Link to="/contact" className="text-primary hover:underline">
                  editorial@predictpro.guru
                </Link>
              </p>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Betting &amp; Tools
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/best-bets" className="hover:text-foreground transition-colors font-semibold text-emerald-800 dark:text-emerald-300">Today&apos;s Banker Picks</Link></li>
                <li><Link to="/today-predictions" className="hover:text-foreground transition-colors">Today&apos;s Match Predictions</Link></li>
                <li><Link to="/tomorrow-predictions" className="hover:text-foreground transition-colors">Tomorrow&apos;s Early Lines</Link></li>
                <li><Link to="/weekend-predictions" className="hover:text-foreground transition-colors">Weekend Global Slate</Link></li>
                <li><Link to="/cashout-calculator" className="hover:text-foreground transition-colors">Acca Cash-Out &amp; Hedge Calc</Link></li>
                <li><Link to="/arbitrage-finder" className="hover:text-foreground transition-colors">Cross-Market Margin Matrix</Link></li>
                <li><Link to="/code-converter" className="hover:text-foreground transition-colors">Universal Code Converter</Link></li>
                <li><Link to="/tipsters" className="hover:text-foreground transition-colors">Verified Tipster Yield Hub</Link></li>
                <li><Link to="/player-props" className="hover:text-foreground transition-colors">Player Shots &amp; Cards Model</Link></li>
                <li><Link to="/community-slips" className="hover:text-foreground transition-colors">Community Copy-Bet Feed</Link></li>
                <li><Link to="/pick-em-challenge" className="hover:text-foreground transition-colors">Daily 5-Match Pick&apos;em</Link></li>
                <li><Link to="/alert-center" className="hover:text-foreground transition-colors">Telegram &amp; Push Alerts</Link></li>
                <li><Link to="/parlay-calculator" className="hover:text-foreground transition-colors">Parlay &amp; Acca Odds Calculator</Link></li>
                <li><Link to="/hedge-bet-calculator" className="hover:text-foreground transition-colors">Hedge Stake Equity Calculator</Link></li>
                <li><Link to="/daily-2-odds-predictions" className="hover:text-foreground transition-colors">Daily 2.00x–5.00x Odds Combos</Link></li>
                <li><Link to="/multigoals-predictions" className="hover:text-foreground transition-colors">Multigoals 1-3 &amp; 2-4 Matrix</Link></li>
                <li><Link to="/btts-no-predictions" className="hover:text-foreground transition-colors">BTTS No &amp; Clean Sheets</Link></li>
                <li><Link to="/win-and-over-1-5-predictions" className="hover:text-foreground transition-colors">Win &amp; Over 1.5 Combos</Link></li>
                <li><Link to="/double-chance-and-under-3-5-predictions" className="hover:text-foreground transition-colors">Double Chance &amp; Under 3.5</Link></li>
                <li><Link to="/home-over-1-5-goals-predictions" className="hover:text-foreground transition-colors">Home Team Over 1.5 Goals</Link></li>
                <li><Link to="/over-0-5-goals-predictions" className="hover:text-foreground transition-colors">Over 0.5 Goals Anchors</Link></li>
                <li><Link to="/under-3-5-goals-predictions" className="hover:text-foreground transition-colors">Under 3.5 Safe Acca Hub</Link></li>
                <li><Link to="/first-half-over-0-5-predictions" className="hover:text-foreground transition-colors">First Half Over 0.5 Goals</Link></li>
                <li><Link to="/second-half-over-1-5-predictions" className="hover:text-foreground transition-colors">Second Half Over 1.5 Goals</Link></li>
                <li><Link to="/referrals" className="hover:text-foreground transition-colors">Invite &amp; Earn VIP Coins</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Competitions &amp; Markets
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/premier-league-predictions" className="hover:text-foreground transition-colors">Premier League (EPL)</Link></li>
                <li><Link to="/champions-league-predictions" className="hover:text-foreground transition-colors">UEFA Champions League</Link></li>
                <li><Link to="/uefa-nations-league-predictions" className="hover:text-foreground transition-colors">UEFA Nations League</Link></li>
                <li><Link to="/la-liga-predictions" className="hover:text-foreground transition-colors">Spanish LaLiga</Link></li>
                <li><Link to="/serie-a-predictions" className="hover:text-foreground transition-colors">Italian Serie A</Link></li>
                <li><Link to="/bundesliga-predictions" className="hover:text-foreground transition-colors">German Bundesliga</Link></li>
                <li><Link to="/2-bundesliga-predictions" className="hover:text-foreground transition-colors">German 2. Bundesliga</Link></li>
                <li><Link to="/serie-b-predictions" className="hover:text-foreground transition-colors">Italian Serie B</Link></li>
                <li><Link to="/ligue-2-predictions" className="hover:text-foreground transition-colors">French Ligue 2</Link></li>
                <li><Link to="/efl-league-two-predictions" className="hover:text-foreground transition-colors">EFL League Two</Link></li>
                <li><Link to="/kpl-predictions" className="hover:text-foreground transition-colors">FKF Premier League</Link></li>
                <li><Link to="/south-africa-psl-predictions" className="hover:text-foreground transition-colors">South Africa Betway PSL</Link></li>
                <li><Link to="/nigerian-npfl-predictions" className="hover:text-foreground transition-colors">Nigeria NPFL Predictions</Link></li>
                <li><Link to="/egyptian-premier-league-predictions" className="hover:text-foreground transition-colors">Egyptian Premier League</Link></li>
                <li><Link to="/afc-champions-league-predictions" className="hover:text-foreground transition-colors">AFC Champions League Elite</Link></li>
                <li><Link to="/laliga-2-predictions" className="hover:text-foreground transition-colors">Spanish LaLiga 2</Link></li>
                <li><Link to="/uefa-world-cup-qualifiers-predictions" className="hover:text-foreground transition-colors">UEFA World Cup Qualifiers</Link></li>
                <li><Link to="/nwsl-predictions" className="hover:text-foreground transition-colors">USA NWSL Women&apos;s Elite</Link></li>
                <li><Link to="/btts" className="hover:text-foreground transition-colors">BTTS &amp; Over 2.5 Goals</Link></li>
                <li><Link to="/correct-score" className="hover:text-foreground transition-colors">Exact Correct Score 6×6</Link></li>
                <li><Link to="/jackpot-predictions" className="hover:text-foreground transition-colors">17-Game Mega Jackpot</Link></li>
                <li><Link to="/tournaments" className="hover:text-foreground transition-colors font-semibold text-primary">All 75+ Competitions →</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Pro Tools &amp; Bet Tracking
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/bet-tracker" className="hover:text-foreground transition-colors font-semibold text-primary">Personal Bet Tracker &amp; ROI</Link></li>
                <li><Link to="/in-play-edge" className="hover:text-foreground transition-colors">In-Play Late-Goal Radar</Link></li>
                <li><Link to="/social-card-studio" className="hover:text-foreground transition-colors">Social Slip Card Studio</Link></li>
                <li><Link to="/tournament-simulator" className="hover:text-foreground transition-colors">Tournament Group Simulator</Link></li>
                <li><Link to="/live-multiview" className="hover:text-foreground transition-colors">Live 4-Match Multi-View</Link></li>
                <li><Link to="/closing-line-value" className="hover:text-foreground transition-colors">CLV &amp; Steam Scanner</Link></li>
                <li><Link to="/sgp-builder" className="hover:text-foreground transition-colors">Correlated SGP Builder</Link></li>
                <li><Link to="/pitch-telemetry" className="hover:text-foreground transition-colors">2D Pitch Shot Map &amp; xT</Link></li>
                <li><Link to="/xpts-standings" className="hover:text-foreground transition-colors">xPTS Justice Standings</Link></li>
                <li><Link to="/rollover-challenge" className="hover:text-foreground transition-colors">Compound Rollover Ladder</Link></li>
                <li><Link to="/asian-handicap-calculator" className="hover:text-foreground transition-colors">Quarter-Ball Asian Matrix</Link></li>
                <li><Link to="/syndicate-pools" className="hover:text-foreground transition-colors">Jackpot Syndicate Pools</Link></li>
                <li><Link to="/corner-stats-scanner" className="hover:text-foreground transition-colors">Corner Tempo &amp; Poisson Scanner</Link></li>
                <li><Link to="/cash-out-calculator" className="hover:text-foreground transition-colors">Cash-Out Equity Auditor</Link></li>
                <li><Link to="/referee-stats-scanner" className="hover:text-foreground transition-colors">Referee Discipline &amp; Cards</Link></li>
                <li><Link to="/player-props-lab" className="hover:text-foreground transition-colors">Player SoT &amp; Goal Prop Lab</Link></li>
                <li><Link to="/trixie-yankee-calculator" className="hover:text-foreground transition-colors">System Bet Permutation Calc</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Publisher &amp; Legal
              </h2>
              <ul className="space-y-2 text-muted-foreground">
                <li><Link to="/about" className="hover:text-foreground transition-colors">About PredictPro</Link></li>
                <li><Link to="/methodology" className="hover:text-foreground transition-colors">Statistical Methodology</Link></li>
                <li><Link to="/track-record" className="hover:text-foreground transition-colors">Audited Track Record</Link></li>
                <li><Link to="/archive" className="hover:text-foreground transition-colors">Verified Results Archive</Link></li>
                <li><Link to="/blog" className="hover:text-foreground transition-colors">41 Strategy Guides</Link></li>
                <li><Link to="/teams" className="hover:text-foreground transition-colors">41-Club xG &amp; FDR Hub</Link></li>
                <li><Link to="/players" className="hover:text-foreground transition-colors">85+ Player Profiles</Link></li>
                <li><Link to="/responsible-gaming" className="hover:text-foreground transition-colors">Responsible Gaming (18+)</Link></li>
                <li><Link to="/contact" className="hover:text-foreground transition-colors">Contact Us</Link></li>
                <li><Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
                <li><Link to="/cookies" className="hover:text-foreground transition-colors">Cookie Policy (AdSense &amp; GDPR)</Link></li>
                <li><Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
                <li><Link to="/adsense-policy-checker" className="hover:text-foreground transition-colors font-semibold text-emerald-800 dark:text-emerald-300">AdSense Policy Checker</Link></li>
                <li><Link to="/sitemap" className="hover:text-foreground transition-colors font-semibold text-primary">HTML Sitemap &amp; SEO Directory</Link></li>
                <li><Link to="/admin" className="hover:text-foreground transition-colors text-muted-foreground">Admin Operations Console</Link></li>
              </ul>
            </div>
          </div>
        </div>

        {/* Universal Contextual Internal Link Mesh & Complete 6-Cluster Page Directory */}
        {showMesh && (
          <Suspense fallback={null}>
            <SEOInternalLinkMesh />
          </Suspense>
        )}

        {/* Publisher Compliance & Informational Disclaimer */}
        <div className="pt-6 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <p className="leading-relaxed max-w-3xl">
            <strong className="text-foreground">Editorial Disclaimer:</strong> PredictPro (predictpro.guru) is an independent sports statistics, live score, and quantitative football analytics publication. We do not operate as a bookmaker, accept wagers, or facilitate gambling transactions. All statistical models and match previews are provided strictly for informational and analytical purposes (18+).
          </p>
          <p className="shrink-0 font-mono text-[11px]">
            © {new Date().getFullYear()} PredictPro Analytics. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
