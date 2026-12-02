import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Check, Copy, RefreshCw, Compass, Activity } from 'lucide-react';
import { toast } from 'sonner';

export interface PostMatchTurningPoint {
  minute: string;
  title: string;
  impact: string;
}

export interface PostMatchXgAnomaly {
  metric: string;
  expectedValue: string;
  actualValue: string;
  verdict: string;
}

export interface PostMatchSummaryResult {
  headline: string;
  paragraphs: [string, string, string];
  tacticalTurningPoints: PostMatchTurningPoint[];
  xgAnomalies: PostMatchXgAnomaly[];
  homeXgUsed: number;
  awayXgUsed: number;
  model: string;
  generatedAt: string;
  cached?: boolean;
}

export interface PostMatchGeminiSummaryProps {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  status?: string | null;
  homeScore: number | null | undefined;
  awayScore: number | null | undefined;
  matchDate?: string;
  homeXg?: number | string | null;
  awayXg?: number | string | null;
  stats?: {
    homePossession?: number;
    awayPossession?: number;
    homeShots?: number;
    awayShots?: number;
    homeOnTarget?: number;
    awayOnTarget?: number;
    homeCorners?: number;
    awayCorners?: number;
  };
  keyEvents?: Array<{
    minute?: string;
    type?: string;
    team?: string;
    player?: string;
    text?: string;
  }>;
  preMatchPrediction?: string;
  confidence?: number;
  autoGenerate?: boolean;
  className?: string;
}

const CONCLUDED_STATUSES = new Set([
  'finished',
  'ft',
  'completed',
  'full_time',
  'full-time',
  'final',
  'ended',
]);

export function isConcludedMatchStatus(status?: string | null): boolean {
  if (!status) return false;
  return CONCLUDED_STATUSES.has(String(status).trim().toLowerCase());
}

const SESSION_STORAGE_PREFIX = 'predictpro_post_match_gemini_v1_';

function readCachedSummary(storageKey: string): PostMatchSummaryResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.paragraphs) &&
      parsed.paragraphs.length === 3 &&
      typeof parsed.headline === 'string'
    ) {
      return parsed as PostMatchSummaryResult;
    }
  } catch {
    // ignore storage read failures
  }
  return null;
}

