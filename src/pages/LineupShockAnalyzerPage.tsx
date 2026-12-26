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
  computeLineupShockDelta,
  deriveFixtureLambdas,
  type LineupAbsenceInput,
  type LineupShockFormationShift,
} from '@/utils/poissonMultiMarket';
import {
  Activity,
  AlertTriangle,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  UserMinus,
} from 'lucide-react';
import { toast } from 'sonner';

interface LineupShockApiResponse {
  headline: string;
  tacticalBreakdown: string;
  vulnerableZones: string;
  repricedMarketAngles: string;
  model: string;
  generatedAt: string;
}

const FORMATION_SHIFTS: Array<{ value: LineupShockFormationShift; label: string }> = [
  { value: 'NONE', label: 'Baseline Shape' },
  { value: 'HOME_LOW_BLOCK', label: 'Home 5-4-1 Low Block' },
  { value: 'HOME_HIGH_PRESS', label: 'Home Aggressive High Press' },
  { value: 'AWAY_LOW_BLOCK', label: 'Away 5-4-1 Low Block' },
  { value: 'AWAY_HIGH_PRESS', label: 'Away Aggressive High Press' },
];

const DEFAULT_ABSENCES: LineupAbsenceInput[] = [
  { team: 'HOME', playerName: 'Starting #9 Striker', role: 'STRIKER', status: 'OUT' },
  { team: 'AWAY', playerName: 'Starting Left Center-Back', role: 'DEFENDER', status: 'DOUBTFUL' },
];

