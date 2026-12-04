import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function WinEitherHalfPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="win-either-half"
      canonicalPath="/win-either-half-predictions"
      seoTitle="Win Either Half Predictions & Odds | PredictPro"
      seoDescription="Win Either Half (WEH) predictions using independent 44%/56% half Poisson splits to back teams dominating at least one 45-minute period."
      seoKeywords="win either half predictions, to win either half tips, weh football betting odds"
      eyebrow="Independent Half Dominance · 1H (44%) ∪ 2H (56%)"
      h1="Win Either Half (1H or 2H Winner) Predictions"
      lead="Strategic Win Either Half projections isolating strong favorites and high-pressing underdogs who outscore their opponent in at least one 45-minute half — even if the full-time result finishes drawn."
      aiOverviewQuestion="Why does Win Either Half protect equity better than standard 1X2 Moneyline?"
      aiOverviewAnswer="If a favored side leads 1-0 at half-time and concedes late for a 1-1 draw (or wins the second half 1-0 after trailing 0-1 at the break), Win Either Half cashes in full while standard 1X2 Moneyline loses."
      faqs={[
        {
          q: 'If my team draws 1-1 after winning the first half 1-0, does Win Either Half win?',
          a: 'Yes. Each half is graded independently on goals scored within that 45-minute window only.',
        },
        {
          q: 'How is Win Either Half calculated mathematically?',
          a: 'Using independent half Poisson rates (44% xG in 1H, 56% xG in 2H), we evaluate 1 - (1 - P(Win 1H)) × (1 - P(Win 2H)).',
        },
      ]}
      relatedLinks={[
        { to: '/both-halves-predictions', label: 'Score Both Halves Hub' },
        { to: '/halftime-fulltime-predictions', label: 'HT / FT Predictions' },
        { to: '/draw-no-bet-predictions', label: 'Draw No Bet (DNB)' },
        { to: '/scottish-championship-predictions', label: 'Scottish Championship' },
        { to: '/kelly-criterion-calculator', label: 'Kelly Stake Sizing' },
      ]}
    />
  );
}
