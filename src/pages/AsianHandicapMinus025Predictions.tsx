import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function AsianHandicapMinus025Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="ah-minus-0-25"
      canonicalPath="/asian-handicap-minus-0-25-predictions"
      seoTitle="Asian Handicap -0.25 Predictions & Tips | PredictPro"
      seoDescription="Asian Handicap -0.25 football predictions powered by Dixon-Coles Poisson probabilities: win full payout on victory or recover 50% stake on draw."
      seoKeywords="asian handicap -0.25 predictions, ah -0.25 tips, quarter ball handicap football, half stake refund on draw"
      eyebrow="Quarter-Ball Spread Model · P(Win) + 0.5 × P(Draw)"
      h1="Asian Handicap -0.25 Predictions Today"
      lead="Capture stronger decimal odds than Draw No Bet while shielding 50% of your stake if an evenly balanced match ends level at 90 minutes."
      aiOverviewQuestion="When does Asian Handicap -0.25 outperform Draw No Bet (0.0)?"
      aiOverviewAnswer="When a favorite carries a 54%–62% win probability paired with a low 20%–24% draw likelihood, AH -0.25 boosts payout odds by +18 to +28 ticks over Draw No Bet while still refunding half the ticket on a stalemate."
      faqs={[
        {
          q: 'How is an Asian Handicap -0.25 ticket settled?',
          a: 'Your stake is split equally between 0.0 (Draw No Bet) and -0.5. Any victory wins 100%, a draw refunds 50% (half loss), and a defeat settles as a full loss.',
        },
        {
          q: 'How does PredictPro price fair AH -0.25 odds?',
          a: 'We compute effective win equity as P(Win) + 0.5 × P(Draw) from the 6×6 Dixon-Coles Poisson score matrix.',
        },
      ]}
      relatedLinks={[
        { to: '/asian-handicap-minus-0-75-predictions', label: 'Asian Handicap -0.75 Picks' },
        { to: '/asian-handicap-plus-0-25-predictions', label: 'Asian Handicap +0.25 Underdogs' },
        { to: '/ah-dutching-lab', label: 'AH & Correct Score Dutching Lab' },
        { to: '/asian-handicap-calculator', label: 'Quarter-Ball Split Matrix' },
        { to: '/draw-no-bet-predictions', label: 'Draw No Bet (0.0)' },
      ]}
    />
  );
}
