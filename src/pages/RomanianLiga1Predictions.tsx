import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function RomanianLiga1Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/romanian-liga-1-predictions"
      leagueFilterName="Romanian Liga 1"
      countryOrRegion="Romania · SuperLiga România"
      tierLabel="Romania Tier 1 · Low-Margin Under 2.5 & Home Edge"
      seoTitle="Romanian Liga 1 SuperLiga Tips | PredictPro"
      seoDescription="Romanian Liga 1 (SuperLiga) predictions covering FCSB, CFR Cluj, Rapid București & Universitatea Craiova with Poisson xG & Under 2.5 odds."
      seoKeywords="romanian liga 1 predictions, superliga romania tips, fcsb cfr cluj rapid bucuresti odds"
      breadcrumbLabel="Romanian Liga 1"
      h1="Romanian Liga 1 SuperLiga Predictions & xG"
      lead="Quantitative match analysis for Romania's SuperLiga România tracking FCSB, CFR Cluj, Universitatea Craiova, Rapid București, and Universitatea Cluj across 1X2, Clean Sheet, and Under 2.5 markets."
      standingsLeagueId="283"
      featuredClubs={['FCSB', 'CFR Cluj', 'Universitatea Craiova', 'Rapid București', 'Universitatea Cluj', 'Dinamo București']}
      aiOverviewQuestion="Why are Romanian SuperLiga matches consistently skewed toward Under 2.5 Goals and Score Draws?"
      aiOverviewAnswer="Compact defensive blocks and cautious championship-playoff game states suppress open-play xG across Romania's top flight, creating repeatable Under 2.5, BTTS No, and Exact 2–3 Goals value."
      faqs={[
        {
          q: 'Does Romanian Liga 1 include both regular season and Championship Playoff rounds?',
          a: 'Yes. All ESPN rou.1 fixtures transition seamlessly across the 30-matchday regular season into Play-Off and Play-Out stages.',
        },
        {
          q: 'Which Romanian SuperLiga clubs consistently outperform home xG expectations?',
          a: 'CFR Cluj, FCSB, and Universitatea Craiova post top-tier home defensive suppression, supporting Win to Nil and Home Over 0.5 singles.',
        },
      ]}
    />
  );
}
