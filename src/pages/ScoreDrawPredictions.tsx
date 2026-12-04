import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function ScoreDrawPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="score-draw"
      canonicalPath="/score-draw-predictions"
      seoTitle="Score Draw Predictions (Draw & BTTS) | PredictPro"
      seoDescription="Daily Score Draw (X & BTTS Yes) football predictions covering 1-1 and 2-2 exact Bivariate Poisson equilibrium ties with 4.00+ decimal odds."
      seoKeywords="score draw predictions, draw and btts tips, 1-1 2-2 football predictions, draw both teams to score odds"
      eyebrow="Symmetric Poisson Equilibrium · 1-1 · 2-2 · 3-3"
      h1="Score Draw (Draw & Both Teams to Score) Predictions"
      lead="Precision Score Draw predictions targeting evenly matched sides (λ_H ≈ λ_A ≥ 1.15 xG) where 1-1 and 2-2 exact scorelines dominate the Bivariate Poisson diagonal."
      aiOverviewQuestion="How does Bivariate Poisson identify value in Score Draw (Draw & BTTS) over a standard 1X2 Draw?"
      aiOverviewAnswer="When both teams average over 1.20 xG with balanced Elo strength, 0-0 draws drop below 8% probability while combined 1-1 and 2-2 scorelines capture 22%–26% of outcomes. Backing Draw & BTTS Yes upgrades standard 3.20 draw odds to 4.30–4.90 decimal returns."
      faqs={[
        {
          q: 'Which exact scores win a Score Draw (Draw & BTTS) wager?',
          a: 'Any tied regular-time outcome of 1-1, 2-2, 3-3, or higher wins. Only 0-0 draws fail compared to standard 1X2 Draw bets.',
        },
        {
          q: 'Can Score Draw picks be dutched or hedged with 1-1 Correct Score?',
          a: 'Yes. Use our Dutching Calculator to split stakes across 1-1 Correct Score and Score Draw for tailored payoff curves.',
        },
      ]}
      relatedLinks={[
        { to: '/draw-predictions', label: 'Full-Time Draw (X) Hub' },
        { to: '/correct-score', label: 'Correct Score (1-1 / 2-2)' },
        { to: '/btts', label: 'BTTS Yes Predictions' },
        { to: '/dutching-calculator', label: 'Dutching Stake Tool' },
        { to: '/h2h', label: 'Derby H2H Simulator' },
      ]}
    />
  );
}
