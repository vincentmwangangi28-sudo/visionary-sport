import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, BarChart3, ArrowRight } from 'lucide-react';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';

export interface MatchCardProps {
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  league: string;
  leagueLogo?: string | null;
  status: 'live' | 'halftime' | 'upcoming' | 'finished';
  minute?: string | null;
  kickoffLabel?: string;
  homeScore?: number | null;
  awayScore?: number | null;
  homeXg?: number | string | null;
  awayXg?: number | string | null;
  matchUrl?: string;
  statsUrl?: string;
  onInspect?: () => void;
  className?: string;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  homeTeam,
  awayTeam,
  homeLogo,
  awayLogo,
  league,
  leagueLogo,
  status,
  minute,
  kickoffLabel,
  homeScore,
  awayScore,
  homeXg,
  awayXg,
  matchUrl,
  statsUrl = '/match-centre',
  onInspect,
  className = '',
}) => {
  const isLive = status === 'live' || status === 'halftime';
  const isFinished = status === 'finished';
  const isUpcoming = status === 'upcoming';

  const statusText = isLive
    ? status === 'halftime'
      ? 'HT'
      : minute
      ? `${minute}'`
    : 'LIVE'
    : isFinished
    ? 'FT'
    : kickoffLabel || 'SCHEDULED';

  const hasScore = !isUpcoming && homeScore != null && awayScore != null;

  return (
    <article
      onClick={onInspect}
      className={`rounded-xl border border-border bg-card p-4 space-y-3 transition-colors hover:border-[#16C784]/50 ${
        onInspect ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <CompetitionLogo league={league} logoUrl={leagueLogo} size="xs" />
          <span className="font-semibold text-foreground truncate">{league}</span>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
            isLive
              ? 'bg-rose-600 text-white'
              : isFinished
              ? 'bg-[#16C784]/15 text-[#16C784] border border-[#16C784]/35'
              : 'bg-[#F5B942]/15 text-[#F5B942] border border-[#F5B942]/35'
          }`}
        >
          {isLive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
          {isUpcoming && <Clock className="h-2.5 w-2.5" aria-hidden="true" />}
          <span>{statusText}</span>
        </span>
      </div>

      {/* Broadcast Matchup Header: HOME CREST — SCORE/VS — AWAY CREST */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamLogo team={homeTeam} logoUrl={homeLogo} league={league} size="md" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-foreground truncate">{homeTeam}</p>
            <p className="text-[11px] font-mono tabular-nums text-muted-foreground">
              {homeXg != null ? `${homeXg} xG` : 'Home'}
            </p>
          </div>
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-muted/60 border border-border/80 font-mono tabular-nums text-center shrink-0">
          {hasScore ? (
            <span className="text-base sm:text-lg font-black text-foreground">
              {homeScore} – {awayScore}
            </span>
          ) : (
            <span className="text-xs font-extrabold text-muted-foreground">VS</span>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-foreground truncate">{awayTeam}</p>
            <p className="text-[11px] font-mono tabular-nums text-muted-foreground">
              {awayXg != null ? `${awayXg} xG` : 'Away'}
            </p>
          </div>
          <TeamLogo team={awayTeam} logoUrl={awayLogo} league={league} size="md" />
        </div>
      </div>

      {/* Footer Quick Links */}
      <div
        className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <Link
          to={statsUrl}
          className="inline-flex items-center gap-1 font-semibold text-[#16C784] hover:underline"
        >
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Match Stats</span>
        </Link>
        {matchUrl && (
          <Link
            to={matchUrl}
            className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground"
          >
            <span>Match Analysis</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
};

export default MatchCard;
