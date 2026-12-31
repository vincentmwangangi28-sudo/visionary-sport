import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function GoalInBothHalvesPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="goal-in-both-halves"
      canonicalPath="/goal-in-both-halves-predictions"
      seoTitle="Goal in Both Halves Predictions & xG Model | PredictPro"
      seoDescription="Match-level Goal in Both Halves probabilities derived from independent 1st-half and 2nd-half Poisson scoring distributions."
      seoKeywords="goal in both halves predictions, scoring in both halves probability, both halves over 0.5 goals, football xg timing"
      eyebrow="Independent Half Scoring · P(1H≥1) × P(2H≥1)"
      h1="Goal in Both Halves Predictions (Match Total)"
      lead="Measure fixtures where at least one goal is projected in both the opening 45 minutes and after halftime using calibrated 1H/2H Expected Goals splits."
      aiOverviewQuestion="How does Goal in Both Halves differ from Both Teams to Score?"
      aiOverviewAnswer="Goal in Both Halves only requires either team to score once before halftime and once after halftime—meaning a 2–0 victory split 1–0 / 1–0 qualifies even without a BTTS result."
      faqs={[
        {
          q: 'What xG threshold pushes Goal in Both Halves above 65%?',
          a: 'Fixtures projecting roughly 2.65+ combined Expected Goals typically cross the 65%–70% threshold for scoring in both halves.',
        },
        {
          q: 'Does a dominant favorite boost Goal in Both Halves?',
          a: 'Yes. High-tempo attacking teams generating steady shot volume in both periods frequently deliver 1H and 2H goals regardless of opponent scoring output.',
        },
      ]}
      relatedLinks={[
        { to: '/first-half-over-0-5-predictions', label: '1st Half Over 0.5 Goals' },
        { to: '/second-half-over-1-5-predictions', label: '2nd Half Over 1.5 Goals' },
        { to: '/both-halves-predictions', label: 'Team Win Both Halves' },
        { to: '/over-under-predictions', label: 'Over/Under Goals Models' },
      ]}
    />
  );
}
