import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Ticket,
  ArrowRightLeft,
  Activity,
  LineChart,
  Share2,
  GitBranch,
  Tv,
  SlidersHorizontal,
  Crosshair,
  Users,
  Bell,
  Wallet,
} from 'lucide-react';

type ToolCategory = 'starter' | 'analytics' | 'calculators' | 'community' | 'all';

interface ProToolItem {
  to: string;
  title: string;
  tag: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  category: Exclude<ToolCategory, 'all'>;
}

const PRO_SPORTS_TOOLS: ProToolItem[] = [
  {
    to: '/best-bets',
    title: 'Daily 80%+ Banker Picks',
    tag: 'Most Popular',
    desc: 'High-consensus football forecasts filtered by Bivariate Poisson confidence and non-penalty xG.',
    icon: Flame,
    category: 'starter',
  },
  {
    to: '/bet-tracker',
    title: 'Bet Tracker & ROI Ledger',
    tag: 'ESPN Auto-Grade',
    desc: 'Track personal wagers, CLV edge, bankroll curve & auto-settle vs live ESPN full-time scores.',
    icon: LineChart,
    category: 'starter',
  },
  {
    to: '/accumulator',
    title: 'AI Smart Acca Builder',
    tag: 'Low Correlation',
    desc: 'Assemble 3-fold and 5-fold accumulators with confidence thresholds and Kelly stake guidance.',
    icon: Ticket,
    category: 'starter',
  },
  {
    to: '/code-converter',
    title: 'Universal Booking Code Converter',
    tag: '7 Bookies',
    desc: 'Translate shared slip codes between SportyBet, Betika, SportPesa, Bet9ja, 1xBet, and Betway.',
    icon: ArrowRightLeft,
    category: 'starter',
  },
  {
    to: '/h2h',
    title: 'Dynamic Team H2H & Matchup Hub',
    tag: '10-Match H2H',
    desc: 'Compare head-to-head form, xG differential, BTTS %, and Poisson score grids across 10 meetings.',
    icon: Users,
    category: 'starter',
  },
  {
    to: '/in-play-edge',
    title: 'In-Play Momentum & Late-Goal Radar',
    tag: "75'+ Alerts",
    desc: 'Live attacking pressure index, trailing-favorite xG spikes & remaining-minutes Poisson edge.',
    icon: Activity,
    category: 'starter',
  },
  {
    to: '/social-card-studio',
    title: 'Social Slip & Card Studio',
    tag: 'PNG Export',
    desc: 'Export 1080×1350 WhatsApp, Telegram & X share cards with regional SportyBet/Betika codes.',
    icon: Share2,
    category: 'starter',
  },
  {
    to: '/pro-command-center',
    title: 'Pro Matchday Command Center',
    tag: 'All-in-One Pro',
    desc: 'Unified Oddspedia steam curves, Starting XI absence simulator, momentum alerts & rollover vault.',
    icon: Tv,
    category: 'starter',
  },
  {
    to: '/pitch-telemetry',
    title: '2D Pitch Shot Map & xT Matrix',
    tag: '12-Zone xT',
    desc: 'Visualize shot locations, expected threat progression zones, and goalkeeper save efficiency.',
    icon: Crosshair,
    category: 'analytics',
  },
  {
    to: '/xpts-standings',
    title: 'Expected Points (xPTS) Justice Tables',
    tag: '10,000 Runs',
    desc: 'Spot clubs overperforming or underperforming league standings based on real shot quality.',
    icon: LineChart,
    category: 'analytics',
  },
  {
    to: '/live-multiview',
    title: 'Live 4-Match Multi-View',
    tag: '2×2 Grid',
    desc: 'Monitor 4 simultaneous live fixtures with real-time xG momentum bars and synchronized alerts.',
    icon: Tv,
    category: 'analytics',
  },
  {
    to: '/tournament-simulator',
    title: 'Tournament Group Simulator',
    tag: 'Monte Carlo',
    desc: 'Interactive group-stage score overrides with Monte Carlo Top-2 & knockout qualification odds.',
    icon: GitBranch,
    category: 'analytics',
  },
  {
    to: '/player-props',
    title: 'Player Shots on Target & Referee Cards',
    tag: 'SOT & Cards',
    desc: 'Per-90 Poisson shots on target (1+ SOT, 2+ SOT) projections and referee booking strictness index.',
    icon: Crosshair,
    category: 'analytics',
  },
  {
    to: '/corner-stats-scanner',
    title: 'Corner Kick Tempo & Set-Piece Scanner',
    tag: 'O9.5 / 1H O4.5',
    desc: 'Per-90 wing-cross intensity, First-Half Over 4.5 Corners radar, and Poisson Corner value finder.',
    icon: Activity,
    category: 'analytics',
  },
  {
    to: '/referee-stats-scanner',
    title: 'Referee Discipline & Card Matrix',
    tag: 'Cards & PKs',
    desc: 'Per-90 referee yellow/red card profiler, booking points simulator, and derby card value scanner.',
    icon: Flame,
    category: 'analytics',
  },
  {
    to: '/player-props-lab',
    title: 'Player Shots (SoT) & Goal Prop Lab',
    tag: '1+ / 2+ SoT',
    desc: 'Convert per-90 npxG, shot volume, and penalty duty into fair odds for 1+ SoT & Goalscorer markets.',
    icon: Crosshair,
    category: 'analytics',
  },
  {
    to: '/closing-line-value',
    title: 'Closing Line Value (CLV) Scanner',
    tag: 'Sharp Steam',
    desc: 'Compare opening vs current market odds, no-vig fair probabilities, and reverse line movement.',
    icon: SlidersHorizontal,
    category: 'calculators',
  },
  {
    to: '/sgp-builder',
    title: 'Correlated SGP Copula Builder',
    tag: 'Gaussian Copula',
    desc: 'Price multi-leg Same-Game Parlays with mathematical correlation matrices vs bookie quotes.',
    icon: Crosshair,
    category: 'calculators',
  },
  {
    to: '/cashout-calculator',
    title: 'Acca Cash-Out & Live Hedge Calculator',
    tag: 'Profit Lock',
    desc: 'Audit bookmaker Cash-Out haircuts and calculate exact 2-way or 3-way final-leg counter-hedge stakes.',
    icon: SlidersHorizontal,
    category: 'calculators',
  },
  {
    to: '/arbitrage-finder',
    title: 'Cross-Bookmaker Implied Probability Matrix',
    tag: 'Margin Audit',
    desc: 'Compare 2-way and 3-way cross-market implied probability margins across major bookmakers.',
    icon: ArrowRightLeft,
    category: 'calculators',
  },
  {
    to: '/rollover-challenge',
    title: 'Compound Rollover & Profit-Skim Ladder',
    tag: 'Safe Skim',
    desc: 'Interactive 3-Day to 10-Day compound bankroll planner that skims daily profit into a protected vault.',
    icon: Wallet,
    category: 'calculators',
  },
  {
    to: '/asian-handicap-calculator',
    title: 'Quarter-Ball Asian Handicap Matrix',
    tag: '-0.25 / -0.75',
    desc: 'Exact 50/50 split-stake Half-Win, Half-Loss & Push payout matrix for Asian Handicap goal lines.',
    icon: SlidersHorizontal,
    category: 'calculators',
  },
  {
    to: '/trixie-yankee-calculator',
    title: 'System Bet & Permutation Simulator',
    tag: 'Trixie / Yankee',
    desc: 'Fault-tolerant payout table for Trixie, Patent, Yankee, Lucky 15, Canadian, Heinz & Round Robins.',
    icon: GitBranch,
    category: 'calculators',
  },
  {
    to: '/sharp-money-splits',
    title: 'Sharp Money & Public Betting Splits',
    tag: 'RLM Scanner',
    desc: 'Track ticket % vs money handle %, reverse line movement (RLM), and institutional sharp steam.',
    icon: ArrowRightLeft,
    category: 'calculators',
  },
  {
    to: '/community-slips',
    title: 'Community Copy-Bet Feed',
    tag: '1-Click Copy',
    desc: 'Copy verified high-ROI community accumulators and regional booking codes directly to your slip.',
    icon: Users,
    category: 'community',
  },
  {
    to: '/tipsters',
    title: 'Verified Tipsters & 30-Day Yield Hub',
    tag: 'CLV Ranked',
    desc: 'Follow verified analysts ranked by settled 30-day ROI, CLV beat rate, and 1-click slip tailing.',
    icon: Users,
    category: 'community',
  },
  {
    to: '/syndicate-pools',
    title: '17-Game Jackpot Syndicates & Mini-Leagues',
    tag: 'Syndicate',
    desc: 'Pool multi-double Mega Jackpot permutation tickets or compete in private CLV Mini-Leagues.',
    icon: Users,
    category: 'community',
  },
  {
    to: '/pick-em-challenge',
    title: "Daily 5-Match Pick'em Challenge",
    tag: 'Free Coins',
    desc: 'Submit your daily 5-match calls, track live scores, and climb the verified community leaderboard.',
    icon: Flame,
    category: 'community',
  },
  {
    to: '/multigoals-predictions',
    title: 'Multigoals (1–3 & 2–4) Probability Hub',
    tag: 'Poisson Band',
    desc: 'Target goal-band intervals like 1–3, 2–4, and 2–5 Multigoals using exact Poisson scoreline sums.',
    icon: Flame,
    category: 'analytics',
  },
  {
    to: '/win-and-over-1-5-predictions',
    title: 'Win & Over 1.5 Goals Combo Hub',
    tag: 'Combo Edge',
    desc: 'Upgrade 1X2 favorites with Match Winner + Over 1.5 Goals joint probabilities for cleaner accumulator odds.',
    icon: Ticket,
    category: 'analytics',
  },
  {
    to: '/btts-no-predictions',
    title: 'BTTS No (NG) Clean Sheet Slate',
    tag: 'Low xGA',
    desc: 'Pinpoint shutout setups and 1-sided matchups using defensive xGA suppression and clean sheet rates.',
    icon: Activity,
    category: 'analytics',
  },
  {
    to: '/under-3-5-goals-predictions',
    title: 'Under 3.5 Goals Safety Slate',
    tag: '88%+ Ceiling',
    desc: 'Filter low-variance fixtures with ≤3.5 combined goal ceilings built for high-hit accumulator protection.',
    icon: SlidersHorizontal,
    category: 'analytics',
  },
  {
    to: '/home-win-predictions',
    title: 'Home Win (1) Statistical Slate',
    tag: 'xG Home Edge',
    desc: 'Ranked home-field dominance picks combining Poisson win %, crowd advantage, and home xG differentials.',
    icon: Users,
    category: 'starter',
  },
  {
    to: '/away-win-predictions',
    title: 'Away Win (2) Road Favorites',
    tag: 'Road Value',
    desc: 'High-value away winner probabilities highlighting mispriced road favorites with superior transition xG.',
    icon: ArrowRightLeft,
    category: 'starter',
  },
  {
    to: '/over-0-5-goals-predictions',
    title: 'Over 0.5 Goals Acca Anchors',
    tag: '92%+ Floor',
    desc: 'Ultra-high hit-rate fixtures with minimal 0-0 Poisson probability designed for rollover anchors.',
    icon: ShieldCheck,
    category: 'analytics',
  },
  {
    to: '/double-chance-and-under-3-5-predictions',
    title: 'Double Chance & Under 3.5 Hub',
    tag: 'Combo Matrix',
    desc: 'Structured 1X & Under 3.5 and X2 & Under 3.5 selections scored from 6x6 Poisson low-total matrices.',
    icon: SlidersHorizontal,
    category: 'analytics',
  },
  {
    to: '/home-over-1-5-goals-predictions',
    title: 'Home Team Over 1.5 Goals Slate',
    tag: 'Team Attack xG',
    desc: 'Pinpoint dominant hosts projected for 2+ individual goals using home npxG and visiting xGA leakage.',
    icon: Flame,
    category: 'analytics',
  },
];

