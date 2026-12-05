import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CafConfederationCupPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/caf-confederation-cup-predictions"
      leagueFilterName="CAF Confederation Cup"
      countryOrRegion="Africa · CAF Confederation Cup"
      tierLabel="Pan-African Continental Cup · Fortress Home vs Away Under"
      seoTitle="CAF Confederation Cup Predictions & Tips | PredictPro"
      seoDescription="CAF Confederation Cup AI predictions tracking RS Berkane, Zamalek, Simba SC & USM Alger with African away-travel decay & Under 2.5 xG."
      seoKeywords="caf confederation cup predictions, rs berkane zamalek simba sc tips, african cup football odds"
      breadcrumbLabel="CAF Confed Cup"
      h1="CAF Confederation Cup Predictions & Continental Model"
      lead="Dedicated African inter-club Poisson modeling for the CAF Confederation Cup tracking Zamalek, RS Berkane, Simba SC, USM Alger, ASEC Mimosas, and Stellenbosch across North, West, East, and Southern Africa."
      standingsLeagueId="20"
      featuredClubs={['RS Berkane', 'Zamalek', 'Simba SC', 'USM Alger', 'ASEC Mimosas', 'Al Masry']}
      aiOverviewQuestion="Why does Away Under 0.5 Goals excel in CAF Confederation Cup group games?"
      aiOverviewAnswer="Cross-continental CAF travel, pitch temperature swings, and disciplined defensive organization create heavy home fortress skews where visiting clubs frequently generate under 0.65 xG and fail to score."
      faqs={[
        {
          q: 'How are two-legged CAF Confederation Cup knockouts priced?',
          a: 'First-leg ties carry elevated Under 2.5 and 0-0/1-0 probabilities before second-leg home favorites increase pressing intensity.',
        },
        {
          q: 'Which regional clubs lead CAF Confederation Cup xG metrics?',
          a: 'Moroccan, Egyptian, Algerian, and Tanzanian clubs consistently post the strongest home Clean Sheet and Asian Handicap -0.75 rates.',
        },
      ]}
    />
  );
}
