import React, { useEffect, useId, useRef, useState } from 'react';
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
  acquireNativeBannerOwnership,
  isAutomatedAuditBrowser,
  isEmbeddedPreviewHost,
  isValidAdsterraKey,
  mountAdsterraBannerFrame,
  mountAdsterraNativeBanner,
  recordAdSlotEvent,
  releaseNativeBannerOwnership,
} from '@/services/adsterraService';
import { HILLTOPADS_DIRECT_LINK_URL } from '@/services/hilltopAdsService';
import { Link } from 'react-router-dom';
import { buildUtmUrl } from '@/utils/seoTrafficGuard';

export type AdBannerPlacement =
  | 'sidebar'
  | 'card-footer'
  | 'in-feed'
  | 'mobile-strip'
  | 'skyscraper';
export type AdBannerFeedStyle = 'compact' | 'condensed' | 'card';

interface AdBannerProps {
  slot?: string;
  format?:
    | 'auto'
    | 'fluid'
    | 'rectangle'
    | 'horizontal'
    | 'mobile'
    | 'tablet'
    | 'skyscraper'
    | 'half-skyscraper';
  placement?: AdBannerPlacement;
  feedStyle?: AdBannerFeedStyle;
  layoutKey?: string;
  eager?: boolean;
  className?: string;
  style?: React.CSSProperties;
  responsive?: boolean;
  onStatusChange?: (status: 'pending' | 'filled' | 'unfilled') => void;
}

const DESKTOP_BREAKPOINT_PX = 768;
const TABLET_BREAKPOINT_PX = 468;

type BannerViewportTier = 'mobile' | 'tablet' | 'desktop';

function getBannerViewportTier(width: number): BannerViewportTier {
  if (width >= DESKTOP_BREAKPOINT_PX) return 'desktop';
  if (width >= TABLET_BREAKPOINT_PX) return 'tablet';
  return 'mobile';
}

