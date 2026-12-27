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

const DISMISS_KEY = 'predictpro_desktop_rail_dismissed';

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
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => subscribeAdSenseConfig(setAdConfig), []);

  const isBlocked =
    dismissed ||
    isAdFreeUser ||
    !adConfig.enabled ||
    !adConfig.adsterraEnabled ||
    adConfig.testMode ||
    adConfig.adsenseReviewMode ||
    isMonetagExcludedRoute(pathname) ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost();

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
    <div
      data-testid="desktop-skyscraper-rail"
      className="hidden min-[1640px]:flex fixed right-4 top-24 z-30 flex-col items-end"
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Hide sidebar ad"
        className="mb-1 h-5 w-5 rounded-full bg-card border border-border text-muted-foreground hover:text-foreground shadow-sm flex items-center justify-center"
      >
        <X className="h-3 w-3" aria-hidden="true" />
      </button>
      <AdBannerSkyscraper size="160x600" />
    </div>
  );
};

export default DesktopSkyscraperRail;
