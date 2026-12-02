import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function HomeOver15GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="home-over-1-5"
      canonicalPath="/home-over-1-5-goals-predictions"
      seoTitle="Home Team Over 1.5 Goals Predictions Today | PredictPro"
      seoDescription="Daily Home Team Over 1.5 Goals football predictions isolating clubs with attacking Expected Goals (λ >= 1.75 xG) to net two or more goals at home."
      seoKeywords="home team over 1.5 goals predictions, home over 1.5 team goals tips, team to score 2+ goals predictions, home attacking xg tips"
      eyebrow="Team Totals Model · Home λ Expected Goals ≥ 1.75"
      h1="Home Team Over 1.5 Goals Predictions Today"
      lead="Target heavy attacking hosts projected to score 2+ goals independently—staying completely protected even if a shock 2-2 draw or 2-3 thriller occurs."
      aiOverviewQuestion="When is Home Team Over 1.5 Goals stronger than backing a straight Home Win (1)?"
      aiOverviewAnswer="Backing Home Team Over 1.5 Goals (2+ team goals) eliminates defensive slip-up risk: if an attacking host scores twice but concedes twice (2-2 draw), a 1X2 Home Win bet loses while Home Over 1.5 cashes. PredictPro calculates P(Home ≥ 2) directly from the marginal Poisson λ_Home rate."
      faqs={[
        {
          q: 'What attacking xG threshold supports Home Team Over 1.5 Goals?',
          a: 'When a home team posts rolling attacking λ_Home >= 1.85 against an opponent conceding 1.45+ road xGA, marginal Poisson probability for 2+ home goals crosses 56%–68%.',
        },
        {
          q: 'Can a match finish 2-2 and still win Home Team Over 1.5 Goals?',
          a: 'Yes. Home Team Over 1.5 Goals settles purely on goals scored by the home side during regular 90 minutes, regardless of the away team’s scoreline.',
        },
      ]}
      relatedLinks={[
        { to: '/home-win-predictions', label: 'Home Win (1) Fortress Hub' },
        { to: '/win-and-over-1-5-predictions', label: 'Win & Over 1.5 Combos' },
        { to: '/over-under-predictions', label: 'Over/Under 2.5 Goals' },
        { to: '/second-half-goals-predictions', label: 'Second Half Goals' },
        { to: '/poisson-calculator', label: 'Poisson Score Matrix' },
      ]}
    />
  );
}
