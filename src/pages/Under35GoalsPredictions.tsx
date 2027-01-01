import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function Under35GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="under-3-5"
      canonicalPath="/under-3-5-goals-predictions"
      seoTitle="Under 3.5 Goals Predictions Today: Multi | PredictPro"
      seoDescription="Daily Under 3.5 goals football predictions for low-variance multi-match slips. Filtered by combined xG ceilings, defensive xGA structure, and Poisson tail math."
      seoKeywords="under 3.5 goals predictions today, under 3.5 goals accumulator tips, safe under 3.5 predictions, low variance football tips, under 3.5 poisson stats"
      eyebrow="Low-Variance Goal Ceiling · Poisson <= 3 Goals Model"
      h1="Under 3.5 Goals Predictions Today"
      lead="High-stability Under 3.5 Goals projections where Bivariate Poisson simulations place an 78%+ probability ceiling on 0 to 3 total regular-time goals."
      aiOverviewQuestion="How does Under 3.5 Goals act as a steady accumulator stabilizer?"
      aiOverviewAnswer="Unlike straight 1X2 favorites that can lose to a single counter-attack or draw, Under 3.5 Goals covers 0-0, 1-0, 0-1, 1-1, 2-0, 0-2, 2-1, 1-2, and 3-0 simultaneously—hitting on 78% to 88% of low-tempo domestic league fixtures."
      faqs={[
        {
          q: 'Which scorelines win an Under 3.5 Goals pick?',
          a: 'Any 90-minute final score totaling 3 goals or fewer wins: 0-0, 1-0, 0-1, 1-1, 2-0, 0-2, 2-1, 1-2, 3-0, or 0-3. Only 4+ goal games lose.',
        },
        {
          q: 'Which competitions produce the strongest Under 3.5 Goals hit rates?',
          a: 'Spanish LaLiga 2, Greek Super League, Argentine Liga Profesional, French Ligue 1, and CAF continental fixtures routinely average under 2.35 goals per game.',
        },
      ]}
      relatedLinks={[
        { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals' },
        { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals' },
        { to: '/multigoals-predictions', label: 'Multigoals 1-3 & 2-4' },
        { to: '/btts-no-predictions', label: 'BTTS No (NG)' },
        { to: '/match-centre', label: 'Smart Accumulator Builder' },
      ]}
    />
  );
}
