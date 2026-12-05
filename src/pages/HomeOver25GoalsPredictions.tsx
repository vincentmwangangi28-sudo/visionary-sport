import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function HomeOver25GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="home-over-2-5"
      canonicalPath="/home-over-2-5-goals-predictions"
      seoTitle="Home Team Over 2.5 Goals Predictions | PredictPro"
      seoDescription="Daily Home Team Over 2.5 Goals predictions isolating high-npxG hosts projected to score 3+ team goals via Bivariate Poisson lambda modeling."
      seoKeywords="home team over 2.5 goals predictions, home over 2.5 goals tips, team to score 3+ goals, high xg host picks"
      eyebrow="High-Output Team Totals · P(Home Goals ≥ 3)"
      h1="Home Team Over 2.5 Goals Predictions Today"
      lead="Isolate elite attacking hosts projected to net 3+ team goals independently—turning lopsided 1.18 favorites into high-payout single-team goal targets."
      aiOverviewQuestion="When is Home Team Over 2.5 Goals sharper than Asian Handicap -1.5?"
      aiOverviewAnswer="If an attacking powerhouse presses relentlessly (λ_Home >= 2.25) while leaving counter-attack space in transition, a 3-2 home win cashes Home Over 2.5 Goals cleanly while failing a -1.5 handicap spread."
      faqs={[
        {
          q: 'How is Home Team Over 2.5 probability calculated?',
          a: 'We sum marginal Poisson probabilities P(H = 3) + P(H = 4) + ... directly from the host’s expected goal rate λ_Home.',
        },
        {
          q: 'Do extra-time cup goals count for Home Over 2.5?',
          a: 'No. Unless specified as To Qualify, all team goal totals settle on regular 90 minutes plus stoppage time.',
        },
      ]}
      relatedLinks={[
        { to: '/home-over-1-5-goals-predictions', label: 'Home Over 1.5 Team Goals' },
        { to: '/asian-handicap-minus-0-75-predictions', label: 'Asian Handicap -0.75' },
        { to: '/over-3-5-goals-predictions', label: 'Over 3.5 Match Goals' },
        { to: '/lineup-shock-analyzer', label: 'Lineup Shock xG Analyzer' },
        { to: '/poisson-calculator', label: 'Poisson Score Matrix' },
      ]}
    />
  );
}
