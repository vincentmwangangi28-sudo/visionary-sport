import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Pin,
  Search,
  Check,
  RotateCcw,
  Trophy,
  Shield,
  Users,
  X,
  UserPlus,
} from 'lucide-react';
import { useOptionalAuth } from '@/hooks/useAuth';
import { usePersonalizedDashboard } from '@/hooks/usePersonalizedDashboard';
import { TeamLogo } from '@/components/TeamLogo';

interface PinSelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PinSelectionModal({ open, onOpenChange }: PinSelectionModalProps) {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const {
    pinnedLeagues,
    pinnedTeams,
    favoritePlayers,
    togglePinLeague,
    togglePinTeam,
    toggleFavoritePlayer,
    isLeaguePinned,
    isTeamPinned,
    isPlayerFavorited,
    popularLeagues,
    popularClubs,
    engineCompetitions,
    enginePlayers,
    resetPins,
  } = usePersonalizedDashboard();

  const [activeTab, setActiveTab] = useState<'teams' | 'leagues' | 'players'>('teams');
  const [search, setSearch] = useState('');

  const filteredTeams = useMemo(() => {
    if (!search.trim()) return popularClubs;
    const q = search.toLowerCase();
    return popularClubs.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.league.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q)
    );
  }, [popularClubs, search]);

  const mergedLeagues = useMemo(() => {
    const byName = new Map<
      string,
      { name: string; country: string; flag: string; logoUrl?: string; aliases?: string[] }
    >();
    for (const c of engineCompetitions) {
      byName.set(c.name.toLowerCase(), {
        name: c.name,
        country: c.country,
        flag: c.country === 'Kenya' ? '🇰🇪' : '⚽',
        logoUrl: c.logoUrl,
      });
    }
    for (const p of popularLeagues) {
      if (!byName.has(p.name.toLowerCase())) {
        byName.set(p.name.toLowerCase(), {
          name: p.name,
          country: p.country,
          flag: p.flag,
          aliases: p.aliases,
        });
      }
    }
    return Array.from(byName.values());
  }, [engineCompetitions, popularLeagues]);

  const filteredLeagues = useMemo(() => {
    if (!search.trim()) return mergedLeagues;
    const q = search.toLowerCase();
    return mergedLeagues.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.country.toLowerCase().includes(q) ||
        (l.aliases && l.aliases.some((a) => a.toLowerCase().includes(q)))
    );
  }, [mergedLeagues, search]);

  const filteredPlayers = useMemo(() => {
    if (!search.trim()) return enginePlayers;
    const q = search.toLowerCase();
    return enginePlayers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.team.toLowerCase().includes(q) ||
        p.league.toLowerCase().includes(q)
    );
  }, [enginePlayers, search]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-background border-border text-foreground">
        <DialogHeader className="p-5 pb-3 border-b border-border bg-card">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                <Pin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-bold text-foreground">
                  Customize Your Matchday Feed
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Pin your favourite clubs, competitions, and observed players for quick filtering.
                </DialogDescription>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={resetPins}
              className="text-xs text-muted-foreground gap-1.5 h-9 hover:text-foreground shrink-0"
              title="Reset to default favourites"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                placeholder="Search clubs, competitions, or players..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-8 h-9 text-xs bg-background border-border text-foreground"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0 text-xs text-muted-foreground tabular-nums">
              <span>{pinnedTeams.length} clubs</span>
              <span aria-hidden="true">·</span>
              <span>{favoritePlayers.length} players</span>
              <span aria-hidden="true">·</span>
              <span>{pinnedLeagues.length} leagues</span>
            </div>
          </div>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'teams' | 'leagues' | 'players')}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="px-5 pt-3 pb-2 border-b border-border bg-card/50">
            <TabsList className="grid grid-cols-3 h-9 bg-muted">
              <TabsTrigger value="teams" className="text-xs gap-1.5">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Clubs ({pinnedTeams.length})
              </TabsTrigger>
              <TabsTrigger value="players" className="text-xs gap-1.5">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Players ({favoritePlayers.length})
              </TabsTrigger>
              <TabsTrigger value="leagues" className="text-xs gap-1.5">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Competitions ({pinnedLeagues.length})
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="teams" className="flex-1 overflow-y-auto p-4 m-0 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredTeams.map((club) => {
                const pinned = isTeamPinned(club.name);
                return (
                  <div
                    key={club.name}
                    onClick={() => togglePinTeam(club.name)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-colors cursor-pointer select-none ${
                      pinned
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/40 bg-card'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamLogo
                        teamName={club.name}
                        logoUrl={club.logo}
                        className="w-8 h-8 rounded-full border border-border bg-background p-0.5 object-contain flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">{club.name}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {club.shortName}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {club.league} · {club.country}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={pinned ? 'default' : 'outline'}
                      className="h-8 px-2.5 text-[11px] gap-1 flex-shrink-0 ml-2 font-semibold"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinTeam(club.name);
                      }}
                    >
                      {pinned ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" /> Pinned
                        </>
                      ) : (
                        <>
                          <Pin className="h-3 w-3" aria-hidden="true" /> Pin
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>

            {filteredTeams.length === 0 && (
              <div className="py-12 text-center text-muted-foreground space-y-2">
                <Search className="h-8 w-8 mx-auto opacity-40" aria-hidden="true" />
                <p className="text-xs font-medium">No clubs found matching &ldquo;{search}&rdquo;</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="players" className="flex-1 overflow-y-auto p-4 m-0 space-y-2">
            {filteredPlayers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredPlayers.map((player) => {
                  const favorited = isPlayerFavorited(player.name);
                  return (
                    <div
                      key={player.id}
                      onClick={() => toggleFavoritePlayer(player.name)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-colors cursor-pointer select-none ${
                        favorited
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/40 bg-card'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold truncate block">{player.name}</span>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {player.team} · {player.league}
                        </p>
                        <p className="text-[10px] text-primary font-mono tabular-nums mt-0.5">
                          {player.stats.goals ?? 0}G · {player.stats.appearances ?? 0} App
                        </p>
                      </div>

                      <Button
                        size="sm"
                        variant={favorited ? 'default' : 'outline'}
                        className="h-8 px-2.5 text-[11px] gap-1 flex-shrink-0 ml-2 font-semibold"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavoritePlayer(player.name);
                        }}
                      >
                        {favorited ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" /> Saved
                          </>
                        ) : (
                          <>
                            <Pin className="h-3 w-3" aria-hidden="true" /> Follow
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center text-muted-foreground space-y-2">
                <Users className="h-8 w-8 mx-auto opacity-40" aria-hidden="true" />
                <p className="text-xs font-medium">
                  {search
                    ? `No observed players matched "${search}".`
                    : 'No verified match-event players cached yet. Visit Player Centre to inspect players.'}
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="leagues" className="flex-1 overflow-y-auto p-4 m-0 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredLeagues.map((league) => {
                const pinned = isLeaguePinned(league.name);
                return (
                  <div
                    key={league.name}
                    onClick={() => togglePinLeague(league.name)}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-colors cursor-pointer select-none ${
                      pinned
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/40 bg-card'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {league.logoUrl ? (
                        <img
                          src={league.logoUrl}
                          alt={league.name}
                          className="w-6 h-6 rounded object-contain bg-white/95 p-0.5 flex-shrink-0"
                        />
                      ) : (
                        <span className="text-xl flex-shrink-0">{league.flag}</span>
                      )}
                      <div className="min-w-0">
                        <span className="text-xs font-bold truncate block">{league.name}</span>
                        <p className="text-[10px] text-muted-foreground truncate">{league.country}</p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={pinned ? 'default' : 'outline'}
                      className="h-8 px-2.5 text-[11px] gap-1 flex-shrink-0 ml-2 font-semibold"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinLeague(league.name);
                      }}
                    >
                      {pinned ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" /> Pinned
                        </>
                      ) : (
                        <>
                          <Pin className="h-3 w-3" aria-hidden="true" /> Pin
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>

            {filteredLeagues.length === 0 && (
              <div className="py-12 text-center text-muted-foreground space-y-2">
                <Search className="h-8 w-8 mx-auto opacity-40" aria-hidden="true" />
                <p className="text-xs font-medium">No competitions found matching &ldquo;{search}&rdquo;</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="p-3 px-5 border-t border-border bg-card flex flex-wrap items-center justify-between gap-2">
          {user ? (
            <p className="text-[11px] text-muted-foreground">
              Selections sync automatically to your PredictPro account.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                window.dispatchEvent(new CustomEvent('open-first-visit-signup'));
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer min-h-[36px]"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in to sync picks across devices</span>
            </button>
          )}
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs font-semibold"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
