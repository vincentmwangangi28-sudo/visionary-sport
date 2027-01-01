import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  ChevronDown,
  Shield,
  Sun,
  Moon,
  LogOut,
  User,
  Menu,
  X,
  BarChart3,
  Bot,
  PlayCircle,
  Scale,
  Snowflake,
  Users,
  UserRound,
  BookOpen,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useAdmin } from '@/hooks/useAdmin';
import { useFestiveMood } from '@/hooks/useFestiveMood';
import { UnifiedSearchTrigger } from '@/components/UnifiedSearchTrigger';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { FestiveGarland, SantaHatMark } from '@/components/ChristmasAtmosphere';

const PRIMARY_NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/live', label: 'Live Centre' },
  { to: '/match-centre', label: 'Match Centre' },
  { to: '/football-explorer', label: 'Competitions' },
  { to: '/statistics', label: 'Statistics' },
];

const INTELLIGENCE_MENU_LINKS = [
  {
    to: '/teams',
    label: 'Teams Hub',
    tag: 'Clubs',
    icon: Users,
  },
  {
    to: '/player-centre',
    label: 'Player Centre',
    tag: 'Profiles',
    icon: UserRound,
  },
  {
    to: '/football-assistant',
    label: 'AI Football Analyst',
    tag: 'Research QA',
    icon: Bot,
  },
  {
    to: '/beyond-the-scoreline',
    label: 'Beyond the Scoreline',
    tag: 'Video Series',
    icon: PlayCircle,
  },
  {
    to: '/model-transparency',
    label: 'Model Transparency',
    tag: 'Calibration',
    icon: Scale,
  },
  {
    to: '/standings',
    label: 'League Standings & xPTS',
    tag: 'Tables',
    icon: BarChart3,
  },
  {
    to: '/methodology',
    label: 'Data Methodology',
    tag: 'xG & Poisson',
    icon: BarChart3,
  },
  {
    to: '/tournaments',
    label: 'All Competitions',
    tag: '100+ Leagues',
    icon: Trophy,
  },
  {
    to: '/directory',
    label: 'Leagues & Markets Directory',
    tag: 'Full Index',
    icon: BookOpen,
  },
  {
    to: '/blog',
    label: 'Research Guides',
    tag: 'Articles',
    icon: BookOpen,
  },
  {
    to: '/shop',
    label: 'Ad-Free Pro',
    tag: 'Supporter',
    icon: Sparkles,
  },
];

export const Navbar = () => {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();
  const { festiveEnabled, toggleFestiveMood } = useFestiveMood();

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return true;
  });
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    if (typeof document === 'undefined') return;
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    setIsDark(nextDark);
    try {
      localStorage.setItem('theme', nextDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full bg-card/95 backdrop-blur border-b border-border">
      <div className="container mx-auto max-w-7xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-2 sm:gap-2.5 min-h-[36px] py-1 pr-1 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="PredictPro Intelligence — Home"
          >
            <div className="relative h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              {festiveEnabled && (
                <SantaHatMark className="absolute -top-2.5 -left-1.5 h-4 w-5 -rotate-12" />
              )}
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight text-foreground">
              Predict<span className="text-primary">Pro</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-4 min-w-0" aria-label="Primary Navigation">
            {PRIMARY_NAV_LINKS.map((item) => {
              const active = pathname === item.to || (item.to === '/' && pathname === '/upcoming');
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 px-1 rounded-sm text-xs xl:text-sm font-medium transition-colors border-b-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                    active
                      ? 'border-primary text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="relative shrink-0" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-controls="navbar-intelligence-menu"
                className="h-9 px-2.5 rounded-lg text-xs xl:text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 flex items-center gap-1 cursor-pointer select-none whitespace-nowrap"
              >
                <span>Explore</span>
                <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreOpen && (
                <div
                  id="navbar-intelligence-menu"
                  role="menu"
                  aria-label="Football Intelligence and Model Transparency"
                  className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-border bg-card shadow-lg p-2 z-50"
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Analysis, Media &amp; Transparency
                  </div>
                  <div className="space-y-0.5">
                    {INTELLIGENCE_MENU_LINKS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          role="menuitem"
                          onClick={() => setMoreOpen(false)}
                          className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:bg-muted transition-colors gap-2"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Icon className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                            {item.tag}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <UnifiedSearchTrigger variant="compact" />
          <PWAInstallButton />

          <button
            type="button"
            onClick={toggleFestiveMood}
            aria-pressed={festiveEnabled}
            aria-label={festiveEnabled ? 'Pause holiday mode' : 'Enable holiday mode'}
            title={festiveEnabled ? 'Pause holiday snow & lights' : 'Enable holiday snow & lights'}
            data-testid="festive-mood-toggle"
            className={`hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-lg border transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer select-none shrink-0 ${
              festiveEnabled
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20'
                : 'border-border bg-background hover:bg-muted text-muted-foreground'
            }`}
          >
            <Snowflake className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center justify-center h-11 w-11 sm:h-9 sm:w-9 rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer select-none shrink-0"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" /> : <Moon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
          </button>

          {isAdmin && (
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex h-9 px-2.5 text-xs gap-1.5 border-primary/40">
              <Link to="/admin" title="Admin Operations Console">
                <Shield className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            </Button>
          )}

          {user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Button asChild variant="ghost" size="sm" className="h-9 px-3 text-xs font-medium gap-1.5">
                <Link to="/dashboard" title="Saved Teams & Watchlists">
                  <User className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Dashboard</span>
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={signOut}
                className="h-9 w-9 text-muted-foreground hover:text-foreground"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <Button asChild variant="default" size="sm" className="hidden sm:inline-flex h-9 px-3.5 text-xs font-semibold">
              <Link to="/auth">Sign In</Link>
            </Button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex lg:hidden items-center justify-center h-11 w-11 rounded-lg border border-border bg-background hover:bg-muted text-foreground cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-border bg-card px-4 py-3 space-y-2"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {[...PRIMARY_NAV_LINKS, ...INTELLIGENCE_MENU_LINKS.slice(0, 5)].map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[44px] flex items-center px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border/70 bg-background text-foreground hover:bg-muted'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs gap-2">
            <Link to="/methodology" onClick={() => setMobileMenuOpen(false)} className="min-h-[44px] inline-flex items-center text-muted-foreground hover:text-foreground">
              Data Methodology
            </Link>
            <button
              type="button"
              onClick={toggleFestiveMood}
              aria-pressed={festiveEnabled}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Snowflake className={`h-3.5 w-3.5 ${festiveEnabled ? 'text-rose-500' : ''}`} aria-hidden="true" />
              <span>{festiveEnabled ? 'Holiday On' : 'Holiday Off'}</span>
            </button>
            {user ? (
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="min-h-[44px] inline-flex items-center font-semibold text-primary">
                My Dashboard
              </Link>
            ) : (
              <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="min-h-[44px] inline-flex items-center font-semibold text-primary">
                Sign In
              </Link>
            )}
          </div>
        </nav>
      )}
      {festiveEnabled && <FestiveGarland />}
    </header>
  );
};