const CATEGORY_TABS: Array<{ id: ToolCategory; label: string }> = [
  { id: 'starter', label: `Starter Essentials (${PRO_SPORTS_TOOLS.filter((t) => t.category === 'starter').length})` },
  { id: 'analytics', label: `Match & xG Labs (${PRO_SPORTS_TOOLS.filter((t) => t.category === 'analytics').length})` },
  { id: 'calculators', label: `Odds & Hedge Tools (${PRO_SPORTS_TOOLS.filter((t) => t.category === 'calculators').length})` },
  { id: 'community', label: `Community & Jackpots (${PRO_SPORTS_TOOLS.filter((t) => t.category === 'community').length})` },
  { id: 'all', label: `All Tools (${PRO_SPORTS_TOOLS.length})` },
];

export const HomeProToolsGrid: React.FC = () => {
  const [category, setCategory] = useState<ToolCategory>('starter');

  const visibleTools = useMemo(() => {
    if (category === 'all') return PRO_SPORTS_TOOLS;
    return PRO_SPORTS_TOOLS.filter((tool) => tool.category === category);
  }, [category]);

  return (
    <section
      aria-label="Professional Sports Analytics Tools and Bet Tracking"
      className="cv-auto container mx-auto max-w-7xl px-4 sm:px-6 py-8 border-t border-border/60"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-primary">
            Explore by Workflow · 100% Open Access
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
            Football Analytics Tools &amp; Calculators
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Filter sports analytics tools by category"
            className="flex items-center gap-1 p-1 rounded-lg bg-muted/70 overflow-x-auto no-scrollbar max-w-full"
          >
            {CATEGORY_TABS.map((tab) => {
              const isSelected = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setCategory(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Link
            to="/alert-center"
            className="text-xs text-emerald-800 dark:text-emerald-300 font-bold hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Telegram &amp; Push Alerts →</span>
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden">
        {visibleTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={`${tool.to}-${tool.title}`}
              to={tool.to}
              className="group bg-card p-3.5 hover:bg-muted/35 transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <h3 className="text-[13px] font-bold text-foreground group-hover:text-primary transition-colors truncate">
                      {tool.title}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                  {tool.desc}
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="font-mono text-muted-foreground">{tool.tag}</span>
                <span className="font-semibold text-primary inline-flex items-center gap-1">
                  Open <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default HomeProToolsGrid;

