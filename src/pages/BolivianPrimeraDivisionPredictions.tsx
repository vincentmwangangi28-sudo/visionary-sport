import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function BolivianPrimeraDivisionPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/bolivian-primera-division-predictions"
      leagueFilterName="Bolivian Primera División"
      countryOrRegion="Bolivia · División Profesional"
      tierLabel="Bolivia Tier 1 · Extreme Altitude Top Flight"
      seoTitle="Bolivian Primera División Predictions & Altitude xG | PredictPro"
      seoDescription="Bolivian División Profesional predictions for Bolívar, The Strongest, Always Ready & Oriente Petrolero with extreme-altitude xG adjustments."
      seoKeywords="bolivian primera division predictions, bolivar predictions, the strongest tips, altitude football xg"
      breadcrumbLabel="Bolivian Primera División"
      h1="Bolivian Primera División Predictions & Altitude xG"
      lead="Altitude-adjusted Expected Goals analytics for Bolivia's top flight featuring Club Bolívar, The Strongest, Always Ready, Blooming, and Oriente Petrolero."
      standingsLeagueId="344"
      featuredClubs={['Club Bolívar', 'The Strongest', 'Always Ready', 'Oriente Petrolero', 'Blooming', 'Jorge Wilstermann']}
      aiOverviewQuestion="Why is venue altitude the single biggest factor in Bolivian football?"
      aiOverviewAnswer="Clubs based in La Paz (~3,600m) and El Alto (~4,090m) experience massive home attacking dominance and opponent stamina drop-off when hosting lowland visitors from Santa Cruz."
      faqs={[
        {
          q: 'How does altitude shift Over 2.5 and Asian Handicap models?',
          a: 'La Paz and El Alto home fixtures skew heavily toward home team scoring volume and widened goal differentials after minute 55.',
        },
        {
          q: 'Does PredictPro distinguish lowland-vs-lowland games?',
          a: 'Yes. Fixtures played between Santa Cruz clubs revert to neutral-altitude baseline home advantage.',
        },
      ]}
    />
  );
}
