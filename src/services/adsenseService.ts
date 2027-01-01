/**
 * Multi-Network Ad Monetization Configuration Service
 * Active Networks: Adsterra (Site 6285777) + Monetag (Zones 12512790 / 12512698 / 325033) + HilltopAds (juvenilechoice.com / periodic-teacher.com)
 * Google AdSense is disconnected.
 */

export interface AdSenseConfig {
  publisherId: string;
  enabled: boolean;
  testMode: boolean;
  adsterraEnabled: boolean;
  monetagEnabled: boolean;
  monetagVignettesEnabled: boolean;
  monetagMultitagEnabled: boolean;
  monetagInPageEnabled: boolean;
  monetagDirectTagEnabled: boolean;
  monetagVignetteInitialDelaySec: number;
  monetagVignetteOrganicDelaySec: number;
  monetagVignetteCooldownSec: number;
  monetagInPageRotationSec: number;
  hilltopAdsEnabled: boolean;
  hilltopPopEnabled: boolean;
  adsenseReviewMode: boolean;
  sponsorFallbackEnabled: boolean;
  geoDeviceSofteningEnabled: boolean;
  interstitialEnabled: boolean;
  interstitialNavInterval: number;
  interstitialCooldownSec: number;
  configVersion?: number;
  slots: {
    horizontal: string;
    rectangle: string;
    feed: string;
    sticky: string;
  };
}

const STORAGE_KEY = 'predictpro_adsense_config_v1';
const CURRENT_AD_CONFIG_VERSION = 9;
const ADSENSE_CHANGE_EVENT = 'predictpro:adsense-config-changed';

export const DEFAULT_ADSENSE_PUB_ID = '';

export function isValidLiveAdSlot(slot?: string): boolean {
  if (!slot) return false;
  const trimmed = slot.trim();
  return /^\d{6,12}$/.test(trimmed);
}

export const DEFAULT_ADSENSE_CONFIG: AdSenseConfig = {
  publisherId: '',
  enabled: true,
  testMode: false,
  adsterraEnabled: false,
  monetagEnabled: true,
  monetagVignettesEnabled: true,
  monetagMultitagEnabled: true,
  monetagInPageEnabled: false,
  monetagDirectTagEnabled: false,
  monetagVignetteInitialDelaySec: 3,
  monetagVignetteOrganicDelaySec: 5,
  monetagVignetteCooldownSec: 45,
  monetagInPageRotationSec: 60,
  hilltopAdsEnabled: false,
  hilltopPopEnabled: false,
  adsenseReviewMode: false,
  sponsorFallbackEnabled: false,
  geoDeviceSofteningEnabled: false,
  interstitialEnabled: true,
  interstitialNavInterval: 1,
  interstitialCooldownSec: 30,
  configVersion: CURRENT_AD_CONFIG_VERSION,
  slots: {
    horizontal: '32898856',
    rectangle: '32898855',
    feed: '32898854',
    sticky: '32898855',
  },
};

