import { PinnedTeamStats } from '@/services/personalizedDashboardService';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TeamLogo } from '@/components/TeamLogo';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { Pin, Calendar, ChevronRight, Flame, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PinnedTeamCardProps {
  team: PinnedTeamStats;
  onUnpin: (name: string) => void;
}

export function PinnedTeamCard({ team, onUnpin }: PinnedTeamCardProps) {
  const { formatKickoff } = useUserPreferences();

  return (
    <Card className="overflow-hidden border border-[#1E2B38] hover:border-[#16C784]/50 transition-all duration-200 bg-[#101820] text-[#F1F5F9]">
      <div className="h-1 w-full bg-gradient-to-r from-[#16C784] via-[#16C784]/60 to-[#F5B942]" />

      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <TeamLogo
              teamName={team.name}
              logoUrl={team.logo}
              className="w-12 h-12 rounded-xl border border-[#1E2B38] bg-[#080D12] p-1 object-contain flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Link
                  to={`/teams?team=${encodeURIComponent(team.name)}`}
                  className="font-bold text-base sm:text-lg leading-tight truncate hover:text-[#16C784] transition-colors"
                >
                  {team.name}
                </Link>
                <Badge variant="outline" className="text-[10px] font-mono font-semibold px-1.5 py-0 h-4 border-[#1E2B38] text-[#94A3B8]">
                  {team.shortName}
                </Badge>
              </div>
              <p className="text-xs text-[#94A3B8] truncate flex items-center gap-1.5 mt-0.5">
                <span>{team.league}</span>
                {team.position !== null && team.points !== null ? (
                  <>
                    <span>•</span>
                    <span className="font-semibold text-[#F1F5F9]">#{team.position} in Table</span>
                    <span className="font-mono">({team.points} pts)</span>
                  </>
                ) : (
                  <>
                    <span>•</span>
                    <span>Standings telemetry unavailable</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => onUnpin(team.name)}
            title="Unpin this club from your workspace"
            aria-label={`Unpin ${team.name} from dashboard`}
            className="h-8 w-8 text-[#16C784] hover:text-rose-400 hover:bg-rose-500/10 -mr-1 -mt-1 flex-shrink-0"
          >
            <Pin className="h-4 w-4 fill-[#16C784]" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#141E27] border border-[#1E2B38] text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#94A3B8]">Form:</span>
            {team.form.length > 0 ? (
              <div className="flex items-center gap-1">
                {team.form.map((r, i) => (
                  <span
                    key={i}
                    className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center text-[#080D12] ${
                      r === 'W' ? 'bg-[#16C784]' : r === 'D' ? 'bg-[#F5B942]' : 'bg-rose-400'
                    }`}
                  >
                    {r}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-[#64748B]">N/A</span>
            )}
          </div>

          <Badge
            variant="secondary"
            className="text-[10px] font-medium gap-1 bg-[#16C784]/10 text-[#16C784] border border-[#16C784]/25"
          >
            <Flame className="h-3 w-3 text-[#F5B942]" />
            {team.streak}
          </Badge>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
            <p className="text-[10px] text-[#94A3B8] uppercase font-medium">Win Rate</p>
            <p className="text-base font-black font-mono text-[#16C784] mt-0.5">
              {team.winRate !== null ? `${team.winRate}%` : '—'}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
            <p className="text-[10px] text-[#94A3B8] uppercase font-medium">Played</p>
            <p className="text-base font-black font-mono text-[#F1F5F9] mt-0.5">
              {team.played > 0 ? team.played : '—'}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
            <p className="text-[10px] text-[#94A3B8] uppercase font-medium">GF / Match</p>
            <p className="text-base font-black font-mono text-[#F1F5F9] mt-0.5">{team.goalsPerGame}</p>
          </div>
          <div className="p-2 rounded-lg bg-[#0B1219] border border-[#1E2B38]">
            <p className="text-[10px] text-[#94A3B8] uppercase font-medium">GA / Match</p>
            <p className="text-base font-black font-mono text-rose-400 mt-0.5">{team.concededPerGame}</p>
          </div>
        </div>

        {team.nextMatch ? (
          <div className="rounded-xl border border-[#16C784]/25 bg-[#141E27] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#94A3B8]">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#16C784]" />
                Next Fixture
              </span>
              <span className="text-[10px] font-semibold text-[#16C784]">
                {formatKickoff(team.nextMatch.date, { includeDate: true, includeWeekday: false })}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <TeamLogo
                  teamName={team.nextMatch.opponent}
                  logoUrl={team.nextMatch.opponentLogo}
                  className="w-7 h-7 rounded-full border border-[#1E2B38] bg-[#080D12] p-0.5 object-contain flex-shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">
                    {team.nextMatch.isHome ? 'vs' : '@'} {team.nextMatch.opponent}
                  </p>
                  <p className="text-[10px] text-[#94A3B8]">
                    {team.nextMatch.isHome ? 'Home Ground' : 'Away Fixture'}
                  </p>
                </div>
              </div>

              <div className="text-right flex-shrink-0">
                <Badge className="text-[10px] font-semibold bg-[#16C784]/15 text-[#16C784] border border-[#16C784]/30">
                  {team.nextMatch.prediction}
                </Badge>
                <p className="text-[10px] text-[#94A3B8] mt-0.5 font-mono">
                  {team.nextMatch.confidence}% Model Prob
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#1E2B38]">
              <Link
                to={`/match-centre?match=${encodeURIComponent(team.nextMatch.matchId)}`}
                className="text-[11px] font-semibold text-[#16C784] hover:underline flex items-center gap-1"
              >
                Match Analytics <ChevronRight className="h-3 w-3" />
              </Link>

              <Link
                to={`/teams?team=${encodeURIComponent(team.name)}`}
                className="text-[11px] font-semibold text-[#94A3B8] hover:text-[#F1F5F9] flex items-center gap-1"
              >
                <BarChart3 className="h-3 w-3" />
                Team Profile
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-lg border border-dashed border-[#1E2B38] text-center text-xs text-[#94A3B8] flex items-center justify-between">
            <span>No upcoming fixtures in current feed</span>
            <Link
              to={`/teams?team=${encodeURIComponent(team.name)}`}
              className="text-[#16C784] font-semibold hover:underline"
            >
              Open Profile &rarr;
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
