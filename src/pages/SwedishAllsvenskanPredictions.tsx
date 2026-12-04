import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function SwedishAllsvenskanPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/swedish-allsvenskan-predictions"
      leagueFilterName="Swedish Allsvenskan"
      countryOrRegion="Sweden · Allsvenskan (Spring–Autumn)"
      tierLabel="Sweden Tier 1 · 16-Club Summer Championship"
      seoTitle="Swedish Allsvenskan Predictions & Odds | PredictPro"
      seoDescription="Swedish Allsvenskan football predictions for Malmo FF, Hammarby, Djurgarden & AIK featuring home fortress xG splits and BTTS/O2.5 odds."
      seoKeywords="swedish allsvenskan predictions, sweden football tips today, malmo ff hammarby djurgarden aik odds, allsvenskan xg"
      breadcrumbLabel="Swedish Allsvenskan Predictions"
      h1="Swedish Allsvenskan Predictions & Summer League xG"
      lead="Matchweek-by-matchweek forecasts across Sweden’s 16-club summer calendar featuring Malmö FF, Hammarby, Djurgården, AIK, BK Häcken, and IF Elfsborg."
      standingsLeagueId="113"
      featuredClubs={['Malmö FF', 'Hammarby IF', 'Djurgårdens IF', 'AIK Solna', 'BK Häcken', 'IF Elfsborg', 'IFK Göteborg']}
      aiOverviewQuestion="How do home turf surfaces in Stockholm vs natural grass in Malmö skew Allsvenskan xG?"
      aiOverviewAnswer="Artificial pitches at Stockholm’s 3Arena (Hammarby and Djurgården) and Borås accelerate transitional passing tempo and favor Over 2.5 / BTTS profiles, whereas Malmö FF’s natural grass fortress at Eleda Stadion produces superior Win-to-Nil defensive suppression."
      faqs={[
        {
          q: 'What months does the Swedish Allsvenskan run?',
          a: 'Like Norway’s Eliteserien, Sweden’s 30-round Allsvenskan runs from late March through early November with zero summer break, anchoring June–August football slates.',
        },
        {
          q: 'Which Allsvenskan teams show the strongest Home Win & Over 1.5 profiles?',
          a: 'Malmö FF, Hammarby IF, and BK Häcken consistently lead league attacking npxG metrics at home.',
        },
      ]}
    />
  );
}
