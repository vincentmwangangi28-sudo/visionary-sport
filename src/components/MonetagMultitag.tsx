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
  getMonetagVignetteSchedule,
  installMonetagNavigationGuard,
  isMonetagExcludedRoute,
  mountMonetagMultitag,
  recordMonetagVignetteMounted,
  resolveActiveMonetagInPageZone,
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
 * Monetag-First Multi-Network Tag Controller
 * Keeps all Monetag formats connected across every public route without colliding scripts:
 * - Immediate on every public page: MultiTag 325033 (`quge5.com`), Push 12557967 (`5gvci.com`),
 *   one rotating In-Page/Tag zone (`12512790` <-> `12557959` on a 60s cooldown), and SW 12512698 (`/sw.js`).
 * - Interval-gated Vignette overlay (`12557973` -> `12557974` -> `12557975`, strictly one at a time):
 *   15s initial dwell for direct/returning visitors (45s on organic search first landing view),
 *   then rotated on a 120s cooldown so ads never spam readers or overlap.
 * - Adsterra and HilltopAds remain cleanly paused unless explicitly re-enabled in Admin.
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
      : recordSessionPageview(pathname);
    const softenIntrusive = shouldSoftenIntrusiveAds({
      ...sessionState,
      isMobile: isBlockedContext ? false : detectIsMobileViewport(),
      isTierOne: isBlockedContext ? false : detectIsTierOneTimezone(),
      geoDeviceSofteningEnabled: adConfig.geoDeviceSofteningEnabled,
    });

    let vignetteTimer: number | null = null;
    let cancelled = false;
    let interactionFired = false;
    let visibilityHandler: (() => void) | null = null;

    const mountScheduledVignette = (zoneId: ReturnType<typeof getMonetagVignetteSchedule>['zoneId']) => {
      if (cancelled) return;
      if (document.visibilityState === 'hidden') {
        if (!visibilityHandler) {
          visibilityHandler = () => {
            if (document.visibilityState === 'visible') {
              document.removeEventListener('visibilitychange', visibilityHandler!);
              visibilityHandler = null;
              mountScheduledVignette(zoneId);
            }
          };
          document.addEventListener('visibilitychange', visibilityHandler);
        }
        return;
      }
      recordMonetagVignetteMounted(zoneId);
      mountMonetagMultitag({
        pathname,
        isAdFree: isAdFreeUser,
        includeVignettes: true,
        includeMultiTag325033: adConfig.monetagMultitagEnabled,
        includeInPageTags: adConfig.monetagInPageEnabled,
        includeDirectTag12557967: adConfig.monetagDirectTagEnabled,
        activeInPageZone: resolveActiveMonetagInPageZone(false),
        activeVignetteZone: zoneId,
      });
    };

    const runMonetagMount = () => {
      if (cancelled || interactionFired) return;
      interactionFired = true;
      const activeInPageZone = resolveActiveMonetagInPageZone(
        true,
        Date.now(),
        adConfig.monetagInPageRotationSec * 1000
      );
      const canShowVignettes = adConfig.monetagVignettesEnabled;

      if (!canShowVignettes) {
        mountMonetagMultitag({
          pathname,
          isAdFree: isAdFreeUser,
          includeVignettes: false,
          includeMultiTag325033: adConfig.monetagMultitagEnabled,
          includeInPageTags: adConfig.monetagInPageEnabled,
          includeDirectTag12557967: adConfig.monetagDirectTagEnabled,
          activeInPageZone,
        });
      } else {
        const schedule = getMonetagVignetteSchedule({
          isOrganicFirstView: sessionState.isOrganicSession && sessionState.pageviews <= 1,
          initialDelayMs: adConfig.monetagVignetteInitialDelaySec * 1000,
          organicDelayMs: adConfig.monetagVignetteOrganicDelaySec * 1000,
          cooldownMs: adConfig.monetagVignetteCooldownSec * 1000,
        });

        const mountVignetteNow = schedule.delayMs === 0;
        mountMonetagMultitag({
          pathname,
          isAdFree: isAdFreeUser,
          includeVignettes: mountVignetteNow,
          includeMultiTag325033: adConfig.monetagMultitagEnabled,
          includeInPageTags: adConfig.monetagInPageEnabled,
          includeDirectTag12557967: adConfig.monetagDirectTagEnabled,
          activeInPageZone,
          activeVignetteZone: schedule.zoneId,
        });

        if (mountVignetteNow) {
          recordMonetagVignetteMounted(schedule.zoneId);
        } else {
          vignetteTimer = window.setTimeout(() => {
            mountScheduledVignette(schedule.zoneId);
          }, schedule.delayMs);
        }
      }
    };

    if (isBlockedContext || !adConfig.monetagEnabled) {
      unmountMonetagMultitag();
    } else {
      runMonetagMount();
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

    return () => {
      cancelled = true;
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
        visibilityHandler = null;
      }
      if (vignetteTimer !== null) {
        window.clearTimeout(vignetteTimer);
      }
    };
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
    adConfig.monetagInPageEnabled,
    adConfig.monetagDirectTagEnabled,
    adConfig.monetagVignetteInitialDelaySec,
    adConfig.monetagVignetteOrganicDelaySec,
    adConfig.monetagVignetteCooldownSec,
    adConfig.monetagInPageRotationSec,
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
