import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarDays, Download, Flame, GitCompare, History, TrendingUp, Trophy } from 'lucide-react';
import { useDailyVisitStreak } from '@/hooks/useDailyVisitStreak';

interface DeferredInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __predictproDeferredPrompt?: DeferredInstallPromptEvent | null;
  }
}

export const MatchdayReturnStrip = () => {
  const { streak, lastMatch } = useDailyVisitStreak();
  const [installPrompt, setInstallPrompt] = useState<DeferredInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__predictproDeferredPrompt ?? null : null
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onReady = (ev: Event) => {
      const detail = (ev as CustomEvent<DeferredInstallPromptEvent>).detail;
      setInstallPrompt(detail || window.__predictproDeferredPrompt || null);
    };
    const onInstalled = () => setInstallPrompt(null);

    window.addEventListener('predictpro:pwa-prompt-ready', onReady);
    window.addEventListener('predictpro:pwa-installed', onInstalled);
    return () => {
      window.removeEventListener('predictpro:pwa-prompt-ready', onReady);
      window.removeEventListener('predictpro:pwa-installed', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    const promptEvent = installPrompt || window.__predictproDeferredPrompt;
    if (!promptEvent) return;
    try {
      await promptEvent.prompt();
      if (promptEvent.userChoice) {
        const res = await promptEvent.userChoice;
        if (res.outcome === 'accepted') {
          window.__predictproDeferredPrompt = null;
          setInstallPrompt(null);
        }
      }
    } catch {
      // ignore dismissed prompt errors
    }
  };

  return (
    <div
      data-testid="matchday-return-strip"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-card/70 px-3 py-1.5 text-[11px]"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
        <span className="inline-flex items-center gap-1 font-semibold text-foreground whitespace-nowrap">
          <Flame className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
          {streak.currentStreak > 1
            ? `${streak.currentStreak}-day matchday streak`
            : 'Matchday hub ready'}
          {streak.bestStreak > streak.currentStreak && (
            <span className="font-normal text-muted-foreground">
              (best {streak.bestStreak}d)
            </span>
          )}
          {streak.totalVisitsDays > 1 && (
            <span className="font-normal text-muted-foreground">
              · {streak.totalVisitsDays} check-ins
            </span>
          )}
        </span>

        {lastMatch && (
          <Link
            to={`/predict/${lastMatch.slug}`}
            className="inline-flex items-center gap-1 text-primary hover:underline font-medium truncate max-w-[230px]"
            title={`Resume ${lastMatch.label}`}
          >
            <History className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">Resume: {lastMatch.label}</span>
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
        <Link
          to="/streaks"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
        >
          <TrendingUp className="h-3 w-3" aria-hidden="true" />
          <span>Streaks</span>
        </Link>
        <Link
          to="/h2h"
          className="hidden sm:inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
        >
          <GitCompare className="h-3 w-3" aria-hidden="true" />
          <span>H2H</span>
        </Link>
        <Link
          to="/leaderboard"
          className="hidden sm:inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
        >
          <Trophy className="h-3 w-3" aria-hidden="true" />
          <span>Leaderboard</span>
        </Link>
        <Link
          to="/upcoming"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
        >
          <CalendarDays className="h-3 w-3" aria-hidden="true" />
          <span>Upcoming</span>
        </Link>
        <Link
          to="/alert-center"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium whitespace-nowrap"
        >
          <Bell className="h-3 w-3" aria-hidden="true" />
          <span>Alerts</span>
        </Link>
        {installPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1 rounded bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            <span>Install App</span>
          </button>
        )}
      </div>
    </div>
  );
};
