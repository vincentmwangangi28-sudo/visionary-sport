import React, { useMemo, useState } from 'react';
import { BetSelection } from '@/hooks/useBetSlip';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

export interface SlipCorrelationWarning {
  severity: 'critical' | 'warning' | 'info';
  legIndices: number[];
  title: string;
  detail: string;
}

export interface BetSlipAuditResponse {
  verdict: 'STRONG' | 'MODERATE' | 'HIGH_RISK';
  correlationScore: number;
  naiveCombinedProbPct: number;
  effectiveProbabilityPct: number;
  combinedOdds: number;
  portfolioEvPct: number;
  kellyStakeFractionPct: number;
  weakestLegIndex: number | null;
  weakestLegReason: string;
  recommendedAction: string;
  summary: string;
  warnings: SlipCorrelationWarning[];
  model: string;
  auditedAt: string;
  cached?: boolean;
}

export interface BetSlipAuditorCardProps {
  selections: BetSelection[];
  stake: number;
  currency: string;
  onRemoveLeg?: (id: string) => void;
  className?: string;
}

export const BetSlipAuditorCard: React.FC<BetSlipAuditorCardProps> = ({
  selections,
  stake,
  currency,
  onRemoveLeg,
  className = '',
}) => {
  const [audit, setAudit] = useState<BetSlipAuditResponse | null>(null);
  const [auditedSignature, setAuditedSignature] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const currentSignature = useMemo(
    () =>
      selections
        .map((s) => `${s.id}:${s.market}:${Number(s.odds).toFixed(2)}`)
        .join('|') + `::${Math.round(stake || 100)}`,
    [selections, stake]
  );

  const isStale = Boolean(audit && auditedSignature && auditedSignature !== currentSignature);

  const runAudit = async (forceRefresh = false) => {
    if (selections.length === 0) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/audit-bet-slip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          stake: Math.max(1, Number(stake) || 100),
          currency,
          forceRefresh,
          legs: selections.map((s) => ({
            id: s.id,
            matchId: s.matchId,
            homeTeam: s.homeTeam,
            awayTeam: s.awayTeam,
            league: s.league,
            market: s.market,
            odds: s.odds,
            confidence: s.confidence,
            matchDate: s.matchDate,
          })),
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          payload?.error || `Slip risk audit failed (HTTP ${res.status}).`
        );
      }

      if (!payload || !payload.verdict || typeof payload.correlationScore !== 'number') {
        throw new Error('Server returned an incomplete bet slip audit response.');
      }

      setAudit(payload as BetSlipAuditResponse);
      setAuditedSignature(currentSignature);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Unable to run AI correlation & EV audit right now.');
    } finally {
      setLoading(false);
    }
  };

  if (selections.length === 0) {
    return null;
  }

  const weakestLeg =
    audit &&
    audit.weakestLegIndex !== null &&
    audit.weakestLegIndex >= 0 &&
    audit.weakestLegIndex < selections.length
      ? selections[audit.weakestLegIndex]
      : null;

  const verdictColorClass =
    audit?.verdict === 'STRONG'
      ? 'text-emerald-600 dark:text-emerald-400'
      : audit?.verdict === 'HIGH_RISK'
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-amber-600 dark:text-amber-400';

  return (
    <section
      aria-label="AI Bet Slip Correlation and EV Auditor"
      data-testid="bet-slip-auditor-card"
      className={`rounded-xl border border-border bg-card p-3.5 space-y-3 ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>AI Correlation &amp; EV Auditor</span>
          </div>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {selections.length} {selections.length === 1 ? 'leg' : 'legs'} · Checks conflicting markets, league overlap &amp; Kelly risk
          </p>
        </div>

        <Button
          type="button"
          variant={audit && !isStale ? 'outline' : 'default'}
          size="sm"
          disabled={loading}
          onClick={() => runAudit(Boolean(audit))}
          data-testid="run-slip-audit-btn"
          className="h-7 px-2.5 text-[11px] font-semibold gap-1 shrink-0 whitespace-nowrap"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Auditing...' : audit ? 'Re-Audit' : 'Audit Slip'}</span>
        </Button>
      </div>

      {loading && (
        <div className="space-y-2 pt-1" data-testid="slip-audit-loading">
          <p className="text-[11px] text-muted-foreground">
            Checking cross-leg independence, joint Poisson probabilities, and EV drag...
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[84%]" />
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          data-testid="slip-audit-error"
          className="pt-2.5 border-t border-border flex items-start justify-between gap-2 text-xs"
        >
          <div className="flex items-start gap-2 text-destructive min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <p className="font-semibold">Slip audit unavailable</p>
              <p className="text-[11px] text-muted-foreground break-words">{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => runAudit(true)}
            data-testid="slip-audit-retry-btn"
            className="h-7 px-2 text-[11px] shrink-0 whitespace-nowrap"
          >
            Retry
          </Button>
        </div>
      )}

      {audit && !loading && (
        <div className="space-y-3 pt-2 border-t border-border" data-testid="slip-audit-result">
          {isStale && (
            <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
              Slip selections changed — click Re-Audit to refresh correlation figures.
            </p>
          )}

          {/* Tabular Quantitative Metrics */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="py-1.5 px-2 rounded-md border border-border/70 bg-muted/20">
              <span className="block text-[10px] text-muted-foreground">Risk Verdict</span>
              <span
                className={`font-mono tabular-nums font-black text-xs ${verdictColorClass}`}
                data-testid="slip-audit-verdict"
              >
                {audit.verdict.replace('_', ' ')}
              </span>
            </div>
            <div className="py-1.5 px-2 rounded-md border border-border/70 bg-muted/20">
              <span className="block text-[10px] text-muted-foreground">Independence</span>
              <span className="font-mono tabular-nums font-black text-xs text-foreground">
                {audit.correlationScore}/100
              </span>
            </div>
            <div className="py-1.5 px-2 rounded-md border border-border/70 bg-muted/20">
              <span className="block text-[10px] text-muted-foreground">Portfolio EV</span>
              <span
                className={`font-mono tabular-nums font-black text-xs ${
                  audit.portfolioEvPct >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {audit.portfolioEvPct >= 0 ? '+' : ''}
                {audit.portfolioEvPct}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-muted-foreground">
            <span>
              Adj. Hit Prob: <strong className="text-foreground">{audit.effectiveProbabilityPct}%</strong> (Raw {audit.naiveCombinedProbPct}%)
            </span>
            <span>
              Quarter-Kelly: <strong className="text-foreground">{audit.kellyStakeFractionPct}%</strong>
            </span>
          </div>

          <p className="text-xs leading-relaxed text-foreground/90" data-testid="slip-audit-summary">
            {audit.summary}
          </p>

          {audit.warnings.length > 0 && (
            <ul className="divide-y divide-border/60 border-t border-border/70" data-testid="slip-audit-warnings">
              {audit.warnings.map((w, idx) => (
                <li key={idx} className="py-2 flex items-start gap-2 text-[11px]">
                  {w.severity === 'critical' ? (
                    <AlertCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                  ) : w.severity === 'warning' ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold text-foreground">{w.title}</p>
                    <p className="text-muted-foreground leading-relaxed">{w.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-2 border-t border-border/70 space-y-2 text-[11px]">
            <p className="text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Action:</strong> {audit.recommendedAction}
            </p>
            {weakestLeg && onRemoveLeg && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-muted-foreground truncate">
                  Weakest: <strong className="text-foreground">{weakestLeg.homeTeam} vs {weakestLeg.awayTeam}</strong>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="slip-audit-remove-weakest-btn"
                  onClick={() => {
                    onRemoveLeg(weakestLeg.id);
                    toast.success(`Removed ${weakestLeg.homeTeam} vs ${weakestLeg.awayTeam} (${weakestLeg.market}) from slip`);
                  }}
                  className="h-7 px-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400 border-rose-500/40 hover:bg-rose-500/10 gap-1 shrink-0 whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Remove Weakest Leg</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default BetSlipAuditorCard;
