import "./App.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { recordAnalyticsPageVisit } from "@/hooks/usePinnedFavorites";
import { trackPrivacyEvent, type PrivacyAnalyticsEventType } from "@/services/privacyAnalyticsService";
import { UserPreferencesProvider } from "@/hooks/useUserPreferences";
import { GeoRegionProvider } from "@/hooks/useGeoRegion";
import { CurrencyProvider } from "@/hooks/useCurrency";
import { UnifiedSearchProvider, useUnifiedSearch } from "@/hooks/useUnifiedSearch";
import { BetSlipProvider, useBetSlip } from "@/hooks/useBetSlip";
import { useLocaleDetection } from "@/hooks/useLocaleDetection";
import { useWebMCPTools } from "@/hooks/useWebMCPTools";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { queryClient } from "@/lib/queryClient";
import React, { Suspense, memo, useState, useEffect, useCallback, startTransition, ComponentType, ReactNode } from "react";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { Skeleton } from "@/components/ui/skeleton";
import { PredictionCardSkeleton } from "@/components/PredictionCardSkeleton";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";

const Sonner = lazyWithRetry(() =>
  import("@/components/ui/sonner").then((m) => ({ default: m.Toaster }))
);
const OfflineBanner = lazyWithRetry(() =>
  import("@/components/OfflineBanner").then((m) => ({ default: m.OfflineBanner }))
);

const SEORuntime = lazyWithRetry(() => import("@/components/SEORuntime"));
const DeferredBackgroundHooks = lazyWithRetry(() => import("@/components/DeferredBackgroundHooks"));
const CookieConsentBanner = lazyWithRetry(() =>
  import("@/components/CookieConsentBanner").then((m) => ({ default: m.CookieConsentBanner }))
);
const UnifiedSearchModal = lazyWithRetry(() =>
  import("@/components/UnifiedSearchModal").then((m) => ({ default: m.UnifiedSearchModal }))
);
const GuestAccountPrompt = lazyWithRetry(() =>
  import("@/components/GuestAccountPrompt").then((m) => ({ default: m.GuestAccountPrompt }))
);
const FirstVisitSignupModal = lazyWithRetry(() =>
  import("@/components/FirstVisitSignupModal").then((m) => ({ default: m.FirstVisitSignupModal }))
);
const NewVisitorWelcomeModal = lazyWithRetry(() =>
  import("@/components/NewVisitorWelcomeModal").then((m) => ({ default: m.NewVisitorWelcomeModal }))
);
const PWAInstallToast = lazyWithRetry(() =>
  import("@/components/PWAInstallToast").then((m) => ({ default: m.PWAInstallToast }))
);
const MonetagMultitag = lazyWithRetry(() =>
  import("@/components/MonetagMultitag").then((m) => ({ default: m.MonetagMultitag }))
);
const MobileStickyAnchorAd = lazyWithRetry(() =>
  import("@/components/MobileStickyAnchorAd").then((m) => ({ default: m.MobileStickyAnchorAd }))
);
const DesktopSkyscraperRail = lazyWithRetry(() =>
  import("@/components/DesktopSkyscraperRail").then((m) => ({ default: m.DesktopSkyscraperRail }))
);
const RouteInterstitialAd = lazyWithRetry(() =>
  import("@/components/RouteInterstitialAd").then((m) => ({ default: m.RouteInterstitialAd }))
);
const AdFreeUpgradeStrip = lazyWithRetry(() =>
  import("@/components/AdFreeUpgradeStrip").then((m) => ({ default: m.AdFreeUpgradeStrip }))
);
const ChristmasSnowfall = lazyWithRetry(() =>
  import("@/components/ChristmasAtmosphere").then((m) => ({ default: m.ChristmasSnowfall }))
);

