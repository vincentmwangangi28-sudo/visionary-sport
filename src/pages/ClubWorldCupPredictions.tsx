import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ClubWorldCupPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/club-world-cup-predictions"
      leagueFilterName="FIFA Club World Cup"
      countryOrRegion="Global · FIFA Club World Cup"
      tierLabel="Intercontinental Club Championship · Elo Cross-Confederation"
      seoTitle="FIFA Club World Cup Predictions & xG | PredictPro"
      seoDescription="FIFA Club World Cup predictions comparing UEFA, CONMEBOL, CAF, AFC & Concacaf champions using cross-confederation Elo and Bivariate Poisson xG."
      seoKeywords="fifa club world cup predictions, club world cup odds tips, real madrid palmeiras al ahly predictions"
      breadcrumbLabel="FIFA Club World Cup Predictions"
      h1="FIFA Club World Cup Predictions & Cross-Confederation Elo"
      lead="Cross-confederation analytical projections balancing UEFA, CONMEBOL, Concacaf, CAF, and AFC champions with fatigue-adjusted Elo ratings, Asian Goal Lines, and Winning Margin math."
      featuredClubs={['Real Madrid', 'Manchester City', 'Bayern Munich', 'Flamengo', 'Palmeiras', 'Al Ahly', 'Inter Miami', 'Al-Hilal']}
      aiOverviewQuestion="How do Elo confederation weights calibrate FIFA Club World Cup matchups?"
      aiOverviewAnswer="Because clubs from UEFA, CONMEBOL, CAF, AFC, and Concacaf rarely meet in competitive 90-minute fixtures, domestic league points alone mislead. PredictPro normalizes Club Elo strength differentials with travel distance, squad market intensity, and neutral-venue Poisson lambdas."
      faqs={[
        {
          q: 'Is FIFA Club World Cup isolated from the national-team FIFA World Cup page?',
          a: 'Yes. ESPN fifa.cwc club tournament fixtures are cleanly separated from national-team fifa.world fixtures.',
        },
        {
          q: 'Which betting angles hold value in neutral-site Club World Cup ties?',
          a: 'First-half cautious tactical probing makes Score Draw and 1st Half Under/Over splits particularly informative before second-half quality differences emerge.',
        },
      ]}
    />
  );
}
