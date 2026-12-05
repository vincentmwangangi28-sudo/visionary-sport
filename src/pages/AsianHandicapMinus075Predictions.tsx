import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function AsianHandicapMinus075Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="ah-minus-0-75"
      canonicalPath="/asian-handicap-minus-0-75-predictions"
      seoTitle="Asian Handicap -0.75 Predictions & Tips | PredictPro"
      seoDescription="Asian Handicap -0.75 football predictions identifying dominant favorites priced to win by 2+ goals for full profit or settle half-win on a 1-goal win."
      seoKeywords="asian handicap -0.75 predictions, ah -0.75 tips, quarter goal handicap 0.75, win by 2 goals half win"
      eyebrow="Dominant Margin Model · P(Margin ≥ 2) + 0.5 × P(Margin = 1)"
      h1="Asian Handicap -0.75 Predictions Today"
      lead="Upgrade short 1.38–1.55 moneylines into sharp +EV spreads: win 100% when the favorite covers by 2+ goals, and lock a 50% profit on any 1-goal victory."
      aiOverviewQuestion="Why do syndicates replace 1.45 moneylines with Asian Handicap -0.75?"
      aiOverviewAnswer="Splitting stake evenly across -0.5 and -1.0 transforms low-margin 1.45 moneylines into ~1.72–1.92 spreads with zero draw risk on a 1-0 win—securing a guaranteed half-win while unlocking full profit on 2-0 or 3-1 wins."
      faqs={[
        {
          q: 'What happens if my -0.75 favorite wins 1-0 or 2-1?',
          a: 'Half of your stake on -0.5 wins at full odds while the other half on -1.0 pushes (refunds), yielding half the maximum profit.',
        },
        {
          q: 'What xG differential triggers an AH -0.75 recommendation?',
          a: 'PredictPro surfaces fixtures where Expected Goal Differential exceeds +0.75 xG and clean-sheet or 2+ goal margin density stays elevated.',
        },
      ]}
      relatedLinks={[
        { to: '/asian-handicap-minus-0-25-predictions', label: 'Asian Handicap -0.25 Picks' },
        { to: '/home-over-2-5-goals-predictions', label: 'Home Over 2.5 Team Goals' },
        { to: '/winning-margin-predictions', label: 'Winning Margin 2+ Goals' },
        { to: '/ah-dutching-lab', label: 'AH & Correct Score Dutching Lab' },
        { to: '/asian-handicap-calculator', label: 'Quarter-Ball Split Matrix' },
      ]}
    />
  );
}
