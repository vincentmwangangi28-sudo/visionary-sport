import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function AzerbaijanPremierLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/azerbaijan-premier-league-predictions"
      leagueFilterName="Azerbaijan Premier League"
      countryOrRegion="Azerbaijan · Premyer Liqa"
      tierLabel="Azerbaijan Tier 1 · 10-Club Quadruple Round-Robin"
      seoTitle="Azerbaijan Premier League Predictions & xG | PredictPro"
      seoDescription="Azerbaijan Premyer Liqa predictions for Qarabağ, Neftçi Baku, Sabah FK & Zira using Bivariate Poisson and Winning Margin xG models."
      seoKeywords="azerbaijan premier league predictions, qarabag predictions, neftci baku tips, premyer liqa xg"
      breadcrumbLabel="Azerbaijan Premier League"
      h1="Azerbaijan Premyer Liqa Predictions & xG"
      lead="Quadruple round-robin analytics for Azerbaijan's top division tracking Qarabağ FK, Neftçi Baku, Sabah FK, Zira, and Sumgayit across 1X2, Clean Sheet, and Over/Under."
      standingsLeagueId="419"
      featuredClubs={['Qarabağ FK', 'Neftçi Baku', 'Sabah FK', 'Zira FK', 'Sumgayit', 'Araz-Naxçıvan']}
      aiOverviewQuestion="How does Qarabağ’s European schedule influence domestic projections?"
      aiOverviewAnswer="Heavy UEFA group-stage travel creates selective domestic rotation windows for Qarabağ, compressing expected winning margins on post-European weekends."
      faqs={[
        {
          q: 'Does PredictPro track Zira and Neftçi defensive trends?',
          a: 'Yes. Their compact defensive structures make Under 2.5 and BTTS No recurring statistical signals.',
        },
        {
          q: 'How reliable is the quadruple round-robin sample?',
          a: 'Playing each opponent four times yields abundant head-to-head shot and scoring priors across the season.',
        },
      ]}
    />
  );
}
