import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import {
  ShieldCheck,
  BarChart3,
  AlertTriangle,
  Database,
  Info,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

interface SettledRecord {
  id: string;
  league: string;
  predictedProb: number;
  actualHit: 0 | 1;
}

interface CalibrationBin {
  binLabel: string;
  expectedPct: number;
  observedPct: number;
  count: number;
}

export default function ModelTransparency() {
  const [settledRecords, setSettledRecords] = useState<SettledRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryError, setQueryError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setQueryError(null);
      try {
        const { data, error } = await supabase
          .from('predictions')
          .select('id, league, confidence, status, home_score, away_score, prediction')
          .in('status', ['won', 'lost', 'finished'])
          .not('confidence', 'is', null)
          .limit(300);

        if (!mounted) return;
        if (error) {
          setQueryError('Unable to query settled Supabase records right now.');
          setSettledRecords([]);
          return;
        }

        const parsed: SettledRecord[] = [];
        for (const row of data || []) {
          const conf = Number(row.confidence);
          if (!Number.isFinite(conf) || conf <= 0 || conf > 100) continue;

          let actualHit: 0 | 1 | null = null;
          if (row.status === 'won') actualHit = 1;
          else if (row.status === 'lost') actualHit = 0;
          else if (
            typeof row.home_score === 'number' &&
            typeof row.away_score === 'number' &&
            row.prediction
          ) {
            const pred = String(row.prediction).toLowerCase();
            const outcome =
              row.home_score > row.away_score
                ? 'home'
                : row.away_score > row.home_score
                ? 'away'
                : 'draw';
            if (pred.includes('home')) actualHit = outcome === 'home' ? 1 : 0;
            else if (pred.includes('away')) actualHit = outcome === 'away' ? 1 : 0;
            else if (pred.includes('draw')) actualHit = outcome === 'draw' ? 1 : 0;
          }

          if (actualHit !== null) {
            parsed.push({
              id: String(row.id),
              league: String(row.league || 'Football'),
              predictedProb: conf / 100,
              actualHit,
            });
          }
        }
        setSettledRecords(parsed);
      } catch {
        if (mounted) {
          setQueryError('Unable to connect to calibration database.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const calibrationSummary = useMemo(() => {
    const n = settledRecords.length;
    if (n === 0) {
      return {
        sampleSize: 0,
        brierScore: null as string | null,
        logLoss: null as string | null,
        observedHitRate: null as number | null,
        avgPredictedPct: null as number | null,
        bins: [] as CalibrationBin[],
      };
    }

    let brierSum = 0;
    let logLossSum = 0;
    let hits = 0;
    let probSum = 0;

    for (const rec of settledRecords) {
      const p = Math.max(0.01, Math.min(0.99, rec.predictedProb));
      brierSum += Math.pow(p - rec.actualHit, 2);
      logLossSum += -(rec.actualHit * Math.log(p) + (1 - rec.actualHit) * Math.log(1 - p));
      hits += rec.actualHit;
      probSum += p;
    }

    const binDefs = [
      { label: '40–50%', min: 0.4, max: 0.5 },
      { label: '50–60%', min: 0.5, max: 0.6 },
      { label: '60–70%', min: 0.6, max: 0.7 },
      { label: '70–80%', min: 0.7, max: 0.8 },
      { label: '80%+', min: 0.8, max: 1.01 },
    ];

    const bins: CalibrationBin[] = binDefs
      .map((b) => {
        const items = settledRecords.filter(
          (r) => r.predictedProb >= b.min && r.predictedProb < b.max
        );
        if (items.length === 0) return null;
        const exp = Math.round(
          (items.reduce((s, r) => s + r.predictedProb, 0) / items.length) * 100
        );
        const obs = Math.round(
          (items.reduce((s, r) => s + r.actualHit, 0) / items.length) * 100
        );
        return {
          binLabel: b.label,
          expectedPct: exp,
          observedPct: obs,
          count: items.length,
        };
      })
      .filter((x): x is CalibrationBin => Boolean(x));

    return {
      sampleSize: n,
      brierScore: (brierSum / n).toFixed(3),
      logLoss: (logLossSum / n).toFixed(3),
      observedHitRate: Math.round((hits / n) * 100),
      avgPredictedPct: Math.round((probSum / n) * 100),
      bins,
    };
  }, [settledRecords]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Model Transparency & Statistical Calibration | PredictPro"
        description="Transparent documentation of PredictPro Bivariate Poisson modeling, empirical Brier Score tracking, data coverage boundaries, and honest uncertainty reporting."
        canonical="/model-transparency"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="border-b border-border pb-5 space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Model Transparency &amp; Empirical Calibration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            How PredictPro Models Work &amp; Where Uncertainty Lives
          </h1>
          <p className="text-sm text-muted-foreground max-w-3xl">
            Every probability on PredictPro represents statistical uncertainty under a finite information set—never a guarantee. Here is exactly what our models ingest, how calibration is scored against settled database records, and what remains unavailable.
          </p>
        </div>

        {/* Live Empirical Calibration Audit (Supabase predictions table) */}
        <Card className="border-border bg-card">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Database className="h-4 w-4 text-primary" />
                  Empirical Calibration Ledger (Database Audit)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Computed directly from settled match records in Supabase. Never padded or fabricated.
                </p>
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                {loading
                  ? 'Auditing records...'
                  : `${calibrationSummary.sampleSize} settled records`}
              </span>
            </div>

            {queryError ? (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-muted-foreground flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                <span>{queryError}</span>
              </div>
            ) : !loading && calibrationSummary.sampleSize === 0 ? (
              <div className="p-4 rounded-xl border border-border bg-muted/20 text-xs text-muted-foreground flex items-start gap-2.5">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">
                    0 Settled Calibration Records Returned
                  </p>
                  <p className="mt-1">
                    No settled predictions with confidence probabilities were found in the current database query. Rather than displaying placeholder accuracy percentages, calibration metrics are marked Unavailable until sufficient settled matches are recorded.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-muted-foreground block">Settled Sample Size</span>
                    <strong className="text-lg font-mono font-black text-foreground">
                      {calibrationSummary.sampleSize}
                    </strong>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-muted-foreground block">Brier Score</span>
                    <strong className="text-lg font-mono font-black text-emerald-500">
                      {calibrationSummary.brierScore ?? 'Unavailable'}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">0.000 = perfect</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-muted-foreground block">Log Loss</span>
                    <strong className="text-lg font-mono font-black text-foreground">
                      {calibrationSummary.logLoss ?? 'Unavailable'}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">Lower is sharper</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
                    <span className="text-muted-foreground block">Mean Prob vs Observed</span>
                    <strong className="text-lg font-mono font-black text-amber-500">
                      {calibrationSummary.avgPredictedPct !== null
                        ? `${calibrationSummary.avgPredictedPct}% / ${calibrationSummary.observedHitRate}%`
                        : 'Unavailable'}
                    </strong>
                  </div>
                </div>

                {calibrationSummary.sampleSize >= 10 && calibrationSummary.bins.length >= 2 ? (
                  <div className="pt-2 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Calibration Reliability Curve (Model Expected % vs Empirical Observed %)
                    </p>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={calibrationSummary.bins}
                          margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                          <XAxis dataKey="binLabel" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <ReferenceLine y={50} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 3" />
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
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Insufficient settled sample size (N &lt; 10 or &lt; 2 probability buckets) for reliability binning chart.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Core Methodological Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-xl border border-border bg-card p-5 space-y-2">
            <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-bold text-base">Bivariate Poisson &amp; Dixon-Coles</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Match goal expectations derive from team attacking and defensive intensities adjusted for venue (home/away) and competition scoring baselines, with a low-score covariance correction for 0–0, 1–0, 0–1, and 1–1 draws.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 space-y-2">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-bold text-base">What Probabilities Really Mean</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              A calibrated 65% home-win probability implies the visitor still avoids defeat roughly 35% of the time across repeated matches. Single-match outcomes carry irreducible variance from deflections, refereeing calls, and finishing swings.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 space-y-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden="true" />
            <h2 className="font-bold text-base">Explicit Model Limitations</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Static pre-match Poisson distributions cannot capture unannounced training-ground injuries, sudden red cards, heavy cup squad rotation, or extreme pitch weather without live optical feeds. Missing fields always display Unavailable.
            </p>
          </div>
        </div>

        {/* Cross-Links */}
        <div className="rounded-xl border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-bold">Explore Mathematical Documentation &amp; Educational Content</h2>
            <p className="text-xs text-muted-foreground">
              Review full statistical equations, inspect live fixtures, or read our educational disclaimer.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <Link to="/methodology" className="text-primary hover:underline inline-flex items-center gap-1">
              Data Methodology <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/educational-disclaimer" className="text-primary hover:underline inline-flex items-center gap-1">
              Educational Disclaimer <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/beyond-the-scoreline" className="text-primary hover:underline inline-flex items-center gap-1">
              Beyond the Scoreline <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
