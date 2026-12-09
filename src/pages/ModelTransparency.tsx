import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useEngineCompetitions, useEngineModelEvaluation } from '@/hooks/useFootballEngine';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Database,
  Info,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface LegacyPredictionAuditSummary {
  sampleSize: number;
  brierScore: string | null;
  logLoss: string | null;
  observedHitRatePct: number | null;
}

export default function ModelTransparency() {
  const [leagueFilter, setLeagueFilter] = useState<string>('all');
  const [versionFilter, setVersionFilter] = useState<string>('all');
  const [legacySummary, setLegacySummary] = useState<LegacyPredictionAuditSummary>({
    sampleSize: 0,
    brierScore: null,
    logLoss: null,
    observedHitRatePct: null,
  });
  const [legacyError, setLegacyError] = useState<string | null>(null);

  const { data: competitionsRes } = useEngineCompetitions();
  const {
    data: evalRes,
    isLoading: evalLoading,
    isError: evalError,
  } = useEngineModelEvaluation({
    league: leagueFilter,
    modelVersion: versionFilter,
  });

  const supportedCompetitions = useMemo(() => competitionsRes?.data || [], [competitionsRes]);
  const report = evalRes?.data;

  // Query ONLY valid columns on legacy `predictions` table (`id, league, confidence, prediction, result`)
  // — fixing the previous HTTP 400 Bad Request caused by non-existent home_score/away_score/status columns.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('predictions')
          .select('id, league, confidence, prediction, result, ai_model')
          .not('result', 'is', null)
          .not('confidence', 'is', null)
          .limit(300);

        if (!mounted) return;
        if (error) {
          setLegacyError('Legacy predictions archive unavailable.');
          return;
        }

        const settled: Array<{ p: number; hit: 0 | 1 }> = [];
        for (const row of data || []) {
          const conf = Number(row.confidence);
          if (!Number.isFinite(conf) || conf <= 0 || conf > 100) continue;
          const resNorm = String(row.result || '').toLowerCase().trim();
          const predNorm = String(row.prediction || '').toLowerCase().trim();

          let hit: 0 | 1 | null = null;
          if (resNorm === 'won' || resNorm === 'win' || resNorm === 'correct') hit = 1;
          else if (resNorm === 'lost' || resNorm === 'loss' || resNorm === 'incorrect') hit = 0;
          else if (resNorm && predNorm && resNorm === predNorm) hit = 1;

          if (hit !== null) {
            settled.push({ p: Math.max(0.01, Math.min(0.99, conf / 100)), hit });
          }
        }

        if (settled.length > 0) {
          const n = settled.length;
          const brier = settled.reduce((s, r) => s + Math.pow(r.p - r.hit, 2), 0) / n;
          const ll =
            settled.reduce(
              (s, r) => s + -(r.hit * Math.log(r.p) + (1 - r.hit) * Math.log(1 - r.p)),
              0
            ) / n;
          const hits = settled.reduce((s, r) => s + r.hit, 0);
          setLegacySummary({
            sampleSize: n,
            brierScore: brier.toFixed(4),
            logLoss: ll.toFixed(4),
            observedHitRatePct: Math.round((hits / n) * 100),
          });
        }
      } catch {
        if (mounted) setLegacyError('Unable to reach predictions archive.');
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title="Model Transparency & Empirical Calibration | PredictPro"
        description="Evaluate PredictPro football statistical forecasts against verified completed match results with reproducible Brier Score, Log Loss, calibration curves, and sample-size disclosures."
        canonical="/model-transparency"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-7xl px-4 sm:px-6 py-7 pb-20 space-y-6">
        <Breadcrumbs currentTitle="Model Evaluation & Transparency" />

        {/* Header */}
        <div className="border-b border-white/10 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Model Evaluation &amp; Calibration Ledger</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Reproducible Forecast Accuracy, Brier Score &amp; Uncertainty Audit
            </h1>
            <p className="text-xs sm:text-sm text-[#A7B2BE] max-w-3xl">
              Every statistical forecast on PredictPro is versioned and audited against verified completed match results. Historical predictions stored in <span className="font-mono text-white">model_evaluations</span> are immutable and never overwritten when model parameters evolve.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#A7B2BE] bg-[#141E27] border border-white/10 px-3.5 py-2 rounded-lg shrink-0">
            <Calendar className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
            <span>
              Window:{' '}
              {report?.dateRange.from && report?.dateRange.to
                ? `${report.dateRange.from} → ${report.dateRange.to}`
                : evalLoading
                ? 'Calculating...'
                : 'Unavailable'}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#141E27] border border-white/10 rounded-xl p-4">
          <div className="space-y-1">
            <label htmlFor="eval-league-filter" className="text-[11px] font-mono text-[#A7B2BE]">
              Competition Filter
            </label>
            <select
              id="eval-league-filter"
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value)}
              className="w-full min-h-[44px] sm:h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              <option value="all">All Supported Competitions</option>
              {supportedCompetitions.map((c) => (
                <option key={c.id} value={c.espnCode}>
                  {c.name} ({c.country})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="eval-version-filter" className="text-[11px] font-mono text-[#A7B2BE]">
              Model Version
            </label>
            <select
              id="eval-version-filter"
              value={versionFilter}
              onChange={(e) => setVersionFilter(e.target.value)}
              className="w-full min-h-[44px] sm:h-9 rounded-md border border-white/15 bg-[#101820] text-white px-2.5 text-xs font-medium"
            >
              <option value="all">All Recorded Versions</option>
              {(report?.availableModelVersions || ['poisson-baseline-v1']).map((ver) => (
                <option key={ver} value={ver}>
                  {ver}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-[#A7B2BE] block">Evaluation Source</span>
            <div className="min-h-[44px] sm:h-9 rounded-md border border-white/10 bg-[#101820] px-3 flex items-center text-xs font-mono text-[#16C784] truncate">
              {evalLoading
                ? 'Loading...'
                : report?.evaluationSource === 'model_evaluations_db'
                ? 'Immutable DB Ledger'
                : report?.evaluationSource === 'hybrid'
                ? 'DB Ledger + Engine Backtest'
                : 'Completed-Match Engine Backtest'}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-mono text-[#A7B2BE] block">Last Evaluated</span>
            <div className="min-h-[44px] sm:h-9 rounded-md border border-white/10 bg-[#101820] px-3 flex items-center text-xs font-mono text-white truncate">
              {report?.evaluatedAt ? report.evaluatedAt.slice(0, 16).replace('T', ' ') : 'Pending'}
            </div>
          </div>
        </div>

        {/* Core Evaluation KPI Cards */}
        {evalLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 bg-white/10 rounded-xl" />
            ))}
          </div>
        ) : evalError || !report ? (
          <Card className="border-[#F5B942]/30 bg-[#141E27] text-white">
            <CardContent className="p-5 flex items-center gap-3 text-xs text-[#F5B942]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>
                Unable to retrieve model evaluation data from the Central Football Data Engine right now. No synthetic metrics are displayed.
              </span>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className="border-white/10 bg-[#141E27] text-white">
                <CardContent className="p-4 space-y-1">
                  <span className="text-[11px] font-mono text-[#A7B2BE]">Sample Size (N)</span>
                  <p className="text-2xl font-black font-mono tabular-nums text-white">
                    {report.sampleSize}
                  </p>
                  <p className="text-[11px] text-[#A7B2BE]">
                    of {report.totalCompletedObserved} finished matches
                  </p>
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-[#141E27] text-white">
                <CardContent className="p-4 space-y-1">
                  <span className="text-[11px] font-mono text-[#A7B2BE]">3-Way Brier Score</span>
                  <p className="text-2xl font-black font-mono tabular-nums text-[#16C784]">
                    {report.metrics.brierScore3Way != null
                      ? report.metrics.brierScore3Way.toFixed(4)
                      : 'Unavailable'}
                  </p>
                  <p className="text-[11px] text-[#A7B2BE]">0.000 ideal · 0.667 uniform</p>
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-[#141E27] text-white">
                <CardContent className="p-4 space-y-1">
                  <span className="text-[11px] font-mono text-[#A7B2BE]">Multi-Class Log Loss</span>
                  <p className="text-2xl font-black font-mono tabular-nums text-white">
                    {report.metrics.logLoss != null ? report.metrics.logLoss.toFixed(4) : 'Unavailable'}
                  </p>
                  <p className="text-[11px] text-[#A7B2BE]">Lower indicates sharper calibration</p>
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-[#141E27] text-white">
                <CardContent className="p-4 space-y-1">
                  <span className="text-[11px] font-mono text-[#A7B2BE]">Prediction Coverage</span>
                  <p className="text-2xl font-black font-mono tabular-nums text-[#F5B942]">
                    {report.predictionCoveragePct != null
                      ? `${report.predictionCoveragePct.toFixed(1)}%`
                      : 'Unavailable'}
                  </p>
                  <p className="text-[11px] text-[#A7B2BE]">Settled matches evaluated</p>
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-[#141E27] text-white">
                <CardContent className="p-4 space-y-1">
                  <span className="text-[11px] font-mono text-[#A7B2BE]">Expected vs Observed</span>
                  <p className="text-2xl font-black font-mono tabular-nums text-white">
                    {report.metrics.meanProjectedProbPct != null &&
                    report.metrics.observedProjectedHitPct != null
                      ? `${report.metrics.meanProjectedProbPct}% / ${report.metrics.observedProjectedHitPct}%`
                      : 'Unavailable'}
                  </p>
                  <p className="text-[11px] text-[#A7B2BE]">Mean confidence vs top-pick rate</p>
                </CardContent>
              </Card>
            </div>

            {/* Calibration Curve & Competition Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-7 border-white/10 bg-[#141E27] text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                    <span>Calibration Reliability Curve (Expected % vs Observed %)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {report.sampleSize >= 6 && report.calibrationBins.length >= 2 ? (
                    <div
                      role="region"
                      aria-label={`Calibration reliability chart across ${report.calibrationBins.length} probability bins from ${report.sampleSize} settled matches`}
                      className="space-y-2.5"
                    >
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={report.calibrationBins}
                            margin={{ top: 10, right: 18, left: -10, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                            <XAxis dataKey="binLabel" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#101820',
                                borderColor: 'rgba(255,255,255,0.15)',
                                color: '#FFFFFF',
                                fontSize: '12px',
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <ReferenceLine y={50} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
                            <Line
                              type="monotone"
                              dataKey="expectedPct"
                              name="Model Expected %"
                              stroke="#F5B942"
                              strokeWidth={2}
                            />
                            <Line
                              type="monotone"
                              dataKey="observedPct"
                              name="Observed Outcome %"
                              stroke="#16C784"
                              strokeWidth={2.5}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                      <p className="text-[11px] font-mono text-[#A7B2BE] leading-relaxed">
                        Calibration summary ({report.sampleSize} settled matches):{' '}
                        {report.calibrationBins
                          .map((b) => `${b.binLabel}: exp ${b.expectedPct}% vs obs ${b.observedPct}%`)
                          .join(' · ')}
                      </p>
                    </div>
                  ) : (
                    <div className="py-10 text-center text-xs text-[#A7B2BE] border border-dashed border-white/15 rounded-xl bg-[#101820]">
                      Insufficient settled sample bins (N &lt; 6 or &lt; 2 probability buckets) for reliability plotting. Adjust filters or sync more finished matches.
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-5 border-white/10 bg-[#141E27] text-white overflow-hidden">
                <CardHeader className="pb-2 border-b border-white/10">
                  <CardTitle className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                    <Database className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                    <span>By-Competition Calibration Breakdown</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  {report.leagueBreakdown.length === 0 ? (
                    <p className="p-5 text-xs text-[#A7B2BE]">
                      No settled records match the current competition filter.
                    </p>
                  ) : (
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#101820] border-b border-white/10 text-[#A7B2BE]">
                          <th className="py-2 px-3 text-left">Competition</th>
                          <th className="py-2 px-2 text-right">N</th>
                          <th className="py-2 px-2 text-right">Brier</th>
                          <th className="py-2 px-2 text-right">LogLoss</th>
                          <th className="py-2 px-3 text-right">Top-1</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                        {report.leagueBreakdown.map((lg) => (
                          <tr key={lg.league} className="hover:bg-white/5">
                            <td className="py-2.5 px-3 font-sans font-semibold text-white">
                              <div className="flex items-center gap-2">
                                <CompetitionLogo league={lg.league} size="xs" />
                                <span className="truncate max-w-[140px]">{lg.league}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right text-[#A7B2BE]">{lg.sampleSize}</td>
                            <td className="py-2.5 px-2 text-right text-[#16C784]">
                              {lg.brierScore3Way?.toFixed(3) ?? '—'}
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              {lg.logLoss?.toFixed(3) ?? '—'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-[#F5B942]">
                              {lg.accuracyPct != null ? `${lg.accuracyPct}%` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Historical Forecasts vs Actual Outcomes Ledger */}
            <Card className="border-white/10 bg-[#141E27] text-white overflow-hidden">
              <CardHeader className="pb-3 border-b border-white/10 flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm sm:text-base font-extrabold">
                  Historical Model Forecasts vs Actual Results (Versioned Ledger)
                </CardTitle>
                <span className="text-[11px] font-mono text-[#A7B2BE]">
                  Showing {Math.min(25, report.records.length)} of {report.sampleSize} evaluated matches
                </span>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                {report.records.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#A7B2BE]">
                    No settled model evaluation rows matched the selected filters.
                  </div>
                ) : (
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#101820] border-b border-white/10 text-[#A7B2BE]">
                        <th className="py-2.5 px-3 text-left">Date</th>
                        <th className="py-2.5 px-3 text-left">Fixture &amp; Competition</th>
                        <th className="py-2.5 px-2 text-left">Model Version</th>
                        <th className="py-2.5 px-2 text-right">H / D / A Prob</th>
                        <th className="py-2.5 px-2 text-center">Score &amp; Outcome</th>
                        <th className="py-2.5 px-2 text-right">Brier</th>
                        <th className="py-2.5 px-3 text-right">LogLoss</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                      {report.records.slice(0, 25).map((rec) => (
                        <tr key={rec.id} className="hover:bg-white/5">
                          <td className="py-2.5 px-3 text-[#A7B2BE] whitespace-nowrap">
                            {rec.kickoffAt.slice(0, 10)}
                          </td>
                          <td className="py-2.5 px-3 font-sans">
                            <p className="font-bold text-white">
                              {rec.homeTeam} vs {rec.awayTeam}
                            </p>
                            <p className="text-[11px] text-[#A7B2BE]">{rec.league}</p>
                          </td>
                          <td className="py-2.5 px-2">
                            <Badge
                              variant="outline"
                              className="text-[10px] border-white/15 text-[#A7B2BE]"
                            >
                              {rec.modelVersion}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-2 text-right whitespace-nowrap">
                            {Math.round(rec.probHome * 100)}% / {Math.round(rec.probDraw * 100)}% /{' '}
                            {Math.round(rec.probAway * 100)}%
                          </td>
                          <td className="py-2.5 px-2 text-center whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              {rec.isCorrect ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#16C784]" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 text-rose-400" />
                              )}
                              <span>
                                {rec.actualHomeScore ?? '?'}-{rec.actualAwayScore ?? '?'} (
                                {rec.actualOutcome || 'Pending'})
                              </span>
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right text-[#16C784]">
                            {rec.brierScore != null ? rec.brierScore.toFixed(3) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {rec.logLoss != null ? rec.logLoss.toFixed(3) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Legacy Predictions Archive Audit + Methodology & Limitations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold flex items-center gap-2">
                  <Database className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
                  <span>Supabase Legacy Predictions Audit</span>
                </h2>
                <span className="text-[11px] font-mono text-[#A7B2BE]">
                  N = {legacySummary.sampleSize}
                </span>
              </div>
              {legacyError ? (
                <p className="text-xs text-[#F5B942]">{legacyError}</p>
              ) : legacySummary.sampleSize === 0 ? (
                <p className="text-xs text-[#A7B2BE]">
                  0 settled rows with recorded outcomes in the legacy <span className="font-mono">predictions</span> table. Evaluation relies on the Central Engine &amp; <span className="font-mono">model_evaluations</span> ledger above.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[10px] text-[#A7B2BE] block">Binary Brier</span>
                    <strong className="text-sm text-[#16C784]">{legacySummary.brierScore}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[10px] text-[#A7B2BE] block">Log Loss</span>
                    <strong className="text-sm text-white">{legacySummary.logLoss}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#101820] border border-white/10">
                    <span className="text-[10px] text-[#A7B2BE] block">Hit Rate</span>
                    <strong className="text-sm text-[#F5B942]">
                      {legacySummary.observedHitRatePct}%
                    </strong>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7 border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-5 space-y-2.5">
              <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#F5B942]">
                <Info className="h-4 w-4" aria-hidden="true" />
                <span>Methodology, Calibration Boundaries &amp; Limitations</span>
              </h2>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#A7B2BE]">
                {(report?.limitations || [
                  'Probabilities derive from Bivariate Poisson attacking/defensive intensities rather than subjective tips.',
                  'Single-match outcomes carry irreducible football variance (red cards, penalties, finishing streaks).',
                  'Historical model versions are preserved in immutable database rows and never overwritten.',
                ]).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold">
                <Link
                  to="/methodology"
                  className="text-[#16C784] hover:underline inline-flex items-center gap-1"
                >
                  <span>Full Methodology</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/educational-disclaimer"
                  className="text-[#16C784] hover:underline inline-flex items-center gap-1"
                >
                  <span>Educational Disclaimer</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/football-assistant"
                  className="text-[#F5B942] hover:underline inline-flex items-center gap-1"
                >
                  <span>Ask AI Football Analyst</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
