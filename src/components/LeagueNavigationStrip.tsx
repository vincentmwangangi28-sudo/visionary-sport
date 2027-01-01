import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LEAGUE_HUBS, LeagueHubItem } from '@/data/leagueHubs';
import { hapticService } from '@/services/hapticService';

export type { LeagueHubItem };

const FEATURED_LEAGUE_PATHS: readonly string[] = [
  '/premier-league-predictions',
  '/champions-league-predictions',
  '/europa-league-predictions',
  '/la-liga-predictions',
  '/bundesliga-predictions',
  '/serie-a-predictions',
  '/ligue-1-predictions',
  '/eredivisie-predictions',
  '/primeira-liga-predictions',
  '/mls-predictions',
  '/kpl-predictions',
  '/afcon-predictions',
];

interface Props {
  className?: string;
  currentPath?: string;
}

export const LeagueNavigationStrip: React.FC<Props> = ({ className = '', currentPath }) => {
  const location = useLocation();
  const activePath = currentPath || location.pathname;

  const visibleLeagues = useMemo(() => {
    const byPath = new Map(LEAGUE_HUBS.map((l) => [l.to, l]));
    const top = FEATURED_LEAGUE_PATHS.map((p) => byPath.get(p)).filter(
      (item): item is LeagueHubItem => Boolean(item)
    );
    const active = byPath.get(activePath);
    if (active && !FEATURED_LEAGUE_PATHS.includes(active.to)) {
      return [active, ...top];
    }
    return top;
  }, [activePath]);

  return (
    <div className={`w-full overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-muted-foreground/20 ${className}`}>
      <nav
        aria-label="Top Football League Prediction Hubs"
        className="flex items-center gap-1.5 min-w-max p-1.5 bg-muted/30 rounded-xl border border-border/60"
      >
        {visibleLeagues.map((league) => {
          const isActive = activePath === league.to;
          return (
            <Link
              key={league.to}
              to={league.to}
              onClick={() => hapticService.selection()}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/80'
              }`}
              title={`${league.name} Football Predictions Today`}
            >
              {league.flag} {league.shortName}
            </Link>
          );
        })}
        <Link
          to="/directory"
          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10 transition-colors whitespace-nowrap"
        >
          All {LEAGUE_HUBS.length}+ Leagues →
        </Link>
      </nav>
    </div>
  );
};
