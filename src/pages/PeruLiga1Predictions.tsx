import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function PeruLiga1Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/peru-liga-1-predictions"
      leagueFilterName="Peru Liga 1"
      countryOrRegion="Peru · Liga 1 Te Apuesto"
      tierLabel="Andean Tier 1 · Home Dominance & Altitude Variance"
      seoTitle="Peru Liga 1 Predictions & Odds | PredictPro"
      seoDescription="Peru Liga 1 AI predictions covering Universitario, Alianza Lima, Sporting Cristal & Melgar with Cusco/Andean altitude xG calibration."
      seoKeywords="peru liga 1 predictions, alianza lima universitario sporting cristal tips, peru football xg"
      breadcrumbLabel="Peru Liga 1"
      h1="Peru Liga 1 Predictions & Altitude Matrix"
      lead="Quantitative Peruvian Liga 1 forecasting covering Universitario, Alianza Lima, Sporting Cristal, FBC Melgar, and Cienciano—factoring extreme Andean home fortress splits in Cusco and Arequipa against Lima visitors."
      standingsLeagueId="281"
      featuredClubs={['Universitario', 'Alianza Lima', 'Sporting Cristal', 'FBC Melgar', 'Cienciano', 'Cusco FC']}
      aiOverviewQuestion="How does PredictPro adjust Peruvian Liga 1 odds for Cusco and Arequipa?"
      aiOverviewAnswer="Cusco (3,399m) and Arequipa (2,335m) confer one of world football's steepest home-advantage multipliers, boosting Home Team Over 0.5 and Win Either Half rates when coastal Lima clubs visit."
      faqs={[
        {
          q: 'Is Peru Liga 1 isolated from Romanian Liga 1 and French Ligue 1?',
          a: 'Yes. Strict per.1 and Peruvian keyword filtering guarantee zero overlap with European leagues.',
        },
        {
          q: 'How should bettors approach Universitario and Sporting Cristal home ties?',
          a: 'Both clubs maintain high home clean-sheet percentages and strong first-half scoring shares at Estadio Monumental and Alberto Gallardo.',
        },
      ]}
    />
  );
}
