import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function Under15GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="under-1-5"
      canonicalPath="/under-1-5-goals-predictions"
      seoTitle="Under 1.5 Goals Predictions & 0-0 / 1-0 Odds | PredictPro"
      seoDescription="Selective Under 1.5 Goals football predictions isolating ultra-low xG matchups (total λ <= 1.85) with elevated 0-0, 1-0, and 0-1 Poisson value."
      seoKeywords="under 1.5 goals predictions, under 1.5 goals tips today, low scoring 0-0 1-0 predictions, defensive xg football tips"
      eyebrow="Precision Low-Event Filter · P(0-0) + P(1-0) + P(0-1) Matrix"
      h1="Under 1.5 Goals Predictions & Low-Tempo +EV Slate"
      lead="High-odds contrarian spots isolating compact low-block fixtures where combined Poisson λ sits below 1.90 xG and 0-0, 1-0, or 0-1 dominate score probability."
      aiOverviewQuestion="How does Bivariate Poisson spot positive expected value (+EV) on Under 1.5 Goals?"
      aiOverviewAnswer="Casual bettors systematically over-bet Overs, compressing Under prices only late before kickoff. By summing P(0-0), P(1-0), and P(0-1) in low-tempo fixtures—such as relegation six-pointers, Serie B, Ligue 2, or first-leg cup ties—Under 1.5 frequently captures true model probabilities above 40% at odds exceeding 2.75."
      faqs={[
        {
          q: 'Which exact scores win an Under 1.5 Goals prediction?',
          a: 'Under 1.5 Goals wins exclusively on 0-0, 1-0, or 0-1 full-time 90-minute scorelines—making it equivalent to dutching the three lowest-scoring cells.',
        },
        {
          q: 'Why combine Under 1.5 research with League 2 and Serie B hubs?',
          a: 'Defensive tactical blocks and lower shot conversion efficiency create lower baseline λ rates across French Ligue 2, Italian Serie B, and CONMEBOL knockout first legs.',
        },
      ]}
      relatedLinks={[
        { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals Hub' },
        { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals Hub' },
        { to: '/btts-no-predictions', label: 'BTTS No (NG) Picks' },
        { to: '/ligue-2-predictions', label: 'French Ligue 2 xGA' },
        { to: '/serie-b-predictions', label: 'Italian Serie B xGA' },
      ]}
    />
  );
}
