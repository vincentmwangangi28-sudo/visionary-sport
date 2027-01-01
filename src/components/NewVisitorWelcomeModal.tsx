import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  UserPlus,
  PlayCircle,
  Radio,
  Compass,
  Send,
  X,
  ArrowRight,
  ChevronRight,
  Gift,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth, hasKnownAccountOnDevice } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { getAdSenseConfig } from '@/services/adsenseService';
import { triggerMonetagSupportAd } from '@/services/monetagService';
import { Button } from '@/components/ui/button';

export const NEW_VISITOR_POPUP_DELAY_MS = 60_000;
export const NEW_VISITOR_SNOOZE_HOURS = 168; // 7 days
export const NEW_VISITOR_AD_SUPPORT_SNOOZE_HOURS = 24;
export const NEW_VISITOR_STARTED_AT_KEY = 'predictpro_new_visitor_started_at_v1';
export const NEW_VISITOR_DISMISSED_UNTIL_KEY = 'predictpro_new_visitor_dismissed_until_v1';
export const NEW_VISITOR_COMPLETED_KEY = 'predictpro_new_visitor_completed_v1';

const EXCLUDED_ROUTE_PREFIXES = [
  '/auth',
  '/admin',
  '/dashboard',
  '/my-dashboard',
  '/preferences',
  '/privacy',
  '/terms',
  '/cookies',
  '/educational-disclaimer',
  '/responsible-gaming',
  '/adsense-policy-checker',
  '/embed',
];

function isAutomatedBrowserOrTest(): boolean {
  if (typeof process !== 'undefined' && process.env?.VITEST) return true;
  if (typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test') return true;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  return Boolean(
    navigator.webdriver ||
      /Mediapartners-Google|AdsBot-Google|Google-Display-Ads-Bot|Googlebot|bingbot|Baiduspider|YandexBot|DuckDuckBot|Slurp|AhrefsBot|SemrushBot|HeadlessChrome|Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
        navigator.userAgent || ''
      )
  );
}

export function isNewVisitorExcludedRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  return EXCLUDED_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function isNewVisitorPromptSnoozed(nowMs = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(NEW_VISITOR_COMPLETED_KEY) === 'true') {
      return true;
    }
    const rawUntil = window.localStorage.getItem(NEW_VISITOR_DISMISSED_UNTIL_KEY);
    if (!rawUntil) return false;
    const until = Number(rawUntil);
    if (!Number.isFinite(until)) return false;
    if (nowMs < until) return true;
    window.localStorage.removeItem(NEW_VISITOR_DISMISSED_UNTIL_KEY);
  } catch {
    // Ignore restricted storage errors
  }
  return false;
}

export function snoozeNewVisitorPrompt(
  hours: number = NEW_VISITOR_SNOOZE_HOURS,
  nowMs = Date.now()
): void {
  if (typeof window === 'undefined') return;
  try {
    const until = nowMs + Math.max(1, hours) * 3_600_000;
    window.localStorage.setItem(NEW_VISITOR_DISMISSED_UNTIL_KEY, String(until));
  } catch {
    // Ignore restricted storage errors
  }
}

export function ensureNewVisitorStartTime(nowMs = Date.now()): number {
  if (typeof window === 'undefined') return nowMs;
  try {
    const raw = window.localStorage.getItem(NEW_VISITOR_STARTED_AT_KEY);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= nowMs) {
      return parsed;
    }
    window.localStorage.setItem(NEW_VISITOR_STARTED_AT_KEY, String(nowMs));
  } catch {
    // Ignore restricted storage errors
  }
  return nowMs;
}

export function readNewVisitorElapsedMs(nowMs = Date.now()): number {
  const startedAt = ensureNewVisitorStartTime(nowMs);
  return Math.max(0, nowMs - startedAt);
}

function hasCompetingOverlayOpen(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector('[aria-label="Cookie and Privacy Consent Notification"]') ||
      document.querySelector('[data-testid="optional-account-modal"]')
  );
}

