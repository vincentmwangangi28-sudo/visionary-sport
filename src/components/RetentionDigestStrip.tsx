import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, BarChart3, Flame, GitCompare, Handshake, Trophy } from 'lucide-react';

interface HubAction {
  to: string;
  label: string;
  description: string;
  icon: React.ReactNode;
}

const RETENTION_ACTIONS: HubAction[] = [
  {
    to: '/alert-center',
    label: 'Daily Alert Digest',
    description: 'Lineup shocks, streak alerts & kickoff reminders',
    icon: <Bell className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />,
  },
  {
    to: '/streaks',
    label: 'Form Streaks Radar',
    description: 'Live scoring, win & clean-sheet run tracker',
    icon: <Flame className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />,
  },
  {
    to: '/h2h',
    label: 'H2H Comparison Lab',
    description: 'Side-by-side xG, form splits & goal averages',
    icon: <GitCompare className="h-4 w-4 text-sky-500 shrink-0" aria-hidden="true" />,
  },
  {
    to: '/leaderboard',
    label: 'Tipster Leaderboard',
    description: 'Top community performers & weekly challenges',
    icon: <Trophy className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />,
  },
  {
    to: '/model-transparency',
    label: 'Calibration & ROI',
    description: 'Brier scores, hit rates & verified edge log',
    icon: <BarChart3 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />,
  },
  {
    to: '/contact?subject=Sponsorship',
    label: 'Direct Sponsorship',
    description: 'Partner banner slots across high-intent pages',
    icon: <Handshake className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />,
  },
];

export const RetentionDigestStrip: React.FC<{ className?: string }> = ({ className = '' }) => (
  <section
    aria-label="Daily matchday retention and analytics hubs"
    data-testid="retention-digest-strip"
    className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 ${className}`}
  >
    {RETENTION_ACTIONS.map((item) => (
      <Link
        key={item.to}
        to={item.to}
        className="group rounded-xl border border-border/70 bg-card/75 hover:bg-card hover:border-primary/40 px-3 py-2.5 transition-colors flex items-start gap-2.5 min-w-0"
      >
        <div className="mt-0.5">{item.icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
            {item.label}
          </div>
          <div className="text-[11px] text-muted-foreground leading-snug line-clamp-1">
            {item.description}
          </div>
        </div>
      </Link>
    ))}
  </section>
);

export default RetentionDigestStrip;
