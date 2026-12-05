import React, { useState, useEffect } from 'react';
import { EPISODE_THUMBNAIL_ASSETS } from '@/services/imageAssets';
import { Clock, PlayCircle } from 'lucide-react';

export interface EpisodeThumbnailProps {
  episodeNumber: string;
  title: string;
  focusConcept?: string;
  duration?: string;
  variant?: 'hero' | 'card' | 'compact';
  isActive?: boolean;
  className?: string;
}

export const EpisodeThumbnail: React.FC<EpisodeThumbnailProps> = ({
  episodeNumber,
  title,
  focusConcept,
  duration,
  variant = 'card',
  isActive = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const asset = EPISODE_THUMBNAIL_ASSETS[episodeNumber] || EPISODE_THUMBNAIL_ASSETS['01'];

  useEffect(() => {
    setImgFailed(false);
  }, [asset?.src]);

  const heightClass =
    variant === 'hero'
      ? 'aspect-video sm:aspect-[21/9]'
      : variant === 'compact'
      ? 'aspect-video'
      : 'aspect-video';

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-[#080D12] border ${
        isActive ? 'border-[#16C784]' : 'border-white/10'
      } ${heightClass} ${className}`}
    >
      {!imgFailed && asset?.src ? (
        <img
          key={asset.src}
          src={asset.src}
          alt={`Beyond the Scoreline Episode ${episodeNumber}: ${title}`}
          width={640}
          height={360}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover ${asset.objectPositionClass || 'object-center'} transition-transform duration-300 group-hover:scale-[1.03]`}
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-[#101820] via-[#141E27] to-[#080D12]" />
      )}

      {/* Dark Broadcast Scrim for Crisp Text Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#080D12] via-[#080D12]/55 to-[#080D12]/25"
      />

      {/* Top Metadata Strip */}
      <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono">
        <span className="px-2 py-0.5 rounded bg-[#16C784]/20 text-[#16C784] border border-[#16C784]/40 font-bold backdrop-blur-xs">
          EP {episodeNumber}
        </span>
        {duration && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 text-white border border-white/10">
            <Clock className="h-2.5 w-2.5 text-[#F5B942]" aria-hidden="true" />
            <span>{duration}</span>
          </span>
        )}
      </div>

      {/* Bottom Broadcast Title Overlay */}
      <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          {focusConcept && variant !== 'compact' && (
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#F5B942] truncate">
              {focusConcept}
            </p>
          )}
          <p
            className={`font-black tracking-tight text-white truncate ${
              variant === 'hero' ? 'text-base sm:text-xl' : 'text-xs sm:text-sm'
            }`}
          >
            {title}
          </p>
          <p className="text-[10px] text-[#A7B2BE] font-medium truncate">
            PredictPro Intelligence · Beyond the Scoreline
          </p>
        </div>

        <span
          className="h-7 w-7 rounded-full bg-[#16C784] text-[#080D12] inline-flex items-center justify-center shrink-0 shadow-sm"
          aria-hidden="true"
        >
          <PlayCircle className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
};

export default EpisodeThumbnail;
