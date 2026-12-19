import React, { useMemo } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { Clock, Zap, Calendar, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import {
  extractMatchExpectedGoals,
  extractNormalized1X2,
  fairDecimalOdds,
} from '@/lib/poissonMarketMath';

export default function HalftimeFulltimePredictions() {
  const { predictions } = usePredictions({ limit: 40 });
  const { addSelection } = useBetSlip();

  const htftMatches = useMemo(() => {
    return predictions.map((m) => {
      const { homeProb, awayProb } = extractNormalized1X2(m);
      const { totalXg } = extractMatchExpectedGoals(m);
      const isHomeFav = homeProb >= awayProb;
      const favProb = isHomeFav ? homeProb : awayProb;
      const isLowPace = totalXg < 2.35;

      const outcomeType = isHomeFav
        ? isLowPace
          ? 'X/1 (Draw/Home)'
          : '1/1 (Home/Home)'
        : isLowPace
          ? 'X/2 (Draw/Away)'
          : '2/2 (Away/Away)';

      // First-half scoring share (~45% of total λ) governs leading vs draw at HT
      const pHtDraw = Math.exp(-totalXg * 0.45);
      const rawHtFtProb = outcomeType.includes('X/')
        ? Math.round((favProb / 100) * pHtDraw * 100)
        : Math.round((favProb / 100) * (1 - pHtDraw * 0.85) * 100);
      const confidence = Math.min(72, Math.max(18, rawHtFtProb));
      const htftOdds = fairDecimalOdds(confidence, 1.5, 9.5);

      return {
        ...m,
        outcomeType,
        htftOdds,
        confidence,
      };
    });
  }, [predictions]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SEO
        title="HT/FT Predictions Today: Half-Time / Full-Time Picks"
        description="Daily Half-Time / Full-Time (HT/FT) football predictions. High-odds 1/1, X/1, X/2, and 2/2 score turnaround strategies backed by first-half Poisson pace."
        canonical="/halftime-fulltime-predictions"
        keywords="ht/ft predictions today, half time full time predictions, ht ft tips today, draw half time win full time, x/1 ht ft predictions, high odds ht ft"
      />
      <Navbar />

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-5xl space-y-6">
        <Breadcrumbs className="mb-1" />

        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              1st &amp; 2nd Half Pacing Model · Sequence Turnarounds
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-[11px] font-mono text-slate-400">2.40 – 6.50 Multipliers</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Half-Time / Full-Time (HT/FT) Predictions
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-3xl leading-relaxed">
            Exploit first-half vs second-half tactical pacing. Our momentum models pinpoint clubs that surge after the break (Draw/Win) or assert early authority (Lead/Lead).
          </p>
        </div>

        <div className="space-y-4">
          {htftMatches.slice(0, 16).map((match, idx) => (
            <Card key={match.id || idx} className="border bg-card hover:border-purple-500/40 transition-all">
              <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-bold text-foreground">{match.league}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(match.match_date || Date.now()).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="text-base sm:text-lg font-black text-foreground truncate">
                    {match.home_team} vs {match.away_team}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Projected Sequence: <span className="font-bold text-purple-500">{match.outcomeType}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-xl font-black text-purple-500 font-mono">
                      {match.htftOdds}
                    </div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                      Decimal Odds
                    </span>
                  </div>

                  <Button
                    size="sm"
                    className="gap-1.5 font-bold text-xs"
                    onClick={() => {
                      addSelection({
                        id: `${match.id || match.home_team}-htft`,
                        homeTeam: match.home_team,
                        awayTeam: match.away_team,
                        league: match.league,
                        matchDate: match.match_date || new Date().toISOString(),
                        market: 'HT/FT',
                        selection: match.outcomeType,
                        odds: match.htftOdds,
                        confidence: match.confidence,
                      });
                      toast.success(`Added ${match.outcomeType} (${match.htftOdds}) to slip!`);
                    }}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {match.outcomeType}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
