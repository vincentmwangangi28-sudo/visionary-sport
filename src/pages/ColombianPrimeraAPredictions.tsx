import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ColombianPrimeraAPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/colombian-primera-a-predictions"
      leagueFilterName="Colombian Primera A"
      countryOrRegion="Colombia · Categoría Primera A"
      tierLabel="Colombia Tier 1 · Apertura & Finalización + Cuadrangulares"
      seoTitle="Colombian Primera A Predictions & xG | PredictPro"
      seoDescription="Colombian Categoría Primera A football predictions covering Atlético Nacional, Millonarios, América de Cali & Junior with Under 2.5 and BTTS math."
      seoKeywords="colombian primera a predictions, liga betplay tips, atletico nacional millonarios odds, america de cali predictions"
      breadcrumbLabel="Colombian Primera A Predictions"
      h1="Colombian Categoría Primera A Predictions & Altitude xG"
      lead="Liga BetPlay Dimayor match predictions covering Atlético Nacional, Millonarios, Santa Fe, América de Cali, Junior, and Deportes Tolima—calibrated for altitude, Under 2.5 variance, and Cuadrangulares play."
      standingsLeagueId="239"
      featuredClubs={['Atlético Nacional', 'Millonarios', 'Independiente Santa Fe', 'América de Cali', 'Junior', 'Deportes Tolima']}
      aiOverviewQuestion="How does Bogotá altitude (2,640m) affect Colombian Primera A Poisson totals?"
      aiOverviewAnswer="Sea-level clubs traveling to El Campín in Bogotá (Millonarios and Santa Fe) experience second-half pressing decay, increasing 2nd Half Home Goals and late shot-on-target conversion, whereas low-altitude coastal fixtures trend sharply Under 2.5."
      faqs={[
        {
          q: 'Why are Colombian Primera A draws more frequent than European leagues?',
          a: 'Tactical compactness in the Apertura and Finalización phases produces high 0-0 and 1-1 scoreline densities, highlighting value in Score Draw and Under 2.5 markets.',
        },
        {
          q: 'Are Colombian Primera A tables updated live?',
          a: 'Yes, PredictPro syncs live ESPN col.1 standings and upcoming kickoff schedules.',
        },
      ]}
    />
  );
}
