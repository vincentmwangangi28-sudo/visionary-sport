import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function FirstHalfBttsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="first-half-btts"
      canonicalPath="/first-half-btts-predictions"
      seoTitle="1st Half BTTS Predictions Today (1H GG) | PredictPro"
      seoDescription="High-odds 1st Half Both Teams to Score (1H GG) predictions modeled using first-45 intensity Poisson rates and fast-start pressing matchups."
      seoKeywords="first half btts predictions, 1h btts tips today, both teams to score first half odds, 1h gg football predictions"
      eyebrow="High-Odds First 45' Split · P(1H Home ≥ 1 ∩ 1H Away ≥ 1)"
      h1="1st Half BTTS (1H GG) Predictions Today"
      lead="High-payout 1st Half Both Teams to Score signals targeting aggressive high-pressing fixtures where both sides project rapid opening-half shot volume."
      aiOverviewQuestion="What tactical conditions raise 1st Half Both Teams to Score probability above bookmaker implied odds?"
      aiOverviewAnswer="Roughly 44% of full-match expected goals occur before halftime. When two high-line pressing sides meet with combined total xG above 3.10 and both clubs allow shots in minutes 1–30, joint 1st Half BTTS probability climbs toward 30%–38%, beating typical 3.80–4.40 decimal prices."
      faqs={[
        {
          q: 'Why do 1st Half BTTS odds carry strong long-term ROI when filtered carefully?',
          a: 'Recreational markets price first-half goals with heavy variance margins. Selecting matches with high early attacking tempo yields +EV singles without full-match second-half stalling risk.',
        },
        {
          q: 'Which leagues produce the highest 1st Half BTTS hit rates?',
          a: 'Danish Superliga, Austrian Bundesliga, Chinese Super League, and Bundesliga clashes consistently generate early two-way scoring.',
        },
      ]}
      relatedLinks={[
        { to: '/first-half-goals-predictions', label: '1st Half Over 0.5 Goals' },
        { to: '/btts', label: 'Full-Time BTTS (GG)' },
        { to: '/both-halves-predictions', label: 'Score Both Halves' },
        { to: '/over-3-5-goals-predictions', label: 'Over 3.5 Goals' },
        { to: '/value-bet-calculator', label: '+EV Odds Calculator' },
      ]}
    />
  );
}
