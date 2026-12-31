import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function LateGoal7590Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="goal-in-75-90"
      canonicalPath="/late-goal-75-90-predictions"
      seoTitle="Late Goal (76'–90+') Predictions & Fatigue xG | PredictPro"
      seoDescription="Late-match goal probabilities covering minutes 76 to full-time stoppage using Poisson intensity, fatigue curves, and trailing-team urgency."
      seoKeywords="late goal predictions, goal after 75 minutes, 76 to 90 minute goal probability, late fatigue football xg"
      eyebrow="Late-Match Intensity Model · 76'–90+' Window"
      h1="Late Goal (76'–90+') Predictions & Fatigue Curve"
      lead="Identify fixtures primed for closing-quarter drama and stoppage-time breakthroughs driven by cumulative defensive fatigue, attacking substitutions, and extended added time."
      aiOverviewQuestion="Why do minutes 76'–90+' consistently see the highest scoring rate?"
      aiOverviewAnswer="Added stoppage time extends the effective window past 18–20 minutes on average, while fatigued defensive lines and aggressive trailing shapes inflate big-chance creation rates."
      faqs={[
        {
          q: 'How does modern stoppage time affect late-goal probabilities?',
          a: 'Matches averaging 6–8 extra minutes in the second half effectively grant ~25% more live attacking play inside the 76′–90+′ window than mid-match intervals.',
        },
        {
          q: 'Can I monitor late-match pressure live?',
          a: 'Yes—open our In-Play Momentum Radar for live shots, dangerous attacks, and late-goal pressure signals.',
        },
      ]}
      relatedLinks={[
        { to: '/in-play-edge', label: 'In-Play Momentum Radar' },
        { to: '/highest-scoring-half-predictions', label: 'Highest Scoring Half' },
        { to: '/second-half-goals-predictions', label: 'Second Half Goals' },
        { to: '/early-goal-15-minutes-predictions', label: "Early Goal (1'–15')" },
      ]}
    />
  );
}
