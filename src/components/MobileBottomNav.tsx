import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Menu,
  Calendar,
  BarChart3,
  Trophy,
  X,
  Download,
  Snowflake,
  User,
  Gift,
} from 'lucide-react';
import { useOptionalAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { useFestiveMood } from '@/hooks/useFestiveMood';
import { UnifiedSearchTrigger } from '@/components/UnifiedSearchTrigger';
import { triggerPWAInstallFlow } from '@/hooks/usePWAInstall';

export const MobileBottomNav = () => {
  const { pathname } = useLocation();
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const { isAdmin } = useAdmin();
  const { savedMatches } = usePinnedFavorites();
  const { festiveEnabled, toggleFestiveMood } = useFestiveMood();
  const savedCount = savedMatches.length;
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const handleHaptic = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  const navItems = [
    {
      to: '/',
      label: 'Home',
      icon: Calendar,
      isActive: pathname === '/',
    },
    {
      to: '/live',
      label: 'Live Centre',
      icon: Activity,
      isActive: pathname === '/live' || pathname === '/live-centre',
    },
    {
      to: '/match-centre',
      label: 'Matches',
      icon: BarChart3,
      isActive: pathname === '/match-centre' || pathname === '/best-bets',
    },
    {
      to: '/standings',
      label: 'Standings',
      icon: Trophy,
      isActive: pathname === '/standings',
    },
  ];

  const drawerNode =
    sheetOpen && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[100] flex flex-col justify-end md:hidden">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
              onClick={() => setSheetOpen(false)}
              aria-hidden="true"
            />
            <div
              id="mobile-more-navigation-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="PredictPro Intelligence Navigation"
              className="relative z-10 bg-background border-t border-border rounded-t-xl max-h-[82vh] overflow-y-auto px-4 pb-8 pt-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h2 className="text-sm font-bold text-foreground">PredictPro Intelligence Hub</h2>
                <div className="flex items-center gap-1.5">
                  <UnifiedSearchTrigger variant="icon" />
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="py-4 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    triggerPWAInstallFlow();
                  }}
                  aria-haspopup="dialog"
                  aria-label="Download PredictPro App to Home Screen"
                  data-testid="mobile-drawer-download-app-btn"
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-none cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Install PredictPro Web App</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={user ? '/dashboard' : '/auth'}
                    onClick={() => setSheetOpen(false)}
                    data-testid="mobile-drawer-account-link"
                    className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold transition-colors"
                  >
                    <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{user ? 'My Account' : 'Sign In / Join'}</span>
                  </Link>
                  <Link
                    to="/rewards"
                    onClick={() => setSheetOpen(false)}
                    data-testid="mobile-drawer-rewards-link"
                    className="min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                  >
                    <Gift className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Daily Rewards</span>
                  </Link>
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Football Intelligence</p>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {[
                      { to: '/dashboard?tab=watchlist', label: 'My Watchlist' },
                      { to: '/upcoming', label: 'Upcoming Fixtures' },
                      { to: '/alert-center', label: 'Matchday Alerts' },
                      { to: '/match-centre', label: 'Match Centre' },
                      { to: '/teams', label: 'Teams Profiles' },
                      { to: '/player-centre', label: 'Player Centre' },
                      { to: '/football-explorer', label: 'Competitions Explorer' },
                      { to: '/football-assistant', label: 'AI Football Analyst' },
                      { to: '/statistics', label: 'Statistics Hub' },
                      { to: '/beyond-the-scoreline', label: 'Beyond the Scoreline' },
                      { to: '/model-transparency', label: 'Model Transparency' },
                      { to: '/blog', label: 'Research Guides' },
                      { to: '/shop', label: 'Ad-Free Pro' },
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setSheetOpen(false)}
                        className="min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border bg-muted/30 hover:bg-muted font-medium text-foreground transition-colors"
                      >
                        <span className="truncate">{item.label}</span>
                        {item.to === '/dashboard?tab=watchlist' && savedCount > 0 && (
                          <span className="inline-flex items-center justify-center rounded-full bg-emerald-600 text-white text-[10px] font-mono font-bold min-w-[18px] h-[18px] px-1 shrink-0">
                            {savedCount}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Competitions &amp; Governance</p>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {[
                      { to: '/standings', label: 'League Standings' },
                      { to: '/methodology', label: 'Data Methodology' },
                      { to: '/about', label: 'About PredictPro' },
                      { to: '/educational-disclaimer', label: 'Educational Disclaimer' },
                      { to: '/premier-league-predictions', label: 'Premier League' },
                      { to: '/champions-league-predictions', label: 'Champions League' },
                      { to: '/kpl-predictions', label: 'Kenyan Premier League' },
                      { to: '/afcon-predictions', label: 'CAF & AFCON' },
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setSheetOpen(false)}
                        className="min-h-[44px] flex items-center px-3 py-2 rounded-md border border-border bg-muted/30 hover:bg-muted font-medium text-foreground transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={toggleFestiveMood}
                    aria-pressed={festiveEnabled}
                    data-testid="mobile-drawer-festive-toggle"
                    className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      festiveEnabled
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-200 hover:bg-rose-500/20'
                        : 'border-border bg-muted/30 text-foreground hover:bg-muted'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Snowflake className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Holiday Snow &amp; Lights</span>
                    </span>
                    <span className="font-mono text-[10px]">
                      {festiveEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>

                {isAdmin && (
                  <div className="pt-2 border-t border-border">
                    <Link
                      to="/admin"
                      onClick={() => setSheetOpen(false)}
                      className="min-h-[44px] flex items-center justify-center px-3 py-2 rounded-md border border-border text-xs font-semibold text-center"
                    >
                      Admin Console
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border md:hidden touch-manipulation select-none"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
        aria-label="Mobile Bottom Navigation"
      >
        <div className="grid grid-cols-5 h-14 items-stretch">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={handleHaptic}
                className={`relative flex flex-col items-center justify-center gap-1 transition-all min-h-[48px] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${
                  item.isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-current={item.isActive ? 'page' : undefined}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-[10px] leading-none">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              handleHaptic();
              setSheetOpen(true);
            }}
            aria-expanded={sheetOpen}
            aria-haspopup="dialog"
            aria-controls="mobile-more-navigation-drawer"
            aria-label="Open more football intelligence navigation"
            className="flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground transition-all min-h-[48px] select-none cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <div className="relative">
              <Menu className="h-4 w-4" aria-hidden="true" />
              {savedCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full bg-emerald-500"
                  aria-label={`${savedCount} saved matches in watchlist`}
                />
              )}
            </div>
            <span className="text-[10px] leading-none">More</span>
          </button>
        </div>
      </nav>
      {drawerNode}
    </>
  );
};
