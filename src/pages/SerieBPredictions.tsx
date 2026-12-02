import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function SerieBPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/serie-b-predictions"
      leagueFilterName="Serie B"
      countryOrRegion="Italy · Tier 2"
      tierLabel="Serie BKT · 20 Clubs"
      seoTitle="Italian Serie B Predictions & Under 2.5 xG | PredictPro"
      seoDescription="Daily Italian Serie B football predictions covering promotion battles, tight Under 2.5 Goals trends, Draw probabilities, and Bivariate Poisson 1X2 models."
      seoKeywords="serie b predictions today, italian serie b betting tips, serie b under 2.5 goals, serie b draw predictions, serie bkt xg tips"
      breadcrumbLabel="Serie B Predictions"
      h1="Italian Serie B (Serie BKT) Predictions & xG"
      lead="Tactical 1X2, Under 2.5 Goals, Full-Time Draw, and Double Chance + Under 3.5 forecasts across Italy’s competitive 20-club Serie B race."
      featuredClubs={['Sassuolo', 'Pisa', 'Spezia', 'Cremonese', 'Palermo', 'Bari', 'Sampdoria']}
      aiOverviewQuestion="Why do Draw and Under 3.5 Goals markets outperform in Italian Serie B?"
      aiOverviewAnswer="Italian Serie B features compact 3-5-2 defensive blocks and narrow tactical parity across mid-table fixtures, producing elevated Draw rates (~31%) and high Under 2.5 / Under 3.5 conversion rates when combined Expected Goals sit below 2.35 xG."
      faqs={[
        {
          q: 'What are the best quantitative markets for Italian Serie B matches?',
          a: 'Double Chance & Under 3.5 Goals, Under 2.5 Goals, BTTS No (NG), and high-entropy Full-Time Draw picks thrive in Serie B tactical setups.',
        },
        {
          q: 'Does PredictPro separate Serie B from Serie A and Brazilian Serie A?',
          a: 'Yes. Exact league disambiguation isolates Italian Serie B (ita.2) cleanly from Italian Serie A (ita.1) and Brazil Brasileirão Serie A (bra.1).',
        },
      ]}
    />
  );
}
