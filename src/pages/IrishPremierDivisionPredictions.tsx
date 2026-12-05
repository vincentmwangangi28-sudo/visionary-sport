import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function IrishPremierDivisionPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/irish-premier-division-predictions"
      leagueFilterName="Irish Premier Division"
      countryOrRegion="Republic of Ireland · League of Ireland"
      tierLabel="Ireland Tier 1 · Friday Night & Exact Goal Bands"
      seoTitle="Irish Premier Division Predictions | PredictPro"
      seoDescription="League of Ireland Premier Division predictions for Shamrock Rovers, Shelbourne, Derry City & St Patrick's Athletic with Poisson xG odds."
      seoKeywords="irish premier division predictions, league of ireland tips, shamrock rovers shelbourne derry city odds"
      breadcrumbLabel="Irish Premier Division"
      h1="Irish Premier Division Predictions & xG"
      lead="Friday night League of Ireland Premier Division modeling covering Shamrock Rovers, Shelbourne, Derry City, St Patrick's Athletic, and Bohemians across Tight Under 2.5, Exact 2-3 Goals, and Draw No Bet angles."
      standingsLeagueId="357"
      featuredClubs={['Shamrock Rovers', 'Shelbourne', 'Derry City', "St Patrick's Athletic", 'Bohemians', 'Galway United']}
      aiOverviewQuestion="Which markets show strongest consistency in the League of Ireland Premier Division?"
      aiOverviewAnswer="Tightly matched tactical squads under European summer travel produce high Draw No Bet, Under 2.5, and Exact 2-3 Match Goals predictability—especially at Tolka Park and Ryan McBride Brandywell."
      faqs={[
        {
          q: 'Is Irish Premier Division strictly separated from English Premier League?',
          a: 'Yes. Dedicated irl.1 matching ensures League of Ireland fixtures never mix with English, Egyptian, Ghanaian, or Kenyan Premier Leagues.',
        },
        {
          q: 'Why are Friday night Irish cards popular for accumulators?',
          a: 'Consistent 19:45 GMT kickoffs across almost every round allow clean same-window multi-leg portfolio construction.',
        },
      ]}
    />
  );
}
