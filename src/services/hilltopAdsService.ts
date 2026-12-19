import {
  hardenAdContainerElement,
  isAutomatedAuditBrowser,
  isEmbeddedPreviewHost,
} from '@/services/adsterraService';
import { isMonetagExcludedRoute } from '@/services/monetagService';

/**
 * HilltopAds Publisher Integration Service
 * Website: https://www.predictpro.guru/
 *
 * Verification:
 * - Meta Tag: <meta name="ba1feaea770b61b9f281fb7ff5743c0936ce0c8e" content="ba1feaea770b61b9f281fb7ff5743c0936ce0c8e" />
 * - Verification File: /ba1feaea770b61b9f281.txt
 *
 * Connected Placements:
 * - 4 Asynchronous Zone Scripts on `juvenilechoice.com`
 * - Direct Smart Link (`troubled-entertainment.com`) rendered with `target="_blank" rel="noopener noreferrer sponsored"`
 * - Anti-AdBlock Pop Runtime (`/hilltop-pop.js` backed by `periodic-teacher.com` & `ptekuwiny.pro`)
 *   configured with `newTab: true`, `under: false`, `onlyClickable: true`, and `ignoreTo` selectors
 *   so PredictPro navigation, forms, and primary UI buttons are never disrupted.
 */

export interface HilltopZoneScript {
  readonly id: string;
  readonly settingsKey: 'lyqre' | 'mfcvvrc' | 'ecrls' | 'ibcrhgh';
  readonly src: string;
}

export const HILLTOPADS_META_NAME = 'ba1feaea770b61b9f281fb7ff5743c0936ce0c8e';
export const HILLTOPADS_META_CONTENT = 'ba1feaea770b61b9f281fb7ff5743c0936ce0c8e';
export const HILLTOPADS_VERIFICATION_TXT_PATH = '/ba1feaea770b61b9f281.txt';

export const HILLTOPADS_ZONE_SCRIPTS: readonly HilltopZoneScript[] = [
  {
    id: 'predictpro-hilltop-zone-1',
    settingsKey: 'lyqre',
    src: 'https://juvenilechoice.com/bmXFV.std_G/lY0AYkW-cs/neMm/9ru/Z/UMl/kzP/TQcR3NN/DEkw1/NejIUatRN/z/cD0rOvT/Un2nOaQx',
  },
  {
    id: 'predictpro-hilltop-zone-2',
    settingsKey: 'mfcvvrc',
    src: 'https://juvenilechoice.com/b/XBVcs.dJGKlk0/YiW/cy/neom/9FuHZMUZllkaPxTLcG3/NMDPkr1FO/TpM/t_Ndz-cu0XO/TaUN5pNnwr',
  },
  {
    id: 'predictpro-hilltop-zone-3',
    settingsKey: 'ecrls',
    src: 'https://juvenilechoice.com/bRX.Visdd/GTlM0kYYWHcB/Xe/mO9Zu/ZhUllxk-PAT/cr3-NJDQkO2aNEDAEXtRNtzLcv0WOgT/YL0CNPQS',
  },
  {
    id: 'predictpro-hilltop-zone-4',
    settingsKey: 'ibcrhgh',
    src: 'https://juvenilechoice.com/bZXVVts.d/G/lm0oYtWUcw/OegmB9euwZAUrlikoPGToc/3JNVDfk/2/N_jEUut/N/zjc/0MO/TeYn2/OXQo',
  },
] as const;

export const HILLTOPADS_DIRECT_LINK_URL =
  'https://troubled-entertainment.com/d.mEFAzgdRG/NZv/ZbGwUq/xe_mj9yuuZ/U/ljkVPiTbct3DN/DpkU2WOIDmEbt_NTzDcK0OOSTyYV4bNeQu';

export const HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID = 'predictpro-hilltop-anti-adblock';
export const HILLTOPADS_ANTI_ADBLOCK_RUNTIME_URL = '/hilltop-pop.js';

