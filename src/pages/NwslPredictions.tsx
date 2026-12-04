import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function NwslPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/nwsl-predictions"
      leagueFilterName="NWSL"
      countryOrRegion="United States · National Women's Soccer League"
      tierLabel="USA Women's Tier 1 · High-Pace Transition xG"
      seoTitle="NWSL Predictions & Match Odds Today | PredictPro"
      seoDescription="US NWSL women's soccer predictions for Kansas City Current, Orlando Pride, Gotham FC & Portland Thorns with Poisson BTTS & Over/Under 2.5 models."
      seoKeywords="nwsl predictions, womens soccer picks today, orlando pride kansas city current odds, nwsl xg"
      breadcrumbLabel="NWSL Predictions"
      h1="US NWSL Predictions & Women's Soccer xG"
      lead="Quantitative match models for America's National Women's Soccer League covering Kansas City Current, Orlando Pride, Gotham FC, Washington Spirit, and Portland Thorns across 1X2, BTTS, and Team Goal markets."
      standingsLeagueId="254"
      featuredClubs={['Kansas City Current', 'Orlando Pride', 'Washington Spirit', 'NJ/NY Gotham FC', 'Portland Thorns', 'North Carolina Courage']}
      aiOverviewQuestion="What statistical edge separates the NWSL from European women's leagues?"
      aiOverviewAnswer="Unlike top-heavy European women's tables, NWSL salary-cap parity produces tighter match spreads, higher transition volume, and frequent BTTS Yes outcomes even when road underdogs visit playoff contenders."
      faqs={[
        {
          q: 'Which betting markets carry the highest NWSL edge?',
          a: 'First-Half Over 0.5 Goals and Both Teams to Score Yes capture the NWSL open-transition tempo far better than heavy moneyline favorites.',
        },
        {
          q: 'Does PredictPro cover NWSL Player Props too?',
          a: 'Yes. Explore elite NWSL stars including Temwa Chawinga, Sophia Smith, and Trinity Rodman inside our Player Search & Prop Comparator.',
        },
      ]}
    />
  );
}
