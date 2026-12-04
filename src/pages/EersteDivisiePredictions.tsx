import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function EersteDivisiePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/eerste-divisie-predictions"
      leagueFilterName="Dutch Eerste Divisie"
      countryOrRegion="Netherlands · Keuken Kampioen Divisie"
      tierLabel="Netherlands Tier 2 · High-Scoring Over 2.5 & BTTS"
      seoTitle="Dutch Eerste Divisie Predictions | PredictPro"
      seoDescription="Dutch Eerste Divisie (Keuken Kampioen Divisie) predictions with Friday night BTTS, Over 2.5 & First-Half Goal xG probabilities."
      seoKeywords="eerste divisie predictions, keuken kampioen divisie tips, dutch tier 2 btts over 2.5"
      breadcrumbLabel="Dutch Eerste Divisie"
      h1="Dutch Eerste Divisie Predictions & Goal Edge"
      lead="High-tempo Friday night football modeling for Holland's Keuken Kampioen Divisie covering Volendam, Excelsior, ADO Den Haag, Cambuur, and Jong Ajax/PSV across BTTS and Over 2.5 markets."
      standingsLeagueId="89"
      featuredClubs={['FC Volendam', 'Excelsior', 'ADO Den Haag', 'SC Cambuur', 'De Graafschap', 'FC Dordrecht']}
      aiOverviewQuestion="Why is the Dutch Eerste Divisie famous for BTTS and Over 2.5 accas?"
      aiOverviewAnswer="Attacking development philosophies, youth reserve squads (Jong teams), and open tactical spacing push Eerste Divisie average match totals above 3.05 goals, driving elevated First-Half Over 0.5 and BTTS Yes hit rates."
      faqs={[
        {
          q: 'Are Eerste Divisie matches separated from the Eredivisie?',
          a: 'Yes. Live ned.2 feeds never mix with Eredivisie Tier 1 (ned.1) tables or schedules.',
        },
        {
          q: 'Why do Jong reserve teams spike Eerste Divisie goal variance?',
          a: 'Young Jong Ajax, Jong PSV, and Jong AZ lineups play expansive attacking football while rotating defenders weekly, fueling BTTS probabilities.',
        },
      ]}
    />
  );
}
