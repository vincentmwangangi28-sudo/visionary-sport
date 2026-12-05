import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function UruguayPrimeraPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/uruguay-primera-predictions"
      leagueFilterName="Uruguay Primera División"
      countryOrRegion="Uruguay · Campeonato Uruguayo"
      tierLabel="South America Tier 1 · Under 2.5 & Tactical Tightness"
      seoTitle="Uruguay Primera División Tips | PredictPro"
      seoDescription="Uruguay Primera División AI predictions covering Peñarol, Nacional, Liverpool Montevideo & Defensor Sporting with Under 2.5 & Clean Sheet xG."
      seoKeywords="uruguay primera division predictions, penarol nacional tips, uruguay football odds xg"
      breadcrumbLabel="Uruguay Primera División"
      h1="Uruguay Primera División Predictions & xG"
      lead="Precision Bivariate Poisson ratings for Campeonato Uruguayo fixtures featuring Peñarol, Nacional, Defensor Sporting, Danubio, and Liverpool Montevideo across low-margin Under 2.5, Clean Sheet, and Double Chance lines."
      standingsLeagueId="268"
      featuredClubs={['Peñarol', 'Nacional', 'Defensor Sporting', 'Liverpool Montevideo', 'Boston River', 'Danubio']}
      aiOverviewQuestion="Why is Uruguay's Primera División a prime Under 2.5 and BTTS No league?"
      aiOverviewAnswer="Compact defensive mid-blocks outside Montevideo giants Peñarol and Nacional yield strong Clean Sheet and Exact 2-3 Goals distributions with lower match tempo than Brazil or Argentina."
      faqs={[
        {
          q: 'Are Uruguayan Primera matches separated from Argentine, Colombian, and Chilean Primeras?',
          a: 'Yes. Strict uru.1 filtering isolates Campeonato Uruguayo schedules and tables cleanly.',
        },
        {
          q: 'Which clubs drive home winning streaks in Uruguay?',
          a: 'Peñarol and Nacional post strong domestic home win rates and low goals-conceded lambdas at Campeón del Siglo and Gran Parque Central.',
        },
      ]}
    />
  );
}
