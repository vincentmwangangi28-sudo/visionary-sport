import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TeamLogo } from '@/components/TeamLogo';
import { useAuth } from '@/hooks/useAuth';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { resolvePickOdds } from '@/utils/predictionOdds';
import { AccaFixtureListSkeleton } from '@/components/PredictionCardSkeleton';
import { LiveParlaySettlementBar } from '@/components/LiveParlaySettlementBar';
import { fetchRealtimeLiveMatches } from '@/services/realtimeFootball';
import { fetchOfficialFinishedResults, gradeSelectionAgainstFeed } from '@/services/autoSettlementService';
import { Trash2, Plus, Share2, Copy, CheckCheck, Flame, Download, Sparkles, ArrowLeftRight, Bookmark, BookmarkCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AccaOptimizerPanel } from '@/components/AccaOptimizerPanel';
import { curateAccaWithGemini } from '@/services/geminiTasksService';
import { hapticService } from '@/services/hapticService';
import { ViralSlipShareCard } from '@/components/ViralSlipShareCard';
import { BetSlipAuditorCard } from '@/components/BetSlipAuditorCard';
import { triggerGuestAccountInvite } from '@/components/GuestAccountPrompt';
import {
  buildTargetOddsAccaLegs,
  type TargetOddsRiskTier,
} from '@/utils/poissonMultiMarket';
import {
  generateMatchGameId,
  translateMarketForBookmaker,
  downloadSlipAsPngImage,
  generateRegionalBookingCode,
} from '@/services/bookmakerBookingCodes';

