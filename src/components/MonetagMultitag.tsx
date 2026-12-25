import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSubscription } from '@/hooks/useSubscription';
import {
  getAdSenseConfig,
  subscribeAdSenseConfig,
  type AdSenseConfig,
} from '@/services/adsenseService';
import {
  isAutomatedAuditBrowser,
  mountAdsterraSocialBar,
  unmountAdsterraSocialBar,
} from '@/services/adsterraService';
import {
  installMonetagNavigationGuard,
  isMonetagExcludedRoute,
  mountMonetagMultitag,
  unmountMonetagMultitag,
} from '@/services/monetagService';
import {
  mountHilltopAdsTags,
  unmountHilltopAdsTags,
} from '@/services/hilltopAdsService';
import {
  detectIsMobileViewport,
  detectIsTierOneTimezone,
  recordSessionPageview,
  shouldSoftenIntrusiveAds,
} from '@/utils/seoTrafficGuard';

/**
 * Multi-Network Tag Controller (Adsterra Social Bar + Monetag + HilltopAds)
 * Activates Monetag Zone 12512790 (`https://nap5k.com/tag.min.js`) alongside the companion
 * Service Worker Zone 12512698 (`5gvci.com` in `/sw.js`), Adsterra Social Bar
 * (`https://czernik.org/14/377dd588ca789fd97ea84577f2beb73f`), plus HilltopAds (4 `juvenilechoice.com`
 * zone scripts & `/hilltop-pop.js` on `periodic-teacher.com`) strictly for non-VIP visitors on
 * public analytics routes with navigation hijack protection active.
 *
 * Softens intrusive vignettes & pop scripts on organic search / AI-answer first pageviews
 * to protect bounce rate, Google Discover eligibility, and repeat-visit retention.
 */
export const MonetagMultitag: React.FC = () => {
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

  useEffect(() => {
    return subscribeAdSenseConfig((next) => {
      setAdConfig(next);
    });
  }, []);

  useEffect(() => {
    const isBlockedContext =
      isAdFreeUser ||
      !adConfig.enabled ||
      adConfig.testMode ||
      adConfig.adsenseReviewMode ||
      isMonetagExcludedRoute(pathname) ||
      isAutomatedAuditBrowser();

    const sessionState = isBlockedContext
      ? { pageviews: 0, isOrganicSession: false }
      : recordSessionPageview();
    const softenIntrusive = shouldSoftenIntrusiveAds({
      ...sessionState,
      isMobile: isBlockedContext ? false : detectIsMobileViewport(),
      isTierOne: isBlockedContext ? false : detectIsTierOneTimezone(),
      geoDeviceSofteningEnabled: adConfig.geoDeviceSofteningEnabled,
    });

    if (isBlockedContext || !adConfig.monetagEnabled) {
      unmountMonetagMultitag();
    } else {
      mountMonetagMultitag({
        pathname,
        isAdFree: isAdFreeUser,
        includeVignettes: adConfig.monetagVignettesEnabled && !softenIntrusive,
        includeMultiTag325033: adConfig.monetagMultitagEnabled,
      });
    }

    if (isBlockedContext || !adConfig.adsterraEnabled) {
      unmountAdsterraSocialBar();
    } else {
      const mounted = mountAdsterraSocialBar({
        isAdFree: isAdFreeUser,
        isExcludedRoute: isMonetagExcludedRoute(pathname),
      });
      if (mounted) {
        installMonetagNavigationGuard();
      }
    }

    if (isBlockedContext || !adConfig.hilltopAdsEnabled) {
      unmountHilltopAdsTags();
    } else {
      mountHilltopAdsTags({
        pathname,
        isAdFree: isAdFreeUser,
        includeAntiAdblockPop: adConfig.hilltopPopEnabled && !softenIntrusive,
      });
    }
  }, [
    pathname,
    isAdFreeUser,
    adConfig.enabled,
    adConfig.testMode,
    adConfig.adsenseReviewMode,
    adConfig.geoDeviceSofteningEnabled,
    adConfig.adsterraEnabled,
    adConfig.monetagEnabled,
    adConfig.monetagVignettesEnabled,
    adConfig.monetagMultitagEnabled,
    adConfig.hilltopAdsEnabled,
    adConfig.hilltopPopEnabled,
  ]);

  useEffect(() => {
    return () => {
      unmountAdsterraSocialBar();
      unmountMonetagMultitag();
      unmountHilltopAdsTags();
    };
  }, []);

  return null;
};

export default MonetagMultitag;
