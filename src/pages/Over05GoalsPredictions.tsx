import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function Over05GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="over-0-5"
      canonicalPath="/over-0-5-goals-predictions"
      seoTitle="Over 0.5 Goals Predictions Today (90%+ Hit) | PredictPro"
      seoDescription="Daily Over 0.5 Goals football predictions identifying matches with minimal 0-0 stalemate risk via 6x6 Bivariate Poisson score matrices and xG data."
      seoKeywords="over 0.5 goals predictions today, over 0.5 full time goals tips, 1+ goal rollover tips, avoid 0-0 football matches, poisson goal probability"
      eyebrow="Minimal 0-0 Variance · Rollover & Safe Anchor Matrix"
      h1="Over 0.5 Goals Predictions Today (1+ Goal)"
      lead="Isolate fixtures with over 90% probability of at least one full-time goal by filtering away defensive 0-0 stalemate candidates in our Dixon-Coles Poisson matrix."
      aiOverviewQuestion="How does PredictPro calculate Over 0.5 Goals probability without relying on guesswork?"
      aiOverviewAnswer="Under our Dixon-Coles Bivariate Poisson grid, the probability of at least one goal is 1 − P(0,0), where P(0,0) = e^(−(λ_Home + λ_Away)) × τ(0,0). Matches with combined Expected Goals above 2.65 typically carry a 92%–95% Over 0.5 Goals expectation."
      faqs={[
        {
          q: 'Why do rollover bettors track Over 0.5 Full-Time Goals?',
          a: 'Over 0.5 Full-Time Goals hits in roughly 91%–94% of top-flight European matches, making it a popular compounding or multi-leg insurance market when paired with strict 0-0 stalemate filtering.',
        },
        {
          q: 'Which fixtures should be avoided for Over 0.5 Goals?',
          a: 'Avoid fixtures with combined xG below 1.90, extreme rain/wind weather modifiers, or two low-block defensive clubs with elevated P(0-0) Poisson probabilities above 11%.',
        },
      ]}
      relatedLinks={[
        { to: '/first-half-goals-predictions', label: '1st Half Over 0.5 Goals' },
        { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals Hub' },
        { to: '/rollover-bets-predictions', label: 'Rollover Progression Tracker' },
        { to: '/multigoals-predictions', label: 'Multigoals (1–3 & 2–4)' },
        { to: '/poisson-calculator', label: 'Poisson Goal Simulator' },
      ]}
    />
  );
}
