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
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import {
  computeAhDutchingPlan,
  computePoissonScoreMatrix,
  deriveFixtureLambdas,
  type DutchingLabHedgeType,
} from '@/utils/poissonMultiMarket';
import { Plus, RotateCcw, Scale } from 'lucide-react';
import { toast } from 'sonner';

const HEDGE_OPTIONS: Array<{ value: DutchingLabHedgeType; label: string; defaultOdds: number }> = [
  { value: 'AH_MINUS_025', label: 'Home AH -0.25', defaultOdds: 1.88 },
  { value: 'AH_MINUS_075', label: 'Home AH -0.75', defaultOdds: 2.05 },
  { value: 'AH_PLUS_025', label: 'Away AH +0.25', defaultOdds: 1.94 },
  { value: 'OVER_225', label: 'Asian Over 2.25', defaultOdds: 1.84 },
  { value: 'NONE', label: 'No Hedge (Pure Dutch)', defaultOdds: 1.9 },
];

export default function AhDutchingLabPage() {
  const { predictions = [], isLoading } = usePredictions(3);
  const { addSelections } = useBetSlip();

  const [homeTeam, setHomeTeam] = useState('Arsenal');
  const [awayTeam, setAwayTeam] = useState('Aston Villa');
  const [league, setLeague] = useState('Premier League');
  const [lambdaH, setLambdaH] = useState(1.75);
  const [lambdaA, setLambdaA] = useState(0.95);
  const [totalStake, setTotalStake] = useState(120);
  const [selectedScores, setSelectedScores] = useState<string[]>(['1-0', '2-0', '2-1']);
  const [hedgeType, setHedgeType] = useState<DutchingLabHedgeType>('AH_MINUS_025');
  const [hedgeMarketOdds, setHedgeMarketOdds] = useState(1.88);
  const [hedgeSharePct, setHedgeSharePct] = useState(25);

  const fixturePresets = useMemo(
    () => (Array.isArray(predictions) ? predictions : []).slice(0, 6),
    [predictions]
  );

  const scoreMatrix = useMemo(
    () => computePoissonScoreMatrix(lambdaH, lambdaA),
    [lambdaH, lambdaA]
  );

  const plan = useMemo(
    () =>
      computeAhDutchingPlan({
        lambdaH,
        lambdaA,
        totalStake,
        selectedScores,
        hedgeType,
        hedgeMarketOdds,
        hedgeSharePct,
      }),
    [lambdaH, lambdaA, totalStake, selectedScores, hedgeType, hedgeMarketOdds, hedgeSharePct]
  );

  const toggleScoreCell = (label: string) => {
    setSelectedScores((prev) => {
      if (prev.includes(label)) {
        return prev.length > 1 ? prev.filter((s) => s !== label) : prev;
      }
      if (prev.length >= 6) {
        toast.info('Maximum 6 Correct Score cells can be dutched simultaneously');
        return prev;
      }
      return [...prev, label];
    });
  };

  const applyFixturePreset = (match: any) => {
    const { lambdaH: hL, lambdaA: aL } = deriveFixtureLambdas(match);
    setHomeTeam(match.home_team);
    setAwayTeam(match.away_team);
    setLeague(match.league || 'Global League');
    setLambdaH(hL);
    setLambdaA(aL);
    toast.success(`Loaded ${match.home_team} vs ${match.away_team} Poisson matrix`);
  };

  const handleResetDefaults = () => {
    setHomeTeam('Arsenal');
    setAwayTeam('Aston Villa');
    setLeague('Premier League');
    setLambdaH(1.75);
    setLambdaA(0.95);
    setTotalStake(120);
    setSelectedScores(['1-0', '2-0', '2-1']);
    setHedgeType('AH_MINUS_025');
    setHedgeMarketOdds(1.88);
    setHedgeSharePct(25);
  };

  const handleExportToBetSlip = () => {
    const legs = plan.scoreLegs.map((leg) => ({
      id: `dutch-${homeTeam}-${awayTeam}-${leg.label}`.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      homeTeam,
      awayTeam,
      league,
      market: leg.label,
      selection: `${homeTeam} vs ${awayTeam} ${leg.label}`,
      odds: leg.odds,
      confidence: Math.min(85, Math.max(12, Math.round(leg.impliedProbPct * 3))),
      matchDate: new Date().toISOString(),
    }));
    if (hedgeType !== 'NONE' && plan.hedgeStake > 0) {
      legs.push({
        id: `dutch-hedge-${homeTeam}-${awayTeam}-${hedgeType}`.toLowerCase().replace(/[^a-z0-9-]/g, ''),
        homeTeam,
        awayTeam,
        league,
        market: plan.hedgeLabel,
        selection: `${homeTeam} ${plan.hedgeLabel}`,
        odds: plan.hedgeOdds,
        confidence: 64,
        matchDate: new Date().toISOString(),
      });
    }
    addSelections(legs);
    toast.success(`Exported ${legs.length} dutched + hedge legs to Bet Slip`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title="Asian Handicap & Score Dutching Lab | PredictPro"
        description="Pair Poisson Correct Score Dutching across top scorelines with quarter-ball Asian Handicap hedges (-0.25, -0.75, +0.25) and evaluate payoff scenarios."
        canonical="/ah-dutching-lab"
        keywords="asian handicap dutching calculator, correct score hedge tool, quarter ball handicap split stake, poisson score matrix dutching"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Dutching Calculator', item: '/dutching-calculator' },
          { name: 'AH & Score Dutching Lab', item: '/ah-dutching-lab' },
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
            { label: 'Classic Dutching Tool', href: '/dutching-calculator' },
            { label: 'Asian Handicap & Score Dutching Lab' },
          ]}
        />

        <header className="rounded-xl border border-border bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>5×5 Bivariate Score Grid</span>
              <span aria-hidden="true">·</span>
              <span>Quarter-Ball AH Hedge Allocation</span>
              <span aria-hidden="true">·</span>
              <span>8-Scoreline Stress Test</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground [text-wrap:balance]">
              Interactive Asian Handicap &amp; Score Dutching Lab
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Select high-probability Poisson scorelines from the 5×5 matrix and shield variance with a quarter-ball Asian Handicap hedge (-0.25, -0.75, +0.25, or Over 2.25) to map exact net profit across every game state.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/dutching-calculator"
              className="inline-flex items-center justify-center min-h-[36px] px-3.5 py-2 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              Standard Dutching Tool
            </Link>
            <Button type="button" variant="outline" onClick={handleResetDefaults} data-testid="dutch-reset-btn">
              <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Reset Grid
            </Button>
            <Button type="button" onClick={handleExportToBetSlip} data-testid="dutch-export-slip-btn">
              <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Export Legs to Slip
            </Button>
          </div>
        </header>

        {/* Matchday Presets Toolbar */}
        <section className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4 space-y-3" aria-label="Matchday Presets">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">Load Upcoming Fixture Expected Goals (λ)</span>
            <Link to="/asian-handicap-minus-0-25-predictions" className="text-xs text-primary hover:underline whitespace-nowrap shrink-0">
              Browse AH -0.25 Hub
            </Link>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2" aria-busy="true">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-10 rounded-lg border border-border bg-muted/40 animate-pulse" />
              ))}
            </div>
          ) : fixturePresets.length === 0 ? (
            <div className="text-xs text-muted-foreground py-1">
              No live fixtures in cache—adjust Home &amp; Away λ directly below to build your scoreline matrix.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {fixturePresets.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => applyFixturePreset(m)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors whitespace-nowrap shrink-0"
                >
                  {m.home_team} vs {m.away_team}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Matrix + Inputs (6 cols) */}
          <section className="lg:col-span-6 rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground">01. Poisson Matrix &amp; Asian Hedge Parameters</h2>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                {selectedScores.length} cells · ${totalStake}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Home λ</label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.3"
                  max="4.0"
                  value={lambdaH}
                  onChange={(e) => setLambdaH(Math.max(0.3, Number(e.target.value) || 0.3))}
                  className="font-mono tabular-nums"
                  data-testid="dutch-lambda-h"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Away λ</label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.3"
                  max="4.0"
                  value={lambdaA}
                  onChange={(e) => setLambdaA(Math.max(0.3, Number(e.target.value) || 0.3))}
                  className="font-mono tabular-nums"
                  data-testid="dutch-lambda-a"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Total Bank ($)</label>
                <Input
                  type="number"
                  min="10"
                  value={totalStake}
                  onChange={(e) => setTotalStake(Math.max(10, Number(e.target.value) || 10))}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Hedge Odds</label>
                <Input
                  type="number"
                  step="0.02"
                  min="1.15"
                  value={hedgeMarketOdds}
                  onChange={(e) => setHedgeMarketOdds(Math.max(1.15, Number(e.target.value) || 1.15))}
                  className="font-mono tabular-nums"
                  disabled={hedgeType === 'NONE'}
                />
              </div>
            </div>

            {/* Clickable 5x5 Scoreline Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Click up to 6 Scorelines ({homeTeam}–{awayTeam})</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  Coverage: {plan.combinedCoverageProbPct}%
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {scoreMatrix.map((cell) => {
                  const active = selectedScores.includes(cell.label);
                  return (
                    <button
                      key={cell.label}
                      type="button"
                      onClick={() => toggleScoreCell(cell.label)}
                      data-testid={`score-cell-${cell.label}`}
                      className={`p-2 rounded-lg border text-left transition-colors font-mono tabular-nums ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-foreground border-border hover:bg-muted'
                      }`}
                    >
                      <div className="text-xs font-bold">{cell.label}</div>
                      <div className={`text-[11px] ${active ? 'text-primary-foreground/90' : 'text-muted-foreground'}`}>
                        {cell.probPct}% · @{cell.marketOdds}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hedge Market + Share Slider */}
            <div className="border-t border-border pt-4 space-y-3">
              <span className="text-xs font-semibold text-foreground block">Quarter-Ball Asian Hedge Overlay</span>
              <div className="flex flex-wrap gap-1.5">
                {HEDGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setHedgeType(opt.value);
                      setHedgeMarketOdds(opt.defaultOdds);
                    }}
                    data-testid={`hedge-btn-${opt.value}`}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      hedgeType === opt.value
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {hedgeType !== 'NONE' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Hedge Capital Allocation</span>
                    <span className="font-mono tabular-nums font-semibold text-foreground">
                      {hedgeSharePct}% (${plan.hedgeStake.toFixed(2)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={hedgeSharePct}
                    onChange={(e) => setHedgeSharePct(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Right: Stake Split + Scenario Payoff Table (6 cols) */}
          <section className="lg:col-span-6 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                  02. Exact Split Stakes &amp; Effective Price
                </h2>
                <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold" data-testid="dutch-effective-odds">
                  Effective {plan.effectiveScoreOdds.toFixed(2)}x
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">Score Bank</div>
                  <div className="text-lg font-bold text-foreground mt-0.5">${plan.scoreBankStake.toFixed(2)}</div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">Hedge Stake</div>
                  <div className="text-lg font-bold text-foreground mt-0.5">${plan.hedgeStake.toFixed(2)}</div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">Equal Score Gross</div>
                  <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5" data-testid="dutch-equal-return">
                    ${plan.equalScoreReturn.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-border border border-border rounded-lg font-mono tabular-nums text-xs">
                {plan.scoreLegs.map((leg) => (
                  <div key={leg.label} className="flex items-center justify-between px-3 py-2.5">
                    <span className="font-sans font-medium text-foreground">
                      {leg.label} <span className="text-muted-foreground font-mono">@{leg.odds.toFixed(2)} ({leg.impliedProbPct}%)</span>
                    </span>
                    <span className="font-semibold text-foreground">${leg.stake.toFixed(2)}</span>
                  </div>
                ))}
                {hedgeType !== 'NONE' && (
                  <div className="flex items-center justify-between px-3 py-2.5 bg-muted/30">
                    <span className="font-sans font-medium text-foreground">
                      {plan.hedgeLabel} <span className="text-muted-foreground font-mono">@{plan.hedgeOdds.toFixed(2)}</span>
                    </span>
                    <span className="font-semibold text-primary">${plan.hedgeStake.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="border-b border-border pb-2">
                <h2 className="text-base font-semibold text-foreground">03. Final Scoreline Payoff Matrix</h2>
                <p className="text-xs text-muted-foreground">
                  Combined net profit/loss across 8 canonical full-time scorelines
                </p>
              </div>
              <div className="overflow-x-auto border border-border rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                      <th className="text-left font-medium px-3 py-2">FT Score</th>
                      <th className="text-right font-medium px-3 py-2">CS Net</th>
                      <th className="text-right font-medium px-3 py-2">Hedge Net</th>
                      <th className="text-right font-medium px-3 py-2">Combined Net</th>
                      <th className="text-right font-medium px-3 py-2">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono tabular-nums">
                    {plan.scenarios.map((row) => (
                      <tr key={row.scoreLabel} className="h-[38px]">
                        <td className="px-3 font-bold text-foreground">{row.scoreLabel}</td>
                        <td className={`px-3 text-right ${row.scorelineNet >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                          {row.scorelineNet >= 0 ? '+' : ''}${row.scorelineNet.toFixed(2)}
                        </td>
                        <td className={`px-3 text-right ${row.hedgeNet >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                          {row.hedgeNet >= 0 ? '+' : ''}${row.hedgeNet.toFixed(2)}
                        </td>
                        <td className={`px-3 text-right font-bold ${row.combinedNet > 0 ? 'text-emerald-600 dark:text-emerald-400' : row.status === 'PARTIAL / HEDGE SAVE' ? 'text-amber-600 dark:text-amber-400' : 'text-destructive'}`}>
                          {row.combinedNet >= 0 ? '+' : ''}${row.combinedNet.toFixed(2)}
                        </td>
                        <td className={`px-3 text-right font-sans font-semibold ${row.status === 'FULL WIN' ? 'text-emerald-600 dark:text-emerald-400' : row.status === 'PARTIAL / HEDGE SAVE' ? 'text-amber-600 dark:text-amber-400' : 'text-destructive'}`}>
                          {row.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border/60" />
      </main>

      <Footer />
    </div>
  );
}
