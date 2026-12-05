import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBetSlip } from '@/hooks/useBetSlip';
import type { Prediction } from '@/types/prediction';
import { toast } from 'sonner';
import { Layers, Plus, RefreshCw, Send, ShieldAlert, Sparkles } from 'lucide-react';

interface PortfolioLeg {
  match: string;
  league: string;
  market: string;
  odds: number;
  probability: number;
  evPct: number;
  rationale: string;
}

interface PortfolioTier {
  title: string;
  combinedOdds: number;
  estimatedHitProb: number;
  kellyStakeUnits: number;
  legs: PortfolioLeg[];
}

export interface PortfolioDigestData {
  headline: string;
  slateRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  bankerTier: PortfolioTier;
  balancedDoubleTier: PortfolioTier;
  valueLongshotTier: PortfolioTier;
  recommendedKellyUnits: number;
  telegramFormattedHtml?: string;
  riskWatchNote: string;
  candidatesEvaluated: number;
  model: string;
  generatedAt: string;
}

interface PortfolioDigestPanelProps {
  fixtures: Prediction[];
}

export function PortfolioDigestPanel({ fixtures }: PortfolioDigestPanelProps) {
  const { addSelection } = useBetSlip();
  const [digest, setDigest] = useState<PortfolioDigestData | null>(null);
  const [loading, setLoading] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const slateCount = useMemo(() => (Array.isArray(fixtures) ? fixtures.length : 0), [fixtures]);

  const handleGenerate = async () => {
    if (slateCount < 3) {
      setErrorMsg('Wait for at least 3 upcoming fixtures to load before generating the portfolio.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/portfolio-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fixtures: fixtures.slice(0, 24),
          bankroll: 1000,
          slateDate: new Date().toISOString().slice(0, 10),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.error || `Portfolio service returned HTTP ${res.status}`;
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      setDigest(json as PortfolioDigestData);
      toast.success('AI Matchday Portfolio generated across 3 uncorrelated tiers.');
    } catch (err: any) {
      const msg = err?.message || 'Network failure contacting portfolio digest service.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTierToSlip = (tier: PortfolioTier) => {
    for (const leg of tier.legs) {
      const parts = leg.match.split(/\s+vs\s+/i);
      addSelection({
        match: leg.match,
        homeTeam: parts[0]?.trim() || leg.match,
        awayTeam: parts[1]?.trim() || 'Opponent',
        league: leg.league,
        market: leg.market,
        odds: leg.odds,
        confidence: Math.round(leg.probability),
      });
    }
    toast.success(`Added ${tier.legs.length} legs (${tier.title}) to Accumulator slip.`);
  };

  const handleBroadcastTelegram = async () => {
    if (!digest) return;
    setBroadcasting(true);
    try {
      const res = await fetch('/api/telegram-broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_portfolio_digest',
          portfolioDigest: digest,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error || `Telegram dispatch returned HTTP ${res.status}`);
      }
      toast.success(
        json?.simulated
          ? 'Portfolio digest formatted & queued in Telegram preview mode.'
          : 'Portfolio digest dispatched to Telegram channel.'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to broadcast portfolio digest to Telegram.');
    } finally {
      setBroadcasting(false);
    }
  };

  const tiers = digest
    ? [
        { key: 'banker', label: 'Tier 1 · Banker Lock', data: digest.bankerTier },
        { key: 'balanced', label: 'Tier 2 · Balanced Value', data: digest.balancedDoubleTier },
        { key: 'longshot', label: 'Tier 3 · Value Longshot', data: digest.valueLongshotTier },
      ]
    : [];

  return (
    <section
      aria-label="AI Matchday Portfolio & Telegram Alert Digest"
      className="rounded-xl border border-border bg-card text-card-foreground overflow-hidden"
    >
      <div className="p-4 sm:p-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Low-Correlation Portfolio Allocation · Fractional Kelly Digest
          </p>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground mt-0.5 flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>AI Matchday Portfolio &amp; Telegram Digest</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {digest && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBroadcastTelegram}
              disabled={broadcasting}
              className="gap-1.5 text-xs font-semibold"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{broadcasting ? 'Sending...' : 'Broadcast to Telegram'}</span>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleGenerate}
            disabled={loading || slateCount < 3}
            className="gap-1.5 text-xs font-semibold"
          >
            {loading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{loading ? 'Optimizing Slate...' : digest ? 'Rebuild Portfolio' : 'Generate 3-Tier Portfolio'}</span>
          </Button>
        </div>
      </div>

      {loading && (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="border border-border rounded-lg p-4 space-y-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      )}

      {!loading && errorMsg && (
        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 bg-destructive/5 border-t border-destructive/20">
          <div className="flex items-start gap-2.5 text-xs text-destructive">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Portfolio digest unavailable</p>
              <p className="text-muted-foreground mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleGenerate} className="text-xs">
            Retry
          </Button>
        </div>
      )}

      {!loading && !errorMsg && !digest && (
        <div className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
          <p className="max-w-2xl leading-relaxed">
            Synthesizes today&apos;s {slateCount} upcoming fixtures into 3 uncorrelated betting tiers (Banker Double, Balanced Value, and Asymmetric +EV Longshot) with strictly 1 selection per fixture and fractional Kelly sizing.
          </p>
          <span className="font-mono tabular-nums text-foreground/80">
            {slateCount} fixtures ready
          </span>
        </div>
      )}

      {!loading && digest && (
        <div className="divide-y divide-border">
          <div className="px-4 sm:px-5 py-3 bg-muted/30 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-foreground">{digest.headline}</span>
            <span className="text-muted-foreground tabular-nums">
              Risk: <strong className="text-foreground">{digest.slateRiskLevel}</strong> &middot;{' '}
              Total Stake: <strong className="text-foreground">{digest.recommendedKellyUnits.toFixed(2)}u</strong> &middot;{' '}
              Evaluated: <strong className="text-foreground">{digest.candidatesEvaluated} fixtures</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-border">
            {tiers.map(({ key, label, data }) => (
              <div key={key} className="p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {label}
                      </p>
                      <h3 className="text-sm font-bold text-foreground mt-0.5">{data.title}</h3>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-base font-extrabold text-primary block">
                        {data.combinedOdds.toFixed(2)}x
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {data.kellyStakeUnits.toFixed(2)}u &middot; {data.estimatedHitProb.toFixed(1)}% hit
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-border border-t border-border">
                    {data.legs.map((leg, i) => (
                      <div key={`${key}-${i}`} className="py-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground truncate">{leg.match}</span>
                          <span className="font-mono font-bold tabular-nums text-foreground shrink-0">
                            @{leg.odds.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
                          <span>
                            {leg.league} &middot; <strong className="text-foreground">{leg.market}</strong>
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            +{leg.evPct.toFixed(1)}% EV ({leg.probability.toFixed(0)}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddTierToSlip(data)}
                  className="w-full gap-1.5 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add {data.legs.length}-Leg Tier to Slip</span>
                </Button>
              </div>
            ))}
          </div>

          <div className="px-4 sm:px-5 py-3 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
            <span>{digest.riskWatchNote}</span>
            <span className="tabular-nums text-[11px]">{digest.model}</span>
          </div>
        </div>
      )}
    </section>
  );
}
