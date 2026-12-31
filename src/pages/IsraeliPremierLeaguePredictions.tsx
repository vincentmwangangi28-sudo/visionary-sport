import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function IsraeliPremierLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/israeli-premier-league-predictions"
      leagueFilterName="Israeli Premier League"
      countryOrRegion="Israel · Ligat ha'Al"
      tierLabel="Israel Tier 1 · Championship & Relegation Playoffs"
      seoTitle="Israeli Premier League Predictions & xG | PredictPro"
      seoDescription="Israeli Premier League (Ligat ha'Al) predictions for Maccabi Tel Aviv, Maccabi Haifa, Hapoel Be'er Sheva & Beitar Jerusalem using Poisson xG models."
      seoKeywords="israeli premier league predictions, ligat ha al tips, maccabi tel aviv predictions, maccabi haifa xg"
      breadcrumbLabel="Israeli Premier League Predictions"
      h1="Israeli Premier League (Ligat ha'Al) Predictions & xG"
      lead="Statistical previews and Expected Goals modeling for Israel's top division covering Maccabi Tel Aviv, Maccabi Haifa, Hapoel Be'er Sheva, Beitar Jerusalem, and Hapoel Haifa."
      standingsLeagueId="383"
      featuredClubs={['Maccabi Tel Aviv', 'Maccabi Haifa', "Hapoel Be'er Sheva", 'Beitar Jerusalem', 'Hapoel Haifa', 'Maccabi Netanya']}
      aiOverviewQuestion="How are Israeli Premier League goal lines shaped across top-four clashes?"
      aiOverviewAnswer="Maccabi Tel Aviv and Maccabi Haifa drive high pressing tempo and shot volume, producing elevated BTTS and Over 2.5 probabilities compared to mid-table stalemates."
      faqs={[
        {
          q: 'Does the model handle the championship playoff split?',
          a: 'Yes. Once the league divides into the top-6 championship group and bottom-8 survival group, Elo priors tighten accordingly.',
        },
        {
          q: 'Which secondary markets are tracked?',
          a: 'Each fixture computes BTTS, Over/Under 1.5/2.5/3.5, Clean Sheet, and Double Chance fair probabilities.',
        },
      ]}
    />
  );
}
