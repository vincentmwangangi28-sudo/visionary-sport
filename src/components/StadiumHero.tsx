import React from 'react';
import { HERO_STADIUM_ASSET } from '@/services/imageAssets';

export interface StadiumHeroProps {
  imageUrl?: string;
  alt?: string;
  priority?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const StadiumHero: React.FC<StadiumHeroProps> = ({
  imageUrl = HERO_STADIUM_ASSET.src,
  alt = 'Floodlit international football stadium at night',
  priority = false,
  className = '',
  children,
}) => {
  return (
    <section
      className={`relative overflow-hidden border-b border-border bg-[#080D12] text-white ${className}`}
    >
      <img
        src={imageUrl}
        alt={alt}
        width={1280}
        height={720}
        loading={priority ? 'eager' : 'lazy'}
        {...({ fetchpriority: priority ? 'high' : 'auto' } as React.ImgHTMLAttributes<HTMLImageElement>)}
        decoding={priority ? 'sync' : 'async'}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 dark:opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 broadcast-stadium-scrim"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_75%_15%,rgba(22,199,132,0.16),transparent_65%)]"
      />
      <div className="relative">{children}</div>
    </section>
  );
};

export default StadiumHero;
