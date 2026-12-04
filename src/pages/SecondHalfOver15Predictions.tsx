import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function SecondHalfOver15Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="second-half-over-1-5"
      canonicalPath="/second-half-over-1-5-predictions"
      seoTitle="2nd Half Over 1.5 Goals Tips | PredictPro"
      seoDescription="Second-Half Over 1.5 Goals predictions priced from 56% late-match Poisson intensity capturing tired legs, tactical chasing & stoppage-time goals."
      seoKeywords="second half over 1.5 goals predictions, 2h over 1.5 tips, late game goals predictions"
      eyebrow="Late-Match Intensity Surge · 2H λ = 56% Match xG"
      h1="Second-Half Over 1.5 Goals Predictions"
      lead="Capturing fatigue-driven defensive space, 5-substitution tactical shifts, and trailing-team urgency across the final 45 minutes where 56% of football goals occur."
      aiOverviewQuestion="Why does Second-Half Over 1.5 systematically outperform First-Half Over 1.5?"
      aiOverviewAnswer="Expanding pitch gaps after minute 60, impact attacking substitutions, and extended stoppage-time windows inflate second-half scoring rates by ~27% over first-half baselines, elevating P(2H ≥ 2) in open fixtures."
      faqs={[
        {
          q: 'Do first-half goals count toward Second-Half Over 1.5 Goals?',
          a: 'No. Only goals scored from the 46th-minute second-half kickoff until the full-time whistle (excluding extra time in cups) count.',
        },
        {
          q: 'Which game scripts boost 2nd Half Over 1.5 probabilities?',
          a: 'Matches with high total xG (2.90+) or clear favorites pushing late against compact visitors deliver the sharpest second-half Over 1.5 spots.',
        },
      ]}
      relatedLinks={[
        { to: '/second-half-goals-predictions', label: '2nd Half Goals Over 0.5' },
        { to: '/first-half-over-1-5-predictions', label: '1st Half Over 1.5 Goals' },
        { to: '/in-play-edge', label: 'In-Play Late Goal Radar' },
        { to: '/nwsl-predictions', label: 'US NWSL Predictions' },
        { to: '/over-under-predictions', label: 'Full-Match Over 2.5' },
      ]}
    />
  );
}
