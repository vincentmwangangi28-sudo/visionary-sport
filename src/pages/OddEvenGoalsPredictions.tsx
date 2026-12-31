import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function OddEvenGoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="odd-even-goals"
      canonicalPath="/odd-even-goals-predictions"
      seoTitle="Odd / Even Total Goals Predictions & Parity Math | PredictPro"
      seoDescription="Educational Poisson parity analysis comparing Odd vs Even total match goal probabilities (remembering 0–0 counts as Even)."
      seoKeywords="odd even goals predictions, total goals parity poisson, even vs odd soccer goals, 0-0 even goals probability"
      eyebrow="Poisson Parity Distribution · P(Even) vs P(Odd)"
      h1="Odd / Even Total Goals Predictions & Parity Math"
      lead="Inspect the mathematical balance between Even (0, 2, 4, 6...) and Odd (1, 3, 5...) full-time goal totals derived directly from each fixture's Bivariate Poisson scoreline matrix."
      aiOverviewQuestion="Why is Even slightly more likely than Odd in low-scoring football matches?"
      aiOverviewAnswer="For any Poisson total with mean λ, P(Even) = (1 + e^(−2λ)) / 2, which is strictly above 50% because 0–0 counts as Even and e^(−2λ) stays positive."
      faqs={[
        {
          q: 'How large is the Even advantage at 2.0 vs 3.0 xG?',
          a: 'At 1.5 total xG, Even holds ~52.5% probability; by 3.0 total xG, e^(−6) shrinks to 0.0025 and Odd/Even converges closely toward 50/50.',
        },
        {
          q: 'Why does Dixon-Coles low-score correlation matter here?',
          a: 'Adjusting 0–0 and 1–1 probability mass slightly reinforces Even parity in tightly contested defensive fixtures.',
        },
      ]}
      relatedLinks={[
        { to: '/exact-2-3-goals-predictions', label: 'Exact 2–3 Goals Band' },
        { to: '/multigoals-predictions', label: 'Multigoals Probability Bands' },
        { to: '/poisson-calculator', label: '6×6 Poisson Simulator' },
        { to: '/correct-score', label: 'Exact Score Matrices' },
      ]}
    />
  );
}
