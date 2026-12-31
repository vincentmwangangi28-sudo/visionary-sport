import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function HighestScoringHalfPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="highest-scoring-half"
      canonicalPath="/highest-scoring-half-predictions"
      seoTitle="Highest Scoring Half Predictions (1H vs 2H) | PredictPro"
      seoDescription="Compare 1st-half vs 2nd-half Expected Goals distributions to identify fixtures weighted toward late-game scoring surges."
      seoKeywords="highest scoring half predictions, second half most goals, 1st half vs 2nd half xg, football goal timing"
      eyebrow="Half-Split Scoring Model · 44% 1H vs 56% 2H"
      h1="Highest Scoring Half Predictions (1H vs 2H)"
      lead="Analyze match pacing and late-game fatigue curves to compare first-half versus second-half Expected Goals (xG) density across today's global football slate."
      aiOverviewQuestion="Why is the 2nd half statistically higher-scoring in football?"
      aiOverviewAnswer="Across major leagues, roughly 55%–57% of total goals occur after halftime due to cumulative fatigue, tactical chasing when trailing, substitutions, and extended stoppage time."
      faqs={[
        {
          q: 'When does a match lean toward Highest Scoring Half: Tie?',
          a: 'Ultra-low-xG fixtures carry significant 0–0 and 1–1 half-parity mass, pushing tie probability higher than in open fixtures.',
        },
        {
          q: 'How does PredictPro split full-time λ into half-time lambdas?',
          a: 'By default we apply an empirical 44% first-half / 56% second-half split tuned with league-specific tempo trends.',
        },
      ]}
      relatedLinks={[
        { to: '/second-half-goals-predictions', label: 'Second Half Goals Models' },
        { to: '/first-half-goals-predictions', label: 'First Half Goals Models' },
        { to: '/late-goal-75-90-predictions', label: "Late Goal (76'–90+') Radar" },
        { to: '/halftime-fulltime-predictions', label: 'HT/FT State Transitions' },
      ]}
    />
  );
}
