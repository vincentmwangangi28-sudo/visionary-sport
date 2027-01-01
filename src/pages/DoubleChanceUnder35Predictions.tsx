import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function DoubleChanceUnder35Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="dc-under-3-5"
      canonicalPath="/double-chance-and-under-3-5-predictions"
      seoTitle="Double Chance & Under 3.5 Combo Picks | PredictPro"
      seoDescription="Daily 1X & Under 3.5 and X2 & Under 3.5 football combo predictions calculated by summing low-variance cells in our Bivariate Poisson distribution grid."
      seoKeywords="double chance and under 3.5 predictions, 1x and under 3.5 tips, x2 and under 3.5 football predictions, safe combo predictions today"
      eyebrow="Double Chance Safety + ≤3 Goal Ceiling · Combo Value"
      h1="Double Chance & Under 3.5 Goals Predictions"
      lead="Upgrade standard Double Chance (1X/X2) accumulator legs with a 3-goal total ceiling (0-0, 1-0, 1-1, 2-0, 2-1, 3-0) for sharper decimal odds and high hit stability."
      aiOverviewQuestion="Why does Double Chance & Under 3.5 Goals beat straight Double Chance odds?"
      aiOverviewAnswer="Straight Double Chance (1X or X2) frequently pays 1.18–1.28 decimal odds, leaving thin margin. Adding Under 3.5 Goals retains the draw safety net while covering 0-0, 1-0, 1-1, 2-0, 2-1, and 3-0 scorelines—boosting fair decimal odds into the 1.48–1.72 range."
      faqs={[
        {
          q: 'Which exact scores win a 1X & Under 3.5 Goals selection?',
          a: '1X & Under 3.5 wins on 0-0, 1-0, 1-1, 2-0, 2-1, and 3-0. It only loses if the away team wins or if 4+ total goals are scored.',
        },
        {
          q: 'Which competitions fit Double Chance & Under 3.5 best?',
          a: 'Structured tactical leagues like Serie A, Serie B, LaLiga 2, French Ligue 2, UEFA Nations League, and Coppa Italia produce the highest positive-EV frequency for this combo.',
        },
      ]}
      relatedLinks={[
        { to: '/double-chance-predictions', label: 'Double Chance (1X / X2)' },
        { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals Hub' },
        { to: '/win-and-over-1-5-predictions', label: 'Win & Over 1.5 Combos' },
        { to: '/multigoals-predictions', label: 'Multigoals (1–3 & 2–4)' },
        { to: '/match-centre', label: 'Smart Acca Builder' },
      ]}
    />
  );
}
