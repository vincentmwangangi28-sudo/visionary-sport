import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function MultigoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="multigoals"
      canonicalPath="/multigoals-predictions"
      seoTitle="Multigoals Predictions Today (1-3 & 2-4) | PredictPro"
      seoDescription="Daily football Multigoals predictions (1-3, 2-3, and 2-4 total match goals) calculated from our 6x6 Bivariate Poisson scoreline distribution matrix."
      seoKeywords="multigoals predictions today, multigoal 1-3 predictions, multigoal 2-4 tips, multigoals 2-3 football tips, poisson goal band predictions"
      eyebrow="Banded Goal Totals · 6x6 Poisson Cluster Distribution"
      h1="Multigoals Predictions Today (1–3 & 2–4)"
      lead="Capture the dense center of the football scoring curve with Multigoals 1–3, 2–3, and 2–4 bands—eliminating outlier 0-0 stalemates and rare 5+ goal blowouts."
      aiOverviewQuestion="Why do Multigoals 1-3 and 2-4 bands outperform straight Over/Under 2.5 lines?"
      aiOverviewAnswer="Over 72% of professional league fixtures finish with between 1 and 4 total goals. By summing exact scoreline cells from our 6x6 Dixon-Coles Bivariate Poisson grid inside target goal bands (1-3 or 2-4), Multigoals picks stay insulated from both 1-0 tactical grinds and 3-0 favorites."
      faqs={[
        {
          q: 'What does Multigoals 2-4 mean?',
          a: 'Multigoals 2-4 wins if total regular-time goals scored by both clubs combined equal 2, 3, or 4 (covering 1-1, 2-0, 0-2, 2-1, 1-2, 3-0, 2-2, and 3-1). Only 0-0, 1-0, 0-1, or 5+ goal matches lose.',
        },
        {
          q: 'When should I choose Multigoals 1-3 vs Multigoals 2-4?',
          a: 'Use Multigoals 1-3 for disciplined tactical matchups with combined Expected Goals between 1.75 and 2.35, and switch to Multigoals 2-4 when combined xG sits between 2.40 and 3.15.',
        },
      ]}
      relatedLinks={[
        { to: '/over-under-predictions', label: 'Over/Under 2.5 Goals' },
        { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals' },
        { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals' },
        { to: '/correct-score', label: 'Exact Correct Score Matrix' },
        { to: '/poisson-calculator', label: 'Poisson Goal Simulator' },
      ]}
    />
  );
}
