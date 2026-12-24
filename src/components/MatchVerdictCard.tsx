import React from 'react';
import { Clock, Target, TrendingUp, History, Shield, Activity, Ticket } from 'lucide-react';
import { getKickoffFreshness } from '@/utils/kickoffFreshness';

export interface MatchVerdictCardProps {
  homeTeam: string;
  awayTeam: string;
  outcome: string;
  confidence: number;
  homeXg: number;
  awayXg: number;
  over25Pct: number;
  bttsPct: number;
  homeOdds?: number | null;
  drawOdds?: number | null;
  awayOdds?: number | null;
  matchDate?: string | null;
  status?: string | null;
  aiModel?: string | null;
  formatOdds: (odds: number) => string;
  onJumpToTab: (tab: 'overview' | 'odds' | 'h2h' | 'lineups' | 'tactics') => void;
}

const TONE_CLASS: Record<'live' | 'soon' | 'upcoming' | 'done', string> = {
  live: 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400',
  soon: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  upcoming: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  done: 'border-border bg-muted/60 text-muted-foreground',
};

export const MatchVerdictCard: React.FC<MatchVerdictCardProps> = ({
  homeTeam,
  awayTeam,
  outcome,
  confidence,
  homeXg,
  awayXg,
  over25Pct,
  bttsPct,
  homeOdds,
  drawOdds,
  awayOdds,
  matchDate,
  status,
  aiModel,
  formatOdds,
  onJumpToTab,
}) => {
  const freshness = getKickoffFreshness(matchDate, status, aiModel);
  const clampedConfidence = Math.max(0, Math.min(100, Math.round(confidence)));
  const totalXg = (homeXg + awayXg).toFixed(2);
  const hasAnyOdds =
    typeof homeOdds === 'number' || typeof drawOdds === 'number' || typeof awayOdds === 'number';

  return (
    <section
      aria-label="Quick Match Verdict Summary"
      data-testid="match-verdict-card"
      className="mb-6 rounded-2xl border border-border bg-card shadow-xs overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3 border-b border-border/70 bg-muted/30 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Target className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <h3 className="text-xs sm:text-sm font-bold text-foreground truncate">
            Quick Verdict · {homeTeam} vs {awayTeam}
          </h3>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span
            data-testid="match-freshness-badge"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold font-mono tabular-nums ${TONE_CLASS[freshness.tone]}`}
          >
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{freshness.label}</span>
            <span aria-hidden="true">·</span>
            <span>{freshness.timezoneLabel}</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            {freshness.isFallbackModel ? 'Statistical baseline' : 'Live match feed'}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-center">
        {/* Primary Pick */}
        <div className="col-span-2 sm:col-span-1 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Model Lean
          </span>
          <p className="text-base sm:text-lg font-black text-foreground leading-tight truncate">
            {outcome}
          </p>
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden max-w-[120px]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${clampedConfidence}%` }}
              />
            </div>
            <span className="text-xs font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {clampedConfidence}%
            </span>
          </div>
        </div>

        {/* Expected Goals */}
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Expected Goals
          </span>
          <p className="text-base sm:text-lg font-mono font-black tabular-nums text-foreground">
            {homeXg.toFixed(2)} – {awayXg.toFixed(2)}
          </p>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Total {totalXg} xG
          </p>
        </div>

        {/* Goal Markets */}
        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-primary" aria-hidden="true" />
            Goal Signals
          </span>
          <p className="text-xs sm:text-sm font-mono font-bold tabular-nums text-foreground">
            Over 2.5: <span className="text-primary">{Math.round(over25Pct)}%</span>
          </p>
          <p className="text-xs sm:text-sm font-mono font-bold tabular-nums text-foreground">
            BTTS Yes: <span className="text-emerald-600 dark:text-emerald-400">{Math.round(bttsPct)}%</span>
          </p>
        </div>

        {/* 1X2 Odds Strip */}
        <div className="col-span-2 lg:col-span-1 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            1X2 Odds Snapshot
          </span>
          {hasAnyOdds ? (
            <div className="grid grid-cols-3 gap-1.5 text-center font-mono tabular-nums">
              <div className="rounded-lg border border-border/70 bg-muted/40 py-1 px-1.5">
                <span className="block text-[10px] text-muted-foreground">1</span>
                <span className="text-xs font-bold text-foreground">
                  {typeof homeOdds === 'number' ? formatOdds(homeOdds) : '–'}
                </span>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/40 py-1 px-1.5">
                <span className="block text-[10px] text-muted-foreground">X</span>
                <span className="text-xs font-bold text-foreground">
                  {typeof drawOdds === 'number' ? formatOdds(drawOdds) : '–'}
                </span>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/40 py-1 px-1.5">
                <span className="block text-[10px] text-muted-foreground">2</span>
                <span className="text-xs font-bold text-foreground">
                  {typeof awayOdds === 'number' ? formatOdds(awayOdds) : '–'}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Odds pending confirmation</p>
          )}
        </div>
      </div>

      {/* Quick jump controls */}
      <div className="px-4 sm:px-5 py-2.5 border-t border-border/60 bg-muted/20 flex items-center gap-2 overflow-x-auto scrollbar-none">
        <span className="text-[11px] font-semibold text-muted-foreground shrink-0 mr-1">
          Jump to:
        </span>
        {[
          { tab: 'odds' as const, label: 'Odds & Codes', icon: Ticket },
          { tab: 'h2h' as const, label: 'Head-to-Head', icon: History },
          { tab: 'lineups' as const, label: 'Lineups & News', icon: Shield },
          { tab: 'tactics' as const, label: 'Tactics & xG', icon: Activity },
        ].map(({ tab, label, icon: Icon }) => (
          <button
            key={tab}
            type="button"
            onClick={() => onJumpToTab(tab)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-background px-2.5 py-1 text-xs font-semibold text-foreground/90 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
};