function writeCachedSummary(storageKey: string, data: PostMatchSummaryResult): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export const PostMatchGeminiSummary: React.FC<PostMatchGeminiSummaryProps> = ({
  matchId,
  homeTeam,
  awayTeam,
  league,
  status,
  homeScore,
  awayScore,
  matchDate,
  homeXg,
  awayXg,
  stats,
  keyEvents,
  preMatchPrediction,
  confidence,
  autoGenerate = true,
  className = '',
}) => {
  const isConcluded =
    isConcludedMatchStatus(status) &&
    typeof homeScore === 'number' &&
    Number.isFinite(homeScore) &&
    typeof awayScore === 'number' &&
    Number.isFinite(awayScore);

  const storageKey = useMemo(() => {
    const h = homeTeam.trim().toLowerCase().replace(/\s+/g, '-');
    const a = awayTeam.trim().toLowerCase().replace(/\s+/g, '-');
    const s = isConcluded ? `${homeScore}-${awayScore}` : 'pending';
    const d = matchDate ? String(matchDate).slice(0, 10) : '';
    return `${SESSION_STORAGE_PREFIX}${matchId || `${h}-vs-${a}`}_${s}_${d}`;
  }, [matchId, homeTeam, awayTeam, isConcluded, homeScore, awayScore, matchDate]);

  const [summary, setSummary] = useState<PostMatchSummaryResult | null>(() =>
    isConcluded ? readCachedSummary(storageKey) : null
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const generateSummary = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      if (!isConcluded) return;

      if (!forceRefresh) {
        const cached = readCachedSummary(storageKey);
        if (cached) {
          setSummary(cached);
          setError(null);
          return;
        }
      }

      setLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/post-match-summary', {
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
            homeScore,
            awayScore,
            matchDate,
            homeXg,
            awayXg,
            homePossession: stats?.homePossession,
            awayPossession: stats?.awayPossession,
            homeShots: stats?.homeShots,
            awayShots: stats?.awayShots,
            homeOnTarget: stats?.homeOnTarget,
            awayOnTarget: stats?.awayOnTarget,
            homeCorners: stats?.homeCorners,
            awayCorners: stats?.awayCorners,
            preMatchPrediction,
            confidence,
            keyEvents,
            forceRefresh,
          }),
        });

        const payload = await res.json().catch(() => null);

        if (!res.ok) {
          const message =
            payload?.error || `Post-match summary request failed (HTTP ${res.status}).`;
          throw new Error(message);
        }

        if (
          !payload ||
          !Array.isArray(payload.paragraphs) ||
          payload.paragraphs.length < 3
        ) {
          throw new Error('Server returned an incomplete 3-paragraph post-match summary.');
        }

        const normalized: PostMatchSummaryResult = {
          headline: payload.headline,
          paragraphs: [
            String(payload.paragraphs[0]),
            String(payload.paragraphs[1]),
            String(payload.paragraphs[2]),
          ],
          tacticalTurningPoints: Array.isArray(payload.tacticalTurningPoints)
            ? payload.tacticalTurningPoints
            : [],
          xgAnomalies: Array.isArray(payload.xgAnomalies) ? payload.xgAnomalies : [],
          homeXgUsed: Number(payload.homeXgUsed ?? homeXg ?? 0),
          awayXgUsed: Number(payload.awayXgUsed ?? awayXg ?? 0),
          model: String(payload.model || 'gemini-4-hydrogen'),
          generatedAt: String(payload.generatedAt || new Date().toISOString()),
          cached: Boolean(payload.cached),
        };

        writeCachedSummary(storageKey, normalized);
        setSummary(normalized);
        setError(null);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setError(err?.message || 'Unable to generate post-match summary right now.');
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
      homeScore,
      awayScore,
      matchDate,
      homeXg,
      awayXg,
      stats,
      preMatchPrediction,
      confidence,
      keyEvents,
    ]
  );

  useEffect(() => {
    if (!isConcluded || !autoGenerate) return;
    const cached = readCachedSummary(storageKey);
    if (cached) {
      setSummary(cached);
      setError(null);
      return;
    }

    const controller = new AbortController();
    generateSummary(false, controller.signal);
    return () => controller.abort();
  }, [isConcluded, autoGenerate, storageKey, generateSummary]);

  const handleCopy = async () => {
    if (!summary) return;
    const textBlocks = [
      summary.headline,
      `${homeTeam} ${homeScore}–${awayScore} ${awayTeam} (xG ${summary.homeXgUsed.toFixed(2)}–${summary.awayXgUsed.toFixed(2)})`,
      '',
      ...summary.paragraphs,
    ];
    try {
      await navigator.clipboard.writeText(textBlocks.join('\n\n'));
      setCopied(true);
      toast.success('Post-match tactical summary copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  if (!isConcluded) {
    return null;
  }

  const displayHomeXg =
    summary?.homeXgUsed ?? (Number.isFinite(Number(homeXg)) ? Number(homeXg) : null);
  const displayAwayXg =
    summary?.awayXgUsed ?? (Number.isFinite(Number(awayXg)) ? Number(awayXg) : null);

  return (
    <section
      aria-label="Post-Match Tactical Summary and Expected Goals Review"
      data-testid="post-match-gemini-summary"
      className={`rounded-xl border border-border bg-card p-5 sm:p-6 space-y-5 ${className}`.trim()}
    >
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted-foreground font-mono tabular-nums">
            <span className="text-primary font-semibold font-sans">Post-Match Tactical Review</span>
            {league && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{league}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              FT {homeScore}–{awayScore}
            </span>
            {displayHomeXg !== null && displayAwayXg !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  xG {displayHomeXg.toFixed(2)}–{displayAwayXg.toFixed(2)}
                </span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-foreground">
            {summary?.headline || `${homeTeam} ${homeScore}–${awayScore} ${awayTeam} Tactical Breakdown`}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {summary && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="h-8 gap-1.5 text-xs whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Summary'}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => generateSummary(true)}
            className="h-8 gap-1.5 text-xs whitespace-nowrap"
            data-testid="post-match-regenerate-btn"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Analyzing...' : 'Regenerate'}</span>
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {loading && !summary && (
        <div className="space-y-3 pt-1" data-testid="post-match-summary-loading">
          <p className="text-xs text-muted-foreground">
            Synthesizing tactical turning points and Expected Goals anomalies...
          </p>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[94%]" />
          <Skeleton className="h-4 w-[88%]" />
          <div className="pt-2 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[91%]" />
          </div>
          <div className="pt-2 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[86%]" />
          </div>
        </div>
      )}

      {/* Honest Error State (no simulated fallback content) */}
      {error && !loading && (
        <div
          role="alert"
          data-testid="post-match-summary-error"
          className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2 text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Post-match summary could not be generated</p>
              <p className="text-muted-foreground">{error}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => generateSummary(true)}
            className="h-8 text-xs shrink-0 whitespace-nowrap"
            data-testid="post-match-retry-btn"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 3-Paragraph Narrative + Structured Tactical & xG Breakdown */}
      {summary && (
        <div className="space-y-5">
          <div className="space-y-3.5 text-sm leading-relaxed text-foreground/90 max-w-[72ch]">
            {summary.paragraphs.map((paragraph, idx) => (
              <p key={idx} data-testid="post-match-paragraph">
                {paragraph}
              </p>
            ))}
          </div>

          {(summary.tacticalTurningPoints.length > 0 || summary.xgAnomalies.length > 0) && (
            <div className="pt-4 border-t border-border grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Column 1: Key Tactical Turning Points */}
              {summary.tacticalTurningPoints.length > 0 && (
                <div className="space-y-2.5" data-testid="post-match-turning-points">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Compass className="h-3.5 w-3.5 text-primary" />
                    <span>Key Tactical Turning Points</span>
                  </div>
                  <ul className="divide-y divide-border/60">
                    {summary.tacticalTurningPoints.map((tp, idx) => (
                      <li key={idx} className="py-2.5 first:pt-1 last:pb-0 flex items-start gap-3">
                        <span className="font-mono tabular-nums text-xs font-bold text-primary w-10 shrink-0 pt-0.5">
                          {tp.minute}
                        </span>
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-bold text-foreground">{tp.title}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {tp.impact}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Column 2: Expected Goals (xG) Anomalies */}
              {summary.xgAnomalies.length > 0 && (
                <div className="space-y-2.5" data-testid="post-match-xg-anomalies">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Activity className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Expected Goals (xG) Anomalies</span>
                  </div>
                  <ul className="divide-y divide-border/60">
                    {summary.xgAnomalies.map((anomaly, idx) => (
                      <li key={idx} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">{anomaly.metric}</span>
                          <span className="font-mono tabular-nums text-xs text-muted-foreground">
                            Expected {anomaly.expectedValue} · Actual {anomaly.actualValue}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {anomaly.verdict}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default PostMatchGeminiSummary;
