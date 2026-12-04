import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function AsianGoalLinesPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="asian-goal-lines"
      canonicalPath="/asian-goal-lines-predictions"
      seoTitle="Asian Goal Lines (2.25 & 2.75) Predictions | PredictPro"
      seoDescription="Sharp Asian Total Goals predictions for Over 2.25 and Under 2.75 quarter lines with split-stake half-win/half-loss Poisson EV calculation."
      seoKeywords="asian goal lines predictions, over 2.25 goals tips, under 2.75 goals odds, asian total goals strategy"
      eyebrow="Quarter-Goal Split Lines · Over 2.25 & Under 2.75"
      h1="Asian Goal Lines (Over 2.25 & Under 2.75) Predictions"
      lead="Protect your bankroll with sharp quarter-goal Asian Total lines—reducing exact-2 and exact-3 goal variance via split-stake Over 2.25 and Under 2.75 projections."
      aiOverviewQuestion="How do Over 2.25 and Under 2.75 Asian Goal Lines reduce variance vs standard Over/Under 2.5?"
      aiOverviewAnswer="An Over 2.25 stake splits 50% on Over 2.0 and 50% on Over 2.5: if a match finishes with exactly 2 goals (e.g. 1-1 or 2-0), half your stake pushes instead of losing completely. Similarly, Under 2.75 returns a half-win if exactly 3 goals are scored."
      faqs={[
        {
          q: 'How does PredictPro compute expected value on quarter-goal totals?',
          a: 'We weight full-win outcomes by 1.0 and push outcomes by 0.5 in our Poisson density sum: P(Over 2.25) = P(>=3) + 0.5 × P(exact 2 Goals).',
        },
        {
          q: 'Can I simulate custom quarter-goal handicap payouts?',
          a: 'Yes—open our Asian Handicap Quarter-Line Calculator to model full wins, half wins, pushes, and half losses.',
        },
      ]}
      relatedLinks={[
        { to: '/asian-handicap-calculator', label: 'Quarter-Line Calculator' },
        { to: '/over-under-predictions', label: 'Standard O/U 2.5 Goals' },
        { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals' },
        { to: '/asian-handicap-predictions', label: 'Asian Handicap Sides' },
        { to: '/value-bet-calculator', label: 'No-Vig +EV Tool' },
      ]}
    />
  );
}