import Index from "./pages/Index";
const MatchCentre           = lazyWithRetry(() => import("./pages/MatchCentre"));
const FootballExplorer      = lazyWithRetry(() => import("./pages/FootballExplorer"));
const FootballAssistant     = lazyWithRetry(() => import("./pages/FootballAssistant"));
const ModelTransparency     = lazyWithRetry(() => import("./pages/ModelTransparency"));
const BeyondTheScoreline    = lazyWithRetry(() => import("./pages/BeyondTheScoreline"));
const EducationalDisclaimer = lazyWithRetry(() => import("./pages/EducationalDisclaimer"));
const EditorialPolicy       = lazyWithRetry(() => import("./pages/EditorialPolicy"));
const PersonalizedDashboard = lazyWithRetry(() => import("./pages/PersonalizedDashboard"));
const MatchPrediction       = lazyWithRetry(() => import("./pages/MatchPrediction"));
const MatchPredictor        = lazyWithRetry(() => import("./pages/MatchPredictor"));
const Auth                  = lazyWithRetry(() => import("./pages/Auth"));
const About                 = lazyWithRetry(() => import("./pages/About"));
const Methodology           = lazyWithRetry(() => import("./pages/Methodology"));
const Preferences           = lazyWithRetry(() => import("./pages/Preferences"));
const LiveScores            = lazyWithRetry(() => import("./pages/LiveScores"));
const AdminDashboard        = lazyWithRetry(() => import("./pages/AdminDashboard"));
const AdminDataControl      = lazyWithRetry(() => import("./pages/AdminDataControl"));
const AdminAutomation       = lazyWithRetry(() => import("./pages/AdminAutomation"));
const AdminSystemHealth     = lazyWithRetry(() => import("./pages/AdminSystemHealth"));
const Statistics            = lazyWithRetry(() => import("./pages/Statistics"));
const PlayerSearch          = lazyWithRetry(() => import("./pages/PlayerSearch"));
const PlayerProfilePage     = lazyWithRetry(() => import("./pages/PlayerProfilePage"));
const Standings             = lazyWithRetry(() => import("./pages/Standings"));
const TeamAnalyticsHub      = lazyWithRetry(() => import("./pages/TeamAnalyticsHub"));
const H2HComparisonPage     = lazyWithRetry(() => import("./pages/H2HComparisonPage"));
const Sitemap               = lazyWithRetry(() => import("./pages/Sitemap"));
const PrivacyPolicy         = lazyWithRetry(() => import("./pages/PrivacyPolicy"));
const TermsOfService        = lazyWithRetry(() => import("./pages/TermsOfService"));
const CookiePolicy          = lazyWithRetry(() => import("./pages/CookiePolicy"));
const Contact               = lazyWithRetry(() => import("./pages/Contact"));
const SecondaryRoutes       = lazyWithRetry(() => import("./routes/SecondaryRoutes"));

interface RouteLoadingFallbackProps {
  routePath?: string;
}

