import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, ArrowUpRight, AlertCircle, FileText } from 'lucide-react';
import type { DailyBriefingData, DailyBriefingMode } from '@/server/dailyBriefingHandler';

interface DailyMatchdayBriefingCardProps {
  defaultMode?: DailyBriefingMode;
  className?: string;
}

export const DailyMatchdayBriefingCard: React.FC<DailyMatchdayBriefingCardProps> = ({
  defaultMode = 'morning',
  className = '',
}) => {
  const [mode, setMode] = useState<DailyBriefingMode>(defaultMode);
  const [data, setData] = useState<DailyBriefingData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadBriefing = useCallback(
    async (targetMode: DailyBriefingMode, forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/daily-briefing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: targetMode, forceRefresh }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(json?.error || `Briefing request failed (${res.status})`);
        }
        setData(json as DailyBriefingData);
      } catch (err: any) {
        setError(err?.message || 'Unable to retrieve daily AI matchday briefing.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadBriefing(mode, false);
  }, [mode, loadBriefing]);

  return (
    <section
      aria-label="Automated AI Daily Matchday Briefing"
      className={`rounded-lg border border-border bg-card text-card-foreground ${className}`}
    >
      {/* Header Toolbar */}
      <div className="px-4 py-3.5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
            <span className="font-semibold uppercase tracking-wider text-primary">
              Automated Matchday Research
            </span>
            <span>·</span>
            <span className="font-mono tabular-nums">
              {data?.dateLabel || new Date().toISOString().slice(0, 10)}
            </span>
            {data && (
              <>
                <span>·</span>
                <span className="font-mono tabular-nums">
                  {data.fixturesAnalyzed} fixtures · {data.resultsAnalyzed} settled
                </span>
              </>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
            {data?.headline || 'Daily Quantitative Matchday Briefing & Recap'}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-md border border-border overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setMode('morning')}
              className={`px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                mode === 'morning'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              Morning Slate
            </button>
            <button
              type="button"
              onClick={() => setMode('evening')}
              className={`px-2.5 py-1.5 font-medium border-l border-border transition-colors cursor-pointer ${
                mode === 'evening'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              Evening Recap
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadBriefing(mode, true)}
            disabled={loading}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Body States: Loading / Error / Empty / Populated */}
      <div className="p-4 sm:p-5">
        {loading && (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 text-sm">
            <div className="flex items-start gap-2.5 text-destructive">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Daily Briefing Unavailable</p>
                <p className="text-xs text-muted-foreground mt-0.5">{error}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => loadBriefing(mode, true)}
              className="shrink-0 text-xs"
            >
              Retry Briefing
            </Button>
          </div>
        )}

        {!loading && !error && data && data.keyFixtures.length === 0 && data.recapHighlights.length === 0 && (
          <div className="flex items-center gap-2.5 py-4 text-xs text-muted-foreground">
            <FileText className="h-4 w-4 shrink-0" />
            <span>No scheduled or recently concluded fixtures matched the current briefing window.</span>
          </div>
        )}

        {!loading && !error && data && (data.keyFixtures.length > 0 || data.executiveSummary.length > 0) && (
          <div className="space-y-4">
            {/* Editorial Executive Summary */}
            <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
              {data.executiveSummary.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Key Fixtures Table (Flat divide-y rows, zero nested cards) */}
            {data.keyFixtures.length > 0 && (
              <div className="border-t border-border pt-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Spotlight Fixtures &amp; Model Projections
                </div>
                <div className="divide-y divide-border">
                  {data.keyFixtures.map((fix, idx) => (
                    <div
                      key={`${fix.slug}-${idx}`}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            to={`/predict/${fix.slug}`}
                            className="font-semibold text-foreground hover:text-primary inline-flex items-center gap-1"
                          >
                            {fix.match}
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                          <span className="text-muted-foreground">· {fix.league}</span>
                        </div>
                        <p className="text-muted-foreground">{fix.rationale}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                        <span className="text-muted-foreground">{fix.xGProjection}</span>
                        <span className="font-semibold text-foreground">{fix.recommendedAngle}</span>
                        <span className="font-bold text-primary">{fix.modelConfidencePct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recap Highlights & Risk Watch Footer */}
            <div className="border-t border-border pt-3 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-8 space-y-1">
                <span className="font-semibold uppercase tracking-wider text-muted-foreground block">
                  Recap &amp; Market Signals
                </span>
                <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                  {data.recapHighlights.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="lg:col-span-4 space-y-1">
                <span className="font-semibold uppercase tracking-wider text-muted-foreground block">
                  Portfolio Risk Watch
                </span>
                <p className="text-muted-foreground leading-relaxed">{data.riskWatch}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default DailyMatchdayBriefingCard;
