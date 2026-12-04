import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function Exact23GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="exact-2-3-goals"
      canonicalPath="/exact-2-3-goals-predictions"
      seoTitle="Exact 2-3 Goals Predictions Today | PredictPro"
      seoDescription="Exact 2–3 Total Goals (Multigoals 2-3) predictions locking in 1-1, 2-0, 0-2, 2-1 & 1-2 Poisson middle-band value across global fixtures."
      seoKeywords="exact 2-3 goals predictions, multigoals 2-3 tips, total goals 2 or 3 odds"
      eyebrow="Poisson Center-Mass Band · 2 or 3 Match Goals"
      h1="Exact 2–3 Total Goals (Multigoals 2–3) Predictions"
      lead="Focused Poisson middle-band models targeting fixtures centered around 2.25–2.65 combined xG where 2-0, 1-1, 2-1, and 3-0 scorelines capture peak probability density."
      aiOverviewQuestion="Which exact match totals maximize Exact 2–3 Goals hit rates?"
      aiOverviewAnswer="Fixtures with total expected goals tightly clustered between 2.15 and 2.65 compress both 0-0/1-0 tails and 4+ goal blowouts, placing roughly 48%–54% of total Poisson mass directly onto 2 or 3 total goals around 1.95–2.10 decimal odds."
      faqs={[
        {
          q: 'Which final scores win an Exact 2–3 Total Goals bet?',
          a: '2-0, 0-2, 1-1, 2-1, 1-2, 3-0, and 0-3 all win. Zero-goal draws, 1-0 results, and any match with 4+ total goals lose.',
        },
        {
          q: 'Which leagues produce the cleanest Exact 2–3 Goals pockets?',
          a: 'Turkish 1. Lig, Italian Serie B, Romanian Liga 1, and EFL Championship mid-table fixtures consistently cluster around 2–3 total goals.',
        },
      ]}
      relatedLinks={[
        { to: '/multigoals-predictions', label: 'Multigoals 1–3 / 2–4 Hub' },
        { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals' },
        { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals' },
        { to: '/turkish-1-lig-predictions', label: 'Turkish 1. Lig Hub' },
        { to: '/romanian-liga-1-predictions', label: 'Romanian Liga 1 Hub' },
      ]}
    />
  );
}
