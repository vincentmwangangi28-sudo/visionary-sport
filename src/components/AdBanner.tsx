import React, { useEffect, useRef, useState } from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import {
  getAdSenseConfig,
  subscribeAdSenseConfig,
  isValidLiveAdSlot,
  AdSenseConfig,
} from '@/services/adsenseService';
import {
  ADSTERRA_SITE_ID,
  ADSTERRA_UNITS,
  AdsterraBannerKey,
  enqueueAdsterraBanner,
  isAutomatedAuditBrowser,
  isEmbeddedPreviewHost,
  mountAdsterraNativeBanner,
} from '@/services/adsterraService';
import { HILLTOPADS_DIRECT_LINK_URL } from '@/services/hilltopAdsService';

export type AdBannerPlacement = 'sidebar' | 'card-footer' | 'in-feed';
export type AdBannerFeedStyle = 'compact' | 'condensed' | 'card';

interface AdBannerProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  placement?: AdBannerPlacement;
  feedStyle?: AdBannerFeedStyle;
  layoutKey?: string;
  eager?: boolean;
  className?: string;
  style?: React.CSSProperties;
  responsive?: boolean;
}

const DESKTOP_BREAKPOINT_PX = 768;

function useIsDesktopBannerViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= DESKTOP_BREAKPOINT_PX;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      const next = window.innerWidth >= DESKTOP_BREAKPOINT_PX;
      setIsDesktop((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return isDesktop;
}

function resolveDefaultPlacement(format: AdBannerProps['format']): AdBannerPlacement {
  if (format === 'fluid') return 'in-feed';
  if (format === 'rectangle') return 'sidebar';
  return 'card-footer';
}

/**
 * Adsterra Live Display & Native Banner Component (Google AdSense Disconnected)
 * Paired with Monetag (`MonetagMultitag` + `/sw.js`) for dual-network monetization:
 * - Renders ONLY inside designated placements:
 *   1. `sidebar`: Sticky sidebar widget (`300x250`, eager-loaded above the fold)
 *   2. `card-footer`: Card content footer (`728x90` desktop / `300x250` mobile)
 *   3. `in-feed`: Sleek in-feed native card blending seamlessly between prediction rows
 * - Hides automatically for active ad-free subscribers (`isAdFree`) and collapses unfilled slots.
 */
export const AdBanner: React.FC<AdBannerProps> = ({
  slot,
  format = 'auto',
  placement,
  feedStyle = 'compact',
  eager,
  className = '',
  style,
}) => {
  const resolvedPlacement = placement ?? resolveDefaultPlacement(format);
  const shouldLoadEagerly = eager ?? resolvedPlacement === 'sidebar';

  const subscriptionState = useSubscription() as {
    isAdFree?: boolean;
    isPremium?: boolean | (() => boolean);
  };
  const isAdFreeUser =
    typeof subscriptionState.isAdFree === 'boolean'
      ? subscriptionState.isAdFree
      : typeof subscriptionState.isPremium === 'boolean'
      ? subscriptionState.isPremium
      : false;
  const [adConfig, setAdConfig] = useState<AdSenseConfig>(getAdSenseConfig);
  const [adStatus, setAdStatus] = useState<'pending' | 'filled' | 'unfilled'>('pending');
  const [isInView, setIsInView] = useState<boolean>(() => shouldLoadEagerly);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const isDesktop = useIsDesktopBannerViewport();

  useEffect(() => {
    const unsub = subscribeAdSenseConfig((next) => {
      setAdConfig(next);
    });
    return unsub;
  }, []);

  const isNative = format === 'fluid' || resolvedPlacement === 'in-feed';
  const selectedBannerKey: AdsterraBannerKey =
    resolvedPlacement === 'sidebar' || format === 'rectangle' || !isDesktop
      ? 'banner300x250'
      : 'banner728x90';
  const activeUnit = isNative
    ? ADSTERRA_UNITS.nativeBanner
    : ADSTERRA_UNITS[selectedBannerKey];

  const activeUnitId = slot && isValidLiveAdSlot(slot) ? slot : activeUnit.unitId;
  const hasValidSlot = isValidLiveAdSlot(activeUnitId);
  const isAdsterraActive = adConfig.enabled && adConfig.adsterraEnabled;

  useEffect(() => {
    if (shouldLoadEagerly) {
      setIsInView(true);
    }
  }, [shouldLoadEagerly]);

  useEffect(() => {
    if (isAdFreeUser || !isAdsterraActive || adConfig.testMode || !hasValidSlot) {
      return;
    }
    if (isAutomatedAuditBrowser() || isEmbeddedPreviewHost()) {
      setAdStatus('unfilled');
      return;
    }
    if (shouldLoadEagerly) {
      setIsInView(true);
      return;
    }

    const target = wrapperRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '1000px 0px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [isAdFreeUser, isAdsterraActive, adConfig.testMode, hasValidSlot, shouldLoadEagerly]);

  useEffect(() => {
    if (
      isAdFreeUser ||
      !isAdsterraActive ||
      adConfig.testMode ||
      !hasValidSlot ||
      !isInView ||
      isAutomatedAuditBrowser()
    ) {
      return;
    }

    const hostEl = hostRef.current;
    if (!hostEl) return;

    const controller = new AbortController();
    setAdStatus('pending');

    const loadPromise = isNative
      ? mountAdsterraNativeBanner(hostEl, controller.signal)
      : enqueueAdsterraBanner(hostEl, selectedBannerKey, controller.signal);

    loadPromise.then((result) => {
      if (!controller.signal.aborted) {
        setAdStatus(result);
      }
    });

    return () => {
      controller.abort();
      if (!isNative && hostEl) {
        hostEl.replaceChildren();
      }
    };
  }, [
    isAdFreeUser,
    isAdsterraActive,
    adConfig.testMode,
    hasValidSlot,
    isInView,
    isNative,
    selectedBannerKey,
  ]);

  if (isAdFreeUser || !isAdsterraActive || !hasValidSlot) {
    return null;
  }

  if (adConfig.testMode) {
    return (
      <div
        data-ad-placement={resolvedPlacement}
        className={`w-full border border-dashed border-primary/40 bg-muted/20 rounded-xl p-3 flex flex-col items-center justify-center text-center select-none ${className}`}
        style={style}
      >
        <span className="text-[10px] font-mono font-bold tracking-widest text-primary/70 uppercase">
          Partner Preview · {resolvedPlacement}
        </span>
        <div className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center justify-center gap-2">
          <span>Adsterra Site {ADSTERRA_SITE_ID}</span>
          <span aria-hidden="true">·</span>
          <span>
            Unit <strong className="font-mono text-foreground">{activeUnitId}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isNative
              ? 'In-Feed Native'
              : `${ADSTERRA_UNITS[selectedBannerKey].width}x${ADSTERRA_UNITS[selectedBannerKey].height}`}
          </span>
        </div>
      </div>
    );
  }

  if (adStatus === 'unfilled') {
    return null;
  }

  if (resolvedPlacement === 'in-feed') {
    const isCardFeed = feedStyle === 'card';
    return (
      <aside
        ref={wrapperRef}
        aria-label="Sponsored matchday partner"
        data-ad-network="adsterra"
        data-ad-unit-id={activeUnitId}
        data-ad-placement="in-feed"
        data-ad-feed-style={feedStyle}
        data-ad-status={adStatus}
        className={
          isCardFeed
            ? `ad-container w-full rounded-xl border border-border/70 bg-card px-4 py-3 shadow-2xs transition-colors hover:border-border overflow-hidden ${className}`
            : `ad-container w-full bg-card px-4 py-3 hover:bg-muted/20 transition-colors overflow-hidden ${className}`
        }
        style={style}
      >
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/50 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-semibold text-foreground/85 truncate">Matchday Partner</span>
            <span aria-hidden="true">·</span>
            <span>Sponsored</span>
          </div>
          {adConfig.hilltopAdsEnabled ? (
            <a
              href={HILLTOPADS_DIRECT_LINK_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="font-mono tabular-nums text-[10px] shrink-0 text-primary hover:underline"
            >
              Featured Partner ↗
            </a>
          ) : (
            <span className="font-mono tabular-nums text-[10px] shrink-0 text-muted-foreground/80">
              Featured
            </span>
          )}
        </div>

        <div className="w-full overflow-hidden rounded-lg min-h-[88px]">
          <div id={ADSTERRA_UNITS.nativeBanner.containerId} className="w-full" />
          <div ref={hostRef} aria-hidden="true" className="hidden" />
        </div>
      </aside>
    );
  }

  if (resolvedPlacement === 'sidebar') {
    return (
      <aside
        ref={wrapperRef}
        aria-label="Sponsored sidebar partner"
        data-ad-network="adsterra"
        data-ad-unit-id={activeUnitId}
        data-ad-placement="sidebar"
        data-ad-status={adStatus}
        className={`ad-container rounded-xl border border-border bg-card overflow-hidden shadow-sm ${className}`}
        style={style}
      >
        <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Partner Spotlight
          </span>
          <span className="text-[11px] text-muted-foreground">Sponsored</span>
        </div>
        <div className="p-2 flex items-center justify-center">
          <div
            ref={hostRef}
            className="flex items-center justify-center w-full max-w-[300px] min-h-[250px] overflow-hidden rounded-lg"
          />
        </div>
        {adConfig.hilltopAdsEnabled && (
          <div className="px-4 py-2 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-muted-foreground truncate">Matchday Offers</span>
            <a
              href={HILLTOPADS_DIRECT_LINK_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="font-semibold text-primary hover:underline shrink-0"
            >
              Visit Partner ↗
            </a>
          </div>
        )}
      </aside>
    );
  }

  const minHeightClass = selectedBannerKey === 'banner728x90' ? 'min-h-[90px]' : 'min-h-[250px]';

  return (
    <div
      ref={wrapperRef}
      data-ad-network="adsterra"
      data-ad-unit-id={activeUnitId}
      data-ad-placement="card-footer"
      data-ad-status={adStatus}
      className={`ad-container w-full border-t border-border/60 bg-muted/15 px-4 py-3 overflow-hidden flex flex-col items-center justify-center ${className}`}
      style={style}
    >
      {adStatus === 'filled' && (
        <div className="w-full max-w-[728px] flex items-center justify-between gap-2 text-[10px] text-muted-foreground mb-2">
          <span>Sponsored · PredictPro Partner</span>
          {adConfig.hilltopAdsEnabled ? (
            <a
              href={HILLTOPADS_DIRECT_LINK_URL}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="font-mono text-primary hover:underline"
            >
              Partner Spotlight ↗
            </a>
          ) : (
            <span className="font-mono">Ad</span>
          )}
        </div>
      )}

      <div
        ref={hostRef}
        className={`flex items-center justify-center w-full max-w-full overflow-hidden ${minHeightClass}`}
      />
    </div>
  );
};

export const AdBannerSidebar: React.FC<{
  className?: string;
  slot?: string;
  eager?: boolean;
}> = ({ className, slot, eager = true }) => (
  <AdBanner format="rectangle" placement="sidebar" slot={slot} eager={eager} className={className} />
);

export const AdBannerCardFooter: React.FC<{
  className?: string;
  slot?: string;
  eager?: boolean;
}> = ({ className, slot, eager }) => (
  <AdBanner format="horizontal" placement="card-footer" slot={slot} eager={eager} className={className} />
);

export const AdBannerInFeed: React.FC<{
  className?: string;
  slot?: string;
  feedStyle?: AdBannerFeedStyle;
  eager?: boolean;
}> = ({ className, slot, feedStyle = 'compact', eager }) => (
  <AdBanner
    format="fluid"
    placement="in-feed"
    feedStyle={feedStyle}
    slot={slot}
    eager={eager}
    className={className}
  />
);

export const AdBannerHorizontal: React.FC<{ className?: string; slot?: string }> = ({
  className,
  slot,
}) => <AdBanner format="horizontal" placement="card-footer" slot={slot} className={className} />;

export const AdBannerRect: React.FC<{ className?: string; slot?: string }> = ({
  className,
  slot,
}) => <AdBanner format="rectangle" placement="sidebar" slot={slot} eager className={className} />;

export const AdBannerFluid: React.FC<{
  className?: string;
  slot?: string;
  layoutKey?: string;
  feedStyle?: AdBannerFeedStyle;
}> = ({ className, slot, layoutKey, feedStyle = 'card' }) => (
  <AdBanner
    format="fluid"
    placement="in-feed"
    feedStyle={feedStyle}
    slot={slot}
    layoutKey={layoutKey}
    className={className}
  />
);
