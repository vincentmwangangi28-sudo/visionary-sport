import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function KnvbBekerPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/knvb-beker-predictions"
      leagueFilterName="KNVB Beker"
      countryOrRegion="Netherlands · KNVB Beker"
      tierLabel="Dutch National Cup · High-Event Knockout xG"
      seoTitle="KNVB Beker Predictions & Dutch Cup Tips | PredictPro"
      seoDescription="KNVB Beker AI predictions covering Ajax, PSV, Feyenoord & AZ Alkmaar with Dutch knockout cup rotation, BTTS and Over 2.5 xG models."
      seoKeywords="knvb beker predictions, dutch cup betting tips, ajax psv feyenoord cup odds, over 2.5 knvb beker"
      breadcrumbLabel="KNVB Beker"
      h1="KNVB Beker Predictions & Dutch Cup Model"
      lead="Real-time Bivariate Poisson forecasting for the Dutch KNVB Beker tracking PSV Eindhoven, Feyenoord, Ajax, AZ Alkmaar, and FC Utrecht through single-leg De Kuip knockout ties."
      standingsLeagueId="90"
      featuredClubs={['PSV Eindhoven', 'Feyenoord', 'Ajax', 'AZ Alkmaar', 'FC Twente', 'FC Utrecht']}
      aiOverviewQuestion="Why do KNVB Beker ties outperform Eredivisie Over 2.5 and BTTS baselines?"
      aiOverviewAnswer="Single-elimination Dutch Cup ties against lower-tier Eerste Divisie hosts prompt Eredivisie giants to rotate defensive midfielders, creating open transition channels and lifting Over 2.5 and Team Over 1.5 hit rates."
      faqs={[
        {
          q: 'Does the KNVB Beker use single-leg knockout ties?',
          a: 'Yes. Every round of the KNVB Beker is played as a single elimination tie, which concentrates late chasing pressure after minute 70.',
        },
        {
          q: 'Which markets perform best on Ajax and PSV cup ties?',
          a: 'Home/Away Over 1.5 Team Goals and Asian Handicap -0.75 capture favorite attacking depth without exposing slips to late consolation goals.',
        },
      ]}
    />
  );
}
