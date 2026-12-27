import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { AdBannerMobile } from '@/components/AdBanner';
import {
  getAdSenseConfig,
  subscribeAdSenseConfig,
  type AdSenseConfig,
} from '@/services/adsenseService';
import { isAutomatedAuditBrowser, isEmbeddedPreviewHost } from '@/services/adsterraService';
import { isMonetagExcludedRoute } from '@/services/monetagService';

const DISMISS_KEY = 'predictpro_mobile_anchor_dismissed';

export const MobileStickyAnchorAd: React.FC = () => {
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
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [adStatus, setAdStatus] = useState<'pending' | 'filled' | 'unfilled'>('pending');

  useEffect(() => subscribeAdSenseConfig(setAdConfig), []);

  const hasFallback = adConfig.sponsorFallbackEnabled || adConfig.hilltopAdsEnabled;
  const isBlocked =
    dismissed ||
    isAdFreeUser ||
    !adConfig.enabled ||
    !adConfig.adsterraEnabled ||
    adConfig.testMode ||
    adConfig.adsenseReviewMode ||
    isMonetagExcludedRoute(pathname) ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost() ||
    (!hasFallback && adStatus === 'unfilled');

  if (isBlocked) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <aside
      aria-label="Sponsored banner"
      data-testid="mobile-sticky-anchor-ad"
      className="fixed bottom-[calc(3.5rem+max(0.25rem,env(safe-area-inset-bottom)))] inset-x-0 z-30 md:hidden bg-card/95 backdrop-blur-md border-t border-border shadow-2xl px-2 py-1.5"
    >
      <div className="relative mx-auto max-w-[360px] flex items-center justify-center">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close ad"
          className="absolute -top-4 right-0 h-6 w-6 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground shadow flex items-center justify-center"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <AdBannerMobile
          className="!my-0 !p-0 !border-0 !bg-transparent"
          onStatusChange={setAdStatus}
        />
      </div>
    </aside>
  );
};

export default MobileStickyAnchorAd;
