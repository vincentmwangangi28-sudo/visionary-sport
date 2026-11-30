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

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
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
  }, [location.pathname]);

  return null;
};

export default DeferredBackgroundHooks;
