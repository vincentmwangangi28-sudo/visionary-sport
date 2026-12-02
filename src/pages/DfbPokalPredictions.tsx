import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function DfbPokalPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/dfb-pokal-predictions"
      leagueFilterName="DFB-Pokal"
      countryOrRegion="Germany · Knockout Cup"
      tierLabel="DFB-Pokal · German Cup"
      seoTitle="DFB-Pokal Predictions Today: German Cup AI | PredictPro"
      seoDescription="Free German DFB-Pokal football predictions today. High-scoring Over 2.5 Goals, BTTS, and knockout 1X2 forecasts for Bayern Munich, Leverkusen & Dortmund."
      seoKeywords="dfb pokal predictions today, german cup betting tips, bayern munich bayer leverkusen dfb pokal odds, dfb pokal over 2.5 tips"
      breadcrumbLabel="DFB-Pokal Predictions"
      h1="German DFB-Pokal Predictions &amp; Cup xG Odds"
      lead="Fast-paced German knockout cup projections covering Over 2.5 Goals, BTTS (GG), First-Half Over 0.5 Goals, and Asian Handicap lines across all DFB-Pokal rounds."
      featuredClubs={['Bayern Munich', 'Bayer Leverkusen', 'Borussia Dortmund', 'RB Leipzig', 'VfB Stuttgart', 'Eintracht Frankfurt']}
      aiOverviewQuestion="Why does the German DFB-Pokal produce higher goal totals than other European domestic cups?"
      aiOverviewAnswer="Aggressive Bundesliga and 2. Bundesliga pressing structures carry straight into knockout ties: teams rarely sit behind the ball once trailing in single-elimination games, driving DFB-Pokal Over 2.5 Goals and Both Teams to Score rates noticeably higher than Copa del Rey or Coppa Italia."
      faqs={[
        {
          q: 'What are the best statistical markets for DFB-Pokal ties?',
          a: 'Over 2.5 Goals, Team Over 1.5 Goals for Bundesliga visitors against lower-tier clubs, and Both Teams to Score (BTTS Yes) when two top-flight clubs clash in single-leg ties.',
        },
        {
          q: 'How are extra-time goals handled in DFB-Pokal forecasts?',
          a: 'Our Bivariate Poisson lambda projections strictly calculate 90-minute regulation time expected goals so odds compare 1:1 with standard 1X2 and Over/Under sportsbook markets.',
        },
      ]}
    />
  );
}
