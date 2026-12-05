import React from 'react';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { resolveCompetitionIdentity } from '@/services/competitionLogos';

export interface CompetitionBadgeProps {
  league: string | number;
  logoUrl?: string | null;
  season?: string;
  showCountry?: boolean;
  className?: string;
}

export const CompetitionBadge: React.FC<CompetitionBadgeProps> = ({
  league,
  logoUrl,
  season,
  showCountry = true,
  className = '',
}) => {
  const identity = resolveCompetitionIdentity(league, logoUrl);

  return (
    <div
      className={`inline-flex items-center gap-2 text-xs text-muted-foreground min-w-0 ${className}`}
    >
      <CompetitionLogo league={league} logoUrl={logoUrl} size="xs" />
      <span className="font-semibold text-foreground truncate">{identity.name}</span>
      {showCountry && (
        <>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {identity.flag} {identity.country}
          </span>
        </>
      )}
      {(season || identity.season) && (
        <>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-[#16C784] shrink-0">
            {season || identity.season}
          </span>
        </>
      )}
    </div>
  );
};

export default CompetitionBadge;
