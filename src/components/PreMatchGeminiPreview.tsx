import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Check, Copy, RefreshCw, Compass, Activity, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { isConcludedMatchStatus } from './PostMatchGeminiSummary';

export interface PreMatchKeyBattle {
  area: string;
  homeEdge: string;
  awayEdge: string;
  verdict: string;
}

export interface PreMatchXgFactor {
  factor: string;
  impact: string;
  direction: 'home' | 'away' | 'neutral';
}

export interface PreMatchPreviewResult {
  headline: string;
  tacticalOutlook: [string, string];
  keyBattles: PreMatchKeyBattle[];
  xgProjectionFactors: PreMatchXgFactor[];
  invalidationTrigger: string;
  homeXgUsed: number;
  awayXgUsed: number;
  model: string;
  generatedAt: string;
  cached?: boolean;
}

export interface PreMatchGeminiPreviewProps {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  status?: string | null;
  matchDate?: string;
  homeXg?: number | string | null;
  awayXg?: number | string | null;
  homeOdds?: number;
  drawOdds?: number;
  awayOdds?: number;
  homeForm?: string;
  awayForm?: string;
  prediction?: string;
  confidence?: number;
  autoGenerate?: boolean;
  className?: string;
}

const SESSION_STORAGE_PREFIX = 'predictpro_pre_match_gemini_v1_';

function readCachedPreview(storageKey: string): PreMatchPreviewResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.tacticalOutlook) &&
      parsed.tacticalOutlook.length === 2 &&
      typeof parsed.headline === 'string'
    ) {
      return parsed as PreMatchPreviewResult;
    }
  } catch {
    // ignore storage read failures
  }
  return null;
}

