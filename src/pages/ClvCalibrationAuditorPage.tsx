import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { LeagueNavigationStrip } from '@/components/LeagueNavigationStrip';
import { MarketQuickStrip } from '@/components/MarketQuickStrip';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DEFAULT_CALIBRATION_LEDGER,
  computeCalibrationAudit,
  type CalibrationAuditEntry,
  type CalibrationLeagueTier,
} from '@/utils/poissonMultiMarket';
import {
  Activity,
  AlertTriangle,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

interface CalibrationCritiqueResponse {
  verdictHeadline: string;
  calibrationDiagnosis: string;
  sharpMarketEdge: string;
  stakingRecommendation: string;
  model: string;
  generatedAt: string;
}

type TierFilter = 'ALL' | CalibrationLeagueTier;

const TIER_FILTERS: Array<{ value: TierFilter; label: string }> = [
  { value: 'ALL', label: 'All Tiers' },
  { value: 'Top 5', label: 'Top 5' },
  { value: 'UEFA / Cup', label: 'UEFA / Cup' },
  { value: 'Emerging / Global', label: 'Emerging / Global' },
];

export default function ClvCalibrationAuditorPage() {
  const [ledger, setLedger] = useState<CalibrationAuditEntry[]>(DEFAULT_CALIBRATION_LEDGER);
  const [tierFilter, setTierFilter] = useState<TierFilter>('ALL');
  const [kellyFraction, setKellyFraction] = useState<number>(0.25);

  const [newMatch, setNewMatch] = useState('Liverpool vs Newcastle');
  const [newLeague, setNewLeague] = useState('Premier League');
  const [newTier, setNewTier] = useState<CalibrationLeagueTier>('Top 5');
  const [newMarket, setNewMarket] = useState('AH -0.25 Home');
  const [newProb, setNewProb] = useState(64);
  const [newTakenOdds, setNewTakenOdds] = useState(1.85);
  const [newClosingOdds, setNewClosingOdds] = useState(1.74);
  const [newWon, setNewWon] = useState(true);

  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [critiqueError, setCritiqueError] = useState<string | null>(null);
  const [critiqueData, setCritiqueData] = useState<CalibrationCritiqueResponse | null>(null);

  const filteredEntries = useMemo(() => {
    if (tierFilter === 'ALL') return ledger;
    return ledger.filter((row) => row.tier === tierFilter);
  }, [ledger, tierFilter]);

  const audit = useMemo(
    () => computeCalibrationAudit(filteredEntries, kellyFraction),
    [filteredEntries, kellyFraction]
  );

  const handleAddSettledPick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatch.trim() || !newMarket.trim()) return;
    const entry: CalibrationAuditEntry = {
      id: `cal-user-${Date.now()}`,
      match: newMatch.trim(),
      league: newLeague.trim() || 'Global League',
      tier: newTier,
      market: newMarket.trim(),
      predictedProbPct: Math.min(95, Math.max(20, Number(newProb) || 60)),
      takenOdds: Math.max(1.05, Number(newTakenOdds) || 1.85),
      closingOddsNoVig: Math.max(1.03, Number(newClosingOdds) || 1.75),
      outcomeWon: newWon,
    };
    setLedger((prev) => [entry, ...prev]);
    setCritiqueData(null);
    toast.success(`Added ${entry.match} to Calibration Ledger`);
  };

  const handleResetDefaults = () => {
    setLedger(DEFAULT_CALIBRATION_LEDGER);
    setTierFilter('ALL');
    setKellyFraction(0.25);
    setCritiqueData(null);
    setCritiqueError(null);
    toast.success('Restored 16-match calibrated baseline ledger');
  };

  const handleRemoveEntry = (id: string) => {
    setLedger((prev) => prev.filter((item) => item.id !== id));
    setCritiqueData(null);
  };

  const handleFetchCritique = async () => {
    if (audit.totalEntries === 0) return;
    setCritiqueLoading(true);
    setCritiqueError(null);
    try {
      const res = await fetch('/api/calibration-critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          totalEntries: audit.totalEntries,
          overallAccuracyPct: audit.overallAccuracyPct,
          modelBrierScore: audit.modelBrierScore,
          baselineImpliedBrier: audit.baselineImpliedBrier,
          brierSkillScorePct: audit.brierSkillScorePct,
          avgLogLoss: audit.avgLogLoss,
          clvBeatRatePct: audit.clvBeatRatePct,
          avgClvPct: audit.avgClvPct,
          flatRoiPct: audit.flatRoiPct,
          kellyRoiPct: audit.kellyRoiPct,
          tierFilter,
          decileSummary: audit.decileBuckets,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Audit request failed (${res.status})`);
      }
      setCritiqueData(data);
    } catch (err: any) {
      setCritiqueError(err?.message || 'Unable to generate AI calibration critique.');
    } finally {
      setCritiqueLoading(false);
    }
  };

  // Pure SVG polylines for Flat vs Fractional Kelly bankroll curves
  const chartGeometry = useMemo(() => {
    const flat = audit.flatBankrollCurve;
    const kelly = audit.kellyBankrollCurve;
    const allVals = [...flat, ...kelly, 95, 105];
    const minVal = Math.min(...allVals) - 2;
    const maxVal = Math.max(...allVals) + 2;
    const span = Math.max(10, maxVal - minVal);
    const width = 560;
    const height = 170;
    const len = Math.max(2, flat.length);

    const toPoints = (arr: number[]) =>
      arr
        .map((v, idx) => {
          const x = (idx / Math.max(1, len - 1)) * (width - 24) + 12;
          const y = height - 16 - ((v - minVal) / span) * (height - 32);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    const baselineY = height - 16 - ((100 - minVal) / span) * (height - 32);

    return {
      width,
      height,
      flatPoints: toPoints(flat),
      kellyPoints: toPoints(kelly),
      baselineY: Number(baselineY.toFixed(1)),
      flatFinal: flat[flat.length - 1] ?? 100,
      kellyFinal: kelly[kelly.length - 1] ?? 100,
    };
  }, [audit.flatBankrollCurve, audit.kellyBankrollCurve]);

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title="CLV & Brier Score Calibration Auditor | PredictPro"
        description="Audit historical Closing Line Value, Brier Skill Score, log-loss reliability buckets, and flat vs fractional Kelly bankroll curves with AI risk critique."
        canonical="/clv-calibration-auditor"
        keywords="clv calibration auditor, brier skill score football, closing line value calculator, fractional kelly bankroll simulator"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Audited Track Record', item: '/track-record' },
          { name: 'CLV Calibration Auditor', item: '/clv-calibration-auditor' },
        ]}
      />

      <Navbar />
      <LeagueNavigationStrip />
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 pt-3">
        <MarketQuickStrip />
      </div>

      <main className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 space-y-6" id="main-content">
        <Breadcrumbs
          items={[
            { label: 'Predictions Hub', href: '/' },
            { label: 'Audited Track Record', href: '/track-record' },
            { label: 'CLV & Brier Calibration Auditor' },
          ]}
        />

        <header className="rounded-xl border border-border bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>Brier Skill &amp; Log-Loss Engine</span>
              <span aria-hidden="true">·</span>
              <span>No-Vig Closing Line Value</span>
              <span aria-hidden="true">·</span>
              <span>Fractional Kelly Bankroll Test</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground [text-wrap:balance]">
              Historical CLV &amp; Brier Score Calibration Auditor
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Measure true predictive edge beyond raw win-loss luck. Compare forecast probabilities against settled match outcomes, benchmark no-vig closing line value, and simulate fractional Kelly bankroll compounding.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/track-record"
              className="inline-flex items-center justify-center min-h-[36px] px-3.5 py-2 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              Public Track Record
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetDefaults}
              className="whitespace-nowrap shrink-0"
              data-testid="clv-reset-btn"
            >
              <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Reset Ledger
            </Button>
          </div>
        </header>

        {/* Filter & Kelly Fraction Control Strip */}
        <section className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4" aria-label="Audit Tier and Kelly Controls">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Competition Tier:</span>
            {TIER_FILTERS.map((tf) => (
              <button
                key={tf.value}
                type="button"
                onClick={() => setTierFilter(tf.value)}
                data-testid={`tier-filter-${tf.value}`}
                className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tierFilter === tf.value
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 min-w-[240px]">
            <label htmlFor="kelly-fraction-slider" className="text-xs font-medium text-foreground whitespace-nowrap">
              Kelly Fraction:
            </label>
            <input
              id="kelly-fraction-slider"
              type="range"
              min={0.15}
              max={0.5}
              step={0.05}
              value={kellyFraction}
              onChange={(e) => setKellyFraction(Number(e.target.value))}
              className="flex-1 accent-primary cursor-pointer"
              data-testid="kelly-fraction-slider"
            />
            <span className="text-xs font-mono tabular-nums font-semibold text-foreground w-12 text-right">
              {kellyFraction.toFixed(2)}x
            </span>
          </div>
        </section>

        {audit.totalEntries === 0 ? (
          <section className="rounded-xl border border-border bg-white dark:bg-slate-900 p-8 text-center space-y-3" data-testid="clv-empty-state">
            <p className="text-sm font-medium text-foreground">No settled picks remain in this competition tier filter.</p>
            <p className="text-xs text-muted-foreground">Add a new settled pick below or reset the default 16-match calibrated baseline ledger.</p>
            <Button type="button" onClick={handleResetDefaults} variant="outline">
              Restore Default Baseline
            </Button>
          </section>
        ) : (
          <>
            {/* Top Calibration & CLV KPI Grid */}
            <section className="grid grid-cols-2 lg:grid-cols-6 gap-3 font-mono tabular-nums" aria-label="Calibration KPIs">
              <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4">
                <div className="text-xs font-sans text-muted-foreground">Model Brier Score</div>
                <div className="text-xl font-bold text-foreground mt-1" data-testid="audit-brier-score">
                  {audit.modelBrierScore.toFixed(4)}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Market {audit.baselineImpliedBrier.toFixed(4)}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4">
                <div className="text-xs font-sans text-muted-foreground">Brier Skill Score</div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    audit.brierSkillScorePct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'
                  }`}
                  data-testid="audit-brier-skill"
                >
                  {audit.brierSkillScorePct >= 0 ? '+' : ''}{audit.brierSkillScorePct}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Log-Loss {audit.avgLogLoss.toFixed(3)}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4">
                <div className="text-xs font-sans text-muted-foreground">CLV Beat Rate</div>
                <div className="text-xl font-bold text-foreground mt-1" data-testid="audit-clv-beat">
                  {audit.clvBeatRatePct}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Sample n = {audit.totalEntries}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4">
                <div className="text-xs font-sans text-muted-foreground">Avg No-Vig CLV</div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    audit.avgClvPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                  data-testid="audit-avg-clv"
                >
                  {audit.avgClvPct >= 0 ? '+' : ''}{audit.avgClvPct}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Win Rate {audit.overallAccuracyPct}%
                </div>
              </div>

              <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4">
                <div className="text-xs font-sans text-muted-foreground">Flat 1u ROI</div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    audit.flatRoiPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'
                  }`}
                >
                  {audit.flatRoiPct >= 0 ? '+' : ''}{audit.flatRoiPct}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  End {chartGeometry.flatFinal.toFixed(1)}u
                </div>
              </div>

              <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4">
                <div className="text-xs font-sans text-muted-foreground">{kellyFraction.toFixed(2)}x Kelly ROI</div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    audit.kellyRoiPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'
                  }`}
                  data-testid="audit-kelly-roi"
                >
                  {audit.kellyRoiPct >= 0 ? '+' : ''}{audit.kellyRoiPct}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  End {chartGeometry.kellyFinal.toFixed(1)}u
                </div>
              </div>
            </section>

            {/* Bankroll Trajectory SVG + Decile Reliability Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-6 rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">Flat 2% vs {kellyFraction.toFixed(2)}x Fractional Kelly Curve</h2>
                    <p className="text-xs text-muted-foreground font-mono tabular-nums">
                      Starting Bankroll 100.0u · Dashed = Break-even
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-primary font-semibold">— Kelly</span>
                    <span className="text-slate-500">— Flat</span>
                  </div>
                </div>

                <div className="w-full overflow-hidden">
                  <svg
                    viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                    className="w-full h-44"
                    role="img"
                    aria-label="Bankroll growth comparison chart"
                  >
                    <line
                      x1="12"
                      y1={chartGeometry.baselineY}
                      x2={chartGeometry.width - 12}
                      y2={chartGeometry.baselineY}
                      stroke="currentColor"
                      strokeOpacity="0.22"
                      strokeDasharray="4 4"
                    />
                    <polyline
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={chartGeometry.flatPoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={chartGeometry.kellyPoints}
                    />
                  </svg>
                </div>
              </section>

              <section className="lg:col-span-6 rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="border-b border-border pb-3">
                  <h2 className="text-base font-semibold text-foreground">Probability Decile Reliability Buckets</h2>
                  <p className="text-xs text-muted-foreground">
                    Actual hit rate vs forecast confidence across calibration bins
                  </p>
                </div>

                <div className="overflow-x-auto border border-border rounded-lg">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                        <th className="text-left font-medium px-3 py-2">Bucket</th>
                        <th className="text-right font-medium px-3 py-2">n</th>
                        <th className="text-right font-medium px-3 py-2">Model %</th>
                        <th className="text-right font-medium px-3 py-2">Actual %</th>
                        <th className="text-right font-medium px-3 py-2">Gap</th>
                        <th className="text-right font-medium px-3 py-2">CLV</th>
                        <th className="text-right font-medium px-3 py-2">Brier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-mono tabular-nums">
                      {audit.decileBuckets.map((b) => (
                        <tr key={b.rangeLabel} className="h-[38px]">
                          <td className="px-3 font-sans font-medium text-foreground">{b.rangeLabel}</td>
                          <td className="px-3 text-right text-muted-foreground">{b.count}</td>
                          <td className="px-3 text-right text-foreground">{b.avgPredictedPct}%</td>
                          <td className="px-3 text-right text-foreground">{b.actualWinPct}%</td>
                          <td className={`px-3 text-right font-semibold ${b.calibrationGapPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                            {b.calibrationGapPct >= 0 ? '+' : ''}{b.calibrationGapPct}%
                          </td>
                          <td className={`px-3 text-right ${b.avgClvPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                            {b.avgClvPct >= 0 ? '+' : ''}{b.avgClvPct}%
                          </td>
                          <td className="px-3 text-right text-muted-foreground">{b.brierScore.toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* Gemini AI Risk & Calibration Critique */}
            <section className="rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-3" aria-label="AI Calibration Risk Audit">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                    AI Quant Risk &amp; Staking Critique
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Server-side model synthesis diagnosing miscalibration pockets, closing line discipline, and Kelly sizing.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleFetchCritique}
                  disabled={critiqueLoading}
                  className="whitespace-nowrap shrink-0"
                  data-testid="fetch-calibration-critique-btn"
                >
                  {critiqueLoading ? (
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Activity className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  )}
                  {critiqueLoading ? 'Auditing Ledger...' : 'Run AI Calibration Audit'}
                </Button>
              </div>

              {critiqueLoading ? (
                <div className="space-y-2 py-2" aria-busy="true">
                  <div className="h-4 w-2/3 rounded bg-muted animate-pulse" />
                  <div className="h-12 w-full rounded bg-muted animate-pulse" />
                </div>
              ) : critiqueError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 flex items-center justify-between gap-3 text-xs text-destructive" data-testid="critique-error-box">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{critiqueError}</span>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={handleFetchCritique} className="whitespace-nowrap shrink-0">
                    Retry
                  </Button>
                </div>
              ) : critiqueData ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border pt-3 text-xs" data-testid="critique-result-box">
                  <div className="space-y-1">
                    <div className="font-semibold text-sm text-foreground">{critiqueData.verdictHeadline}</div>
                    <p className="text-muted-foreground leading-relaxed">{critiqueData.calibrationDiagnosis}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-foreground">Sharp Closing Line Edge</div>
                    <p className="text-muted-foreground leading-relaxed">{critiqueData.sharpMarketEdge}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-foreground">Recommended Staking Posture</div>
                    <p className="text-muted-foreground leading-relaxed">{critiqueData.stakingRecommendation}</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Filter by competition tier or log custom settled tickets below, then run the AI Calibration Audit for an institutional staking review.
                </p>
              )}
            </section>
          </>
        )}

        {/* Log Custom Settled Pick + Full Ledger Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddSettledPick} className="lg:col-span-4 rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="text-base font-semibold text-foreground border-b border-border pb-2">
              Log Settled Ticket to Audit
            </h2>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Match</label>
              <Input value={newMatch} onChange={(e) => setNewMatch(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">League</label>
                <Input value={newLeague} onChange={(e) => setNewLeague(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Tier</label>
                <select
                  value={newTier}
                  onChange={(e) => setNewTier(e.target.value as CalibrationLeagueTier)}
                  className="w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="Top 5">Top 5</option>
                  <option value="UEFA / Cup">UEFA / Cup</option>
                  <option value="Emerging / Global">Emerging / Global</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Market Selection</label>
              <Input value={newMarket} onChange={(e) => setNewMarket(e.target.value)} required />
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
              <div className="space-y-1">
                <label className="text-xs font-sans text-muted-foreground">Prob (%)</label>
                <Input type="number" min="20" max="95" value={newProb} onChange={(e) => setNewProb(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-sans text-muted-foreground">Taken</label>
                <Input type="number" step="0.02" min="1.05" value={newTakenOdds} onChange={(e) => setNewTakenOdds(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-sans text-muted-foreground">Close NV</label>
                <Input type="number" step="0.02" min="1.03" value={newClosingOdds} onChange={(e) => setNewClosingOdds(Number(e.target.value))} />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setNewWon(true)}
                  className={`px-3 py-1.5 rounded-md border font-medium ${newWon ? 'bg-emerald-600 text-white border-emerald-600' : 'border-border text-muted-foreground'}`}
                >
                  Won
                </button>
                <button
                  type="button"
                  onClick={() => setNewWon(false)}
                  className={`px-3 py-1.5 rounded-md border font-medium ${!newWon ? 'bg-destructive text-white border-destructive' : 'border-border text-muted-foreground'}`}
                >
                  Lost
                </button>
              </div>
              <Button type="submit" size="sm" data-testid="clv-add-pick-btn">
                <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                Append
              </Button>
            </div>
          </form>

          <section className="lg:col-span-8 rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h2 className="text-base font-semibold text-foreground">Settled Calibration Ledger</h2>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                Showing {filteredEntries.length} rows
              </span>
            </div>
            <div className="overflow-x-auto border border-border rounded-lg">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="text-left font-medium px-3 py-2">Fixture &amp; Market</th>
                    <th className="text-right font-medium px-3 py-2">Prob</th>
                    <th className="text-right font-medium px-3 py-2">Taken</th>
                    <th className="text-right font-medium px-3 py-2">Close NV</th>
                    <th className="text-right font-medium px-3 py-2">CLV</th>
                    <th className="text-right font-medium px-3 py-2">Result</th>
                    <th className="text-right font-medium px-2 py-2" aria-label="Remove row" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono tabular-nums">
                  {filteredEntries.map((row) => {
                    const clv = ((row.takenOdds / Math.max(1.02, row.closingOddsNoVig)) - 1) * 100;
                    return (
                      <tr key={row.id} className="h-[40px]">
                        <td className="px-3 font-sans">
                          <div className="font-medium text-foreground">{row.match}</div>
                          <div className="text-[11px] text-muted-foreground">{row.league} · {row.market}</div>
                        </td>
                        <td className="px-3 text-right text-foreground">{row.predictedProbPct}%</td>
                        <td className="px-3 text-right text-foreground">{row.takenOdds.toFixed(2)}</td>
                        <td className="px-3 text-right text-muted-foreground">{row.closingOddsNoVig.toFixed(2)}</td>
                        <td className={`px-3 text-right font-semibold ${clv >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                          {clv >= 0 ? '+' : ''}{clv.toFixed(1)}%
                        </td>
                        <td className={`px-3 text-right font-sans font-semibold ${row.outcomeWon ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                          {row.outcomeWon ? 'WON' : 'LOST'}
                        </td>
                        <td className="px-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveEntry(row.id)}
                            className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                            aria-label={`Remove ${row.match}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border/60" />
      </main>

      <Footer />
    </div>
  );
}
