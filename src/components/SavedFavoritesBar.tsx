import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Star, X, RotateCcw } from 'lucide-react';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';

export interface SavedFavoritesBarProps {
  tone?: 'default' | 'dark';
  activeLeague?: string;
  activeSearch?: string;
  onSelectLeague?: (league: string) => void;
  onSelectTeam?: (team: string) => void;
  className?: string;
}

export const SavedFavoritesBar: React.FC<SavedFavoritesBarProps> = ({
  tone = 'default',
  activeLeague,
  activeSearch,
  onSelectLeague,
  onSelectTeam,
  className = '',
}) => {
  const {
    pinnedLeagues,
    pinnedTeams,
    notificationPreferences,
    unpinLeague,
    unpinTeam,
    resetPins,
  } = usePinnedFavorites();

  const isDark = tone === 'dark';
  const hasAnyPins = pinnedLeagues.length > 0 || pinnedTeams.length > 0;
  const alertsActive = Boolean(
    notificationPreferences.matchKickoff || notificationPreferences.goalAlerts
  );

  const containerCls = isDark
    ? 'border-slate-800 bg-[#101820] text-white'
    : 'border-border bg-card/80 text-foreground';

  const chipBaseCls = isDark
    ? 'border-slate-800 bg-[#141E27] text-slate-200 hover:border-[#16C784]/60 hover:text-white'
    : 'border-border bg-background text-foreground hover:border-primary/60 hover:bg-muted/60';

  const chipActiveCls = isDark
    ? 'border-[#16C784] bg-[#16C784]/15 text-[#16C784]'
    : 'border-primary bg-primary/10 text-primary';

  const unpinCls = isDark
    ? 'text-[#A7B2BE] hover:text-white hover:bg-slate-700/70'
    : 'text-muted-foreground hover:text-foreground hover:bg-muted';

  const mutedTextCls = isDark ? 'text-[#A7B2BE]' : 'text-muted-foreground';

  const alertLinkCls = isDark
    ? 'border-slate-800 bg-[#141E27] text-slate-200 hover:border-[#16C784]/60 hover:text-white'
    : 'border-border bg-background text-foreground hover:border-primary/60 hover:bg-muted/60';

  const normActiveLeague = (activeLeague ?? '').toLowerCase().trim();
  const normActiveSearch = (activeSearch ?? '').toLowerCase().trim();

  return (
    <section
      aria-label="Saved favourites and quick matchday alerts"
      data-testid="saved-favorites-bar"
      className={`rounded-xl border px-3 py-2 flex items-center gap-2 ${containerCls} ${className}`}
    >
      <div className="flex items-center gap-1.5 shrink-0 pr-1 border-r border-current/10">
        <Star
          className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#F5B942]' : 'text-amber-500'}`}
          aria-hidden="true"
        />
        <span className={`text-[11px] font-bold tracking-tight whitespace-nowrap ${mutedTextCls}`}>
          Favourites
        </span>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1 min-w-0 py-0.5">
        {!hasAnyPins ? (
          <div className="flex items-center gap-2 text-xs whitespace-nowrap">
            <span className={mutedTextCls}>No pinned leagues or clubs yet.</span>
            <button
              type="button"
              onClick={resetPins}
              className={`inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline cursor-pointer ${
                isDark ? 'text-[#16C784]' : 'text-primary'
              }`}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Restore defaults</span>
            </button>
          </div>
        ) : (
          <>
            {pinnedLeagues.map((league) => {
              const isSelected = Boolean(
                onSelectLeague && normActiveLeague === league.toLowerCase().trim()
              );
              const chipCls = `inline-flex items-center rounded-md border text-xs font-semibold shrink-0 transition-colors ${
                isSelected ? chipActiveCls : chipBaseCls
              }`;

              return (
                <div key={`fav-lg-${league}`} className={chipCls}>
                  {onSelectLeague ? (
                    <button
                      type="button"
                      onClick={() => onSelectLeague(isSelected ? 'all' : league)}
                      aria-pressed={isSelected}
                      className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 min-h-[30px] cursor-pointer whitespace-nowrap"
                    >
                      <CompetitionLogo league={league} size="xs" />
                      <span>{league}</span>
                    </button>
                  ) : (
                    <Link
                      to={`/live?league=${encodeURIComponent(league)}`}
                      className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 min-h-[30px] whitespace-nowrap"
                    >
                      <CompetitionLogo league={league} size="xs" />
                      <span>{league}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => unpinLeague(league)}
                    aria-label={`Unpin ${league}`}
                    className={`mr-1 p-0.5 rounded transition-colors cursor-pointer ${unpinCls}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}

            {pinnedTeams.map((team) => {
              const isSelected = Boolean(
                onSelectTeam && normActiveSearch && normActiveSearch === team.toLowerCase().trim()
              );
              const chipCls = `inline-flex items-center rounded-md border text-xs font-semibold shrink-0 transition-colors ${
                isSelected ? chipActiveCls : chipBaseCls
              }`;

              return (
                <div key={`fav-tm-${team}`} className={chipCls}>
                  {onSelectTeam ? (
                    <button
                      type="button"
                      onClick={() => onSelectTeam(isSelected ? '' : team)}
                      aria-pressed={isSelected}
                      className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 min-h-[30px] cursor-pointer whitespace-nowrap"
                    >
                      <TeamLogo team={team} size="xs" />
                      <span>{team}</span>
                    </button>
                  ) : (
                    <Link
                      to={`/live?q=${encodeURIComponent(team)}`}
                      className="inline-flex items-center gap-1.5 pl-2 pr-1 py-1 min-h-[30px] whitespace-nowrap"
                    >
                      <TeamLogo team={team} size="xs" />
                      <span>{team}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => unpinTeam(team)}
                    aria-label={`Unpin ${team}`}
                    className={`mr-1 p-0.5 rounded transition-colors cursor-pointer ${unpinCls}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </>
        )}
      </div>

      <Link
        to="/alert-center"
        aria-label="Open matchday alerts centre"
        className={`relative inline-flex items-center gap-1.5 shrink-0 px-2.5 py-1.5 min-h-[30px] rounded-md border text-xs font-semibold whitespace-nowrap transition-colors ${alertLinkCls}`}
      >
        <Bell
          className={`h-3.5 w-3.5 shrink-0 ${
            alertsActive
              ? isDark
                ? 'text-[#16C784]'
                : 'text-emerald-600 dark:text-emerald-400'
              : mutedTextCls
          }`}
          aria-hidden="true"
        />
        <span>Alerts</span>
        {alertsActive && (
          <span
            className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
            aria-hidden="true"
          />
        )}
      </Link>
    </section>
  );
};

export default SavedFavoritesBar;
