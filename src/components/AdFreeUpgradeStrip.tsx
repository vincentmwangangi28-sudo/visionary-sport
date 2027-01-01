import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { isAutomatedAuditBrowser } from '@/services/adsterraService';
import { isMonetagExcludedRoute } from '@/services/monetagService';

export const UPGRADE_STRIP_VIEWS_KEY = 'predictpro_upgrade_strip_views_v1';
export const UPGRADE_STRIP_DISMISSED_KEY = 'predictpro_upgrade_strip_dismissed_v1';
export const UPGRADE_STRIP_MIN_VIEWS = 2;

const EXTRA_EXCLUDED_PREFIXES = ['/shop', '/checkout'] as const;

export function isUpgradeStripExcludedRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  if (isMonetagExcludedRoute(normalized)) return true;
  return EXTRA_EXCLUDED_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

function readSessionViews(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(UPGRADE_STRIP_VIEWS_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeSessionViews(count: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(UPGRADE_STRIP_VIEWS_KEY, String(Math.floor(count)));
  } catch {
    // ignore restricted storage
  }
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(UPGRADE_STRIP_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Quiet, dismissible Ad-Free Pro Supporter strip shown after 2+ public pageviews
 * in a session. Never blocks content, never shows to paid Pro subscribers, and
 * stays hidden on private, admin, checkout, and automated audit routes.
 */
export const AdFreeUpgradeStrip: React.FC = () => {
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

  const [dismissed, setDismissed] = useState<boolean>(readDismissed);
  const [viewCount, setViewCount] = useState<number>(readSessionViews);
  const lastTrackedPathRef = React.useRef<string>('');

  useEffect(() => {
    if (isAdFreeUser || isUpgradeStripExcludedRoute(pathname) || isAutomatedAuditBrowser()) {
      return;
    }
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    const next = readSessionViews() + 1;
    writeSessionViews(next);
    setViewCount(next);
  }, [pathname, isAdFreeUser]);

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(UPGRADE_STRIP_DISMISSED_KEY, '1');
      } catch {
        // ignore restricted storage
      }
    }
  };

  if (
    dismissed ||
    isAdFreeUser ||
    viewCount < UPGRADE_STRIP_MIN_VIEWS ||
    isUpgradeStripExcludedRoute(pathname) ||
    isAutomatedAuditBrowser()
  ) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Ad-Free Pro Supporter option"
      data-testid="ad-free-upgrade-strip"
      className="fixed bottom-16 md:bottom-4 right-3 left-3 md:left-auto md:max-w-md z-40 rounded-xl border border-border bg-card/95 backdrop-blur-sm shadow-lg px-4 py-3 flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-foreground truncate">
          Prefer PredictPro without ads?
        </p>
        <p className="text-[11px] text-muted-foreground truncate">
          Pro Supporter · $4.99/mo or KES 500/mo
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <Link
          to="/shop"
          className="inline-flex items-center justify-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors whitespace-nowrap"
        >
          View Plans
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss upgrade message"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};

export default AdFreeUpgradeStrip;
