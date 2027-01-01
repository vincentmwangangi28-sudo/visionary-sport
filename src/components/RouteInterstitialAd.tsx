import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { useRouteChangeTrigger } from '@/hooks/useRouteChangeTrigger';
import { AdBanner } from '@/components/AdBanner';
import {
  getAdSenseConfig,
  subscribeAdSenseConfig,
  type AdSenseConfig,
} from '@/services/adsenseService';
import {
  isAutomatedAuditBrowser,
  isEmbeddedPreviewHost,
  recordAdSlotEvent,
} from '@/services/adsterraService';
import { HILLTOPADS_DIRECT_LINK_URL } from '@/services/hilltopAdsService';
import {
  isMonetagExcludedRoute,
  triggerMonetagSupportAd,
} from '@/services/monetagService';

export const INTERSTITIAL_NAV_COUNT_KEY = 'predictpro_interstitial_nav_count_v1';
export const INTERSTITIAL_LAST_SHOWN_KEY = 'predictpro_interstitial_last_shown_v1';
export const INTERSTITIAL_NAV_INTERVAL = 1;
export const INTERSTITIAL_COOLDOWN_MS = 30_000;

const EXTRA_INTERSTITIAL_EXCLUDED_PREFIXES = ['/shop', '/checkout'] as const;

export function isInterstitialExcludedRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  if (isMonetagExcludedRoute(normalized)) return true;
  return EXTRA_INTERSTITIAL_EXCLUDED_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

function readSessionNumber(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSessionNumber(key: string, value: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, String(Math.floor(value)));
  } catch {
    // ignore storage restrictions
  }
}

/**
 * Between-pages interstitial modal ad triggered across all public navigation flows:
 * - Pathname changes, search/filter changes, browser back/forward (`popstate`),
 *   and custom programmatic navigation triggers (`dispatchRouteChangeAdTrigger`).
 * - Never blocks initial landing pageviews (safe for organic search UX).
 * - Uses configurable interval & cooldown (`interstitialNavInterval`, `interstitialCooldownSec`).
 * - Always immediately closeable via Close button, Continue button, Backdrop, or Escape.
 * - Renders Adsterra 300x250 eagerly with automatic HilltopAds partner fallback if unfilled.
 */
export const RouteInterstitialAd: React.FC = () => {
  const { pathname } = useLocation();
  const routeTrigger = useRouteChangeTrigger();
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
  const [isOpen, setIsOpen] = useState(false);
  const handledTriggerIdRef = useRef<number>(0);

  useEffect(() => subscribeAdSenseConfig(setAdConfig), []);

  const canShowAds =
    !isAdFreeUser &&
    adConfig.enabled &&
    adConfig.interstitialEnabled &&
    !adConfig.testMode &&
    !adConfig.adsenseReviewMode &&
    (adConfig.monetagEnabled || adConfig.adsterraEnabled || adConfig.hilltopAdsEnabled) &&
    !isAutomatedAuditBrowser() &&
    !isEmbeddedPreviewHost();

  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Immediately close if user enters an excluded route or ads become disabled
  useEffect(() => {
    if (!canShowAds || isInterstitialExcludedRoute(pathname)) {
      setIsOpen(false);
    }
  }, [pathname, canShowAds]);

  // Process every genuine navigation trigger (route change, search filter, popstate, custom event)
  useEffect(() => {
    if (!routeTrigger) return;
    if (routeTrigger.id <= handledTriggerIdRef.current) return;
    handledTriggerIdRef.current = routeTrigger.id;

    if (!canShowAds || isInterstitialExcludedRoute(routeTrigger.pathname)) {
      setIsOpen(false);
      return;
    }

    const navInterval = Math.max(1, adConfig.interstitialNavInterval || INTERSTITIAL_NAV_INTERVAL);
    const cooldownMs = Math.max(
      15_000,
      (adConfig.interstitialCooldownSec || INTERSTITIAL_COOLDOWN_MS / 1000) * 1000
    );
    const nextCount = readSessionNumber(INTERSTITIAL_NAV_COUNT_KEY) + 1;
    const lastShownAt = readSessionNumber(INTERSTITIAL_LAST_SHOWN_KEY);
    const now = Date.now();
    const cooldownElapsed = lastShownAt === 0 || now - lastShownAt >= cooldownMs;

    if (nextCount >= navInterval && cooldownElapsed) {
      writeSessionNumber(INTERSTITIAL_NAV_COUNT_KEY, 0);
      writeSessionNumber(INTERSTITIAL_LAST_SHOWN_KEY, now);
      recordAdSlotEvent('interstitial_modal', 'requested');
      if (!adConfig.adsterraEnabled && !adConfig.hilltopAdsEnabled && adConfig.monetagEnabled) {
        triggerMonetagSupportAd({ pathname: routeTrigger.pathname, isAdFree: isAdFreeUser });
      } else if (!adConfig.adsterraEnabled && adConfig.hilltopAdsEnabled) {
        recordAdSlotEvent('interstitial_modal', 'fallbackShown');
      }
      setIsOpen(true);
    } else {
      writeSessionNumber(INTERSTITIAL_NAV_COUNT_KEY, nextCount);
    }
  }, [
    routeTrigger,
    canShowAds,
    isAdFreeUser,
    adConfig.interstitialNavInterval,
    adConfig.interstitialCooldownSec,
    adConfig.monetagEnabled,
    adConfig.adsterraEnabled,
    adConfig.hilltopAdsEnabled,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeModal]);

  if (!isOpen || !canShowAds) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored message between pages"
      data-testid="route-interstitial-ad"
      onClick={closeModal}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border bg-muted/30">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Sponsored · Between Pages
            </p>
            <p className="text-xs font-medium text-foreground truncate">
              Supporting free PredictPro analytics
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close ad and continue"
            className="h-8 w-8 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 flex flex-col items-center justify-center gap-3">
          {adConfig.adsterraEnabled ? (
            <AdBanner
              format="rectangle"
              placement="sidebar"
              eager
              className="!my-0 !border-0 !shadow-none w-full"
            />
          ) : adConfig.hilltopAdsEnabled ? (
            <div className="w-full rounded-xl border border-border/70 bg-muted/20 p-5 text-center space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Featured Matchday Partner
              </p>
              <p className="text-sm text-foreground">
                Explore today&apos;s partner offer while helping keep football stats free.
              </p>
              <a
                href={HILLTOPADS_DIRECT_LINK_URL}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Visit Partner ↗
              </a>
            </div>
          ) : (
            <div className="w-full rounded-xl border border-border/70 bg-muted/20 p-5 text-center space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Monetag Partner Sponsor
              </p>
              <p className="text-sm text-foreground">
                Support free football predictions, xG models, and live match analytics.
              </p>
              <button
                type="button"
                onClick={() => {
                  triggerMonetagSupportAd({ pathname, isAdFree: isAdFreeUser });
                  closeModal();
                }}
                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
              >
                View Sponsor Ad
              </button>
            </div>
          )}

          <div className="w-full flex items-center justify-between gap-3 pt-1">
            <Link
              to="/shop"
              onClick={closeModal}
              className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              Remove ads ($4.99/mo)
            </Link>
            <button
              type="button"
              onClick={closeModal}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-muted/50 hover:bg-muted px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              Continue to page
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteInterstitialAd;