export interface NewVisitorWelcomeModalProps {
  /** Overrides automatic 60s timer strictly for unit tests or previews. */
  initialOpen?: boolean;
}

/**
 * Friendly, dismissible 1-minute welcome dialog for new guest visitors.
 * Offers real actions: create a free account, support PredictPro by viewing a live
 * Monetag sponsor ad, or jump directly to popular free football tools & alerts.
 */
export const NewVisitorWelcomeModal: React.FC<NewVisitorWelcomeModalProps> = ({
  initialOpen = false,
}) => {
  const { user, loading: authLoading } = useAuth();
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
  const location = useLocation();
  const [open, setOpen] = useState<boolean>(initialOpen);

  const isExcluded = isNewVisitorExcludedRoute(location.pathname);
  const isReturningMember = Boolean(user) || hasKnownAccountOnDevice();
  const isBotOrTest = !initialOpen && isAutomatedBrowserOrTest();

  // Persist completion once the visitor creates or signs into an account
  useEffect(() => {
    if (user) {
      setOpen(false);
      try {
        window.localStorage.setItem(NEW_VISITOR_COMPLETED_KEY, 'true');
      } catch {
        // Ignore restricted storage errors
      }
    }
  }, [user]);

  // 1-minute continuous active-time countdown across route transitions
  useEffect(() => {
    if (initialOpen || authLoading || isReturningMember || isExcluded || isBotOrTest || open) {
      return;
    }
    if (isNewVisitorPromptSnoozed()) {
      return;
    }

    let timerId: number | null = null;
    let cancelled = false;

    const scheduleCheck = () => {
      if (cancelled) return;
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (isNewVisitorPromptSnoozed()) {
        return;
      }
      const elapsed = readNewVisitorElapsedMs();
      const remaining = Math.max(0, NEW_VISITOR_POPUP_DELAY_MS - elapsed);

      timerId = window.setTimeout(() => {
        if (cancelled || isNewVisitorPromptSnoozed()) return;
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        if (hasCompetingOverlayOpen()) {
          // Retry shortly after cookie notice or sign-in dialog closes
          timerId = window.setTimeout(scheduleCheck, 5_000);
          return;
        }
        setOpen(true);
      }, remaining);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleCheck();
      } else if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    scheduleCheck();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [initialOpen, authLoading, isReturningMember, isExcluded, isBotOrTest, open, location.pathname]);

  const handleDismiss = useCallback((hours = NEW_VISITOR_SNOOZE_HOURS) => {
    snoozeNewVisitorPrompt(hours);
    setOpen(false);
  }, []);

  // Escape key dismissal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleDismiss]);

  const handleCreateAccount = () => {
    snoozeNewVisitorPrompt(NEW_VISITOR_SNOOZE_HOURS);
    setOpen(false);
    window.dispatchEvent(new CustomEvent('open-first-visit-signup'));
  };

  const handleWatchSponsorAd = () => {
    snoozeNewVisitorPrompt(NEW_VISITOR_AD_SUPPORT_SNOOZE_HOURS);
    setOpen(false);

    const adConfig = getAdSenseConfig();
    if (!adConfig.enabled || !adConfig.monetagEnabled || adConfig.testMode || adConfig.adsenseReviewMode) {
      toast.info('Sponsor ads are currently paused — enjoy PredictPro freely!');
      return;
    }

    const result = triggerMonetagSupportAd({
      pathname: location.pathname,
      isAdFree: isAdFreeUser,
    });

    if (result.triggered) {
      toast.success('Thanks for supporting PredictPro!', {
        description: 'A Monetag sponsor ad has been queued to keep match stats and tools free.',
      });
    } else if (result.reason === 'blocked_context') {
      toast.info('Thanks for supporting PredictPro!', {
        description: 'Sponsor ads appear on public pages on the live site (outside previews).',
      });
    } else {
      toast.info('Sponsor ad could not load right now — feel free to keep browsing.');
    }
  };

  if (authLoading || user || isExcluded || isBotOrTest || !open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-visitor-welcome-title"
      data-testid="new-visitor-welcome-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleDismiss();
        }
      }}
      className="fixed inset-0 z-[9990] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-in motion-safe:fade-in duration-200"
    >
      <div className="w-full max-w-[460px] rounded-2xl border border-border bg-background text-foreground shadow-2xl overflow-hidden my-auto relative">
        <button
          type="button"
          onClick={() => handleDismiss()}
          aria-label="Close welcome dialog"
          className="absolute top-4 right-4 h-9 w-9 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="px-6 pt-6 pb-5 pr-14 border-b border-border/70">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            PredictPro Intelligence <span aria-hidden="true">·</span> Free Access
          </p>
          <h2
            id="new-visitor-welcome-title"
            className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance leading-tight"
          >
            Choose how you want to continue
          </h2>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            You have been exploring PredictPro for a minute. Create a free account to sync your
            clubs and alerts, view a sponsor ad to support the site, or jump to more tools.
          </p>
        </div>

        {/* Primary Choices */}
        <div className="p-6 space-y-3">
          <Button
            type="button"
            onClick={handleCreateAccount}
            data-testid="welcome-create-account-btn"
            className="w-full h-11 px-4 justify-between text-sm font-semibold cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
              <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Create Free Account
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Button>

          {!isAdFreeUser && (
            <Button
              type="button"
              variant="outline"
              onClick={handleWatchSponsorAd}
              data-testid="welcome-watch-ad-btn"
              className="w-full h-11 px-4 justify-between text-sm font-medium border-border hover:bg-muted cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                <PlayCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                View a Sponsor Ad (Support Us)
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Button>
          )}

          {/* More Free Options */}
          <div className="pt-4 mt-2 border-t border-border/70">
            <p className="text-xs font-medium text-muted-foreground mb-2">More ways to explore</p>
            <div className="divide-y divide-border/60">
              <Link
                to="/live"
                onClick={() => handleDismiss(NEW_VISITOR_SNOOZE_HOURS)}
                className="flex items-center justify-between min-h-[44px] py-2 text-sm text-foreground hover:text-primary transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Radio className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
                  <span>Live Match Centre &amp; Scores</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              </Link>

              <Link
                to="/football-explorer"
                onClick={() => handleDismiss(NEW_VISITOR_SNOOZE_HOURS)}
                className="flex items-center justify-between min-h-[44px] py-2 text-sm text-foreground hover:text-primary transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Compass className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
                  <span>Explore Leagues &amp; xG Tables</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              </Link>

              <a
                href="https://t.me/predictproAi?start=web_welcome_popup"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleDismiss(NEW_VISITOR_SNOOZE_HOURS)}
                className="flex items-center justify-between min-h-[44px] py-2 text-sm text-foreground hover:text-primary transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Send className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
                  <span>Join Matchday Telegram Alerts</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              </a>

              <Link
                to="/directory"
                onClick={() => handleDismiss(NEW_VISITOR_SNOOZE_HOURS)}
                className="flex items-center justify-between min-h-[44px] py-2 text-sm text-foreground hover:text-primary transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Gift className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
                  <span>Browse All 115+ Leagues &amp; Markets</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Footer Dismiss */}
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/70 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={handleCreateAccount}
              className="hover:text-foreground underline-offset-4 hover:underline whitespace-nowrap min-h-[36px] cursor-pointer"
            >
              Already have an account? Sign in
            </button>
            <button
              type="button"
              onClick={() => handleDismiss()}
              data-testid="welcome-continue-browsing-btn"
              className="font-medium text-foreground hover:text-primary whitespace-nowrap min-h-[36px] cursor-pointer"
            >
              Continue browsing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewVisitorWelcomeModal;
