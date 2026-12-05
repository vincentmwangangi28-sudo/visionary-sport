import React from 'react';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { FormIndicator } from '@/components/FormIndicator';
import { HERO_STADIUM_ASSET, getCountryFlagEmoji } from '@/services/imageAssets';

export interface TeamProfileHeaderProps {
  teamName: string;
  logoUrl?: string | null;
  league: string;
  country: string;
  season?: string;
  elo?: number;
  standingPosition?: number | null;
  points?: number | null;
  form?: string | string[] | null;
  rightSlot?: React.ReactNode;
}

export const TeamProfileHeader: React.FC<TeamProfileHeaderProps> = ({
  teamName,
  logoUrl,
  league,
  country,
  season = '2026/2027',
  elo,
  standingPosition,
  points,
  form,
  rightSlot,
}) => {
  const flag = getCountryFlagEmoji(country);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080D12] text-white shadow-md">
      <img
        src={HERO_STADIUM_ASSET.src}
        alt={`${teamName} stadium atmosphere backdrop`}
        width={1280}
        height={720}
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080D12]/95 via-[#080D12]/88 to-[#101820]/90"
      />

      <div className="relative p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
          <TeamLogo
            team={teamName}
            logoUrl={logoUrl}
            league={league}
            size="xl"
            className="bg-[#141E27]/90 border-white/15"
          />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A7B2BE]">
              <CompetitionLogo league={league} size="xs" />
              <span className="font-semibold text-white">{league}</span>
              <span aria-hidden="true">·</span>
              <span>
                {flag ? `${flag} ` : ''}
                {country}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#16C784] font-semibold">{season}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white truncate">
              {teamName}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#A7B2BE]">
              {standingPosition != null && (
                <span className="font-mono text-white font-semibold">
                  Table #{standingPosition}
                  {points != null ? ` (${points} pts)` : ''}
                </span>
              )}
              {typeof elo === 'number' && (
                <>
                  {standingPosition != null && <span aria-hidden="true">·</span>}
                  <span className="font-mono text-[#F5B942] font-semibold">
                    Club Elo {elo}
                  </span>
                </>
              )}
              {form && (
                <>
                  <span aria-hidden="true">·</span>
                  <FormIndicator form={form} size="xs" emptyLabel="" />
                </>
              )}
            </div>
          </div>
        </div>

        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </section>
  );
};

export default TeamProfileHeader;
