import React from 'react';
import { PlayerAvatar, type PlayerAvatarProps } from '@/components/PlayerAvatar';
import { TeamLogo } from '@/components/TeamLogo';
import { getCountryFlagEmoji } from '@/services/imageAssets';

export interface PlayerPortraitProps extends PlayerAvatarProps {
  position?: string;
  nationality?: string | null;
  league?: string | null;
  showMetaRow?: boolean;
}

export const PlayerPortrait: React.FC<PlayerPortraitProps> = ({
  position,
  nationality,
  league,
  showMetaRow = false,
  team = '',
  ...avatarProps
}) => {
  const flag = getCountryFlagEmoji(nationality);

  if (!showMetaRow) {
    return <PlayerAvatar team={team} {...avatarProps} />;
  }

  return (
    <div className="inline-flex items-center gap-3 min-w-0">
      <PlayerAvatar team={team} {...avatarProps} />
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-bold text-foreground truncate">{avatarProps.name}</p>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
          {team && <TeamLogo team={team} league={league} size="xs" />}
          {team && <span className="truncate font-medium">{team}</span>}
          {position && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#16C784] font-semibold">{position}</span>
            </>
          )}
          {nationality && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {flag ? `${flag} ` : ''}
                {nationality}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlayerPortrait;