export const HILLTOPADS_ANTI_ADBLOCK_CONFIG = {
  scriptSrc:
    'https://periodic-teacher.com/c-D.9E6VbD2F5mlLSVWtQ/9rNDzEcZ0VOlTMUX0fN/SW0S3/NLz/QQ5dN/TkQH5p',
  windowUrl:
    'https://periodic-teacher.com/bQ3/V.0qPN3QplvTbzmvV/JxZzDR0p3wNvz/QH5ANkTHQb1zLuT-cL3iNDDekf1eNdDPk/mjccnDNwygYhz/0hxcc/3sRxwL',
  errorReportDomain: 'ptekuwiny.pro',
  freq: {
    qty: 5,
    period: 3600,
    scheme: 'time',
    distance: 20,
    context: 'domain',
  },
  misc: {
    newTab: true,
    under: false,
    coverTags: 'iframe',
  },
  onlyClickable: true,
} as const;

export const HILLTOPADS_SCRIPT_ORIGINS = [
  'https://juvenilechoice.com',
  'https://troubled-entertainment.com',
  'https://periodic-teacher.com',
  'https://ptekuwiny.pro',
  'https://phoroglopsu.com',
] as const;

const HILLTOP_POP_EXCLUDED_PATH_PREFIXES = [
  '/live',
  '/match-centre',
  '/accumulator-builder',
  '/bet-builder',
  '/slip-generator',
  '/shop',
  '/checkout',
  '/bankroll',
  '/alert-center',
  '/preferences',
  '/dashboard',
  '/my-dashboard',
  '/admin',
  '/auth',
  '/adsense-policy-checker',
] as const;

export function isHilltopPopExcludedRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  return HILLTOP_POP_EXCLUDED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export interface MountHilltopAdsOptions {
  pathname?: string;
  isAdFree?: boolean;
  includeAntiAdblockPop?: boolean;
}

type ScriptWithSettings = HTMLScriptElement & {
  settings?: Record<string, unknown>;
};

function injectHilltopScript(
  id: string,
  src: string,
  target: HTMLElement,
  settings?: Record<string, unknown>
): void {
  const existing = document.getElementById(id) as ScriptWithSettings | null;
  if (existing && (existing.src === src || existing.getAttribute('src') === src)) {
    return;
  }
  if (existing) {
    existing.remove();
  }

  const script = document.createElement('script') as ScriptWithSettings;
  script.id = id;
  script.async = true;
  script.referrerPolicy = 'no-referrer-when-downgrade';
  script.dataset.cfasync = 'false';
  if (settings) {
    script.settings = settings;
  }
  script.src = src;
  script.onerror = () => {
    // Non-blocking: ad blockers or offline mode must never interrupt app execution
  };
  target.appendChild(script);
}

export function unmountHilltopAdsTags(): void {
  if (typeof document === 'undefined') return;
  for (const zone of HILLTOPADS_ZONE_SCRIPTS) {
    const existing = document.getElementById(zone.id);
    if (existing) {
      existing.remove();
    }
  }
  const popScript = document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID);
  if (popScript) {
    popScript.remove();
  }
}

export function mountHilltopAdsTags(options?: MountHilltopAdsOptions): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const pathname = options?.pathname ?? window.location?.pathname ?? '/';
  if (
    options?.isAdFree ||
    isAutomatedAuditBrowser() ||
    isEmbeddedPreviewHost() ||
    isMonetagExcludedRoute(pathname)
  ) {
    unmountHilltopAdsTags();
    return false;
  }

  const target = [document.documentElement, document.body].filter(Boolean).pop() as
    | HTMLElement
    | undefined;
  if (!target) {
    return false;
  }

  for (const zone of HILLTOPADS_ZONE_SCRIPTS) {
    injectHilltopScript(zone.id, zone.src, target, {});
  }

  const shouldMountPop =
    (options?.includeAntiAdblockPop ?? true) && !isHilltopPopExcludedRoute(pathname);
  if (shouldMountPop) {
    injectHilltopScript(
      HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID,
      HILLTOPADS_ANTI_ADBLOCK_RUNTIME_URL,
      target
    );
  } else {
    const existingPop = document.getElementById(HILLTOPADS_ANTI_ADBLOCK_SCRIPT_ID);
    if (existingPop) {
      existingPop.remove();
    }
  }

  if (document.body) {
    const appRoot = document.getElementById('root');
    Array.from(document.body.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      if (child === appRoot || child.id === 'root') return;
      if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE' || child.tagName === 'NOSCRIPT') {
        return;
      }
      hardenAdContainerElement(child);
    });
  }

  return true;
}
