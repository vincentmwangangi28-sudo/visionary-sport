import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Calendar,
  Trophy,
  Flame,
  Zap,
  Flag,
  Scale,
  RefreshCw,
  Lock,
  Calculator,
  ArrowLeftRight,
  Layers,
} from 'lucide-react';

interface MarketQuickItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

const MARKET_QUICK_LINKS: MarketQuickItem[] = [
  { to: '/sure-win-predictions', label: 'Sure Wins (88%+)', icon: ShieldCheck },
  { to: '/booking-code-converter', label: 'Code Converter (8 Bookies)', icon: ArrowLeftRight },
  { to: '/jackpot-generator', label: '17-Game Jackpot Generator', icon: Trophy },
  { to: '/in-play-predictions', label: 'Live In-Play Radar', icon: Zap },
  { to: '/sharp-money-splits', label: 'Sharp Money & RLM Splits', icon: Scale },
  { to: '/injury-lineup-impact', label: 'Lineup & Injury xG Impact', icon: ShieldCheck },
  { to: '/set-piece-specialists', label: 'Penalty & Set-Piece Hub', icon: Flag },
  { to: '/stadium-altitude-weather', label: 'Altitude & Weather xG', icon: Flame },
  { to: '/tactical-mismatch-matrix', label: 'Tactical Mismatch DNA', icon: Layers },
  { to: '/rollover-bets-predictions', label: 'Rollover Challenge', icon: Flame },
  { to: '/daily-2-odds-predictions', label: 'Daily 2 / 3 / 5 Odds', icon: Trophy },
  { to: '/bet-builder-predictions', label: 'Bet Builder (SGP)', icon: Layers },
  { to: '/tomorrow-predictions', label: 'Tomorrow Picks', icon: Calendar },
  { to: '/weekend-predictions', label: 'Weekend Accas', icon: Trophy },
  { to: '/midweek-jackpot-predictions', label: 'Midweek Jackpot', icon: Trophy },
  { to: '/first-half-goals-predictions', label: '1H Over 0.5 Goals', icon: Flame },
  { to: '/second-half-goals-predictions', label: '2nd Half Goals', icon: Flame },
  { to: '/both-halves-predictions', label: 'Score Both Halves', icon: Flame },
  { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals', icon: Flame },
  { to: '/over-0-5-goals-predictions', label: 'Over 0.5 Goals', icon: ShieldCheck },
  { to: '/over-under-predictions', label: 'Over 2.5 Goals', icon: Flame },
  { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals', icon: Lock },
  { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals', icon: Lock },
  { to: '/under-1-5-goals-predictions', label: 'Under 1.5 Goals', icon: Lock },
  { to: '/over-3-5-goals-predictions', label: 'Over 3.5 Goals', icon: Flame },
  { to: '/home-over-1-5-goals-predictions', label: 'Home Over 1.5 Goals', icon: Flame },
  { to: '/away-over-1-5-goals-predictions', label: 'Away Over 1.5 Goals', icon: Flame },
  { to: '/multigoals-predictions', label: 'Multigoals (1-3 / 2-4)', icon: Layers },
  { to: '/btts', label: 'BTTS (GG)', icon: Zap },
  { to: '/btts-no-predictions', label: 'BTTS No (NG)', icon: Lock },
  { to: '/both-teams-to-score-and-win-predictions', label: 'BTTS & Win', icon: Zap },
  { to: '/win-and-over-1-5-predictions', label: 'Win & Over 1.5', icon: ShieldCheck },
  { to: '/win-and-over-2-5-predictions', label: 'Win & Over 2.5', icon: Flame },
  { to: '/double-chance-and-btts-predictions', label: 'Double Chance & BTTS', icon: Zap },
  { to: '/double-chance-and-under-3-5-predictions', label: 'Double Chance & U3.5', icon: ShieldCheck },
  { to: '/home-win-predictions', label: 'Home Wins (1)', icon: Trophy },
  { to: '/away-win-predictions', label: 'Away Wins (2)', icon: Trophy },
  { to: '/anytime-goalscorer-predictions', label: 'Goalscorers (xG)', icon: Trophy },
  { to: '/shots-on-target-predictions', label: 'Shots on Target (SoT)', icon: Calculator },
  { to: '/clean-sheet-predictions', label: 'Clean Sheets', icon: Lock },
  { to: '/first-half-btts-predictions', label: '1st Half BTTS (GG)', icon: Zap },
  { to: '/score-draw-predictions', label: 'Score Draw (X & GG)', icon: RefreshCw },
  { to: '/winning-margin-predictions', label: 'Winning Margin', icon: Layers },
  { to: '/asian-goal-lines-predictions', label: 'Asian Lines (2.25/2.75)', icon: Scale },
  { to: '/first-half-over-0-5-predictions', label: '1H Over 0.5 Exact', icon: Flame },
  { to: '/first-half-over-1-5-predictions', label: '1H Over 1.5 Goals', icon: Flame },
  { to: '/second-half-over-1-5-predictions', label: '2H Over 1.5 Goals', icon: Flame },
  { to: '/team-over-0-5-goals-predictions', label: 'Team Over 0.5 Goals', icon: ShieldCheck },
  { to: '/exact-2-3-goals-predictions', label: 'Exact 2–3 Goals', icon: Layers },
  { to: '/win-either-half-predictions', label: 'Win Either Half', icon: Trophy },
  { to: '/player-props', label: 'Player Prop Simulator', icon: Calculator },
  { to: '/players', label: 'Player Ratings (10.0)', icon: Trophy },
  { to: '/corners-predictions', label: 'Corners O/U', icon: Flag },
  { to: '/cards-predictions', label: 'Cards & Bookings', icon: Flag },
  { to: '/referee-stats-predictions', label: 'Referee Card & VAR Radar', icon: Scale },
  { to: '/asian-handicap-predictions', label: 'Asian Handicap', icon: Scale },
  { to: '/handicap-1x2-predictions', label: 'Euro Handicap (-1)', icon: Scale },
  { to: '/draw-no-bet-predictions', label: 'Draw No Bet', icon: RefreshCw },
  { to: '/win-to-nil-predictions', label: 'Win to Nil', icon: Lock },
  { to: '/value-bet-calculator', label: '+EV Calculator', icon: Calculator },
  { to: '/kelly-criterion-calculator', label: 'Kelly Staking', icon: Calculator },
  { to: '/parlay-calculator', label: 'Parlay Calc', icon: Calculator },
  { to: '/system-bet-calculator', label: 'System Bet (Trixie)', icon: Calculator },
  { to: '/dutching-calculator', label: 'Dutching Calc', icon: Calculator },
  { to: '/hedge-bet-calculator', label: 'Hedge / Cash-Out', icon: Calculator },
  { to: '/roi-yield-calculator', label: 'ROI & Yield Calc', icon: Calculator },
  { to: '/arbitrage-calculator', label: 'Surebet Arb Tool', icon: Calculator },
  { to: '/margin-calculator', label: 'No-Vig Margin', icon: Calculator },
  { to: '/odds-converter', label: 'Odds Converter', icon: ArrowLeftRight },
  { to: '/teams', label: 'Club xG & FDR Hub', icon: Flame },
];

export const MarketQuickStrip: React.FC = () => {
  const location = useLocation();

  return (
    <div className="w-full overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-muted-foreground/20">
      <nav
        aria-label="Specialized Betting Markets and Quantitative Calculators"
        className="flex items-center gap-2 min-w-max py-1"
      >
        {MARKET_QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground border-primary font-semibold'
                  : 'bg-card hover:bg-muted text-foreground border-border'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