export function getAdSenseConfig(): AdSenseConfig {
  if (typeof window === 'undefined') return DEFAULT_ADSENSE_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_ADSENSE_CONFIG;
    }
    const parsed = JSON.parse(raw);
    const storedSlots = parsed.slots || {};
    const isCurrentVersion = parsed.configVersion === CURRENT_AD_CONFIG_VERSION;
    return {
      ...DEFAULT_ADSENSE_CONFIG,
      ...parsed,
      publisherId: '',
      configVersion: CURRENT_AD_CONFIG_VERSION,
      adsterraEnabled:
        isCurrentVersion && typeof parsed.adsterraEnabled === 'boolean'
          ? parsed.adsterraEnabled
          : false,
      monetagEnabled: typeof parsed.monetagEnabled === 'boolean' ? parsed.monetagEnabled : true,
      monetagVignettesEnabled:
        typeof parsed.monetagVignettesEnabled === 'boolean' ? parsed.monetagVignettesEnabled : true,
      monetagMultitagEnabled:
        typeof parsed.monetagMultitagEnabled === 'boolean' ? parsed.monetagMultitagEnabled : true,
      monetagInPageEnabled:
        isCurrentVersion && typeof parsed.monetagInPageEnabled === 'boolean'
          ? parsed.monetagInPageEnabled
          : false,
      monetagDirectTagEnabled:
        isCurrentVersion && typeof parsed.monetagDirectTagEnabled === 'boolean'
          ? parsed.monetagDirectTagEnabled
          : false,
      monetagVignetteInitialDelaySec:
        isCurrentVersion &&
        typeof parsed.monetagVignetteInitialDelaySec === 'number' &&
        Number.isFinite(parsed.monetagVignetteInitialDelaySec)
          ? Math.min(300, Math.max(0, Math.round(parsed.monetagVignetteInitialDelaySec)))
          : DEFAULT_ADSENSE_CONFIG.monetagVignetteInitialDelaySec,
      monetagVignetteOrganicDelaySec:
        isCurrentVersion &&
        typeof parsed.monetagVignetteOrganicDelaySec === 'number' &&
        Number.isFinite(parsed.monetagVignetteOrganicDelaySec)
          ? Math.min(300, Math.max(0, Math.round(parsed.monetagVignetteOrganicDelaySec)))
          : DEFAULT_ADSENSE_CONFIG.monetagVignetteOrganicDelaySec,
      monetagVignetteCooldownSec:
        isCurrentVersion &&
        typeof parsed.monetagVignetteCooldownSec === 'number' &&
        Number.isFinite(parsed.monetagVignetteCooldownSec)
          ? Math.min(900, Math.max(30, Math.round(parsed.monetagVignetteCooldownSec)))
          : DEFAULT_ADSENSE_CONFIG.monetagVignetteCooldownSec,
      monetagInPageRotationSec:
        typeof parsed.monetagInPageRotationSec === 'number' &&
        Number.isFinite(parsed.monetagInPageRotationSec)
          ? Math.min(600, Math.max(15, Math.round(parsed.monetagInPageRotationSec)))
          : DEFAULT_ADSENSE_CONFIG.monetagInPageRotationSec,
      hilltopAdsEnabled:
        isCurrentVersion && typeof parsed.hilltopAdsEnabled === 'boolean'
          ? parsed.hilltopAdsEnabled
          : false,
      hilltopPopEnabled:
        isCurrentVersion && typeof parsed.hilltopPopEnabled === 'boolean'
          ? parsed.hilltopPopEnabled
          : false,
      adsenseReviewMode:
        typeof parsed.adsenseReviewMode === 'boolean' ? parsed.adsenseReviewMode : false,
      sponsorFallbackEnabled:
        isCurrentVersion && typeof parsed.sponsorFallbackEnabled === 'boolean'
          ? parsed.sponsorFallbackEnabled
          : false,
      geoDeviceSofteningEnabled:
        isCurrentVersion && typeof parsed.geoDeviceSofteningEnabled === 'boolean'
          ? parsed.geoDeviceSofteningEnabled
          : false,
      interstitialEnabled:
        isCurrentVersion && typeof parsed.interstitialEnabled === 'boolean'
          ? parsed.interstitialEnabled
          : true,
      interstitialNavInterval:
        isCurrentVersion &&
        typeof parsed.interstitialNavInterval === 'number' &&
        Number.isFinite(parsed.interstitialNavInterval)
          ? Math.min(10, Math.max(1, Math.round(parsed.interstitialNavInterval)))
          : DEFAULT_ADSENSE_CONFIG.interstitialNavInterval,
      interstitialCooldownSec:
        isCurrentVersion &&
        typeof parsed.interstitialCooldownSec === 'number' &&
        Number.isFinite(parsed.interstitialCooldownSec)
          ? Math.min(600, Math.max(15, Math.round(parsed.interstitialCooldownSec)))
          : DEFAULT_ADSENSE_CONFIG.interstitialCooldownSec,
      slots: {
        horizontal: isValidLiveAdSlot(storedSlots.horizontal)
          ? storedSlots.horizontal
          : DEFAULT_ADSENSE_CONFIG.slots.horizontal,
        rectangle: isValidLiveAdSlot(storedSlots.rectangle)
          ? storedSlots.rectangle
          : DEFAULT_ADSENSE_CONFIG.slots.rectangle,
        feed: isValidLiveAdSlot(storedSlots.feed)
          ? storedSlots.feed
          : DEFAULT_ADSENSE_CONFIG.slots.feed,
        sticky: isValidLiveAdSlot(storedSlots.sticky)
          ? storedSlots.sticky
          : DEFAULT_ADSENSE_CONFIG.slots.sticky,
      },
    };
  } catch {
    return DEFAULT_ADSENSE_CONFIG;
  }
}

export function saveAdSenseConfig(updates: Partial<AdSenseConfig>): AdSenseConfig {
  const current = getAdSenseConfig();
  const next: AdSenseConfig = {
    ...current,
    ...updates,
    publisherId: '',
    configVersion: CURRENT_AD_CONFIG_VERSION,
    slots: {
      ...current.slots,
      ...(updates.slots || {}),
    },
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(ADSENSE_CHANGE_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  }

  return next;
}

export function subscribeAdSenseConfig(callback: (config: AdSenseConfig) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: Event) => {
    const custom = e as CustomEvent<AdSenseConfig>;
    callback(custom.detail || getAdSenseConfig());
  };

  window.addEventListener(ADSENSE_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);

  return () => {
    window.removeEventListener(ADSENSE_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export async function verifyAdsTxtStatus(): Promise<{
  valid: boolean;
  status: number;
  expectedPubId: string;
  foundEntry?: string;
  error?: string;
}> {
  const expected = 'Adsterra 6285777 + Monetag 12512790';
  try {
    const res = await fetch('/ads.txt', { cache: 'no-store' });
    if (!res.ok) {
      return {
        valid: false,
        status: res.status,
        expectedPubId: expected,
        error: `HTTP ${res.status}: /ads.txt could not be fetched.`,
      };
    }

    const text = await res.text();
    const hasAdsterraOrMonetag = text.includes('6285777') || text.includes('12512790');
    const hasGoogle = text.toLowerCase().includes('google.com, pub-');

    if (hasAdsterraOrMonetag && !hasGoogle) {
      return {
        valid: true,
        status: 200,
        expectedPubId: expected,
        foundEntry: 'Adsterra + Monetag active (Google AdSense disconnected)',
      };
    }

    return {
      valid: false,
      status: 200,
      expectedPubId: expected,
      error: 'Legacy Google AdSense record still present or partner declaration missing in /ads.txt.',
    };
  } catch (err: any) {
    return {
      valid: false,
      status: 0,
      expectedPubId: expected,
      error: err?.message || 'Network error fetching /ads.txt',
    };
  }
}
