import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSubscription } from '@/hooks/useSubscription';
import {
  getAdSenseConfig,
  subscribeAdSenseConfig,
  type AdSenseConfig,
} from '@/services/adsenseService';
import { isAutomatedAuditBrowser } from '@/services/adsterraService';
import {
  isMonetagExcludedRoute,
  mountMonetagMultitag,
  unmountMonetagMultitag,
} from '@/services/monetagService';

/**
 * Dual-Network Monetag Tag Controller
 * Activates Monetag Zone 12512790 (`https://nap5k.com/tag.min.js`) alongside the companion
 * Service Worker Zone 12512698 (`5gvci.com` in `/sw.js`), strictly for non-VIP visitors on
 * public analytics routes with navigation hijack protection active.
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
    if (
      isAdFreeUser ||
      !adConfig.enabled ||
      adConfig.testMode ||
      !adConfig.monetagEnabled ||
      isMonetagExcludedRoute(pathname) ||
      isAutomatedAuditBrowser()
    ) {
      unmountMonetagMultitag();
      return;
    }

    mountMonetagMultitag({
      pathname,
      isAdFree: isAdFreeUser,
      includeMultiTag325033: adConfig.monetagMultitagEnabled,
    });
  }, [
    pathname,
    isAdFreeUser,
    adConfig.enabled,
    adConfig.testMode,
    adConfig.monetagEnabled,
    adConfig.monetagMultitagEnabled,
  ]);

  useEffect(() => {
    return () => {
      unmountMonetagMultitag();
    };
  }, []);

  return null;
};

export default MonetagMultitag;
