import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CyprusFirstDivisionPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/cyprus-first-division-predictions"
      leagueFilterName="Cyprus First Division"
      countryOrRegion="Cyprus · Cyta Championship"
      tierLabel="Cyprus Tier 1 · Regular Season & Split"
      seoTitle="Cyprus First Division Predictions & xG | PredictPro"
      seoDescription="Cyprus First Division predictions for APOEL Nicosia, Pafos FC, Aris Limassol & Omonia Nicosia with Bivariate Poisson xG and BTTS probabilities."
      seoKeywords="cyprus first division predictions, apoel predictions, pafos fc tips, aris limassol xg"
      breadcrumbLabel="Cyprus First Division Predictions"
      h1="Cyprus First Division Predictions & Tactical xG"
      lead="Matchweek Expected Goals (xG), 1X2 probabilities, and scoreline distributions for Cyprus's top tier featuring APOEL, Pafos FC, Aris Limassol, Omonia Nicosia, and AEK Larnaca."
      standingsLeagueId="318"
      featuredClubs={['APOEL Nicosia', 'Pafos FC', 'Aris Limassol', 'Omonia Nicosia', 'AEK Larnaca', 'Apollon Limassol']}
      aiOverviewQuestion="Why do top Cypriot clubs show rising European-caliber xG profiles?"
      aiOverviewAnswer="Sustained investment in squad depth at Pafos FC, Aris Limassol, and APOEL has increased transition speed and open-play shot quality, narrowing home/away splits across top-six fixtures."
      faqs={[
        {
          q: 'Are neutral-venue or shared-stadium derbies adjusted?',
          a: 'Yes. GSP Stadium derbies between APOEL and Omonia reduce the standard home-pitch advantage weight.',
        },
        {
          q: 'What goal markets perform strongest for Cyprus?',
          a: 'Poisson modeling highlights Over 1.5 goals and BTTS trends whenever top-four sides face mid-table opponents.',
        },
      ]}
    />
  );
}
