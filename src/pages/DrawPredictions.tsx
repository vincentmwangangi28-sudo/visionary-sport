import React, { Fragment, useMemo } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { Scale, Zap, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import {
  extractMatchExpectedGoals,
  extractNormalized1X2,
  fairDecimalOdds,
} from '@/lib/poissonMarketMath';

export default function DrawPredictions() {
  const { predictions } = usePredictions({ limit: 40 });
  const { addSelection } = useBetSlip();

  const drawMatches = useMemo(() => {
    return predictions
      .map((m) => {
        const { drawProb } = extractNormalized1X2(m);
        const { homeXg, awayXg } = extractMatchExpectedGoals(m);
        const drawOdds =
          Number(m.draw_odds ?? m.odds?.draw ?? 0) > 1.01
            ? Number(Number(m.draw_odds ?? m.odds?.draw).toFixed(2))
            : fairDecimalOdds(drawProb, 2.5, 5.5);
        const xGDiff = Math.abs(homeXg - awayXg).toFixed(2);

        return {
          ...m,
          drawOdds,
          drawProb,
          xGDiff,
        };
      })
      .sort((a, b) => b.drawProb - a.drawProb);
  }, [predictions]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <SEO
        title="Draw Predictions Today (X Tips): Stalemate Picks"
        description="Daily high-odds draw predictions (3.20 to 3.80 odds). Mathematical stalemate models detecting low-scoring defensive setups and equal Poisson expectations."
        canonical="/draw-predictions"
        keywords="draw predictions today, sure draw tips today, x tips today, football draw prediction, high odds draw tips, 0-0 1-1 score predictions"
      />
      <Navbar />

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-5xl space-y-6">
        <Breadcrumbs className="mb-1" />

        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Stalemate Probability Model · Tactical Parity Radar
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-[11px] font-mono text-slate-400">3.20 – 3.80 Decimal Odds</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Draw Predictions Today (Full-Time X)
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-3xl leading-relaxed">
            Target high-multiplier draw selections. Our statistical engine isolates matchups with evenly balanced attacking outputs, tactical low blocks, and minimal Expected Goal (xG) differentials.
          </p>
        </div>

        <div className="space-y-4">
          {drawMatches.slice(0, 16).map((match, idx) => (
            <Fragment key={match.id || idx}>
            <Card className="border bg-card hover:border-sky-500/40 transition-all">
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
                    xG Differential: <strong>±{match.xGDiff}</strong> · Projected Score: <strong>1-1 or 0-0</strong>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-xl font-black text-sky-500 font-mono">
                      {match.drawProb}%
                    </div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                      Stalemate Prob
                    </span>
                  </div>

                  <Button
                    size="sm"
                    className="gap-1.5 font-bold text-xs"
                    onClick={() => {
                      addSelection({
                        id: `${match.id || match.home_team}-draw`,
                        homeTeam: match.home_team,
                        awayTeam: match.away_team,
                        league: match.league,
                        matchDate: match.match_date || new Date().toISOString(),
                        market: '1X2',
                        selection: 'Draw (X)',
                        odds: match.drawOdds,
                        confidence: match.drawProb,
                      });
                      toast.success(`Added Draw (${match.drawOdds}) to slip!`);
                    }}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Draw (X) @ {match.drawOdds}
                  </Button>
                </div>
              </CardContent>
            </Card>
            {(idx === 2 || idx === 8) && idx < drawMatches.slice(0, 16).length - 1 && (
              <AdBannerInFeed feedStyle="card" />
            )}
            </Fragment>
          ))}
        </div>

        <AdBannerCardFooter className="mt-8 rounded-xl border border-border/60" />
      </main>

      <Footer />
    </div>
  );
}
