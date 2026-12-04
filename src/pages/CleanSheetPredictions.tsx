import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function CleanSheetPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="clean-sheet"
      canonicalPath="/clean-sheet-predictions"
      seoTitle="Clean Sheet Predictions & Defensive xGA | PredictPro"
      seoDescription="Daily football Clean Sheet Yes predictions calculated using Bivariate Poisson P(Opponent = 0 Goals), xGA per 90, and +EV shutout odds."
      seoKeywords="clean sheet predictions today, football clean sheet tips, to keep a clean sheet odds, xga defensive predictions"
      eyebrow="Defensive Shutout Model · P(Opponent = 0 Goals)"
      h1="Clean Sheet Predictions & Shutout Probabilities"
      lead="Pinpoint teams most likely to record a clean sheet today via Poisson zero-goal shutout probability e^(-λ_opp), deep defensive line metrics, and opposing attack xG."
      aiOverviewQuestion="How does a Clean Sheet Yes bet differ mathematically from a Win to Nil selection?"
      aiOverviewAnswer="A Clean Sheet bet cashes on any outcome where the backed team concedes zero goals—including a 0-0 draw as well as 1-0, 2-0, or 3-0 wins. Using exp(-λ_opponent) cleanly captures low-scoring defensive stalemates where Win to Nil would lose to a scoreless draw."
      faqs={[
        {
          q: 'When does Clean Sheet Yes outperform BTTS No?',
          a: 'Clean Sheet Yes excels when you trust one elite defense (e.g., <0.75 xGA) against a blunt attack, without needing to worry about whether your backed team scores multiple goals.',
        },
        {
          q: 'What is the target opponent xG threshold for strong Clean Sheet picks?',
          a: 'Fixtures where the opposing club projects below 0.78 expected goals yield >=46% shutout probabilities and frequent +EV opportunities.',
        },
      ]}
      relatedLinks={[
        { to: '/win-to-nil-predictions', label: 'Win to Nil Combos' },
        { to: '/btts-no-predictions', label: 'BTTS No (NG) Picks' },
        { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals' },
        { to: '/under-1-5-goals-predictions', label: 'Under 1.5 Goals' },
        { to: '/poisson-calculator', label: 'Poisson Shutout Matrix' },
      ]}
    />
  );
}
