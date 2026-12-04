import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function FirstHalfOver05Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="first-half-over-0-5"
      canonicalPath="/first-half-over-0-5-predictions"
      seoTitle="1st Half Over 0.5 Goals Tips | PredictPro"
      seoDescription="First-Half Over 0.5 Goals predictions priced from 44% half-split Poisson intensities across Premier League, Champions League, NWSL & Eerste Divisie."
      seoKeywords="first half over 0.5 goals predictions, 1h over 0.5 tips today, half time goal odds"
      eyebrow="First-Half Intensity Split · 1H λ = 44% Match xG"
      h1="First-Half Over 0.5 Goals Predictions"
      lead="Dedicated 1H Over 0.5 Goals models isolating high-tempo kickoffs where P(1H ≥ 1) clears 78% before the interval across Bundesliga, Eredivisie, NWSL, and Eerste Divisie."
      aiOverviewQuestion="How does our 1H Poisson split identify high-probability First-Half Over 0.5 Goals fixtures?"
      aiOverviewAnswer="First-half open play typically accounts for 44% of full-match expected goals. When combined 1H λ_H + λ_A surpasses 1.35 expected goals, P(1H ≥ 1) rises above 74% with strong consistency for early accumulators."
      faqs={[
        {
          q: 'When does First-Half Over 0.5 Goals settle as a winner?',
          a: 'Any legal goal scored by either team before the half-time whistle (00:00 through 45+ stoppage time) settles First-Half Over 0.5 Goals as a win.',
        },
        {
          q: 'Which competitions generate the highest 1H Over 0.5 frequency?',
          a: 'Dutch Eerste Divisie, Frauen-Bundesliga, Bundesliga, and US NWSL consistently record early-half goal frequencies above 75%.',
        },
      ]}
      relatedLinks={[
        { to: '/first-half-over-1-5-predictions', label: '1st Half Over 1.5 Goals' },
        { to: '/first-half-btts-predictions', label: '1st Half BTTS (GG)' },
        { to: '/second-half-over-1-5-predictions', label: '2nd Half Over 1.5 Goals' },
        { to: '/eerste-divisie-predictions', label: 'Dutch Eerste Divisie' },
        { to: '/poisson-calculator', label: 'Poisson Fair Odds Matrix' },
      ]}
    />
  );
}
