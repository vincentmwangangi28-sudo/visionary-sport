import React from 'react';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';

export interface MatchComparisonMetric {
  label: string;
  homeValue: string | number;
  awayValue: string | number;
  homeSharePct?: number;
}

export interface MatchComparisonProps {
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  league?: string;
  metrics: MatchComparisonMetric[];
  className?: string;
}

export const MatchComparison: React.FC<MatchComparisonProps> = ({
  homeTeam,
  awayTeam,
  homeLogo,
  awayLogo,
  league,
  metrics,
  className = '',
}) => {
  return (
    <div className={`rounded-xl border border-border bg-card p-4 space-y-3.5 ${className}`}>
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-border/70">
        <div className="flex items-center gap-2 min-w-0">
          <TeamLogo team={homeTeam} logoUrl={homeLogo} league={league} size="sm" />
          <span className="text-xs sm:text-sm font-extrabold text-foreground truncate">
            {homeTeam}
          </span>
        </div>

        {league && (
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground shrink-0">
            <CompetitionLogo league={league} size="xs" />
            <span>{league}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-extrabold text-foreground truncate text-right">
            {awayTeam}
          </span>
          <TeamLogo team={awayTeam} logoUrl={awayLogo} league={league} size="sm" />
        </div>
      </div>

      <div className="space-y-3">
        {metrics.map((m) => {
          const pct =
            typeof m.homeSharePct === 'number'
              ? Math.max(5, Math.min(95, m.homeSharePct))
              : 50;
          return (
            <div key={m.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-bold text-[#16C784]">{m.homeValue}</span>
                <span className="font-sans text-[11px] text-muted-foreground">{m.label}</span>
                <span className="font-bold text-[#F5B942]">{m.awayValue}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden flex" aria-hidden="true">
                <div className="h-full bg-[#16C784]" style={{ width: `${pct}%` }} />
                <div className="h-full bg-[#F5B942]" style={{ width: `${100 - pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MatchComparison;
