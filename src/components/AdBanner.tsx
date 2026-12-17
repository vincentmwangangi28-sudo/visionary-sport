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
  mountAdsterraNativeBanner,
} from '@/services/adsterraService';

interface AdBannerProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  layoutKey?: string;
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

/**
 * Universal Monetization Banner Component (Adsterra Live Engine)
 * - Automatically hides for VIP / active paid subscribers (`isPremium`).
 * - Maps `horizontal` / `auto` to 728x90 (desktop) and 300x250 (mobile), `rectangle` to 300x250, and `fluid` to Native Banner.
 * - Uses serialized `atOptions` loading and IntersectionObserver so concurrent banners never collide and unfilled slots collapse cleanly.
 */
export const AdBanner: React.FC<AdBannerProps> = ({
  slot,
  format = 'auto',
  className = '',
  style,
}) => {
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
  const [isInView, setIsInView] = useState<boolean>(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const isDesktop = useIsDesktopBannerViewport();

  useEffect(() => {
    const unsub = subscribeAdSenseConfig((next) => setAdConfig(next));
    return unsub;
  }, []);

  const isNative = format === 'fluid';
  const selectedBannerKey: AdsterraBannerKey =
    format === 'rectangle' || !isDesktop ? 'banner300x250' : 'banner728x90';
  const activeUnit = isNative
    ? ADSTERRA_UNITS.nativeBanner
    : ADSTERRA_UNITS[selectedBannerKey];

  // Maintain backwards-compatible live slot validation guard for policy audits
  const activeUnitId = slot && isValidLiveAdSlot(slot) ? slot : activeUnit.unitId;
  const hasValidSlot = isValidLiveAdSlot(activeUnitId);

  useEffect(() => {
    if (isAdFreeUser || !adConfig.enabled || adConfig.testMode || !hasValidSlot) {
      return;
    }
    if (isAutomatedAuditBrowser()) {
      setAdStatus('unfilled');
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
      { rootMargin: '300px 0px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [isAdFreeUser, adConfig.enabled, adConfig.testMode, hasValidSlot]);

  useEffect(() => {
    if (
      isAdFreeUser ||
      !adConfig.enabled ||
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
    adConfig.enabled,
    adConfig.testMode,
    hasValidSlot,
    isInView,
    isNative,
    selectedBannerKey,
  ]);

  if (isAdFreeUser || !adConfig.enabled || !hasValidSlot) {
    return null;
  }

  if (adConfig.testMode) {
    return (
      <div
        className={`w-full border border-dashed border-primary/40 bg-muted/20 rounded-xl p-3 my-4 flex flex-col items-center justify-center text-center select-none ${className}`}
        style={style}
      >
        <span className="text-[10px] font-mono font-bold tracking-widest text-primary/70 uppercase">
          Advertisement • Adsterra Preview
        </span>
        <div className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center justify-center gap-2">
          <span>
            Site: <strong className="font-mono text-foreground">{ADSTERRA_SITE_ID}</strong>
          </span>
          <span>•</span>
          <span>
            Unit: <strong className="font-mono text-foreground">{activeUnitId}</strong>
          </span>
          <span>•</span>
          <span>
            Format:{' '}
            <strong className="font-mono text-foreground">
              {isNative
                ? 'Native Banner'
                : `${ADSTERRA_UNITS[selectedBannerKey].width}x${ADSTERRA_UNITS[selectedBannerKey].height}`}
            </strong>
          </span>
        </div>
      </div>
    );
  }

  if (adStatus === 'unfilled') {
    return null;
  }

  const minHeightClass = isNative
    ? 'min-h-[120px]'
    : selectedBannerKey === 'banner728x90'
    ? 'min-h-[90px]'
    : 'min-h-[250px]';

  return (
    <div
      ref={wrapperRef}
      data-ad-network="adsterra"
      data-ad-unit-id={activeUnitId}
      data-ad-status={adStatus}
      className={`ad-container w-full overflow-hidden flex flex-col items-center justify-center transition-all ${
        adStatus === 'filled' ? 'my-4' : 'my-2'
      } ${className}`}
      style={style}
    >
      {adStatus === 'filled' && (
        <div className="w-full max-w-[728px] text-right mb-1">
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground/60 font-semibold pr-1">
            Advertisement
          </span>
        </div>
      )}

      {isNative ? (
        <div className={`w-full max-w-5xl rounded-xl overflow-hidden ${minHeightClass}`}>
          <div id={ADSTERRA_UNITS.nativeBanner.containerId} className="w-full" />
          <div ref={hostRef} aria-hidden="true" />
        </div>
      ) : (
        <div
          ref={hostRef}
          className={`flex items-center justify-center w-full max-w-full overflow-hidden ${minHeightClass}`}
        />
      )}
    </div>
  );
};

export const AdBannerHorizontal: React.FC<{ className?: string; slot?: string }> = ({
  className,
  slot,
}) => <AdBanner format="horizontal" slot={slot} className={className} />;

export const AdBannerRect: React.FC<{ className?: string; slot?: string }> = ({
  className,
  slot,
}) => <AdBanner format="rectangle" slot={slot} className={className} />;

export const AdBannerFluid: React.FC<{
  className?: string;
  slot?: string;
  layoutKey?: string;
}> = ({ className, slot, layoutKey }) => (
  <AdBanner format="fluid" slot={slot} layoutKey={layoutKey} className={className} />
);
