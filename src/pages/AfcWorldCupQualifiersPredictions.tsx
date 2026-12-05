import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function AfcWorldCupQualifiersPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/afc-world-cup-qualifiers-predictions"
      leagueFilterName="AFC World Cup Qualifiers"
      countryOrRegion="Asia · AFC FIFA World Cup Qualifying"
      tierLabel="International Qualifying · Travel & Home Fortress Model"
      seoTitle="AFC World Cup Qualifiers Predictions | PredictPro"
      seoDescription="AFC Asian World Cup Qualifiers predictions covering Japan, South Korea, Iran, Australia & Saudi Arabia with Poisson xG & Under/Over edges."
      seoKeywords="afc world cup qualifiers predictions, asian world cup qualifying tips, japan south korea iran xg"
      breadcrumbLabel="AFC World Cup Qualifiers"
      h1="AFC World Cup Qualifiers Predictions & xG"
      lead="Confederation-specific World Cup qualification modeling across Japan, South Korea, Iran, Australia, Saudi Arabia, Uzbekistan, and Qatar—calibrating cross-continental travel decay and low-block defensive discipline."
      standingsLeagueId="30"
      featuredClubs={['Japan', 'South Korea', 'Iran', 'Australia', 'Saudi Arabia', 'Uzbekistan']}
      aiOverviewQuestion="What drives edge in AFC World Cup Qualifiers compared to UEFA or CONMEBOL?"
      aiOverviewAnswer="Extreme East-to-West Asia flight windows and tactical compactness in away fixtures suppress scoring rates, elevating Under 2.5 Goals, Home Win to Nil, and Exact 2-3 Goal bands."
      faqs={[
        {
          q: 'Are AFC World Cup Qualifiers separated from UEFA, CAF, CONMEBOL, and AFC Champions League?',
          a: 'Yes. Dedicated fifa.worldq.afc disambiguation keeps Asian international qualifying strictly isolated from club competitions.',
        },
        {
          q: 'How is long-haul East-West Asia travel modeled?',
          a: 'Visiting sides flying across 6+ time zones receive an attacking intensity penalty in our pre-match Poisson lambda inputs.',
        },
      ]}
    />
  );
}
