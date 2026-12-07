import { PinnedLeagueOverview } from '@/services/personalizedDashboardService';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TeamLogo } from '@/components/TeamLogo';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { Pin, Trophy, Calendar, ChevronRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PinnedLeagueCardProps {
  league: PinnedLeagueOverview;
  onUnpin: (name: string) => void;
}

export function PinnedLeagueCard({ league, onUnpin }: PinnedLeagueCardProps) {
  const { formatKickoff } = useUserPreferences();

  return (
    <Card className="overflow-hidden border border-[#1E2B38] hover:border-[#16C784]/50 transition-all duration-200 bg-[#101820] text-[#F1F5F9] flex flex-col justify-between">
      <div className="h-1 w-full bg-gradient-to-r from-[#F5B942] via-[#16C784] to-sky-500" />

      <CardContent className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              {league.logoUrl ? (
                <img
                  src={league.logoUrl}
                  alt={league.name}
                  className="w-9 h-9 rounded-lg object-contain bg-white/95 p-1 flex-shrink-0"
                />
              ) : (
                <span className="text-3xl flex-shrink-0" role="img" aria-label={league.name}>
                  {league.flag}
                </span>
              )}
              <div className="min-w-0">
                <h3 className="font-bold text-base sm:text-lg leading-tight truncate">
                  {league.name}
                </h3>
                <p className="text-xs text-[#94A3B8] truncate mt-0.5">
                  {league.season} • {league.hasLiveStandings ? 'Live Standings Feed' : league.matchdayLabel}
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => onUnpin(league.name)}
              title="Unpin this competition from your workspace"
              aria-label={`Unpin ${league.name} from dashboard`}
              className="h-8 w-8 text-[#16C784] hover:text-rose-400 hover:bg-rose-500/10 -mr-1 -mt-1 flex-shrink-0"
            >
              <Pin className="h-4 w-4 fill-[#16C784]" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-[#141E27] border border-[#1E2B38] text-xs">
            <div className="flex items-center gap-1.5 text-[#94A3B8]">
              <Trophy className="h-3.5 w-3.5 text-[#F5B942]" />
              <span>Season:</span>
              <span className="font-bold text-[#F1F5F9] font-mono">{league.season}</span>
            </div>

            <Badge variant="outline" className="text-[10px] font-semibold border-[#1E2B38] text-[#16C784]">
              {league.upcomingMatchesCount} Scheduled
            </Badge>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#94A3B8] px-1">
              <span>TABLE LEADERS</span>
              <div className="flex items-center gap-4">
                <span>GD</span>
                <span>PTS</span>
              </div>
            </div>

            {league.topTeams.length > 0 ? (
              <div className="space-y-1">
                {league.topTeams.map((team) => (
                  <div
                    key={team.team}
                    className="flex items-center justify-between p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38] hover:border-[#16C784]/40 transition-colors text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-black font-mono w-4 text-center text-[#94A3B8]">
                        {team.position}
                      </span>
                      <TeamLogo
                        teamName={team.team}
                        logoUrl={team.logo}
                        className="w-5 h-5 rounded-full object-contain flex-shrink-0"
                      />
                      <Link
                        to={`/teams?team=${encodeURIComponent(team.team)}`}
                        className="font-semibold text-xs truncate max-w-[140px] sm:max-w-[170px] hover:text-[#16C784]"
                      >
                        {team.team}
                      </Link>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono">
                      <span className="text-[11px] text-[#94A3B8] w-6 text-right">
                        {team.gd > 0 ? `+${team.gd}` : team.gd}
                      </span>
                      <span className="font-bold text-[#16C784] w-6 text-right">
                        {team.points}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-dashed border-[#1E2B38] text-center text-[11px] text-[#94A3B8]">
                Standings unavailable for this tournament format
              </div>
            )}
          </div>

          {league.nextMatch && (
            <div className="rounded-xl border border-[#1E2B38] bg-[#141E27] p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] text-[#94A3B8]">
                <span className="flex items-center gap-1 font-medium">
                  <Calendar className="h-3 w-3 text-[#16C784]" /> Next Featured Match
                </span>
                <span className="font-semibold text-[#F1F5F9]">
                  {formatKickoff(league.nextMatch.date, { includeDate: true, includeWeekday: false })}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <TeamLogo
                    teamName={league.nextMatch.home}
                    logoUrl={league.nextMatch.homeLogo}
                    className="w-6 h-6 object-contain"
                  />
                  <span className="text-xs font-bold truncate max-w-[85px] sm:max-w-[105px]">
                    {league.nextMatch.home}
                  </span>
                  <span className="text-xs text-[#94A3B8]">vs</span>
                  <TeamLogo
                    teamName={league.nextMatch.away}
                    logoUrl={league.nextMatch.awayLogo}
                    className="w-6 h-6 object-contain"
                  />
                  <span className="text-xs font-bold truncate max-w-[85px] sm:max-w-[105px]">
                    {league.nextMatch.away}
                  </span>
                </div>

                <Badge className="text-[10px] font-semibold bg-[#16C784]/15 text-[#16C784] border border-[#16C784]/30 shrink-0">
                  {league.nextMatch.prediction}
                </Badge>
              </div>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#1E2B38] flex items-center justify-between gap-2">
          <Link
            to={`/football-explorer?competition=${encodeURIComponent(league.id)}`}
            className="text-xs font-semibold text-[#16C784] hover:underline flex items-center gap-1"
          >
            Competition Explorer <ChevronRight className="h-3 w-3" />
          </Link>

          <Link
            to={`/live-centre?competition=${encodeURIComponent(league.id)}`}
            className="text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] flex items-center gap-1"
          >
            Fixtures Feed <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
