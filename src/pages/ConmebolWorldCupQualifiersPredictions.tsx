import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ConmebolWorldCupQualifiersPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/conmebol-world-cup-qualifiers-predictions"
      leagueFilterName="CONMEBOL World Cup Qualifiers"
      countryOrRegion="South America · CONMEBOL Eliminatorias"
      tierLabel="International · High-Altitude South American Table"
      seoTitle="CONMEBOL World Cup Qualifiers Tips | PredictPro"
      seoDescription="CONMEBOL World Cup Qualifier predictions for Argentina, Brazil, Colombia & Uruguay adjusted for Quito/La Paz altitude, cards & Under 2.5 trends."
      seoKeywords="conmebol world cup qualifiers predictions, eliminatorias sudamericanas tips, argentina brazil qualifier odds"
      breadcrumbLabel="CONMEBOL Qualifiers"
      h1="CONMEBOL World Cup Qualifiers Predictions & xG Edge"
      lead="Altitude-adjusted Poisson projections for South America's 10-nation round-robin Eliminatorias covering Argentina, Brazil, Uruguay, Colombia, Ecuador, and Chile."
      standingsLeagueId="34"
      featuredClubs={['Argentina', 'Brazil', 'Uruguay', 'Colombia', 'Ecuador', 'Chile']}
      aiOverviewQuestion="Why do altitude and yellow-card discipline dominate CONMEBOL Qualifier value?"
      aiOverviewAnswer="Fixtures in La Paz (3,640m), El Alto (4,090m), and Quito (2,850m) sharply depress away second-half sprint metrics while intense rivalry matchups drive high booking counts and sub-2.5 goal profiles away from sea-level venues."
      faqs={[
        {
          q: 'How does altitude adjust our CONMEBOL Qualifier goal lines?',
          a: 'High-altitude home teams gain a +0.28 xG home boost and second-half scoring tilt against sea-level opponents.',
        },
        {
          q: 'Which markets perform best in CONMEBOL Eliminatorias?',
          a: 'Under 2.5 Goals, BTTS No, and Double Chance + Under 3.5 outperform flat 1X2 favorites in tight South American qualifying rounds.',
        },
      ]}
    />
  );
}
