import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function BulgarianFirstLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/bulgarian-first-league-predictions"
      leagueFilterName="Bulgarian First League"
      countryOrRegion="Bulgaria · efbet Liga"
      tierLabel="Bulgaria Tier 1 · Parva Liga"
      seoTitle="Bulgarian First League Predictions & xG | PredictPro"
      seoDescription="Bulgarian First League (Parva Liga) football predictions for Ludogorets, CSKA Sofia, Levski Sofia & Botev Plovdiv with Poisson xG and BTTS probabilities."
      seoKeywords="bulgarian first league predictions, parva liga tips, ludogorets predictions, cska sofia tips"
      breadcrumbLabel="Bulgarian First League Predictions"
      h1="Bulgarian First League (Parva Liga) Predictions & xG"
      lead="Matchweek Expected Goals (xG), Clean Sheet projections, and 1X2 probabilities for Bulgaria's top division covering Ludogorets Razgrad, CSKA Sofia, Levski Sofia, and Botev Plovdiv."
      standingsLeagueId="172"
      featuredClubs={['Ludogorets', 'CSKA Sofia', 'Levski Sofia', 'Botev Plovdiv', 'Cherno More', 'Arda Kardzhali']}
      aiOverviewQuestion="What defines goal distributions in the Bulgarian First League?"
      aiOverviewAnswer="Outside of Ludogorets' high-possession matches, many Parva Liga fixtures feature compact defensive blocks and below-2.5 total Expected Goals, making Under 2.5 and BTTS No key analytical benchmarks."
      faqs={[
        {
          q: 'Which Bulgarian clubs lead home defensive stability?',
          a: 'Cherno More Varna and Ludogorets consistently limit opponent big chances conceded at home.',
        },
        {
          q: 'Are winter-break pitch conditions factored into ratings?',
          a: 'Yes. Early spring fixtures apply a slight scoring dampening factor until pitch tempo normalizes.',
        },
      ]}
    />
  );
}
