import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSubscription } from '@/hooks/useSubscription';
import { isAutomatedAuditBrowser } from '@/services/adsterraService';
import {
  isMonetagExcludedRoute,
  mountMonetagMultitag,
  unmountMonetagMultitag,
} from '@/services/monetagService';

/**
 * Loads Monetag MultiTag (`https://quge5.com/88/tag.min.js`, data-zone="325033")
 * safely after initial paint for non-VIP public sessions while excluding
 * automated Lighthouse/crawler browsers and admin/auth routes.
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

  useEffect(() => {
    if (isAdFreeUser || isMonetagExcludedRoute(pathname) || isAutomatedAuditBrowser()) {
      unmountMonetagMultitag();
      return;
    }

    if (import.meta.env.MODE === 'test') {
      mountMonetagMultitag();
      return;
    }

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | null = null;
    let timerId: number | null = null;

    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(() => {
        mountMonetagMultitag();
      }, { timeout: 1500 });
    } else {
      timerId = window.setTimeout(() => {
        mountMonetagMultitag();
      }, 800);
    }

    return () => {
      if (idleId !== null && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isAdFreeUser, pathname]);

  return null;
};

export default MonetagMultitag;
