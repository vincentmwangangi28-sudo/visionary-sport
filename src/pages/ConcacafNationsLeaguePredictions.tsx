import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ConcacafNationsLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/concacaf-nations-league-predictions"
      leagueFilterName="CONCACAF Nations League"
      countryOrRegion="North & Central America · CONCACAF"
      tierLabel="International Nations · League A/B/C Asymmetry"
      seoTitle="CONCACAF Nations League Tips | PredictPro"
      seoDescription="CONCACAF Nations League AI predictions covering USA, Mexico, Canada, Panama & Jamaica with Poisson xG, Over 2.5 & Handicap projections."
      seoKeywords="concacaf nations league predictions, usa mexico canada panama tips, concacaf xG odds"
      breadcrumbLabel="CONCACAF Nations League"
      h1="CONCACAF Nations League Predictions & xG"
      lead="International matchday analytics for CONCACAF Nations League A, B, and C fixtures covering USMNT, Mexico, Canada, Panama, Costa Rica, and Jamaica across Asian Handicap, Team Over 0.5, and Win & Over 1.5 lines."
      standingsLeagueId="536"
      featuredClubs={['USA', 'Mexico', 'Canada', 'Panama', 'Jamaica', 'Costa Rica']}
      aiOverviewQuestion="Where does Poisson value emerge in CONCACAF Nations League windows?"
      aiOverviewAnswer="Sharp squad-depth gaps in League A/B fixtures combined with humid Central American away venues create mispriced First-Half Over 0.5 lines and Win to Nil probabilities for top seeds."
      faqs={[
        {
          q: 'Are CONCACAF Nations League feeds kept separate from UEFA Nations League and CONCACAF Champions Cup?',
          a: 'Yes. Dedicated concacaf.nations disambiguation separates international Nations League fixtures from both UEFA competitions and CONCACAF club ties.',
        },
        {
          q: 'Which teams show strongest home xG efficiency in CONCACAF?',
          a: 'USA, Mexico, and Canada lead home expected goal differential, while Panama and Jamaica outperform on defensive clean sheets.',
        },
      ]}
    />
  );
}
