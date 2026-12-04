import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function UefaWorldCupQualifiersPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/uefa-world-cup-qualifiers-predictions"
      leagueFilterName="UEFA World Cup Qualifiers"
      countryOrRegion="Europe · UEFA FIFA World Cup Qualifiers"
      tierLabel="International · UEFA Qualification Groups"
      seoTitle="UEFA World Cup Qualifiers Predictions | PredictPro"
      seoDescription="UEFA World Cup Qualifier football predictions covering France, England, Spain, Germany & Italy with Poisson xG odds, BTTS & clean-sheet splits."
      seoKeywords="uefa world cup qualifiers predictions, european world cup qualifying tips, international football xg odds"
      breadcrumbLabel="UEFA World Cup Qualifiers"
      h1="UEFA World Cup Qualifiers Predictions & xG Edge"
      lead="Quantitative international match models for UEFA World Cup Qualification groups tracking squad rotation, travel compression, and home-advantage adjustments across Europe's national teams."
      standingsLeagueId="32"
      featuredClubs={['France', 'Spain', 'England', 'Germany', 'Portugal', 'Netherlands']}
      aiOverviewQuestion="How do UEFA World Cup Qualifier fixtures differ from domestic club modeling?"
      aiOverviewAnswer="European qualifiers compress tactical preparation into short international windows where top-seeded hosts generate dominant territorial possession against compact low blocks, inflating Clean Sheet, Home Win + Under 3.5, and Team Total probabilities."
      faqs={[
        {
          q: 'Why does home-field edge matter in UEFA World Cup Qualifiers?',
          a: 'Minimal travel fatigue and superior squad depth among Tier-1 European nations drive sustained home clean-sheet rates above 58% against pot-3 and pot-4 visitors.',
        },
        {
          q: 'How often are UEFA World Cup Qualifier odds synced?',
          a: 'All ESPN fifa.worldq.uefa fixtures, lineups, and live group tables update automatically every 5 minutes.',
        },
      ]}
    />
  );
}
