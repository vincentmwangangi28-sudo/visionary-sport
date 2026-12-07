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
import { Badge } from '@/components/ui/badge';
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
  Sparkles,
} from 'lucide-react';
import { usePersonalizedDashboard } from '@/hooks/usePersonalizedDashboard';
import { TeamLogo } from '@/components/TeamLogo';

interface PinSelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PinSelectionModal({ open, onOpenChange }: PinSelectionModalProps) {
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
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-[#101820] border-[#1E2B38] text-[#F1F5F9]">
        <DialogHeader className="p-5 pb-3 border-b border-[#1E2B38] bg-[#0B1219]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-[#16C784]/15 text-[#16C784]">
                <Pin className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">
                  Customize Your Research Workspace
                </DialogTitle>
                <DialogDescription className="text-xs text-[#94A3B8]">
                  Pin your favourite clubs, competitions, and observed players for tailored statistical tracking.
                </DialogDescription>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={resetPins}
              className="text-xs text-[#94A3B8] gap-1.5 h-8 hover:text-[#F1F5F9]"
              title="Reset to default favourites"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
              <Input
                placeholder="Search clubs, competitions, or players..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-8 h-9 text-xs bg-[#141E27] border-[#1E2B38] text-[#F1F5F9]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-2.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 self-end sm:self-auto flex-shrink-0">
              <Badge variant="outline" className="text-[11px] gap-1 px-2 py-1 bg-[#141E27] border-[#1E2B38] text-[#F1F5F9]">
                <Shield className="h-3 w-3 text-[#16C784]" />
                {pinnedTeams.length} Clubs
              </Badge>
              <Badge variant="outline" className="text-[11px] gap-1 px-2 py-1 bg-[#141E27] border-[#1E2B38] text-[#F1F5F9]">
                <Users className="h-3 w-3 text-sky-400" />
                {favoritePlayers.length} Players
              </Badge>
              <Badge variant="outline" className="text-[11px] gap-1 px-2 py-1 bg-[#141E27] border-[#1E2B38] text-[#F1F5F9]">
                <Trophy className="h-3 w-3 text-[#F5B942]" />
                {pinnedLeagues.length} Leagues
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'teams' | 'leagues' | 'players')}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="px-5 pt-3 pb-2 border-b border-[#1E2B38] bg-[#101820]">
            <TabsList className="grid grid-cols-3 h-9 bg-[#0B1219]">
              <TabsTrigger value="teams" className="text-xs gap-1.5">
                <Shield className="h-3.5 w-3.5" />
                Clubs ({pinnedTeams.length})
              </TabsTrigger>
              <TabsTrigger value="players" className="text-xs gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Players ({favoritePlayers.length})
              </TabsTrigger>
              <TabsTrigger value="leagues" className="text-xs gap-1.5">
                <Trophy className="h-3.5 w-3.5" />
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
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                      pinned
                        ? 'border-[#16C784] bg-[#16C784]/10'
                        : 'border-[#1E2B38] hover:border-[#2B3D4F] bg-[#141E27]/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamLogo
                        teamName={club.name}
                        logoUrl={club.logo}
                        className="w-8 h-8 rounded-full border border-[#1E2B38] bg-[#080D12] p-0.5 object-contain flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">{club.name}</span>
                          <span className="text-[10px] text-[#94A3B8] font-mono">
                            {club.shortName}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {club.league} • {club.country}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={pinned ? 'default' : 'outline'}
                      className={`h-7 px-2.5 text-[11px] gap-1 flex-shrink-0 ml-2 ${
                        pinned
                          ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90 font-bold'
                          : 'border-[#1E2B38] bg-[#0B1219] text-[#F1F5F9]'
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinTeam(club.name);
                      }}
                    >
                      {pinned ? (
                        <>
                          <Check className="h-3 w-3" /> Pinned
                        </>
                      ) : (
                        <>
                          <Pin className="h-3 w-3" /> Pin
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>

            {filteredTeams.length === 0 && (
              <div className="py-12 text-center text-[#94A3B8] space-y-2">
                <Search className="h-8 w-8 mx-auto opacity-40" />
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
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                        favorited
                          ? 'border-[#16C784] bg-[#16C784]/10'
                          : 'border-[#1E2B38] hover:border-[#2B3D4F] bg-[#141E27]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold truncate block">{player.name}</span>
                        <p className="text-[10px] text-[#94A3B8] truncate">
                          {player.team} • {player.league}
                        </p>
                        <p className="text-[10px] text-[#16C784] font-mono mt-0.5">
                          {player.stats.goals ?? 0}G • {player.stats.appearances ?? 0} App
                        </p>
                      </div>

                      <Button
                        size="sm"
                        variant={favorited ? 'default' : 'outline'}
                        className={`h-7 px-2.5 text-[11px] gap-1 flex-shrink-0 ml-2 ${
                          favorited
                            ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90 font-bold'
                            : 'border-[#1E2B38] bg-[#0B1219] text-[#F1F5F9]'
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavoritePlayer(player.name);
                        }}
                      >
                        {favorited ? (
                          <>
                            <Check className="h-3 w-3" /> Saved
                          </>
                        ) : (
                          <>
                            <Pin className="h-3 w-3" /> Follow
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center text-[#94A3B8] space-y-2">
                <Users className="h-8 w-8 mx-auto opacity-40" />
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
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      pinned
                        ? 'border-[#16C784] bg-[#16C784]/10'
                        : 'border-[#1E2B38] hover:border-[#2B3D4F] bg-[#141E27]/60'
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
                        <p className="text-[10px] text-[#94A3B8] truncate">{league.country}</p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={pinned ? 'default' : 'outline'}
                      className={`h-7 px-2.5 text-[11px] gap-1 flex-shrink-0 ml-2 ${
                        pinned
                          ? 'bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90 font-bold'
                          : 'border-[#1E2B38] bg-[#0B1219] text-[#F1F5F9]'
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePinLeague(league.name);
                      }}
                    >
                      {pinned ? (
                        <>
                          <Check className="h-3 w-3" /> Pinned
                        </>
                      ) : (
                        <>
                          <Pin className="h-3 w-3" /> Pin
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>

            {filteredLeagues.length === 0 && (
              <div className="py-12 text-center text-[#94A3B8] space-y-2">
                <Search className="h-8 w-8 mx-auto opacity-40" />
                <p className="text-xs font-medium">No competitions found matching &ldquo;{search}&rdquo;</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="p-3 px-5 border-t border-[#1E2B38] bg-[#0B1219] flex items-center justify-between">
          <p className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#16C784]" />
            Selections sync per account to your personal research workspace.
          </p>
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90 font-bold"
          >
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
