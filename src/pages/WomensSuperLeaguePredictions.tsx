import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function WomensSuperLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/womens-super-league-predictions"
      leagueFilterName="Women's Super League"
      countryOrRegion="England · Barclays Women's Super League"
      tierLabel="England Women's Tier 1 · WSL"
      seoTitle="Women's Super League Predictions & xG | PredictPro"
      seoDescription="Barclays Women's Super League (WSL) predictions for Chelsea Women, Arsenal Women, Man City Women & Man United Women with Poisson xG and winning margins."
      seoKeywords="womens super league predictions, wsl betting tips today, chelsea arsenal women odds, man city women predictions"
      breadcrumbLabel="Women's Super League Predictions"
      h1="Barclays Women's Super League (WSL) Predictions & xG"
      lead="Dedicated Barclays WSL football models tracking Chelsea Women, Arsenal Women, Manchester City Women, Manchester United Women, and Brighton Women—tuned for Win & Over 2.5, Winning Margin, and Clean Sheets."
      standingsLeagueId="44"
      featuredClubs={['Chelsea Women', 'Arsenal Women', 'Manchester City Women', 'Manchester United Women', 'Brighton Women', 'Liverpool Women']}
      aiOverviewQuestion="Why do top-four Women's Super League clubs post higher Winning Margin 2+ rates than the men's Premier League?"
      aiOverviewAnswer="The tactical and finishing quality gap between England's top four WSL title contenders and bottom-six relegation battles leads top favorites to routinely exceed 2.45 xG at home, creating reliable edges in Winning Margin 2+ and Team Over 1.5 markets."
      faqs={[
        {
          q: 'Are WSL fixtures separated from Men’s Premier League predictions?',
          a: 'Yes. PredictPro strictly isolates ESPN eng.w.1 fixtures on this hub so WSL predictions never overlap with men’s Premier League (eng.1) games.',
        },
        {
          q: 'Which markets perform best for Women’s Super League accumulators?',
          a: 'Win & Over 1.5 Goals and Clean Sheet projections for top-three home favorites show the highest historical calibration.',
        },
      ]}
    />
  );
}
