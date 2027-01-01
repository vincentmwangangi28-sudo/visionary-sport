import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, X } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { LEAGUE_HUBS } from '@/data/leagueHubs';

interface DirectoryEntry {
  to: string;
  label: string;
  category: 'Leagues' | 'Markets' | 'Tools' | 'Research';
  group: string;
  note?: string;
}

type CategoryFilter = 'All' | DirectoryEntry['category'];

const MARKET_ENTRIES: DirectoryEntry[] = [
  // Core Match & Result Markets
  { to: '/today-predictions', label: "Today's Predictions", category: 'Markets', group: 'Matchday Slates', note: 'Daily 1X2 & xG slate' },
  { to: '/tomorrow-predictions', label: "Tomorrow's Predictions", category: 'Markets', group: 'Matchday Slates', note: 'Early fixtures & odds' },
  { to: '/weekend-predictions', label: 'Weekend Predictions', category: 'Markets', group: 'Matchday Slates', note: 'Saturday & Sunday fixtures' },
  { to: '/upcoming', label: 'Upcoming Fixtures', category: 'Markets', group: 'Matchday Slates', note: 'Full forward calendar' },
  { to: '/in-play-predictions', label: 'In-Play Predictions', category: 'Markets', group: 'Matchday Slates', note: 'Live momentum edges' },
  { to: '/home-win-predictions', label: 'Home Win Predictions', category: 'Markets', group: 'Result & Handicap' },
  { to: '/away-win-predictions', label: 'Away Win Predictions', category: 'Markets', group: 'Result & Handicap' },
  { to: '/draw-predictions', label: 'Draw Predictions', category: 'Markets', group: 'Result & Handicap' },
  { to: '/score-draw-predictions', label: 'Score Draw Predictions', category: 'Markets', group: 'Result & Handicap' },
  { to: '/double-chance-predictions', label: 'Double Chance (1X / X2 / 12)', category: 'Markets', group: 'Result & Handicap' },
  { to: '/draw-no-bet-predictions', label: 'Draw No Bet (DNB)', category: 'Markets', group: 'Result & Handicap' },
  { to: '/win-to-nil-predictions', label: 'Win to Nil', category: 'Markets', group: 'Result & Handicap' },
  { to: '/winning-margin-predictions', label: 'Winning Margin', category: 'Markets', group: 'Result & Handicap' },
  { to: '/winning-margin-1-goal-predictions', label: 'Winning Margin: 1 Goal', category: 'Markets', group: 'Result & Handicap' },
  { to: '/asian-handicap-predictions', label: 'Asian Handicap', category: 'Markets', group: 'Result & Handicap' },
  { to: '/asian-handicap-minus-0-25-predictions', label: 'Asian Handicap -0.25', category: 'Markets', group: 'Result & Handicap' },
  { to: '/asian-handicap-minus-0-75-predictions', label: 'Asian Handicap -0.75', category: 'Markets', group: 'Result & Handicap' },
  { to: '/asian-handicap-plus-0-25-predictions', label: 'Asian Handicap +0.25', category: 'Markets', group: 'Result & Handicap' },
  { to: '/handicap-1x2-predictions', label: 'European 3-Way Handicap', category: 'Markets', group: 'Result & Handicap' },

  // Goals, BTTS & Exact Score
  { to: '/btts', label: 'Both Teams to Score (BTTS Yes)', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/btts-no-predictions', label: 'BTTS No (NG)', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/both-teams-to-score-and-win-predictions', label: 'BTTS & Win Combo', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/clean-sheet-predictions', label: 'Clean Sheet Predictions', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/correct-score', label: 'Correct Score Predictions', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/over-under-predictions', label: 'Over / Under 2.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/over-0-5-goals-predictions', label: 'Over 0.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/over-3-5-goals-predictions', label: 'Over 3.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/under-1-5-goals-predictions', label: 'Under 1.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/asian-goal-lines-predictions', label: 'Asian Goal Lines (2.25 / 2.75)', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/exact-2-3-goals-predictions', label: 'Exact 2–3 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/multigoals-predictions', label: 'Multigoals (1–3 / 2–4)', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/odd-even-goals-predictions', label: 'Odd / Even Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/team-over-0-5-goals-predictions', label: 'Team Over 0.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/home-over-1-5-goals-predictions', label: 'Home Over 1.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/home-over-2-5-goals-predictions', label: 'Home Over 2.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/away-over-1-5-goals-predictions', label: 'Away Over 1.5 Goals', category: 'Markets', group: 'Goals & BTTS' },
  { to: '/away-under-0-5-goals-predictions', label: 'Away Under 0.5 Goals', category: 'Markets', group: 'Goals & BTTS' },

  // Halves, Timing & Combos
  { to: '/halftime-fulltime-predictions', label: 'Half-Time / Full-Time (HT/FT)', category: 'Markets', group: 'Timing & Halves' },
  { to: '/first-half-goals-predictions', label: 'First Half Goals', category: 'Markets', group: 'Timing & Halves' },
  { to: '/first-half-over-0-5-predictions', label: '1H Over 0.5 Goals', category: 'Markets', group: 'Timing & Halves' },
  { to: '/first-half-over-1-5-predictions', label: '1H Over 1.5 Goals', category: 'Markets', group: 'Timing & Halves' },
  { to: '/first-half-btts-predictions', label: 'First Half BTTS', category: 'Markets', group: 'Timing & Halves' },
  { to: '/second-half-goals-predictions', label: 'Second Half Goals', category: 'Markets', group: 'Timing & Halves' },
  { to: '/second-half-over-1-5-predictions', label: '2H Over 1.5 Goals', category: 'Markets', group: 'Timing & Halves' },
  { to: '/both-halves-predictions', label: 'Score in Both Halves', category: 'Markets', group: 'Timing & Halves' },
  { to: '/goal-in-both-halves-predictions', label: 'Goal in Both Halves', category: 'Markets', group: 'Timing & Halves' },
  { to: '/win-either-half-predictions', label: 'Win Either Half', category: 'Markets', group: 'Timing & Halves' },
  { to: '/highest-scoring-half-predictions', label: 'Highest Scoring Half', category: 'Markets', group: 'Timing & Halves' },
  { to: '/first-team-to-score-predictions', label: 'First Team to Score', category: 'Markets', group: 'Timing & Halves' },
  { to: '/early-goal-15-minutes-predictions', label: "Early Goal (1'–15')", category: 'Markets', group: 'Timing & Halves' },
  { to: '/late-goal-75-90-predictions', label: "Late Goal (76'–90+')", category: 'Markets', group: 'Timing & Halves' },
  { to: '/win-and-over-1-5-predictions', label: 'Win & Over 1.5 Goals', category: 'Markets', group: 'Combo Markets' },
  { to: '/win-and-over-2-5-predictions', label: 'Win & Over 2.5 Goals', category: 'Markets', group: 'Combo Markets' },
  { to: '/double-chance-and-btts-predictions', label: 'Double Chance & BTTS', category: 'Markets', group: 'Combo Markets' },
  { to: '/double-chance-and-under-3-5-predictions', label: 'Double Chance & Under 3.5', category: 'Markets', group: 'Combo Markets' },

  // Props & Discipline
  { to: '/anytime-goalscorer-predictions', label: 'Anytime Goalscorer', category: 'Markets', group: 'Props & Discipline' },
  { to: '/shots-on-target-predictions', label: 'Shots on Target Props', category: 'Markets', group: 'Props & Discipline' },
  { to: '/corners-predictions', label: 'Corners Predictions', category: 'Markets', group: 'Props & Discipline' },
  { to: '/cards-predictions', label: 'Cards & Bookings', category: 'Markets', group: 'Props & Discipline' },
  { to: '/referee-stats-predictions', label: 'Referee Card Trends', category: 'Markets', group: 'Props & Discipline' },
  { to: '/player-props', label: 'Player Props Hub', category: 'Markets', group: 'Props & Discipline' },
  { to: '/player-props-lab', label: 'Player Props Lab', category: 'Markets', group: 'Props & Discipline' },
];

const TOOL_ENTRIES: DirectoryEntry[] = [
  { to: '/odds-converter', label: 'Odds & Probability Converter', category: 'Tools', group: 'Calculators', note: 'Decimal, fractional & American' },
  { to: '/margin-calculator', label: 'Margin & No-Vig Calculator', category: 'Tools', group: 'Calculators', note: 'Remove bookmaker overround' },
  { to: '/poisson-calculator', label: 'Poisson 6×6 Simulator', category: 'Tools', group: 'Calculators', note: 'Exact score probability grid' },
  { to: '/asian-handicap-calculator', label: 'Asian Handicap Matrix', category: 'Tools', group: 'Calculators', note: 'Quarter-ball settlement table' },
  { to: '/ah-dutching-lab', label: 'Asian Handicap Dutching Lab', category: 'Tools', group: 'Calculators', note: 'Equal-profit split staking' },
  { to: '/clv-calibration-auditor', label: 'CLV Calibration Auditor', category: 'Tools', group: 'Evaluation', note: 'Brier score & line beat checks' },
  { to: '/closing-line-value', label: 'Closing Line Value Tracker', category: 'Tools', group: 'Evaluation', note: 'Benchmark model vs market close' },
  { to: '/lineup-shock-analyzer', label: 'Lineup Shock Analyzer', category: 'Tools', group: 'Scanners', note: 'Missing-player xG delta model' },
  { to: '/corner-stats-scanner', label: 'Corner Pressure Scanner', category: 'Tools', group: 'Scanners', note: 'Attacking tempo & wing volume' },
  { to: '/referee-stats-scanner', label: 'Referee Discipline Matrix', category: 'Tools', group: 'Scanners', note: 'Cards per game & foul thresholds' },
  { to: '/screener', label: 'Match Screener', category: 'Tools', group: 'Scanners', note: 'Multi-filter fixture discovery' },
  { to: '/in-play-edge', label: 'In-Play Edge Radar', category: 'Tools', group: 'Scanners', note: 'Live momentum shifts' },
  { to: '/bracket-simulator', label: 'Knockout Bracket Simulator', category: 'Tools', group: 'Simulators', note: 'Project cup progression paths' },
  { to: '/tournament-simulator', label: 'Tournament Group Simulator', category: 'Tools', group: 'Simulators', note: 'Monte Carlo table odds' },
  { to: '/social-card-studio', label: 'Social Card Studio', category: 'Tools', group: 'Publishing', note: 'Shareable fixture graphics' },
  { to: '/widgets', label: 'Embeddable Widgets', category: 'Tools', group: 'Publishing', note: 'Add live tables to your site' },
  { to: '/alert-center', label: 'Alert Center', category: 'Tools', group: 'Publishing', note: 'Lineup & matchday alerts' },
];

const RESEARCH_ENTRIES: DirectoryEntry[] = [
  { to: '/live', label: 'Live Score Centre', category: 'Research', group: 'Live & Matchday' },
  { to: '/match-centre', label: 'Match Centre', category: 'Research', group: 'Live & Matchday' },
  { to: '/live-multiview', label: 'Live Multi-View', category: 'Research', group: 'Live & Matchday' },
  { to: '/highlights', label: 'Match Highlights', category: 'Research', group: 'Live & Matchday' },
  { to: '/standings', label: 'League Standings', category: 'Research', group: 'Tables & Clubs' },
  { to: '/xpts-standings', label: 'Expected Points (xPTS) Tables', category: 'Research', group: 'Tables & Clubs' },
  { to: '/teams', label: 'Teams Analytics Hub', category: 'Research', group: 'Tables & Clubs' },
  { to: '/player-centre', label: 'Player Centre', category: 'Research', group: 'Tables & Clubs' },
  { to: '/h2h', label: 'Head-to-Head Comparison', category: 'Research', group: 'Tables & Clubs' },
  { to: '/tournaments', label: 'Global Tournaments Hub', category: 'Research', group: 'Tables & Clubs' },
  { to: '/football-explorer', label: 'Competitions Explorer', category: 'Research', group: 'Tables & Clubs' },
  { to: '/statistics', label: 'Statistics Hub', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/pitch-telemetry', label: 'Pitch Telemetry & Shot Maps', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/tactical-mismatch-matrix', label: 'Tactical Mismatch Matrix', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/set-piece-specialists', label: 'Set-Piece Specialists', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/injury-lineup-impact', label: 'Injury & Lineup Impact', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/stadium-altitude-weather', label: 'Stadium, Altitude & Weather', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/streaks', label: 'Form Streaks Radar', category: 'Research', group: 'Analysis & Telemetry' },
  { to: '/blog', label: 'Research Guides & Blog', category: 'Research', group: 'Editorial & Archive' },
  { to: '/beyond-the-scoreline', label: 'Beyond the Scoreline', category: 'Research', group: 'Editorial & Archive' },
  { to: '/news', label: 'Football News', category: 'Research', group: 'Editorial & Archive' },
  { to: '/insights', label: 'Statistical Insights', category: 'Research', group: 'Editorial & Archive' },
  { to: '/archive', label: 'Historical Match Archive', category: 'Research', group: 'Editorial & Archive' },
  { to: '/track-record', label: 'Model Track Record', category: 'Research', group: 'Editorial & Archive' },
  { to: '/performance', label: 'Performance Ledger', category: 'Research', group: 'Editorial & Archive' },
  { to: '/model-transparency', label: 'Model Transparency', category: 'Research', group: 'Editorial & Archive' },
  { to: '/methodology', label: 'Data Methodology', category: 'Research', group: 'Editorial & Archive' },
];

const LEAGUE_ENTRIES: DirectoryEntry[] = LEAGUE_HUBS.map((league) => ({
  to: league.to,
  label: league.name,
  category: 'Leagues',
  group: 'All Leagues & Cups',
  note: league.shortName !== league.name ? league.shortName : undefined,
}));

const ALL_ENTRIES: DirectoryEntry[] = [
  ...LEAGUE_ENTRIES,
  ...MARKET_ENTRIES,
  ...TOOL_ENTRIES,
  ...RESEARCH_ENTRIES,
];

const CATEGORY_TABS: { id: CategoryFilter; label: string; count: number }[] = [
  { id: 'All', label: 'All Hubs', count: ALL_ENTRIES.length },
  { id: 'Leagues', label: 'Leagues & Cups', count: LEAGUE_ENTRIES.length },
  { id: 'Markets', label: 'Markets', count: MARKET_ENTRIES.length },
  { id: 'Tools', label: 'Calculators & Tools', count: TOOL_ENTRIES.length },
  { id: 'Research', label: 'Research & Live', count: RESEARCH_ENTRIES.length },
];

export default function Directory() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredEntries = useMemo(() => {
    return ALL_ENTRIES.filter((entry) => {
      if (activeCategory !== 'All' && entry.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        entry.label.toLowerCase().includes(normalizedQuery) ||
        entry.group.toLowerCase().includes(normalizedQuery) ||
        entry.to.toLowerCase().includes(normalizedQuery) ||
        (entry.note ? entry.note.toLowerCase().includes(normalizedQuery) : false)
      );
    });
  }, [activeCategory, normalizedQuery]);

  const groupedSections = useMemo(() => {
    const order: DirectoryEntry['category'][] = ['Leagues', 'Markets', 'Tools', 'Research'];
    const buckets = new Map<string, { category: DirectoryEntry['category']; group: string; items: DirectoryEntry[] }>();

    for (const cat of order) {
      for (const entry of filteredEntries) {
        if (entry.category !== cat) continue;
        const key = `${cat}::${entry.group}`;
        const existing = buckets.get(key);
        if (existing) {
          existing.items.push(entry);
        } else {
          buckets.set(key, { category: cat, group: entry.group, items: [entry] });
        }
      }
    }

    return Array.from(buckets.values());
  }, [filteredEntries]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="All Leagues, Markets & Football Analytics Directory | PredictPro"
        description={`Browse all ${LEAGUE_ENTRIES.length}+ football leagues, ${MARKET_ENTRIES.length}+ statistical prediction markets, Poisson and odds calculators, and live research hubs in one searchable directory.`}
        canonical="/directory"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <header className="space-y-4 border-b border-border pb-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs text-muted-foreground">
              PredictPro Directory · {LEAGUE_ENTRIES.length} leagues · {MARKET_ENTRIES.length} markets · {TOOL_ENTRIES.length} tools
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              All Leagues, Markets &amp; Tools
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Jump directly to any competition hub, goal or handicap model, calculator, or live telemetry centre across PredictPro.
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
            <div className="relative w-full md:max-w-sm">
              <Search
                className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search leagues, markets, or tools..."
                aria-label="Search leagues, markets, and tools"
                data-testid="directory-search-input"
                className="w-full h-10 pl-9 pr-9 rounded-lg border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Directory categories"
              className="flex items-center gap-1 p-1 rounded-lg bg-muted/60 overflow-x-auto"
            >
              {CATEGORY_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {groupedSections.length === 0 ? (
          <div className="py-16 text-center space-y-3 border-b border-border">
            <p className="text-sm font-medium text-foreground">
              No leagues, markets, or tools matched &ldquo;{query.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCategory('All');
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Reset search and filters
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {groupedSections.map((section) => (
              <section
                key={`${section.category}-${section.group}`}
                aria-label={`${section.category} — ${section.group}`}
                className="space-y-4"
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-border/70 pb-2">
                  <h2 className="text-base font-bold text-foreground">
                    {section.group}
                  </h2>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {section.items.length} {section.items.length === 1 ? 'page' : 'pages'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1">
                  {section.items.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="group flex items-center justify-between gap-3 py-2.5 border-b border-border/40 text-sm transition-colors hover:border-primary/40"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-foreground group-hover:text-primary transition-colors block truncate">
                          {item.label}
                        </span>
                        {item.note && (
                          <span className="text-xs text-muted-foreground block truncate">
                            {item.note}
                          </span>
                        )}
                      </div>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-muted-foreground/70 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
