import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function DoubleChanceBttsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="dc-and-btts"
      canonicalPath="/double-chance-and-btts-predictions"
      seoTitle="Double Chance & BTTS Predictions Today | PredictPro"
      seoDescription="High-value 1X & BTTS Yes and X2 & BTTS Yes combo predictions modeled using Bivariate Poisson 6x6 score matrices across top football leagues."
      seoKeywords="double chance and btts predictions, 1x and btts yes tips, x2 and btts predictions, double chance both teams to score"
      eyebrow="Correlated Draw-Inclusive Combo · 1X/X2 + Both Teams to Score"
      h1="Double Chance & BTTS Combo Predictions Today"
      lead="Capture 1-1 and 2-2 high-scoring draws alongside favorite wins using joint 1X & BTTS Yes or X2 & BTTS Yes Poisson probability distributions."
      aiOverviewQuestion="How does Double Chance & BTTS improve hit rates over BTTS & Win?"
      aiOverviewAnswer="BTTS & Win requires your backed team to win outright while conceding (2-1, 3-1), causing 1-1 and 2-2 stalemates to lose. Switching to 1X & BTTS Yes or X2 & BTTS Yes keeps every draw with goals alive inside the winning cell set, lifting true Poisson hit rates by 14%–19% at strong combo odds."
      faqs={[
        {
          q: 'Which scorelines cash a 1X & BTTS Yes bet?',
          a: 'Any match where the home team avoids defeat AND both clubs score in 90 minutes wins: 1-1, 2-1, 2-2, 3-1, 3-2, 3-3, and higher.',
        },
        {
          q: 'What leagues are best suited to Double Chance & BTTS?',
          a: 'Open pressing leagues such as the German Bundesliga, Dutch Eredivisie, Swiss Super League, and Norwegian Eliteserien consistently produce 1-1 and 2-1 scorelines.',
        },
      ]}
      relatedLinks={[
        { to: '/btts', label: 'Both Teams to Score (BTTS)' },
        { to: '/both-teams-to-score-and-win-predictions', label: 'BTTS & Win Hub' },
        { to: '/double-chance-and-under-3-5-predictions', label: 'Double Chance & U3.5' },
        { to: '/double-chance-predictions', label: 'Double Chance (1X/X2)' },
        { to: '/poisson-calculator', label: 'Poisson Score Matrix' },
      ]}
    />
  );
}
