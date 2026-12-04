import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function FirstHalfOver15Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="first-half-over-1-5"
      canonicalPath="/first-half-over-1-5-predictions"
      seoTitle="1st Half Over 1.5 Goals Tips | PredictPro"
      seoDescription="First-Half Over 1.5 Goals (2+ goals before half-time) predictions calculated via 1H Poisson distribution across attacking club & women's leagues."
      seoKeywords="first half over 1.5 goals predictions, 2+ goals first half tips, 1h over 1.5 odds"
      eyebrow="High-Odds First-Half Multi-Goal · P(1H ≥ 2)"
      h1="First-Half Over 1.5 Goals Predictions"
      lead="Targeting high-variance attacking matchups where rapid first-half transition pressure drives two or more goals inside the opening 45 minutes at 2.10–3.20 decimal odds."
      aiOverviewQuestion="What xG threshold separates true 1st Half Over 1.5 value from public overbets?"
      aiOverviewAnswer="First-half Over 1.5 requires a minimum combined 1H λ above 1.45 expected goals (roughly 3.30 full-match xG) alongside elevated wing transition speeds so P(1H ≥ 2) exceeds bookmaker implied probabilities."
      faqs={[
        {
          q: 'How is First-Half Over 1.5 probability calculated?',
          a: 'We compute 1 - exp(-λ_1H) * (1 + λ_1H) directly on first-half expected goals to output exact fair odds before applying market filters.',
        },
        {
          q: 'Is 1st Half Over 1.5 better suited for singles or system bets?',
          a: 'Because true hit rates cluster between 32% and 52%, singles and Trixie/Yankee system structures outperform long accumulators.',
        },
      ]}
      relatedLinks={[
        { to: '/first-half-over-0-5-predictions', label: '1st Half Over 0.5 Goals' },
        { to: '/first-half-btts-predictions', label: '1st Half BTTS (GG)' },
        { to: '/over-3-5-goals-predictions', label: 'Over 3.5 Goals Hub' },
        { to: '/frauen-bundesliga-predictions', label: 'Frauen-Bundesliga' },
        { to: '/trixie-yankee-calculator', label: 'Trixie & Yankee Calculator' },
      ]}
    />
  );
}