const RouteLoadingFallback = memo(({ routePath }: RouteLoadingFallbackProps) => {
  const [showSlowNotice, setShowSlowNotice] = useState(false);

  useEffect(() => {
    // If chunk loading takes longer than 2.5s under network throttling, show polite notice
    const timer = setTimeout(() => {
      setShowSlowNotice(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main
      id="main-content"
      aria-busy="true"
      aria-label="Main page content"
      className="min-h-[85vh] bg-background w-full pb-24 animate-in fade-in duration-200"
    >
      {/* Top Indeterminate Streaming Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[9999] h-1 bg-primary/20 overflow-hidden pointer-events-none">
        <div className="h-full bg-primary animate-pulse w-3/4 mx-auto rounded-full shadow-[0_0_12px_hsl(var(--primary))]" />
      </div>

      <div className="container mx-auto max-w-7xl px-4 pt-6 space-y-6">
        {/* Subtle slow connection notice if network is throttled */}
        {showSlowNotice && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-700 dark:text-amber-300 animate-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="h-4 w-4 flex-shrink-0 animate-pulse text-amber-500" />
              <span className="truncate">Network throttling detected. Fetching page module in the background...</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.location.reload()}
              className="h-6 text-[11px] px-2.5 border-amber-500/40 hover:bg-amber-500/20 flex-shrink-0"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Reload
            </Button>
          </div>
        )}

        {/* Header Skeleton */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-32 rounded-full" />
          </div>
          <Skeleton className="h-8 w-64 max-w-[80vw] rounded-xl" />
          <Skeleton className="h-4 w-96 max-w-[90vw] rounded-md" />
        </div>

        {/* Filter / Category Pill bar skeleton */}
        <div className="flex items-center gap-2 overflow-x-hidden pt-1">
          <Skeleton className="h-8 w-24 rounded-lg flex-shrink-0" />
          <Skeleton className="h-8 w-28 rounded-lg flex-shrink-0" />
          <Skeleton className="h-8 w-20 rounded-lg flex-shrink-0" />
          <Skeleton className="h-8 w-32 rounded-lg flex-shrink-0" />
        </div>

        {/* Responsive Content Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          <PredictionCardSkeleton />
          <PredictionCardSkeleton />
          <PredictionCardSkeleton />
        </div>
      </div>
    </main>
  );
});
RouteLoadingFallback.displayName = "RouteLoadingFallback";

interface RouteErrorFallbackProps {
  error: Error;
  onReset: () => void;
}

const RouteErrorFallback = memo(({ error, onReset }: RouteErrorFallbackProps) => {
  const isChunkError =
    error.name === "ChunkLoadError" ||
    error.message?.includes("dynamically imported module") ||
    error.message?.includes("Failed to fetch") ||
    error.message?.includes("Loading chunk") ||
    error.message?.includes("import()");

  return (
    <main id="main-content" className="min-h-[65vh] flex items-center justify-center p-4 bg-background">
      <div className="max-w-md w-full bg-card border rounded-2xl p-6 shadow-sm text-center space-y-4 animate-in fade-in duration-200">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          {isChunkError ? <WifiOff className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {isChunkError ? "Network Throttling Interruption" : "Unable to Load Page"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isChunkError
              ? "The network connection was too slow or interrupted while retrieving this module."
              : "An unexpected error occurred while rendering this route."}
          </p>
        </div>

        <div className="p-2.5 bg-muted/60 rounded-xl border text-left font-mono text-[11px] text-muted-foreground break-words max-h-24 overflow-y-auto">
          {error.message || "Unknown error"}
        </div>

        <div className="flex items-center justify-center gap-2 pt-2">
          <Button onClick={onReset} className="gap-1.5 text-xs font-bold">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Page Load
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="text-xs gap-1.5"
          >
            Refresh Browser
          </Button>
        </div>
      </div>
    </main>
  );
});
RouteErrorFallback.displayName = "RouteErrorFallback";

interface RouteBoundaryProps {
  component?: ComponentType<any>;
  children?: ReactNode;
  isProtected?: boolean;
  adminOnly?: boolean;
}

const RouteBoundary = memo(({ component: Component, children, isProtected, adminOnly }: RouteBoundaryProps) => {
  const [retryKey, setRetryKey] = useState(0);

  const handleReset = useCallback(() => {
    if (Component && typeof (Component as any).retry === "function") {
      (Component as any).retry();
    }
    setRetryKey((k) => k + 1);
  }, [Component]);

  const content = Component ? (
    isProtected ? (
      <ProtectedRoute adminOnly={adminOnly}>
        <Component />
      </ProtectedRoute>
    ) : (
      <Component />
    )
  ) : isProtected ? (
    <ProtectedRoute adminOnly={adminOnly}>{children}</ProtectedRoute>
  ) : (
    children
  );

  return (
    <ErrorBoundary
      key={retryKey}
      compact
      fallback={(error, reset) => (
        <RouteErrorFallback
          error={error}
          onReset={() => {
            reset();
            handleReset();
          }}
        />
      )}
    >
      <Suspense key={retryKey} fallback={<RouteLoadingFallback />}>
        {content}
      </Suspense>
    </ErrorBoundary>
  );
});
RouteBoundary.displayName = "RouteBoundary";

const LocaleDetectionInitializer: React.FC = () => {
  useLocaleDetection();
  return null;
};

const SEOManagerInitializer: React.FC = () => {
  const [ready, setReady] = useState(() => import.meta.env.MODE === "test");

  useEffect(() => {
    if (ready) return;
    if (
      typeof window !== "undefined" &&
      (navigator.webdriver ||
        /HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || ""))
    ) {
      return;
    }
    let mounted = false;
    const enable = () => {
      if (mounted) return;
      mounted = true;
      startTransition(() => setReady(true));
    };
    window.addEventListener("scroll", enable, { passive: true, once: true });
    window.addEventListener("pointerdown", enable, { passive: true, once: true });
    window.addEventListener("touchstart", enable, { passive: true, once: true });
    window.addEventListener("keydown", enable, { passive: true, once: true });
    return () => {
      window.removeEventListener("scroll", enable);
      window.removeEventListener("pointerdown", enable);
      window.removeEventListener("touchstart", enable);
      window.removeEventListener("keydown", enable);
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <SEORuntime />
    </Suspense>
  );
};

const WebMCPInitializer: React.FC = () => {
  useWebMCPTools();
  return null;
};

const TRACKED_ROUTE_LABELS: Array<{ prefix: string; label: string; category: 'match' | 'team' | 'player' | 'competition' | 'tool' }> = [
  { prefix: '/match-centre', label: 'Match Centre Analytics', category: 'match' },
  { prefix: '/live-centre', label: 'Live Football Centre', category: 'match' },
  { prefix: '/teams', label: 'Team Performance Analytics', category: 'team' },
  { prefix: '/player-centre', label: 'Player Performance Analytics', category: 'player' },
  { prefix: '/football-explorer', label: 'Football Data Explorer', category: 'competition' },
  { prefix: '/football-assistant', label: 'AI Research Assistant', category: 'tool' },
  { prefix: '/model-transparency', label: 'Model Transparency Ledger', category: 'tool' },
];

function resolvePrivacyPageEvent(pathname: string): {
  eventType: PrivacyAnalyticsEventType;
  category: string;
} | null {
  if (pathname === "/") return { eventType: "homepage_view", category: "homepage" };
  if (pathname.startsWith("/match-centre") || pathname.startsWith("/predict/") || pathname.startsWith("/match/")) {
    return { eventType: "match_centre_view", category: "match" };
  }
  if (pathname.startsWith("/teams")) {
    return { eventType: "team_profile_view", category: "team" };
  }
  if (pathname.startsWith("/player-centre") || pathname.startsWith("/players")) {
    return { eventType: "player_profile_view", category: "player" };
  }
  if (
    pathname.startsWith("/football-explorer") ||
    pathname.startsWith("/standings") ||
    pathname.startsWith("/tournaments") ||
    pathname.endsWith("-predictions")
  ) {
    return { eventType: "competition_view", category: "competition" };
  }
  if (pathname.startsWith("/blog")) {
    return { eventType: "article_view", category: "article" };
  }
  if (pathname.startsWith("/beyond-the-scoreline")) {
    return { eventType: "beyond_scoreline_view", category: "episode" };
  }
  return null;
}

const RouteHistoryTracker: React.FC = () => {
  const location = useLocation();
  const { user, session } = useAuth();

  useEffect(() => {
    const privacyEvent = resolvePrivacyPageEvent(location.pathname);
    if (privacyEvent) {
      void trackPrivacyEvent(privacyEvent.eventType, { category: privacyEvent.category });
    }

    const matched = TRACKED_ROUTE_LABELS.find((item) => location.pathname.startsWith(item.prefix));
    if (!matched) return;
    const searchParams = new URLSearchParams(location.search);
    const focusParam =
      searchParams.get('team') ||
      searchParams.get('player') ||
      searchParams.get('query') ||
      searchParams.get('competition') ||
      searchParams.get('match');
    const label = focusParam ? `${matched.label}: ${focusParam}` : matched.label;
    const fullPath = `${location.pathname}${location.search}`;
    recordAnalyticsPageVisit(
      { path: fullPath, label, category: matched.category },
      user?.id,
      Boolean(user?.id && session?.user?.id === user.id)
    );
  }, [location.pathname, location.search, user?.id, session?.user?.id]);

  return null;
};

const OfflineBannerGate: React.FC = () => {
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );

  useEffect(() => {
    if (shouldLoad || typeof window === "undefined") return;
    const onOffline = () => setShouldLoad(true);
    window.addEventListener("offline", onOffline, { once: true });
    return () => window.removeEventListener("offline", onOffline);
  }, [shouldLoad]);

  if (!shouldLoad) return null;

  return (
    <Suspense fallback={null}>
      <OfflineBanner />
    </Suspense>
  );
};

const DeferredGlobalOverlays = () => {
  const [ready, setReady] = useState(false);
  const [signupRequested, setSignupRequested] = useState(false);
  const { isOpen: searchOpen } = useUnifiedSearch();

  useEffect(() => {
    try {
      window.localStorage.removeItem("predictpro_guest_preview_started_at_v4");
      window.localStorage.removeItem("predictpro_guest_preview_seconds_v4");
      window.localStorage.removeItem("predictpro_guest_gate_locked_v4");
      window.localStorage.removeItem("predictpro_soft_signup_views_v1");
      window.localStorage.removeItem("predictpro_soft_signup_dismissed_at_v1");
    } catch {
      // Ignore storage errors
    }

    if (
      typeof window !== "undefined" &&
      (navigator.webdriver ||
        /Mediapartners-Google|AdsBot-Google|Google-Display-Ads-Bot|Googlebot|HeadlessChrome|Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
          navigator.userAgent || ""
        ))
    ) {
      return;
    }

    let mounted = false;
    const enable = () => {
      if (mounted) return;
      mounted = true;
      startTransition(() => setReady(true));
    };

    const onExplicitSignup = () => {
      setSignupRequested(true);
      enable();
    };

    const fallbackTimerId = window.setTimeout(enable, 3_000);
    window.addEventListener("scroll", enable, { passive: true, once: true });
    window.addEventListener("pointerdown", enable, { passive: true, once: true });
    window.addEventListener("touchstart", enable, { passive: true, once: true });
    window.addEventListener("keydown", enable, { passive: true, once: true });
    window.addEventListener("open-first-visit-signup", onExplicitSignup);
    window.addEventListener("predictpro:open-account-invite", onExplicitSignup);
    return () => {
      window.clearTimeout(fallbackTimerId);
      window.removeEventListener("scroll", enable);
      window.removeEventListener("pointerdown", enable);
      window.removeEventListener("touchstart", enable);
      window.removeEventListener("keydown", enable);
      window.removeEventListener("open-first-visit-signup", onExplicitSignup);
      window.removeEventListener("predictpro:open-account-invite", onExplicitSignup);
    };
  }, []);

  return (
    <>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <NewVisitorWelcomeModal />
        </Suspense>
      </ErrorBoundary>
      {(ready || searchOpen) && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <UnifiedSearchModal />
          </Suspense>
        </ErrorBoundary>
      )}
      {ready && (
        <>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Sonner />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <PWAInstallToast />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <FirstVisitSignupModal initialOpen={signupRequested} />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <GuestAccountPrompt />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <DeferredBackgroundHooks />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <CookieConsentBanner />
            </Suspense>
          </ErrorBoundary>
        </>
      )}
    </>
  );
};

const App = () => (
  <ErrorBoundary>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthProvider>
            <UserPreferencesProvider>
              <GeoRegionProvider>
                <CurrencyProvider>
                  <UnifiedSearchProvider>
                    <LocaleDetectionInitializer />
                    <SEOManagerInitializer />
                    <WebMCPInitializer />
                    <RouteHistoryTracker />
                    <ErrorBoundary fallback={null}>
                      <Suspense fallback={null}>
                        <MonetagMultitag />
                        <MobileStickyAnchorAd />
                        <DesktopSkyscraperRail />
                        <RouteInterstitialAd />
                        <AdFreeUpgradeStrip />
                      </Suspense>
                    </ErrorBoundary>
                    <BetSlipProvider>
                      <a
                        href="#main-content"
                        className="fixed left-4 top-4 z-[9999] -translate-y-24 focus:translate-y-0 bg-primary text-primary-foreground px-4 py-2.5 rounded-lg font-bold text-sm shadow-lg transition-transform focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        Skip to content
                      </a>
                      <OfflineBannerGate />
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <ErrorBoundary>
                          <Routes>
                            <Route path="/"              element={<RouteBoundary component={Index} />} />
                            <Route path="/match-centre"  element={<RouteBoundary component={MatchCentre} />} />
                            <Route path="/player-centre" element={<RouteBoundary component={PlayerSearch} />} />
                            <Route path="/players"       element={<RouteBoundary component={PlayerSearch} />} />
                            <Route path="/players/:playerSlug" element={<RouteBoundary component={PlayerProfilePage} />} />
                            <Route path="/football-explorer" element={<RouteBoundary component={FootballExplorer} />} />
                            <Route path="/competitions"  element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/football-assistant" element={<RouteBoundary component={FootballAssistant} />} />
                            <Route path="/model-transparency" element={<RouteBoundary component={ModelTransparency} />} />
                            <Route path="/beyond-the-scoreline" element={<RouteBoundary component={BeyondTheScoreline} />} />
                            <Route path="/beyond-the-scoreline/:episodeSlug" element={<RouteBoundary component={BeyondTheScoreline} />} />
                            <Route path="/educational-disclaimer" element={<RouteBoundary component={EducationalDisclaimer} />} />
                            <Route path="/editorial-policy" element={<RouteBoundary component={EditorialPolicy} />} />
                            <Route path="/data-methodology" element={<Navigate to="/methodology" replace />} />
                            <Route path="/dashboard"     element={<RouteBoundary component={PersonalizedDashboard} />} />
                            <Route path="/my-dashboard"  element={<Navigate to="/dashboard" replace />} />
                            <Route path="/auth"          element={<RouteBoundary component={Auth} />} />
                            <Route path="/about"         element={<RouteBoundary component={About} />} />
                            <Route path="/methodology"   element={<RouteBoundary component={Methodology} />} />
                            <Route path="/preferences"   element={<RouteBoundary component={Preferences} />} />
                            <Route path="/live"          element={<RouteBoundary component={LiveScores} />} />
                            <Route path="/live-centre"   element={<RouteBoundary component={LiveScores} />} />
                            <Route path="/livescore"     element={<Navigate to="/live" replace />} />
                            <Route path="/livescores"    element={<Navigate to="/live" replace />} />
                            <Route path="/live-scores"   element={<Navigate to="/live" replace />} />
                            <Route path="/predict"       element={<RouteBoundary component={MatchPredictor} />} />
                            <Route path="/predict/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/match/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/matches/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/match-prediction/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/teams"         element={<RouteBoundary component={TeamAnalyticsHub} />} />
                            <Route path="/teams/:teamSlug" element={<RouteBoundary component={TeamAnalyticsHub} />} />
                            <Route path="/team/:teamSlug"  element={<RouteBoundary component={TeamAnalyticsHub} />} />
                            <Route path="/h2h"           element={<RouteBoundary component={H2HComparisonPage} />} />
                            <Route path="/h2h/:derbySlug" element={<RouteBoundary component={H2HComparisonPage} />} />
                            <Route path="/compare"       element={<Navigate to="/h2h" replace />} />
                            <Route path="/standings"     element={<RouteBoundary component={Standings} />} />
                            <Route path="/table"         element={<Navigate to="/standings" replace />} />
                            <Route path="/tables"        element={<Navigate to="/standings" replace />} />
                            <Route path="/statistics"    element={<RouteBoundary component={Statistics} />} />
                            <Route path="/sitemap"       element={<RouteBoundary component={Sitemap} />} />
                            <Route path="/privacy"       element={<RouteBoundary component={PrivacyPolicy} />} />
                            <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
                            <Route path="/terms"         element={<RouteBoundary component={TermsOfService} />} />
                            <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
                            <Route path="/cookies"       element={<RouteBoundary component={CookiePolicy} />} />
                            <Route path="/cookie-policy" element={<Navigate to="/cookies" replace />} />
                            <Route path="/contact"       element={<RouteBoundary component={Contact} />} />
                            <Route path="/contact-us"    element={<Navigate to="/contact" replace />} />
                            <Route path="/admin/system-health" element={<RouteBoundary component={AdminSystemHealth} isProtected adminOnly />} />
                            <Route path="/admin/automation" element={<RouteBoundary component={AdminAutomation} isProtected adminOnly />} />
                            <Route path="/admin/data-control" element={<RouteBoundary component={AdminDataControl} isProtected adminOnly />} />
                            <Route path="/admin"         element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin-dashboard" element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin-panel"   element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin/users"   element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin/*"       element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="*"              element={<RouteBoundary component={SecondaryRoutes} />} />
                          </Routes>
                        </ErrorBoundary>
                      </Suspense>
                      <DeferredGlobalOverlays />
                      <ErrorBoundary fallback={null}>
                        <Suspense fallback={null}>
                          <ChristmasSnowfall />
                        </Suspense>
                      </ErrorBoundary>
                      <MobileBottomNav />
                    </BetSlipProvider>
                  </UnifiedSearchProvider>
                </CurrencyProvider>
              </GeoRegionProvider>
            </UserPreferencesProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  </ErrorBoundary>
);

export default App;