export default function AccumulatorBuilder() {
  const { user } = useAuth();
  const { predictions, isLoading } = usePredictions(1);
  const { isMatchSaved, toggleSaveMatch } = usePinnedFavorites();
  const {
    selections,
    stake,
    setStake,
    currency,
    setCurrency,
    addSelection: addToSlip,
    addSelections,
    removeSelection,
    clearSlip,
    totalOdds,
    bonusMultiplier,
    potentialReturn,
    boostedReturn,
    combinedConfidence,
    generateBookingCode,
  } = useBetSlip();

  const [selectedBookmaker, setSelectedBookmaker] = useState('SportyBet');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [optimizingSlip, setOptimizingSlip] = useState(false);
  const [targetOdds, setTargetOdds] = useState<number>(5);
  const [riskTier, setRiskTier] = useState<TargetOddsRiskTier>('balanced');
  const [settlementFeed, setSettlementFeed] = useState<
    Array<{
      home_team: string;
      away_team: string;
      status: string;
      minute?: string | number | null;
      home_score: number | null;
      away_score: number | null;
      home_odds?: number;
      draw_odds?: number;
      away_odds?: number;
      clv_edge_pct?: number;
    }>
  >([]);

  useEffect(() => {
    if (selections.length === 0) return;
    let active = true;
    const syncFeed = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const [liveRes, finishedList] = await Promise.all([
          fetchRealtimeLiveMatches(),
          fetchOfficialFinishedResults(),
        ]);
        if (!active) return;
        const liveList = Array.isArray(liveRes) ? liveRes : Array.isArray(liveRes?.matches) ? liveRes.matches : [];
        const safeFinished = Array.isArray(finishedList) ? finishedList : [];
        setSettlementFeed([
          ...liveList.map((m) => ({
            home_team: m.home_team,
            away_team: m.away_team,
            status: m.status,
            minute: m.minute,
            home_score: m.home_score,
            away_score: m.away_score,
            home_odds: m.home_odds,
            draw_odds: m.draw_odds,
            away_odds: m.away_odds,
          })),
          ...safeFinished,
        ]);
      } catch {
        // ignore
      }
    };
    syncFeed();
    const timer = setInterval(syncFeed, 90000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selections.length]);

  const settledOrLostIds = useMemo(() => {
    return selections
      .filter((s) => {
        const g = gradeSelectionAgainstFeed(
          { homeTeam: s.homeTeam, awayTeam: s.awayTeam, market: s.market, odds: s.odds },
          settlementFeed
        );
        return g.status === 'Lost' || g.status === 'Won';
      })
      .map((s) => s.id);
  }, [selections, settlementFeed]);

  const handlePruneSettledLegs = () => {
    if (settledOrLostIds.length === 0) {
      toast.info('All active legs are still pending or in-play.');
      return;
    }
    settledOrLostIds.forEach((id) => removeSelection(id));
    toast.success(`Pruned ${settledOrLostIds.length} settled/losing leg(s) from your accumulator!`);
  };

  const handleAutoCurateAcca = async () => {
    if (predictions.length === 0) {
      toast.error('No fixtures available right now.');
      return;
    }
    setOptimizingSlip(true);
    try {
      const fixtures = predictions.slice(0, 8).map((p) => ({
        homeTeam: p.home_team,
        awayTeam: p.away_team,
        league: p.league,
        homeOdds: p.home_odds,
        awayOdds: p.away_odds,
        drawOdds: p.draw_odds,
      }));
      const curated = await curateAccaWithGemini(fixtures, 'banker');
      if (curated?.legs && curated.legs.length > 0) {
        const bets = curated.legs.map((leg) => {
          const parts = leg.match.split(' vs ');
          return {
            match: leg.match,
            homeTeam: parts[0] || leg.match,
            awayTeam: parts[1] || '',
            league: leg.league,
            market: leg.market,
            odds: leg.odds,
            confidence: leg.confidence,
          };
        });
        addSelections(bets);
        toast.success(`Loaded ${bets.length}-leg Smart Accumulator!`);
      }
    } catch {
      toast.error('Could not auto-curate slip right now');
    } finally {
      setOptimizingSlip(false);
    }
  };

  const handleGenerateCode = (bookie: string) => {
    hapticService.betConfirmation();
    setSelectedBookmaker(bookie);
    const code = generateBookingCode(bookie);
    setGeneratedCode(code);
    toast.success(`Generated ${bookie} booking code: ${code}`);
  };

  const handleCopyCode = (code: string) => {
    hapticService.selection();
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success(`Copied code ${code} to clipboard`);
    setTimeout(() => setCopied(false), 2500);
  };

  const copySlipText = async (preferNativeShare = false) => {
    hapticService.success();
    const effectiveReturn = bonusMultiplier > 0 ? boostedReturn : potentialReturn;
    const text =
      `${selections.length}-Fold Accumulator\n\n` +
      selections
        .map((s) => `• ${s.homeTeam} vs ${s.awayTeam} — ${s.market} @ ${s.odds.toFixed(2)}`)
        .join('\n') +
      `\n\nCombined Odds: ${totalOdds.toFixed(2)} (${combinedConfidence}%)\n` +
      `Stake: ${currency} ${stake.toLocaleString('en-US', { maximumFractionDigits: 0 })} → Est. Return: ${currency} ${effectiveReturn.toLocaleString('en-US', { maximumFractionDigits: 0 })}\n` +
      (generatedCode ? `Code (${selectedBookmaker}): ${generatedCode}\n` : '') +
      `https://www.predictpro.guru/accumulator`;
    if (preferNativeShare && navigator.share) {
      await navigator.share({ title: 'My Accumulator', text });
    } else {
      await navigator.clipboard.writeText(text);
      toast.success('Copied shareable slip summary to clipboard');
    }
  };

  const allLegsSaved = useMemo(
    () =>
      selections.length > 0 &&
      selections.every((s) => isMatchSaved(s.matchId || s.id)),
    [selections, isMatchSaved]
  );

  const handleSaveLegsToWatchlist = () => {
    if (selections.length === 0) return;
    let added = 0;
    selections.forEach((s) => {
      const id = s.matchId || s.id;
      if (!isMatchSaved(id)) {
        toggleSaveMatch({
          matchId: id,
          homeTeam: s.homeTeam,
          awayTeam: s.awayTeam,
          league: s.league || 'Football',
          kickoffAt: s.matchDate || new Date().toISOString(),
          pick: s.market,
          confidence: s.confidence,
        });
        added += 1;
      }
    });
    if (added > 0) {
      hapticService.success();
      toast.success(`Saved ${added} accumulator leg${added === 1 ? '' : 's'} to your Watchlist`);
    } else {
      toast.info('All legs in this slip are already saved in your Watchlist');
    }
  };

  const handleGenerateRecommendedAcca = (preset: 'bankers' | 'value' | 'longshot') => {
    hapticService.boost();
    if (predictions.length === 0) {
      toast.error('No fixtures available right now.');
      return;
    }

    const picks = [...predictions];
    let selected: typeof predictions = [];

    if (preset === 'bankers') {
      picks.sort((a, b) => (b.confidence_score ?? b.confidence ?? 0) - (a.confidence_score ?? a.confidence ?? 0));
      selected = picks.slice(0, 3);
    } else if (preset === 'value') {
      selected = picks.filter((p) => resolvePickOdds(p, 1.95) >= 1.7).slice(0, 4);
      if (selected.length < 4) selected = picks.slice(0, 4);
    } else {
      selected = picks
        .filter((p) => resolvePickOdds(p, 1.95) >= 1.85)
        .slice(0, 5);
      if (selected.length < 5) selected = picks.slice(0, 5);
    }

    const bets = selected.map((p) => ({
      matchId: String(p.id),
      match: `${p.home_team} vs ${p.away_team}`,
      homeTeam: p.home_team,
      awayTeam: p.away_team,
      league: p.league,
      matchDate: p.match_date,
      market: p.predicted_outcome || p.prediction || 'Home Win',
      odds: resolvePickOdds(p, 1.95),
      confidence: p.confidence_score ?? p.confidence ?? 70,
    }));

    addSelections(bets);
  };

  const targetAccaPreview = useMemo(() => {
    return buildTargetOddsAccaLegs(predictions, targetOdds, riskTier);
  }, [predictions, targetOdds, riskTier]);

  const handleLoadTargetOddsAcca = () => {
    hapticService.boost();
    if (targetAccaPreview.legs.length === 0) {
      toast.error('No upcoming fixtures available to build target slip.');
      return;
    }
    addSelections(targetAccaPreview.legs);
    toast.success(
      `Loaded ${targetAccaPreview.legs.length}-leg ${targetAccaPreview.combinedOdds.toFixed(2)}x ${riskTier} accumulator to slip!`
    );
  };

  const shareWhatsApp = () => {
    if (selections.length === 0) {
      toast.error('Add selections to your slip first');
      return;
    }
    const text =
      `*PredictPro ${selections.length}-Fold Accumulator*\n\n` +
      selections
        .map((s, i) => `*${i + 1}.* ${s.homeTeam} vs ${s.awayTeam}\nPick: *${s.market}* @ ${s.odds.toFixed(2)} (${s.confidence}%)`)
        .join('\n\n') +
      `\n\n*Total Odds:* ${totalOdds.toFixed(2)}\n*Combined Confidence:* ${combinedConfidence}%\n` +
      (generatedCode ? `*Booking Code (${selectedBookmaker}):* ${generatedCode}\n` : '') +
      `\nhttps://www.predictpro.guru/accumulator`;
    const link = document.createElement('a');
    link.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const accaFaqSchema = {
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is a football accumulator (acca)?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'A football accumulator combines multiple selections into a single wager. The odds of each selection multiply together, resulting in higher payouts when all legs win.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do PredictPro booking codes work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'PredictPro generates booking codes compatible with SportyBet, Bet9ja, Betway, and 1xBet so you can populate your multi-bet slip rapidly.',
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title="Smart Football Accumulator & Multibet Builder | PredictPro"
        description="Build winning football accumulators today with statistical odds modeling. Generate booking codes for SportyBet, Bet9ja, Betway, and calculate parlay payouts."
        canonical="/accumulator"
        keywords="football accumulator tips today, acca builder, weekend accumulator tips, sportybet booking code today, bet9ja booking code, football parlay calculator"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Football Accumulator Builder', item: '/accumulator' },
        ]}
        structuredData={accaFaqSchema}
      />
      <Navbar />

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 space-y-6">
        {/* Broadcast Header Banner */}
        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
              Multi-Match Slip Builder · Instant Sportsbook Booking Codes
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Accumulator Builder &amp; Parlay Calculator
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl">
              Combine high-probability fixtures, calculate multi-leg returns, and generate instant booking codes for SportyBet, 1xBet, and Betway.
            </p>
          </div>

          {/* 1-Click Preset Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleGenerateRecommendedAcca('bankers')}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-colors cursor-pointer"
            >
              <span className="text-xs font-bold text-emerald-400 block">Safe 3-Fold</span>
              <span className="text-[11px] text-slate-300 font-mono">~3.20x Odds</span>
            </button>

            <button
              type="button"
              onClick={() => handleGenerateRecommendedAcca('value')}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-colors cursor-pointer"
            >
              <span className="text-xs font-bold text-white block">Value 4-Fold</span>
              <span className="text-[11px] text-slate-300 font-mono">~6.80x Odds</span>
            </button>

            <button
              type="button"
              onClick={() => handleGenerateRecommendedAcca('longshot')}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition-colors cursor-pointer"
            >
              <span className="text-xs font-bold text-amber-400 block">High-Yield 5-Fold</span>
              <span className="text-[11px] text-slate-300 font-mono">~14.5x Odds</span>
            </button>

            <button
              type="button"
              onClick={handleAutoCurateAcca}
              disabled={optimizingSlip}
              className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-left transition-colors cursor-pointer"
            >
              <span className="text-xs font-black block">
                {optimizingSlip ? 'Curating...' : 'Smart Auto-Build'}
              </span>
              <span className="text-[11px] font-semibold opacity-85"> Optimal EV Slip</span>
            </button>
          </div>
        </div>

        {/* Target-Odds Accumulator Auto-Builder */}
        <section
          aria-label="Target-Odds Accumulator Auto-Builder"
          className="rounded-lg border border-border bg-card p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Multi-Market Target Multiplier Engine
              </div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Target-Odds Accumulator Auto-Builder
              </h2>
              <p className="text-xs text-muted-foreground">
                Select your target payout multiplier and risk profile to compose non-conflicting legs across 1X2, Double Chance, Totals, Asian Lines, and Props.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-md border border-border overflow-hidden text-xs font-mono">
                {[2, 3, 5, 10].map((mult, idx) => (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => setTargetOdds(mult)}
                    className={`px-3 py-1.5 font-semibold cursor-pointer transition-colors ${
                      idx > 0 ? 'border-l border-border' : ''
                    } ${
                      targetOdds === mult
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {mult}x
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-md border border-border overflow-hidden text-xs">
                {(
                  [
                    { id: 'safe', label: 'Safe' },
                    { id: 'balanced', label: 'Balanced' },
                    { id: 'high-odds', label: 'High-Odds' },
                  ] as const
                ).map((tier, idx) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setRiskTier(tier.id)}
                    className={`px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                      idx > 0 ? 'border-l border-border' : ''
                    } ${
                      riskTier === tier.id
                        ? 'bg-primary text-primary-foreground font-semibold'
                        : 'bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                size="sm"
                onClick={handleLoadTargetOddsAcca}
                disabled={targetAccaPreview.legs.length === 0}
                className="h-8 text-xs font-bold"
              >
                Populate {targetAccaPreview.combinedOdds.toFixed(2)}x Slip
              </Button>
            </div>
          </div>

          {targetAccaPreview.legs.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground font-mono tabular-nums">
                <span>
                  {targetAccaPreview.legs.length} Legs Selected · Avg Model Confidence{' '}
                  <strong className="text-foreground">{targetAccaPreview.avgConfidence}%</strong>
                </span>
                <span>
                  Combined Odds:{' '}
                  <strong className="text-primary">{targetAccaPreview.combinedOdds.toFixed(2)}x</strong>{' '}
                  (Target {targetOdds}.00x)
                </span>
              </div>

              <div className="divide-y divide-border">
                {targetAccaPreview.legs.map((leg, idx) => (
                  <div
                    key={`${leg.match}-${idx}`}
                    className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-semibold text-foreground truncate">{leg.match}</span>
                      <span className="text-muted-foreground truncate">· {leg.league}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                      <span className="text-foreground font-medium">{leg.market}</span>
                      <span className="text-muted-foreground">{leg.confidence}%</span>
                      <span className="font-bold text-primary">@ {leg.odds.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Waiting for upcoming fixtures to populate Target-Odds leg combinations.
            </p>
          )}
        </section>

        {/* Algorithmic Acca & Bet-Builder Optimizer */}
        <AccaOptimizerPanel predictions={predictions} selectedBookmaker={selectedBookmaker} />

        <LiveParlaySettlementBar />

        <div className="grid lg:grid-cols-3 gap-6 items-start">
          {/* Left 2 Columns: Fixtures Table */}
          <div className="lg:col-span-2 space-y-3">
            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
              <div className="px-4 py-3 bg-muted/40 border-b border-border flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Available Matchday Fixtures — Click Odds to Add to Slip
                </h2>
                <span className="text-xs font-mono text-muted-foreground">1 · X · 2</span>
              </div>

              {isLoading ? (
                <div className="p-4">
                  <AccaFixtureListSkeleton count={6} />
                </div>
              ) : predictions.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-muted-foreground text-sm">No fixtures available right now.</p>
                </div>
              ) : (
                <div className="divide-y divide-border/60">
                  {predictions.slice(0, 15).map((pred) => {
                    const conf = pred.confidence_score ?? pred.confidence ?? 68;
                    const recOutcome = pred.predicted_outcome || pred.prediction || 'Home Win';
                    return (
                      <div
                        key={pred.id}
                        className="px-4 py-3 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="font-semibold text-primary">{pred.league}</span>
                            <span>·</span>
                            <span className="font-mono">
                              {new Date(pred.match_date).toLocaleDateString('en-GB', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                              })}
                            </span>
                            <span>·</span>
                            <span>
                              Pick: <strong className="text-foreground">{recOutcome} ({conf}%)</strong>
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <TeamLogo team={pred.home_team} size="xs" />
                            <span className="text-sm font-semibold text-foreground">{pred.home_team}</span>
                            <span className="text-xs text-muted-foreground">v</span>
                            <TeamLogo team={pred.away_team} size="xs" />
                            <span className="text-sm font-semibold text-foreground">{pred.away_team}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 font-mono tabular-nums shrink-0">
                          {[
                            { label: 'Home Win', short: '1', odds: pred.home_odds ?? 2.0 },
                            { label: 'Draw', short: 'X', odds: pred.draw_odds ?? 3.2 },
                            { label: 'Away Win', short: '2', odds: pred.away_odds ?? 3.8 },
                          ].map(({ label, short, odds }) => {
                            const isAdded = selections.some(
                              (s) => s.homeTeam === pred.home_team && s.awayTeam === pred.away_team && s.market === label
                            );
                            return (
                              <button
                                type="button"
                                key={label}
                                onClick={() => {
                                  addToSlip({
                                    match: `${pred.home_team} vs ${pred.away_team}`,
                                    homeTeam: pred.home_team,
                                    awayTeam: pred.away_team,
                                    league: pred.league,
                                    matchDate: pred.match_date,
                                    market: label,
                                    odds,
                                    confidence: conf,
                                  });
                                }}
                                className={`h-9 w-16 rounded-md text-xs border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                                  isAdded
                                    ? 'bg-primary text-primary-foreground border-primary font-bold'
                                    : 'bg-muted/50 hover:bg-muted border-border text-foreground'
                                }`}
                              >
                                <span className={`text-[9px] leading-none ${isAdded ? 'text-primary-foreground/85' : 'text-muted-foreground'}`}>
                                  {short}
                                </span>
                                <span className="font-bold text-xs mt-0.5">{odds.toFixed(2)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Accumulator Slip */}
          <div className="space-y-4">
            <Card className="sticky top-20 border-border overflow-hidden shadow-2xs">
              <CardHeader className="py-3.5 px-4 bg-slate-900 text-white border-b border-slate-800">
                <CardTitle className="flex items-center justify-between text-sm font-bold">
                  <span>Active Match Slip</span>
                  <Badge className="bg-emerald-500 text-slate-950 font-mono font-bold">
                    {selections.length} {selections.length === 1 ? 'Leg' : 'Legs'}
                  </Badge>
                </CardTitle>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {selections.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Plus className="h-7 w-7 mx-auto mb-2 opacity-50" />
                    <p className="text-xs font-medium">Select match odds on the left or choose a 1-click preset above</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {selections.map((s) => {
                        const gameId = generateMatchGameId(s.homeTeam, s.awayTeam, selectedBookmaker.toLowerCase());
                        const translatedMarket = translateMarketForBookmaker(
                          s.market,
                          selectedBookmaker.toLowerCase()
                        );
                        const legStatus = gradeSelectionAgainstFeed(
                          { homeTeam: s.homeTeam, awayTeam: s.awayTeam, market: s.market, odds: s.odds },
                          settlementFeed
                        );
                        return (
                          <div
                            key={s.id}
                            className="flex items-start justify-between gap-2 p-2.5 bg-muted/40 border border-border/60 rounded-lg text-xs"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-background border border-border text-primary shrink-0">
                                  #{gameId}
                                </span>
                                <p className="font-semibold text-foreground truncate">
                                  {s.homeTeam} vs {s.awayTeam}
                                </p>
                                {legStatus.status !== 'Pending' && (
                                  <span
                                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      legStatus.status === 'Won'
                                        ? 'bg-emerald-500/15 text-emerald-500'
                                        : legStatus.status === 'Lost'
                                        ? 'bg-rose-500/15 text-rose-500'
                                        : 'bg-amber-500/15 text-amber-500'
                                    }`}
                                  >
                                    {legStatus.status.toUpperCase()}{' '}
                                    {legStatus.actualScore ? `(${legStatus.actualScore})` : ''}
                                  </span>
                                )}
                              </div>
                              <p className="text-muted-foreground mt-0.5">
                                {translatedMarket} @{' '}
                                <span className="font-mono font-bold text-primary">{s.odds.toFixed(2)}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeSelection(s.id)}
                              aria-label={`Remove ${s.homeTeam} vs ${s.awayTeam} selection from slip`}
                              className="text-muted-foreground hover:text-destructive mt-0.5 shrink-0"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {settledOrLostIds.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePruneSettledLegs}
                        className="w-full h-8 text-xs font-semibold gap-1.5 text-rose-500 border-rose-500/30 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Prune Settled / Losing Legs ({settledOrLostIds.length})
                      </Button>
                    )}

                    {bonusMultiplier > 0 && (
                      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5 flex items-center gap-2 text-xs">
                        <Flame className="h-4 w-4 text-amber-500 shrink-0" />
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          +{(bonusMultiplier * 100).toFixed(0)}% Multi-Leg Odds Boost Active
                        </span>
                      </div>
                    )}

                    <div className="space-y-3 border-t border-border pt-3">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Combined Odds</span>
                        <span className="font-mono tabular-nums font-bold text-base text-foreground">
                          {totalOdds.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Combined Probability</span>
                        <span className="font-mono tabular-nums font-bold text-primary">
                          {combinedConfidence}%
                        </span>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <label htmlFor="acca-stake-input" className="text-muted-foreground font-medium">
                            Stake ({currency})
                          </label>
                          <div className="flex gap-1" role="group" aria-label="Select stake currency">
                            {['KES', 'USD', 'NGN'].map((c) => (
                              <button
                                type="button"
                                key={c}
                                onClick={() => setCurrency(c)}
                                className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                                  currency === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>
                        <Input
                          id="acca-stake-input"
                          type="number"
                          value={stake}
                          onChange={(e) => setStake(parseFloat(e.target.value) || 0)}
                          min="10"
                          className="h-9 font-mono text-xs"
                          aria-label={`Stake amount in ${currency}`}
                        />
                      </div>

                      <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 text-center">
                        <p className="text-[11px] text-muted-foreground">Projected Payout</p>
                        <p className="text-xl font-mono tabular-nums font-extrabold text-primary">
                          {currency} {potentialReturn.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </p>
                        {bonusMultiplier > 0 && (
                          <p className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                            With Boost: {currency} {boostedReturn.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </p>
                        )}
                      </div>

                      <BetSlipAuditorCard
                        selections={selections}
                        stake={stake}
                        currency={currency}
                        onRemoveLeg={removeSelection}
                      />

                      {/* Booking Code Exporter */}
                      <div className="pt-2 border-t border-border space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Generate Sportsbook Code
                          </p>
                          <Link
                            to={`/slip-generator?code=${encodeURIComponent(
                              generatedCode || generateRegionalBookingCode(selectedBookmaker.toLowerCase(), selections)
                            )}&bookie=${encodeURIComponent(selectedBookmaker.toLowerCase())}`}
                            className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            <span>Code Converter</span>
                          </Link>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {['SportyBet', '1xBet', 'Bet9ja', 'SportPesa', 'Betika', 'Betway'].map((b) => (
                            <Button
                              key={b}
                              size="sm"
                              variant={selectedBookmaker === b ? 'default' : 'outline'}
                              className="text-xs h-7 px-1 font-semibold"
                              onClick={() => handleGenerateCode(b)}
                            >
                              {b}
                            </Button>
                          ))}
                        </div>
                        {generatedCode && (
                          <div className="bg-muted/50 border border-border rounded-lg p-2 flex items-center justify-between">
                            <span className="font-mono font-bold text-sm text-primary">{generatedCode}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleCopyCode(generatedCode)}
                              className="h-7 text-xs gap-1"
                            >
                              {copied ? <CheckCheck className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
                              {copied ? 'Copied' : 'Copy'}
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        <Button onClick={shareWhatsApp} size="sm" className="gap-1 text-xs font-bold">
                          <Share2 className="h-3.5 w-3.5" /> WhatsApp
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            hapticService.success();
                            downloadSlipAsPngImage({
                              title: `${selections.length}-Fold Accumulator`,
                              bookieId: selectedBookmaker.toLowerCase(),
                              bookingCode:
                                generatedCode ||
                                generateRegionalBookingCode(selectedBookmaker.toLowerCase(), selections),
                              selections: selections.map((s) => ({
                                homeTeam: s.homeTeam,
                                awayTeam: s.awayTeam,
                                league: s.league || 'Football',
                                market: s.market,
                                odds: s.odds,
                                confidence: s.confidence,
                              })),
                              totalOdds,
                              stake,
                              currency,
                              potentialReturn: bonusMultiplier > 0 ? boostedReturn : potentialReturn,
                            });
                            toast.success('Downloaded 2x High-DPI Accumulator PNG Card!');
                          }}
                          className="gap-1 text-xs font-semibold"
                        >
                          <Download className="h-3.5 w-3.5" /> Save PNG
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => copySlipText(false)} className="gap-1 text-xs font-medium">
                          <Copy className="h-3.5 w-3.5" /> Copy Slip
                        </Button>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSaveLegsToWatchlist}
                        disabled={allLegsSaved}
                        className={`w-full gap-1.5 text-xs font-semibold ${
                          allLegsSaved ? 'border-emerald-500/40 text-emerald-500' : ''
                        }`}
                      >
                        {allLegsSaved ? (
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {allLegsSaved
                          ? 'All Legs Saved in Watchlist'
                          : `Save ${selections.length} Leg${selections.length === 1 ? '' : 's'} to Watchlist`}
                      </Button>

                      {!user && (
                        <button
                          type="button"
                          onClick={triggerGuestAccountInvite}
                          className="w-full p-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/15 transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Sparkles className="h-4 w-4 text-emerald-500 shrink-0" />
                            <span className="text-xs font-bold text-foreground truncate">
                              Save Accumulator to Free Account
                            </span>
                          </div>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 shrink-0">
                            +50 Coins
                          </span>
                        </button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearSlip}
                        className="w-full gap-1.5 text-xs text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Clear Slip
                      </Button>

                      <div className="pt-2 border-t border-border">
                        <ViralSlipShareCard
                          slipTitle={`${selections.length}-Fold Accumulator`}
                          legs={selections.map((s) => ({
                            match: `${s.homeTeam} vs ${s.awayTeam}`,
                            league: s.league || 'Football',
                            pick: s.market,
                            odds: s.odds,
                            confidence: s.confidence ?? 75,
                          }))}
                          totalOdds={totalOdds}
                          avgConfidence={combinedConfidence}
                          sharePath="/accumulator"
                        />
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border/60" />
      </main>

      <Footer />
    </div>
  );
}
