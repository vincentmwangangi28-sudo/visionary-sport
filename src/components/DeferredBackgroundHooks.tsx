import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAutoIndexing } from '@/hooks/useAutoIndexing';
import { useGeminiDailyCron } from '@/hooks/useGeminiDailyCron';
import { useMatchSync } from '@/hooks/useMatchSync';
import { useGlobalTelegramAutomation } from '@/hooks/useTelegramAlerts';
import { useSiteKeepalive } from '@/hooks/useSiteKeepalive';
import {
  startGlobalRealtimePresence,
  syncTelemetryHeartbeatToSupabase,
  updateRealtimePresenceRoute,
} from '@/services/realUserTelemetryService';

export const DeferredBackgroundHooks: React.FC = () => {
  const location = useLocation();

  useAutoIndexing();
  useGeminiDailyCron();
  useMatchSync();
  useGlobalTelegramAutomation();
  useSiteKeepalive();

  const isAutomatedOrOffline =
    typeof navigator !== 'undefined' &&
    (navigator.onLine === false ||
      Boolean(navigator.webdriver) ||
      /HeadlessChrome|Lighthouse|Chrome-Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
        navigator.userAgent || ''
      ));

  useEffect(() => {
    if (isAutomatedOrOffline) return;
    let cleanup: (() => void) | undefined;
    let active = true;

    startGlobalRealtimePresence()
      .then((unsub) => {
        if (active) {
          cleanup = unsub;
        } else {
          unsub();
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      cleanup?.();
    };
  }, [isAutomatedOrOffline]);

  useEffect(() => {
    if (typeof window === 'undefined' || isAutomatedOrOffline) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const runSync = () => {
      updateRealtimePresenceRoute(location.pathname).catch(() => {});
      syncTelemetryHeartbeatToSupabase({ route: location.pathname }).catch(() => {});
    };

    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(runSync, { timeout: 2500 });
      return () => {
        w.cancelIdleCallback?.(id);
      };
    }

    const timer = window.setTimeout(runSync, 900);
    return () => window.clearTimeout(timer);
  }, [location.pathname, isAutomatedOrOffline]);

  return null;
};

export default DeferredBackgroundHooks;
