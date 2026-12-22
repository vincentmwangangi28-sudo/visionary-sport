import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function HomeWinPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="home-win"
      canonicalPath="/home-win-predictions"
      seoTitle="Home Win Predictions Today: 1X2 Fortress | PredictPro"
      seoDescription="Free Straight Home Win (1) football predictions today ranked by home-venue Expected Goals differential (+xGD), Elo gap, and Poisson win probability."
      seoKeywords="home win predictions today, straight home win 1x2 tips, home teams to win today, fortress home xg picks, 1x2 home banker predictions"
      eyebrow="1X2 Straight Home Win (1) · Venue xG & Elo Edge"
      h1="Home Win (1) Predictions Today"
      lead="Daily straight Home Win (1) football forecasts ranked by home-pitch Expected Goals dominance, defensive clean-sheet rates, and visitor travel fatigue."
      aiOverviewQuestion="What home Expected Goals (xG) edge justifies a Straight Home Win (1) selection?"
      aiOverviewAnswer="Clubs generating at least +0.75 net Expected Goals differential at home (λ_Home − λ_Away >= 0.75) with opponent xGA suppression under 0.90 convert Straight Home Wins at roughly 68% to 82%, capturing +EV value whenever decimal odds exceed 1.55."
      faqs={[
        {
          q: 'When should I pick Home Win (1) instead of Double Chance (1X)?',
          a: 'Back Straight Home Win (1) when our Poisson model exceeds 66% win probability and home odds offer positive EV over Draw No Bet. Drop down to Double Chance (1X) inside 4-fold+ accumulators.',
        },
        {
          q: 'How do home venue splits affect PredictPro projections?',
          a: 'Our engine isolates rolling 10-match Home-only attacking xG and Away-only defensive xGA from opponents rather than blending overall season averages.',
        },
      ]}
      relatedLinks={[
        { to: '/away-win-predictions', label: 'Away Win (2) Value' },
        { to: '/win-and-over-1-5-predictions', label: 'Win & Over 1.5 Combo' },
        { to: '/match-centre', label: 'Top Consensus Picks' },
        { to: '/double-chance-predictions', label: 'Double Chance (1X/X2)' },
        { to: '/draw-no-bet-predictions', label: 'Draw No Bet (DNB)' },
      ]}
    />
  );
}
