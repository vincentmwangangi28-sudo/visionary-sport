import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ChileanPrimeraPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/chilean-primera-predictions"
      leagueFilterName="Chilean Primera División"
      countryOrRegion="Chile · Campeonato Nacional"
      tierLabel="Chile Tier 1 · Full Season League"
      seoTitle="Chilean Primera Predictions & xG Tips | PredictPro"
      seoDescription="Chilean Primera División predictions covering Colo-Colo, Universidad de Chile, Universidad Católica & Palestino using Poisson xG and BTTS models."
      seoKeywords="chilean primera division predictions, campeonato nacional chile tips, colo colo universidad de chile odds, palestino predictions"
      breadcrumbLabel="Chilean Primera Predictions"
      h1="Chilean Primera División Predictions & Poisson Edge"
      lead="Data-driven Campeonato Nacional forecasts for Colo-Colo, Universidad de Chile, Universidad Católica, Deportes Iquique, and Palestino across 1X2, BTTS, and Over 2.5 Goals."
      standingsLeagueId="265"
      featuredClubs={['Colo-Colo', 'Universidad de Chile', 'Universidad Católica', 'Palestino', 'Coquimbo Unido', 'Unión Española']}
      aiOverviewQuestion="Why do Santiago derbies and El Salvador altitude trips split Chilean Primera totals?"
      aiOverviewAnswer="Top clubs Colo-Colo and Universidad de Chile generate high expected goal differentials at home, while away trips to northern mining cities like El Salvador and Calama alter ball speed and second-half stamina profiles."
      faqs={[
        {
          q: 'Does PredictPro separate Chilean Primera from Argentine and Spanish Primera leagues?',
          a: 'Yes. This hub strictly isolates ESPN chi.1 fixtures so Chilean Campeonato Nacional matches never overlap with Argentine Liga Profesional or Spanish La Liga.',
        },
        {
          q: 'Which betting markets stand out in Chile?',
          a: 'Home Over 1.5 Goals for Santiago favorites and BTTS Yes in open mid-table clashes consistently show positive EV.',
        },
      ]}
    />
  );
}