function writeCachedPreview(storageKey: string, data: PreMatchPreviewResult): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export const PreMatchGeminiPreview: React.FC<PreMatchGeminiPreviewProps> = ({
  matchId,
  homeTeam,
  awayTeam,
  league,
  status,
  matchDate,
  homeXg,
  awayXg,
  homeOdds,
  drawOdds,
  awayOdds,
  homeForm,
  awayForm,
  prediction,
  confidence,
  autoGenerate = true,
  className = '',
}) => {
  const isConcluded = isConcludedMatchStatus(status);

  const storageKey = useMemo(() => {
    const h = homeTeam.trim().toLowerCase().replace(/\s+/g, '-');
    const a = awayTeam.trim().toLowerCase().replace(/\s+/g, '-');
    const d = matchDate ? String(matchDate).slice(0, 10) : '';
    return `${SESSION_STORAGE_PREFIX}${matchId || `${h}-vs-${a}`}_${d}`;
  }, [matchId, homeTeam, awayTeam, matchDate]);

  const [preview, setPreview] = useState<PreMatchPreviewResult | null>(() =>
    !isConcluded ? readCachedPreview(storageKey) : null
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const generatePreview = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (isConcluded) return;

      if (!forceRefresh) {
        const cached = readCachedPreview(storageKey);
        if (cached) {
          setPreview(cached);
          setError(null);
          return;
        }
      }

      setLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/pre-match-preview', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          signal,
          body: JSON.stringify({
            matchId,
            homeTeam,
            awayTeam,
            league,
            status,
            matchDate,
            homeXg,
            awayXg,
            homeOdds,
            drawOdds,
            awayOdds,
            homeForm,
            awayForm,
            prediction,
            confidence,
            forceRefresh,
          }),
        });

        const payload = await res.json().catch(() => null);

        if (!res.ok) {
          const message =
            payload?.error || `Pre-match tactical preview request failed (HTTP ${res.status}).`;
          throw new Error(message);
        }

        if (
          !payload ||
          !Array.isArray(payload.tacticalOutlook) ||
          payload.tacticalOutlook.length < 2
        ) {
          throw new Error('Server returned an incomplete pre-match tactical briefing.');
        }

        const normalized: PreMatchPreviewResult = {
          headline: String(payload.headline),
          tacticalOutlook: [
            String(payload.tacticalOutlook[0]),
            String(payload.tacticalOutlook[1]),
          ],
          keyBattles: Array.isArray(payload.keyBattles) ? payload.keyBattles : [],
          xgProjectionFactors: Array.isArray(payload.xgProjectionFactors)
            ? payload.xgProjectionFactors
            : [],
          invalidationTrigger: String(payload.invalidationTrigger || ''),
          homeXgUsed: Number(payload.homeXgUsed ?? homeXg ?? 0),
          awayXgUsed: Number(payload.awayXgUsed ?? awayXg ?? 0),
          model: String(payload.model || 'gemini-4-hydrogen'),
          generatedAt: String(payload.generatedAt || new Date().toISOString()),
          cached: Boolean(payload.cached),
        };

        writeCachedPreview(storageKey, normalized);
        setPreview(normalized);
        setError(null);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to generate pre-match tactical briefing right now.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [
      isConcluded,
      storageKey,
      matchId,
      homeTeam,
      awayTeam,
      league,
      status,
      matchDate,
      homeXg,
      awayXg,
      homeOdds,
      drawOdds,
      awayOdds,
      homeForm,
      awayForm,
      prediction,
      confidence,
    ]
  );

  useEffect(() => {
    if (isConcluded || !autoGenerate) return;
    const cached = readCachedPreview(storageKey);
    if (cached) {
      setPreview(cached);
      setError(null);
      return;
    }

    const controller = new AbortController();
    generatePreview(false, controller.signal);
    return () => controller.abort();
  }, [isConcluded, autoGenerate, storageKey, generatePreview]);

  const handleCopy = async () => {
    if (!preview) return;
    const textBlocks = [
      preview.headline,
      `${homeTeam} vs ${awayTeam} (Projected xG ${preview.homeXgUsed.toFixed(2)}–${preview.awayXgUsed.toFixed(2)})`,
      '',
      ...preview.tacticalOutlook,
      preview.invalidationTrigger ? `Risk Invalidation: ${preview.invalidationTrigger}` : '',
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(textBlocks.join('\n\n'));
      setCopied(true);
      toast.success('Pre-match tactical briefing copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  if (isConcluded) {
    return null;
  }

  const displayHomeXg =
    preview?.homeXgUsed ?? (Number.isFinite(Number(homeXg)) ? Number(homeXg) : null);
  const displayAwayXg =
    preview?.awayXgUsed ?? (Number.isFinite(Number(awayXg)) ? Number(awayXg) : null);

  return (
    <section
      aria-label="Pre-Match Tactical Briefing and Expected Goals Outlook"
      data-testid="pre-match-gemini-preview"
      className={`rounded-xl border border-border bg-card p-5 sm:p-6 space-y-5 ${className}`.trim()}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground font-mono tabular-nums">
            <span className="text-primary font-semibold font-sans">Pre-Match Tactical Preview</span>
            {league && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{league}</span>
              </>
            )}
            {displayHomeXg !== null && displayAwayXg !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Proj. xG {displayHomeXg.toFixed(2)}–{displayAwayXg.toFixed(2)}
                </span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground">
            {preview?.headline || `${homeTeam} vs ${awayTeam} Pre-Match Tactical Briefing`}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {preview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="h-8 gap-1.5 text-xs whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Briefing'}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => generatePreview(true)}
            className="h-8 gap-1.5 text-xs whitespace-nowrap"
            data-testid="pre-match-regenerate-btn"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Analyzing...' : 'Refresh'}</span>
          </Button>
        </div>
      </div>

      {loading && !preview && (
        <div className="space-y-3 pt-1" data-testid="pre-match-preview-loading">
          <p className="text-xs text-muted-foreground">
            Evaluating tactical matchups, pressing heights, and pre-kickoff Expected Goals drivers...
          </p>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[92%]" />
          <Skeleton className="h-4 w-[86%]" />
          <div className="pt-2 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[89%]" />
          </div>
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          data-testid="pre-match-preview-error"
          className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Pre-match tactical preview unavailable</p>
              <p className="text-muted-foreground">{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => generatePreview(true)}
            className="h-8 text-xs shrink-0 whitespace-nowrap"
            data-testid="pre-match-retry-btn"
          >
            Retry
          </Button>
        </div>
      )}

      {preview && (
        <div className="space-y-5">
          <div className="space-y-3.5 text-sm leading-relaxed text-foreground/90 max-w-[72ch]">
            {preview.tacticalOutlook.map((paragraph, idx) => (
              <p key={idx} data-testid="pre-match-paragraph">
                {paragraph}
              </p>
            ))}
          </div>

          {(preview.keyBattles.length > 0 || preview.xgProjectionFactors.length > 0) && (
            <div className="pt-4 border-t border-border grid grid-cols-1 lg:grid-cols-2 gap-6">
              {preview.keyBattles.length > 0 && (
                <div className="space-y-2.5" data-testid="pre-match-key-battles">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Compass className="h-3.5 w-3.5 text-primary" />
                    <span>Key Tactical Battles</span>
                  </div>
                  <ul className="divide-y divide-border/60">
                    {preview.keyBattles.map((battle, idx) => (
                      <li key={idx} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">{battle.area}</span>
                          <span className="text-xs font-medium text-primary">{battle.verdict}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          <strong className="text-foreground/80">{homeTeam}:</strong> {battle.homeEdge}{' '}
                          <span aria-hidden="true">·</span>{' '}
                          <strong className="text-foreground/80">{awayTeam}:</strong> {battle.awayEdge}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {preview.xgProjectionFactors.length > 0 && (
                <div className="space-y-2.5" data-testid="pre-match-xg-factors">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Activity className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Expected Goals Projection Drivers</span>
                  </div>
                  <ul className="divide-y divide-border/60">
                    {preview.xgProjectionFactors.map((item, idx) => (
                      <li key={idx} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">{item.factor}</span>
                          <span className="font-mono tabular-nums text-[11px] uppercase text-muted-foreground">
                            {item.direction === 'home'
                              ? `${homeTeam} edge`
                              : item.direction === 'away'
                                ? `${awayTeam} edge`
                                : 'Balanced'}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{item.impact}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {preview.invalidationTrigger && (
            <div
              data-testid="pre-match-invalidation-trigger"
              className="pt-3 border-t border-border flex items-start gap-2 text-xs text-muted-foreground"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-foreground">Model Invalidation Trigger:</strong>{' '}
                {preview.invalidationTrigger}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default PreMatchGeminiPreview;
