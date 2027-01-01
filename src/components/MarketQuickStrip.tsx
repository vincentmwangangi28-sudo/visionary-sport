import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Calendar,
  Trophy,
  Flame,
  Zap,
  Scale,
  Lock,
  Calculator,
  ArrowLeftRight,
  Clock,
  ShieldCheck,
} from 'lucide-react';

interface MarketQuickItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

const MARKET_QUICK_LINKS: MarketQuickItem[] = [
  { to: '/today-predictions', label: "Today's Slate", icon: Calendar },
  { to: '/tomorrow-predictions', label: 'Tomorrow', icon: Calendar },
  { to: '/weekend-predictions', label: 'Weekend', icon: Trophy },
  { to: '/btts', label: 'BTTS (GG)', icon: Zap },
  { to: '/over-under-predictions', label: 'Over/Under 2.5', icon: Flame },
  { to: '/double-chance-predictions', label: 'Double Chance', icon: ShieldCheck },
  { to: '/asian-handicap-predictions', label: 'Asian Handicap', icon: Scale },
  { to: '/correct-score', label: 'Correct Score', icon: Trophy },
  { to: '/clean-sheet-predictions', label: 'Clean Sheets', icon: Lock },
  { to: '/first-half-goals-predictions', label: '1H Goals', icon: Clock },
  { to: '/early-goal-15-minutes-predictions', label: "Early Goal 1'–15'", icon: Flame },
  { to: '/odds-converter', label: 'Odds Converter', icon: ArrowLeftRight },
  { to: '/margin-calculator', label: 'Margin Calc', icon: Calculator },
  { to: '/poisson-calculator', label: 'Poisson 6×6', icon: Calculator },
];

export const MarketQuickStrip: React.FC = () => {
  const location = useLocation();
  const visibleLinks = MARKET_QUICK_LINKS;

  return (
    <div className="w-full overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-muted-foreground/20">
      <nav
        aria-label="Key Prediction Markets and Calculators"
        className="flex items-center gap-1.5 min-w-max py-1"
      >
        {visibleLinks.map((item) => {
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
        <Link
          to="/directory"
          className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold text-primary border border-primary/30 bg-primary/5 hover:bg-primary/10 whitespace-nowrap shrink-0 transition-colors"
        >
          All Markets →
        </Link>
      </nav>
    </div>
  );
};
