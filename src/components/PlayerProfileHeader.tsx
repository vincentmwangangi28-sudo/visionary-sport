import React from 'react';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { HERO_STADIUM_ASSET, getCountryFlagEmoji } from '@/services/imageAssets';

export interface PlayerProfileHeaderProps {
  playerId?: number;
  name: string;
  team: string;
  league: string;
  photoUrl?: string | null;
  position: string;
  roleTag?: string;
  nationality?: string | null;
  age?: number | null;
  jerseyNumber?: number;
  rating?: number | null;
  showRatingBadge?: boolean;
  statsSlot?: React.ReactNode;
}

export const PlayerProfileHeader: React.FC<PlayerProfileHeaderProps> = ({
  playerId,
  name,
  team,
  league,
  photoUrl,
  position,
  roleTag,
  nationality,
  age,
  jerseyNumber,
  rating,
  showRatingBadge = false,
  statsSlot,
}) => {
  const flag = getCountryFlagEmoji(nationality);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#080D12] text-white p-6 shadow-md">
      <img
        src={HERO_STADIUM_ASSET.src}
        alt={`${name} stadium lighting backdrop`}
        width={1280}
        height={720}
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080D12]/95 via-[#101820]/90 to-[#080D12]/92"
      />

      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          <PlayerAvatar
            playerId={playerId}
            name={name}
            team={team}
            photoUrl={photoUrl}
            jerseyNumber={jerseyNumber}
            rating={rating ?? undefined}
            size="xl"
            showClubBadge
            showRatingBadge={showRatingBadge && typeof rating === 'number'}
          />
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A7B2BE]">
              <span className="font-semibold text-[#16C784]">{position}</span>
              {roleTag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{roleTag}</span>
                </>
              )}
              {nationality && nationality !== 'Unavailable' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {flag ? `${flag} ` : ''}
                    {nationality}
                  </span>
                </>
              )}
              {typeof age === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Age {age}</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5 flex-wrap">
              <span>{name}</span>
              {jerseyNumber != null && (
                <span className="text-lg font-mono text-[#F5B942]">#{jerseyNumber}</span>
              )}
            </h1>

            <div className="flex items-center gap-2 text-xs text-[#A7B2BE] flex-wrap">
              <TeamLogo team={team} league={league} size="xs" />
              <span className="font-semibold text-white">{team}</span>
              <span aria-hidden="true">·</span>
              <CompetitionLogo league={league} size="xs" />
              <span>{league}</span>
            </div>
          </div>
        </div>

        {statsSlot && <div className="shrink-0">{statsSlot}</div>}
      </div>
    </section>
  );
};

export default PlayerProfileHeader;