export default function LineupShockAnalyzerPage() {
  const { predictions = [], isLoading } = usePredictions(3);
  const { addSelection } = useBetSlip();

  const [homeTeam, setHomeTeam] = useState('Arsenal');
  const [awayTeam, setAwayTeam] = useState('Chelsea');
  const [league, setLeague] = useState('Premier League');
  const [baseLambdaH, setBaseLambdaH] = useState(1.74);
  const [baseLambdaA, setBaseLambdaA] = useState(1.12);
  const [formationShift, setFormationShift] = useState<LineupShockFormationShift>('NONE');
  const [absences, setAbsences] = useState<LineupAbsenceInput[]>(DEFAULT_ABSENCES);

  const [newTeam, setNewTeam] = useState<'HOME' | 'AWAY'>('HOME');
  const [newPlayer, setNewPlayer] = useState('Primary Playmaker #10');
  const [newRole, setNewRole] = useState<LineupAbsenceInput['role']>('CREATOR');
  const [newStatus, setNewStatus] = useState<LineupAbsenceInput['status']>('OUT');

  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [briefingData, setBriefingData] = useState<LineupShockApiResponse | null>(null);

  const fixturePresets = useMemo(
    () => (Array.isArray(predictions) ? predictions : []).slice(0, 6),
    [predictions]
  );

  const shock = useMemo(
    () =>
      computeLineupShockDelta({
        baseLambdaH,
        baseLambdaA,
        absences,
        formationShift,
      }),
    [baseLambdaH, baseLambdaA, absences, formationShift]
  );

  const applyFixturePreset = (match: any) => {
    const { lambdaH, lambdaA } = deriveFixtureLambdas(match);
    setHomeTeam(match.home_team);
    setAwayTeam(match.away_team);
    setLeague(match.league || 'Global League');
    setBaseLambdaH(lambdaH);
    setBaseLambdaA(lambdaA);
    setBriefingData(null);
    setBriefingError(null);
    toast.success(`Loaded ${match.home_team} vs ${match.away_team} pre-lineup xG baseline`);
  };

  const handleResetBaseline = () => {
    setAbsences([]);
    setFormationShift('NONE');
    setBriefingData(null);
    setBriefingError(null);
  };

  const handleAddAbsence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayer.trim()) return;
    setAbsences((prev) => [
      ...prev,
      { team: newTeam, playerName: newPlayer.trim(), role: newRole, status: newStatus },
    ]);
    setBriefingData(null);
  };

  const handleRemoveAbsence = (index: number) => {
    setAbsences((prev) => prev.filter((_, idx) => idx !== index));
    setBriefingData(null);
  };

  const handleFetchBriefing = async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    try {
      const res = await fetch('/api/lineup-shock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          homeTeam,
          awayTeam,
          league,
          formationShift,
          absences,
          preLambdaH: shock.preMatch.lambdaH,
          preLambdaA: shock.preMatch.lambdaA,
          postLambdaH: shock.postShock.lambdaH,
          postLambdaA: shock.postShock.lambdaA,
          deltaHomeProb: shock.deltas.deltaHomeProb,
          deltaAhMinus025Prob: shock.deltas.deltaAhMinus025Prob,
          deltaOver25Prob: shock.deltas.deltaOver25Prob,
          netXgSwing: shock.deltas.netXgSwing,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      setBriefingData(data);
    } catch (err: any) {
      setBriefingError(err?.message || 'Unable to generate AI tactical lineup briefing.');
    } finally {
      setBriefingLoading(false);
    }
  };

  const handlePushShockAngle = () => {
    const favorHome = shock.postShock.ahMinus025HomeProb >= 56;
    const market = favorHome ? `${homeTeam} AH -0.25 (Post-Lineup)` : `${awayTeam} AH +0.25 (Post-Lineup)`;
    const conf = favorHome
      ? shock.postShock.ahMinus025HomeProb
      : Math.max(42, 100 - shock.postShock.homeWinProb);
    const fairOdds = Number(Math.max(1.22, 100 / Math.max(25, conf)).toFixed(2));

    addSelection({
      id: `lineup-shock-${homeTeam}-${awayTeam}-${formationShift}`.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      homeTeam,
      awayTeam,
      league,
      market,
      selection: market,
      odds: fairOdds,
      confidence: conf,
      matchDate: new Date().toISOString(),
    });
    toast.success(`Added ${market} (@${fairOdds.toFixed(2)}) to Bet Slip`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title="AI Lineup Shock & Tactical Delta Tool | PredictPro"
        description="Simulate missing strikers, playmakers, goalkeepers, and PPDA tempo shifts to quantify post-lineup xG, 1X2, and AH -0.25 odds movement with AI briefings."
        canonical="/lineup-shock-analyzer"
        keywords="ai lineup shock analyzer, football injury xg delta calculator, ppda formation shift pricing, starting xi asian handicap impact"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Injury Lineup Impact', item: '/injury-lineup-impact' },
          { name: 'Lineup Shock Analyzer', item: '/lineup-shock-analyzer' },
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
            { label: 'Lineup Impact Radar', href: '/injury-lineup-impact' },
            { label: 'AI Lineup Shock & Tactical Delta Analyzer' },
          ]}
        />

        <header className="rounded-xl border border-border bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>WAR Replacement Delta</span>
              <span aria-hidden="true">·</span>
              <span>PPDA Tempo &amp; Block Shifts</span>
              <span aria-hidden="true">·</span>
              <span>Quarter-Ball AH Re-Pricing</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground [text-wrap:balance]">
              AI Lineup Shock &amp; Tactical Delta Analyzer
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Model exact expected-goal swings when key strikers, playmakers, center-backs, or goalkeepers drop out of the Starting XI, paired with tactical block or high-press posture adjustments.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/injury-lineup-impact"
              className="inline-flex items-center justify-center min-h-[36px] px-3.5 py-2 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap shrink-0"
            >
              ESPN Injury Tracker
            </Link>
            <Button type="button" variant="outline" onClick={handleResetBaseline} data-testid="shock-reset-btn">
              <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Clear Absences
            </Button>
            <Button type="button" onClick={handlePushShockAngle} data-testid="shock-add-slip-btn">
              <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Add Repriced AH Leg
            </Button>
          </div>
        </header>

        {/* Matchday Presets Toolbar */}
        <section className="rounded-xl border border-border bg-white dark:bg-slate-900 p-4 space-y-3" aria-label="Matchday Baseline Presets">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">Load Matchday Pre-Lineup Baseline</span>
            <Link to="/asian-handicap-minus-0-75-predictions" className="text-xs text-primary hover:underline whitespace-nowrap shrink-0">
              View AH -0.75 Edge Board
            </Link>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2" aria-busy="true">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-10 rounded-lg border border-border bg-muted/40 animate-pulse" />
              ))}
            </div>
          ) : fixturePresets.length === 0 ? (
            <p className="text-xs text-muted-foreground">No live slate in cache—customize team λ directly below.</p>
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
          {/* Left: Absence Builder & Formation Shift (5 cols) */}
          <section className="lg:col-span-5 rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                <UserMinus className="h-4 w-4 text-primary" aria-hidden="true" />
                01. Absences &amp; Formation Shift
              </h2>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                {absences.length} flags
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Home Club</label>
                <Input value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Away Club</label>
                <Input value={awayTeam} onChange={(e) => setAwayTeam(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground font-mono">Full-Strength λ Home</label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.35"
                  max="3.8"
                  value={baseLambdaH}
                  onChange={(e) => setBaseLambdaH(Number(e.target.value) || 0.35)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground font-mono">Full-Strength λ Away</label>
                <Input
                  type="number"
                  step="0.05"
                  min="0.35"
                  max="3.8"
                  value={baseLambdaA}
                  onChange={(e) => setBaseLambdaA(Number(e.target.value) || 0.35)}
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <span className="text-xs font-semibold text-foreground block">Tactical Formation / PPDA Shift</span>
              <div className="flex flex-wrap gap-1.5">
                {FORMATION_SHIFTS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormationShift(opt.value)}
                    data-testid={`formation-${opt.value}`}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      formationShift === opt.value
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddAbsence} className="space-y-2.5 border-t border-border pt-4">
              <span className="text-xs font-semibold text-foreground block">Add Missing / Rotated Starter</span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newTeam}
                  onChange={(e) => setNewTeam(e.target.value as 'HOME' | 'AWAY')}
                  className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="HOME">Home ({homeTeam})</option>
                  <option value="AWAY">Away ({awayTeam})</option>
                </select>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as LineupAbsenceInput['role'])}
                  className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="STRIKER">Striker (-0.28 xG)</option>
                  <option value="CREATOR">Creator / DM (-0.22 xG)</option>
                  <option value="DEFENDER">Center-Back (+0.25 xGA)</option>
                  <option value="GK">Goalkeeper (+0.31 xGA)</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  value={newPlayer}
                  onChange={(e) => setNewPlayer(e.target.value)}
                  placeholder="Player name"
                  className="flex-1 text-xs"
                />
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as LineupAbsenceInput['status'])}
                  className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground"
                >
                  <option value="OUT">OUT (100%)</option>
                  <option value="ROTATED">ROTATED (65%)</option>
                  <option value="DOUBTFUL">DOUBTFUL (45%)</option>
                </select>
                <Button type="submit" size="sm" data-testid="add-absence-btn">
                  Add
                </Button>
              </div>
            </form>

            <div className="space-y-2 border-t border-border pt-3">
              {absences.length === 0 ? (
                <p className="text-xs text-muted-foreground" data-testid="no-absences-msg">
                  Full-strength XIs assumed for both clubs. Add an absence above to simulate tactical drag.
                </p>
              ) : (
                <div className="divide-y divide-border border border-border rounded-lg text-xs">
                  {absences.map((ab, idx) => (
                    <div key={`${ab.playerName}-${idx}`} className="flex items-center justify-between px-3 py-2">
                      <div>
                        <span className="font-semibold text-foreground">{ab.playerName}</span>
                        <span className="text-muted-foreground"> · {ab.team === 'HOME' ? homeTeam : awayTeam} · {ab.role} · {ab.status}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAbsence(idx)}
                        className="p-1 text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${ab.playerName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Right: Pre vs Post Shock Delta + AI Briefing (7 cols) */}
          <section className="lg:col-span-7 space-y-6">
            <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">02. Pre-Match vs Post-Lineup Fair Price Delta</h2>
                  <p className="text-xs text-muted-foreground" data-testid="shock-headline-direction">
                    {shock.deltas.headlineDirection}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums font-semibold text-primary">
                  Net xG Swing: {shock.deltas.netXgSwing >= 0 ? '+' : ''}{shock.deltas.netXgSwing.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">{homeTeam} λ</div>
                  <div className="text-lg font-bold text-foreground mt-0.5" data-testid="shock-post-lambdah">
                    {shock.postShock.lambdaH.toFixed(2)}
                  </div>
                  <div className={`text-[11px] ${shock.deltas.deltaLambdaH >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                    Pre {shock.preMatch.lambdaH.toFixed(2)} ({shock.deltas.deltaLambdaH >= 0 ? '+' : ''}{shock.deltas.deltaLambdaH.toFixed(2)})
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">{awayTeam} λ</div>
                  <div className="text-lg font-bold text-foreground mt-0.5" data-testid="shock-post-lambdaa">
                    {shock.postShock.lambdaA.toFixed(2)}
                  </div>
                  <div className={`text-[11px] ${shock.deltas.deltaLambdaA >= 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    Pre {shock.preMatch.lambdaA.toFixed(2)} ({shock.deltas.deltaLambdaA >= 0 ? '+' : ''}{shock.deltas.deltaLambdaA.toFixed(2)})
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">Home AH -0.25</div>
                  <div className="text-lg font-bold text-foreground mt-0.5">{shock.postShock.ahMinus025HomeProb}%</div>
                  <div className={`text-[11px] ${shock.deltas.deltaAhMinus025Prob >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                    {shock.deltas.deltaAhMinus025Prob >= 0 ? '+' : ''}{shock.deltas.deltaAhMinus025Prob}% swing
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-[11px] font-sans text-muted-foreground">Over 2.5 Goals</div>
                  <div className="text-lg font-bold text-foreground mt-0.5">{shock.postShock.over25Prob}%</div>
                  <div className={`text-[11px] ${shock.deltas.deltaOver25Prob >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {shock.deltas.deltaOver25Prob >= 0 ? '+' : ''}{shock.deltas.deltaOver25Prob}% swing
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-border rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                      <th className="text-left font-medium px-3 py-2">Market</th>
                      <th className="text-right font-medium px-3 py-2">Pre-Lineup %</th>
                      <th className="text-right font-medium px-3 py-2">Post-Shock %</th>
                      <th className="text-right font-medium px-3 py-2">Fair Post Odds</th>
                      <th className="text-right font-medium px-3 py-2">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono tabular-nums">
                    {[
                      {
                        label: `${homeTeam} Win (1)`,
                        pre: shock.preMatch.homeWinProb,
                        post: shock.postShock.homeWinProb,
                      },
                      {
                        label: 'Draw (X)',
                        pre: shock.preMatch.drawProb,
                        post: shock.postShock.drawProb,
                      },
                      {
                        label: `${awayTeam} Win (2)`,
                        pre: shock.preMatch.awayWinProb,
                        post: shock.postShock.awayWinProb,
                      },
                      {
                        label: `${homeTeam} AH -0.25`,
                        pre: shock.preMatch.ahMinus025HomeProb,
                        post: shock.postShock.ahMinus025HomeProb,
                      },
                      {
                        label: `${homeTeam} AH -0.75`,
                        pre: shock.preMatch.ahMinus075HomeProb,
                        post: shock.postShock.ahMinus075HomeProb,
                      },
                      {
                        label: 'Over 2.5 Goals',
                        pre: shock.preMatch.over25Prob,
                        post: shock.postShock.over25Prob,
                      },
                      {
                        label: 'BTTS Yes',
                        pre: shock.preMatch.bttsYesProb,
                        post: shock.postShock.bttsYesProb,
                      },
                    ].map((row) => {
                      const delta = row.post - row.pre;
                      return (
                        <tr key={row.label} className="h-[38px]">
                          <td className="px-3 font-sans font-medium text-foreground">{row.label}</td>
                          <td className="px-3 text-right text-muted-foreground">{row.pre}%</td>
                          <td className="px-3 text-right font-bold text-foreground">{row.post}%</td>
                          <td className="px-3 text-right text-muted-foreground">{(100 / Math.max(5, row.post)).toFixed(2)}</td>
                          <td className={`px-3 text-right font-semibold ${delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : delta < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                            {delta > 0 ? `+${delta}%` : `${delta}%`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Gemini AI Tactical Lineup Briefing */}
            <div className="rounded-xl border border-border bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">03. AI Tactical Lineup &amp; Market Angle</h2>
                  <p className="text-xs text-muted-foreground">
                    Server-side tactical synthesis evaluating press vulnerabilities and mispriced Asian lines.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleFetchBriefing}
                  disabled={briefingLoading}
                  className="whitespace-nowrap shrink-0"
                  data-testid="fetch-lineup-briefing-btn"
                >
                  {briefingLoading ? (
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Activity className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  )}
                  {briefingLoading ? 'Synthesizing...' : 'Generate AI Briefing'}
                </Button>
              </div>

              {briefingLoading ? (
                <div className="space-y-2 py-2" aria-busy="true">
                  <div className="h-4 w-2/3 rounded bg-muted animate-pulse" />
                  <div className="h-12 w-full rounded bg-muted animate-pulse" />
                </div>
              ) : briefingError ? (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 flex items-center justify-between gap-3 text-xs text-destructive" data-testid="shock-error-box">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{briefingError}</span>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={handleFetchBriefing} className="whitespace-nowrap shrink-0">
                    Retry
                  </Button>
                </div>
              ) : briefingData ? (
                <div className="space-y-2 border-t border-border pt-3 text-xs" data-testid="shock-result-box">
                  <div className="font-semibold text-sm text-foreground">{briefingData.headline}</div>
                  <p className="text-muted-foreground leading-relaxed">{briefingData.tacticalBreakdown}</p>
                  <div className="text-muted-foreground">
                    <strong className="text-foreground">Exposed Zones:</strong> {briefingData.vulnerableZones}
                  </div>
                  <div className="text-foreground">
                    <strong>Re-Priced Market Angle:</strong> {briefingData.repricedMarketAngles}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Configure missing starters or tactical formation shifts above and click Generate AI Briefing for an instant pre-kickoff tactical readout.
                </p>
              )}
            </div>
          </section>
        </div>
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border/60" />
      </main>

      <Footer />
    </div>
  );
}