function useBannerViewportTier(): BannerViewportTier {
  const [tier, setTier] = useState<BannerViewportTier>(() => {
    if (typeof window === 'undefined') return 'desktop';
    return getBannerViewportTier(window.innerWidth);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      const next = getBannerViewportTier(window.innerWidth);
      setTier((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return tier;
}

function resolveDefaultPlacement(format: AdBannerProps['format']): AdBannerPlacement {
  if (format === 'fluid') return 'in-feed';
  if (format === 'rectangle') return 'sidebar';
  if (format === 'mobile') return 'mobile-strip';
  if (format === 'skyscraper' || format === 'half-skyscraper') return 'skyscraper';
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
  onStatusChange,
}) => {
  const resolvedPlacement = placement ?? resolveDefaultPlacement(format);
  const shouldLoadEagerly =
    eager ??
    (resolvedPlacement === 'sidebar' ||
      resolvedPlacement === 'mobile-strip' ||
      resolvedPlacement === 'skyscraper');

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

  const instanceId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const recordedFallbackRef = useRef<boolean>(false);
  const recordedViewableRef = useRef<boolean>(false);
  const viewportTier = useBannerViewportTier();

  useEffect(() => {
    const unsub = subscribeAdSenseConfig((next) => {
      setAdConfig(next);
    });
    return unsub;
  }, []);

  useEffect(() => {
    onStatusChange?.(adStatus);
  }, [adStatus, onStatusChange]);

  const isNativeRequest = format === 'fluid' || resolvedPlacement === 'in-feed';
  const [ownsNativeContainer, setOwnsNativeContainer] = useState<boolean>(() =>
    isNativeRequest ? acquireNativeBannerOwnership(instanceId) : false
  );

  useEffect(() => {
    if (!isNativeRequest) {
      releaseNativeBannerOwnership(instanceId);
      setOwnsNativeContainer(false);
      return;
    }
    setOwnsNativeContainer(acquireNativeBannerOwnership(instanceId));
    return () => {
      releaseNativeBannerOwnership(instanceId);
    };
  }, [isNativeRequest, instanceId]);

  const isNative = isNativeRequest && ownsNativeContainer;
  const selectedBannerKey: AdsterraBannerKey = (() => {
    if (format === 'mobile' || resolvedPlacement === 'mobile-strip') return 'banner320x50';
    if (format === 'tablet') return 'banner468x60';
    if (format === 'half-skyscraper') return 'banner160x300';
    if (format === 'skyscraper' || resolvedPlacement === 'skyscraper') return 'banner160x600';
    if (resolvedPlacement === 'sidebar' || format === 'rectangle') return 'banner300x250';
    if (viewportTier === 'desktop') return 'banner728x90';
    if (viewportTier === 'tablet') return 'banner468x60';
    return 'banner300x250';
  })();
  const activeUnit = isNative
    ? ADSTERRA_UNITS.nativeBanner
    : ADSTERRA_UNITS[selectedBannerKey];

  const activeUnitId =
    slot && isValidLiveAdSlot(slot)
      ? slot
      : activeUnit.unitId || activeUnit.key;
  const hasValidSlot =
    isValidLiveAdSlot(activeUnitId) || isValidAdsterraKey(activeUnit.key);
  const isAdsterraActive =
    adConfig.enabled && adConfig.adsterraEnabled && !adConfig.adsenseReviewMode;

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
      { rootMargin: '400px 0px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [isAdFreeUser, isAdsterraActive, adConfig.testMode, hasValidSlot, shouldLoadEagerly]);

  const telemetrySlotKey = isNative
    ? 'in_feed_native'
    : `${resolvedPlacement.replace(/-/g, '_')}_${ADSTERRA_UNITS[selectedBannerKey].width}x${ADSTERRA_UNITS[selectedBannerKey].height}`;

  useEffect(() => {
    if (
      isAdFreeUser ||
      !isAdsterraActive ||
      adConfig.testMode ||
      !hasValidSlot ||
      !isInView ||
      isAutomatedAuditBrowser() ||
      isEmbeddedPreviewHost()
    ) {
      return;
    }

    const hostEl = hostRef.current;
    if (!hostEl) return;

    const controller = new AbortController();
    recordedFallbackRef.current = false;
    recordedViewableRef.current = false;
    setAdStatus('pending');
    recordAdSlotEvent(telemetrySlotKey, 'requested');

    const loadPromise = isNative
      ? mountAdsterraNativeBanner(hostEl, controller.signal)
      : mountAdsterraBannerFrame(hostEl, selectedBannerKey, controller.signal, shouldLoadEagerly);

    loadPromise.then((result) => {
      if (!controller.signal.aborted) {
        recordAdSlotEvent(telemetrySlotKey, result);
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
    shouldLoadEagerly,
    telemetrySlotKey,
  ]);

  // Track fallback display (house promo or HilltopAds) once per unfilled slot
  useEffect(() => {
    if (
      adStatus === 'unfilled' &&
      !recordedFallbackRef.current &&
      !isAdFreeUser &&
      isAdsterraActive &&
      !adConfig.testMode &&
      (adConfig.sponsorFallbackEnabled || adConfig.hilltopAdsEnabled) &&
      !isAutomatedAuditBrowser() &&
      !isEmbeddedPreviewHost()
    ) {
      recordedFallbackRef.current = true;
      recordAdSlotEvent(telemetrySlotKey, 'fallbackShown');
    }
  }, [
    adStatus,
    isAdFreeUser,
    isAdsterraActive,
    adConfig.testMode,
    adConfig.sponsorFallbackEnabled,
    adConfig.hilltopAdsEnabled,
    telemetrySlotKey,
  ]);

  // MRC viewability standard: >=50% of the filled slot continuously visible for >=1000ms
  useEffect(() => {
    if (
      adStatus !== 'filled' ||
      recordedViewableRef.current ||
      isAdFreeUser ||
      !isAdsterraActive ||
      adConfig.testMode ||
      isAutomatedAuditBrowser() ||
      isEmbeddedPreviewHost()
    ) {
      return;
    }

    const target = wrapperRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      return;
    }

    let timerId: number | null = null;
    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const meetsThreshold = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        if (meetsThreshold) {
          if (timerId === null && !recordedViewableRef.current) {
            timerId = window.setTimeout(() => {
              if (!recordedViewableRef.current) {
                recordedViewableRef.current = true;
                recordAdSlotEvent(telemetrySlotKey, 'viewable');
              }
              observer.disconnect();
            }, 1000);
          }
        } else {
          clearTimer();
        }
      },
      { threshold: [0, 0.5, 1] }
    );

    observer.observe(target);
    return () => {
      clearTimer();
      observer.disconnect();
    };
  }, [adStatus, isAdFreeUser, isAdsterraActive, adConfig.testMode, telemetrySlotKey]);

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
    if (isAutomatedAuditBrowser() || isEmbeddedPreviewHost()) {
      return null;
    }

    if (adConfig.sponsorFallbackEnabled) {
      const telegramPromoUrl = buildUtmUrl('https://t.me/predictproAi', {
        source: 'predictpro',
        medium: 'house_promo',
        campaign: 'ad_fallback',
        content: resolvedPlacement,
      });
      return (
        <aside
          aria-label="PredictPro matchday alerts and sponsorship"
          data-ad-network="house-promo"
          data-ad-placement={resolvedPlacement}
          data-ad-status="fallback"
          className={`ad-container w-full rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 flex ${
            resolvedPlacement === 'skyscraper'
              ? 'flex-col items-center text-center gap-2.5'
              : 'flex-wrap items-center justify-between gap-3'
          } ${className}`}
          style={style}
        >
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
              Direct Sponsor · Open Partner Slot
            </p>
            <p
              className={`text-xs font-medium text-foreground ${
                resolvedPlacement === 'skyscraper' ? '' : 'truncate'
              }`}
            >
              Advertise your brand here or get daily xG alerts &amp; form streaks
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/contact?subject=Sponsorship"
              className="inline-flex items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Sponsor Slot
            </Link>
            <a
              href={telegramPromoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
            >
              Matchday Alerts
            </a>
          </div>
        </aside>
      );
    }

    if (!adConfig.hilltopAdsEnabled) {
      return null;
    }

    return (
      <aside
        aria-label="Sponsored partner recommendation"
        data-ad-network="hilltopads-fallback"
        data-ad-placement={resolvedPlacement}
        data-ad-status="fallback"
        className={`ad-container w-full rounded-xl border border-border/70 bg-card/80 px-4 py-3 flex ${
          resolvedPlacement === 'skyscraper'
            ? 'flex-col items-center text-center gap-2'
            : 'items-center justify-between gap-3'
        } ${className}`}
        style={style}
      >
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Sponsored Partner
          </p>
          <p
            className={`text-xs font-medium text-foreground ${
              resolvedPlacement === 'skyscraper' ? '' : 'truncate'
            }`}
          >
            Support free football analytics — explore featured matchday partner offers
          </p>
        </div>
        <a
          href={HILLTOPADS_DIRECT_LINK_URL}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="shrink-0 inline-flex items-center rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 transition-colors"
        >
          Visit Partner ↗
        </a>
      </aside>
    );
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
            ? `ad-container my-4 w-full rounded-xl border border-border/70 bg-card px-4 py-3.5 shadow-2xs transition-colors hover:border-border overflow-hidden ${className}`
            : `ad-container my-2 w-full bg-card px-4 py-3.5 hover:bg-muted/20 transition-colors overflow-hidden ${className}`
        }
        style={style}
      >
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border/50 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-semibold text-foreground/85 truncate">Matchday Partner</span>
            <span aria-hidden="true">·</span>
            <span>Sponsored</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/shop"
              className="text-[10px] font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              Remove ads
            </a>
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
        </div>

        <div className="w-full overflow-hidden rounded-lg min-h-[96px] flex items-center justify-center">
          {isNative ? (
            <>
              <div id={ADSTERRA_UNITS.nativeBanner.containerId} className="w-full" />
              <div ref={hostRef} aria-hidden="true" className="hidden" />
            </>
          ) : (
            <div
              ref={hostRef}
              className="flex items-center justify-center w-full max-w-full min-h-[60px] overflow-hidden"
            />
          )}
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
        className={`ad-container my-4 min-h-[250px] rounded-xl border border-border bg-card overflow-hidden shadow-sm ${className}`}
        style={style}
      >
        <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Partner Spotlight
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/shop"
              className="text-[10px] font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              Remove ads
            </a>
            <span aria-hidden="true" className="text-[10px] text-muted-foreground/50">·</span>
            <span className="text-[11px] text-muted-foreground">Sponsored</span>
          </div>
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

  if (resolvedPlacement === 'mobile-strip') {
    return (
      <div
        ref={wrapperRef}
        data-ad-network="adsterra"
        data-ad-unit-id={activeUnitId}
        data-ad-placement="mobile-strip"
        data-ad-status={adStatus}
        className={`ad-container my-4 w-full rounded-xl border border-border/60 bg-muted/15 px-3 py-2.5 overflow-hidden flex flex-col items-center justify-center ${className}`}
        style={style}
      >
        {adStatus === 'filled' && (
          <div className="w-full max-w-[320px] flex items-center justify-between text-[10px] text-muted-foreground mb-1">
            <span>Sponsored</span>
            <a href="/shop" className="hover:text-primary transition-colors">
              Remove ads
            </a>
          </div>
        )}
        <div
          ref={hostRef}
          className="flex items-center justify-center w-full max-w-[320px] min-h-[50px] overflow-hidden"
        />
      </div>
    );
  }

  if (resolvedPlacement === 'skyscraper') {
    const skyUnit = ADSTERRA_UNITS[selectedBannerKey];
    const minHeightClass = skyUnit.height >= 600 ? 'min-h-[600px]' : 'min-h-[300px]';
    return (
      <aside
        ref={wrapperRef}
        aria-label="Sponsored sidebar partner"
        data-ad-network="adsterra"
        data-ad-unit-id={activeUnitId}
        data-ad-placement="skyscraper"
        data-ad-status={adStatus}
        className={`ad-container flex flex-col items-center rounded-xl border border-border bg-card overflow-hidden shadow-sm p-2 ${className}`}
        style={style}
      >
        <div className="w-full flex items-center justify-between px-1 pb-1.5 mb-1.5 border-b border-border/60 text-[10px] text-muted-foreground">
          <span className="font-semibold uppercase tracking-wider">Partner</span>
          <span>Ad</span>
        </div>
        <div
          ref={hostRef}
          className={`flex items-center justify-center w-[160px] ${minHeightClass} overflow-hidden rounded-md`}
        />
      </aside>
    );
  }

  const minHeightClass =
    selectedBannerKey === 'banner728x90'
      ? 'min-h-[90px]'
      : selectedBannerKey === 'banner468x60'
      ? 'min-h-[60px]'
      : 'min-h-[250px]';

  return (
    <div
      ref={wrapperRef}
      data-ad-network="adsterra"
      data-ad-unit-id={activeUnitId}
      data-ad-placement="card-footer"
      data-ad-status={adStatus}
      className={`ad-container my-5 w-full border-t border-border/60 bg-muted/15 px-4 py-4 overflow-hidden flex flex-col items-center justify-center ${className}`}
      style={style}
    >
      {adStatus === 'filled' && (
        <div className="w-full max-w-[728px] flex items-center justify-between gap-2 text-[10px] text-muted-foreground mb-2">
          <span>Sponsored · PredictPro Partner</span>
          <div className="flex items-center gap-2 shrink-0">
            <a href="/shop" className="hover:text-primary transition-colors">
              Remove ads
            </a>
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

export const AdBannerMobile: React.FC<{
  className?: string;
  slot?: string;
  eager?: boolean;
  onStatusChange?: (status: 'pending' | 'filled' | 'unfilled') => void;
}> = ({ className, slot, eager, onStatusChange }) => (
  <AdBanner
    format="mobile"
    placement="mobile-strip"
    slot={slot}
    eager={eager}
    className={className}
    onStatusChange={onStatusChange}
  />
);

export const AdBannerTablet: React.FC<{
  className?: string;
  slot?: string;
  eager?: boolean;
}> = ({ className, slot, eager }) => (
  <AdBanner format="tablet" placement="card-footer" slot={slot} eager={eager} className={className} />
);

export const AdBannerSkyscraper: React.FC<{
  className?: string;
  size?: '160x600' | '160x300';
  slot?: string;
  eager?: boolean;
  onStatusChange?: (status: 'pending' | 'filled' | 'unfilled') => void;
}> = ({ className, size = '160x600', slot, eager, onStatusChange }) => (
  <AdBanner
    format={size === '160x300' ? 'half-skyscraper' : 'skyscraper'}
    placement="skyscraper"
    slot={slot}
    eager={eager}
    className={className}
    onStatusChange={onStatusChange}
  />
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
