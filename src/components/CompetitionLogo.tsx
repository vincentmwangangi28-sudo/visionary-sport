import React, { useState, useEffect, memo } from 'react';
import { resolveCompetitionIdentity } from '@/services/competitionLogos';
import {
  isAssetUrlFailed,
  markAssetUrlFailed,
  sanitizeImageAssetUrl,
} from '@/services/imageAssets';

export interface CompetitionLogoProps {
  league?: string | number | null;
  logoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showName?: boolean;
  nameClassName?: string;
}

const COMP_SIZE_MAP: Record<
  NonNullable<CompetitionLogoProps['size']>,
  { box: string; img: string; dim: number; text: string }
> = {
  xs: { box: 'w-5 h-5 rounded p-0.5', img: 'w-4 h-4', dim: 16, text: 'text-[8px]' },
  sm: { box: 'w-7 h-7 rounded-lg p-1', img: 'w-5 h-5', dim: 20, text: 'text-[9px]' },
  md: { box: 'w-10 h-10 rounded-xl p-1.5', img: 'w-7 h-7', dim: 28, text: 'text-[10px]' },
  lg: { box: 'w-14 h-14 rounded-2xl p-2', img: 'w-10 h-10', dim: 40, text: 'text-xs' },
};

export const CompetitionLogo: React.FC<CompetitionLogoProps> = memo(
  ({
    league,
    logoUrl,
    size = 'sm',
    className = '',
    showName = false,
    nameClassName = '',
  }) => {
    const [imgError, setImgError] = useState(false);
    const [loaded, setLoaded] = useState(false);

    const identity = resolveCompetitionIdentity(league, logoUrl);
    const candidate = sanitizeImageAssetUrl(logoUrl || identity.logoUrl);

    useEffect(() => {
      setImgError(false);
      setLoaded(false);
    }, [candidate]);

    const resolvedUrl =
      candidate && !imgError && !isAssetUrlFailed(candidate) ? candidate : null;
    const sizeCfg = COMP_SIZE_MAP[size] || COMP_SIZE_MAP.sm;

    const logoNode = resolvedUrl ? (
      <span
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden bg-white/[0.06] dark:bg-white/[0.08] border border-border/60 dark:border-white/10 select-none ${sizeCfg.box} ${className}`}
        title={`${identity.name} (${identity.country})`}
      >
        {!loaded && (
          <span className={`font-mono font-bold text-muted-foreground ${sizeCfg.text}`} aria-hidden="true">
            {identity.shortName}
          </span>
        )}
        <img
          key={resolvedUrl}
          ref={(el) => {
            if (el && el.complete && el.naturalWidth > 0 && !loaded) {
              setLoaded(true);
            }
          }}
          src={resolvedUrl}
          alt={`${identity.name} competition logo`}
          width={sizeCfg.dim}
          height={sizeCfg.dim}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            markAssetUrlFailed(resolvedUrl);
            setImgError(true);
          }}
          className={`object-contain transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          } ${sizeCfg.img}`}
        />
      </span>
    ) : (
      <span
        className={`inline-flex items-center justify-center shrink-0 font-mono font-black border border-white/15 text-white select-none ${sizeCfg.box} ${sizeCfg.text} ${className}`}
        style={{ backgroundColor: identity.accentColor }}
        title={`${identity.name} (${identity.country})`}
        aria-hidden="true"
      >
        {identity.shortName}
      </span>
    );

    if (!showName) return logoNode;

    return (
      <span className="inline-flex items-center gap-2 min-w-0">
        {logoNode}
        <span className={`font-semibold text-foreground truncate ${nameClassName}`}>
          {identity.name}
        </span>
      </span>
    );
  }
);

CompetitionLogo.displayName = 'CompetitionLogo';
export default CompetitionLogo;
