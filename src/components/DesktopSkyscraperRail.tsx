import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { AdBannerSkyscraper } from '@/components/AdBanner';
import {
  getAdSenseConfig,
  subscribeAdSenseConfig,
  type AdSenseConfig,
} from '@/services/adsenseService';
import { isAutomatedAuditBrowser, isEmbeddedPreviewHost } from '@/services/adsterraService';
import { isMonetagExcludedRoute } from '@/services/monetagService';

const RIGHT_DISMISS_KEY = 'predictpro_desktop_rail_dismissed';
const LEFT_DISMISS_KEY = 'predictpro_desktop_left_rail_dismissed';

type RailViewportMode = 'none' | 'compact' | 'wide';

function getRailViewportMode(): RailViewportMode {
  if (typeof window === 'undefined') return 'none';
  if (window.innerWidth >= 1640) return 'wide';
  if (window.innerWidth >= 1440) return 'compact';
  return 'none';
}

function readDismissed(key: string): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function saveDismissed(key: string): void {
  try {
    sessionStorage.setItem(key, '1');
  } catch {
    // ignore storage errors
  }
}

export const DesktopSkyscraperRail: React.FC = () => {
  const { pathname } = useLocation();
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
  const [viewportMode, setViewportMode] = useState<RailViewportMode>(getRailViewportMode);
  const [rightDismissed, setRightDismissed] = useState<boolean>(() => readDismissed(RIGHT_DISMISS_KEY));
  const [leftDismissed, setLeftDismissed] = useState<boolean>(() => readDismissed(LEFT_DISMISS_KEY));
  const [rightStatus, setRightStatus] = useState<'pending' | 'filled' | 'unfilled'>('pending');
  const [leftStatus, setLeftStatus] = useState<'pending' | 'filled' | 'unfilled'>('pending');

  useEffect(() => subscribeAdSenseConfig(setAdConfig), []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      const next = getRailViewportMode();
      setViewportMode((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isGloballyBlocked =
    viewportMode === 'none' ||
    isAdFreeUser ||
    !adConfig.enabled ||
    !adConfig.adsterraEnabled ||
    adConfig.testMode ||
    adConfig.adsenseReviewMode ||
    isMonetagExcludedRoute(pathname) ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost();

  if (isGloballyBlocked) return null;

  const hasFallback = adConfig.sponsorFallbackEnabled || adConfig.hilltopAdsEnabled;
  const hideRight = rightDismissed || (!hasFallback && rightStatus === 'unfilled');
  const hideLeft = leftDismissed || (!hasFallback && leftStatus === 'unfilled');

  if (viewportMode === 'compact') {
    if (hideRight) return null;
    return (
      <div
        data-testid="desktop-compact-rail"
        className="fixed right-2 top-24 z-30 flex flex-col items-end"
      >
        <button
          type="button"
          onClick={() => {
            setRightDismissed(true);
            saveDismissed(RIGHT_DISMISS_KEY);
          }}
          aria-label="Hide sidebar ad"
          className="mb-1 h-5 w-5 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground shadow-sm flex items-center justify-center"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
        <AdBannerSkyscraper size="160x300" onStatusChange={setRightStatus} />
      </div>
    );
  }

  return (
    <>
      {!hideLeft && (
        <div
          data-testid="desktop-left-skyscraper-rail"
          className="fixed left-4 top-24 z-30 flex flex-col items-start"
        >
          <button
            type="button"
            onClick={() => {
              setLeftDismissed(true);
              saveDismissed(LEFT_DISMISS_KEY);
            }}
            aria-label="Hide left sidebar ad"
            className="mb-1 h-5 w-5 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground shadow-sm flex items-center justify-center"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
          <AdBannerSkyscraper size="160x600" onStatusChange={setLeftStatus} />
        </div>
      )}

      {!hideRight && (
        <div
          data-testid="desktop-skyscraper-rail"
          className="fixed right-4 top-24 z-30 flex flex-col items-end"
        >
          <button
            type="button"
            onClick={() => {
              setRightDismissed(true);
              saveDismissed(RIGHT_DISMISS_KEY);
            }}
            aria-label="Hide sidebar ad"
            className="mb-1 h-5 w-5 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground shadow-sm flex items-center justify-center"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
          <AdBannerSkyscraper size="160x600" onStatusChange={setRightStatus} />
        </div>
      )}
    </>
  );
};

export default DesktopSkyscraperRail;
