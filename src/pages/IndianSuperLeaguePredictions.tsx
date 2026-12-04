import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function IndianSuperLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/indian-super-league-predictions"
      leagueFilterName="Indian Super League"
      countryOrRegion="India · Indian Super League (ISL)"
      tierLabel="India Tier 1 · ISL Shield & Playoffs"
      seoTitle="Indian Super League Predictions & Tips | PredictPro"
      seoDescription="Indian Super League (ISL) predictions covering Mohun Bagan SG, Mumbai City FC, Bengaluru FC & Kerala Blasters using Poisson xG and BTTS probabilities."
      seoKeywords="indian super league predictions, isl betting tips today, mohun bagan mumbai city odds, kerala blasters predictions"
      breadcrumbLabel="Indian Super League Predictions"
      h1="Indian Super League (ISL) Predictions & xG Analytics"
      lead="ISL match projections for Mohun Bagan Super Giant, Mumbai City FC, Bengaluru FC, FC Goa, Odisha FC, and Kerala Blasters across 1X2, BTTS Yes, and 1st Half Goals."
      standingsLeagueId="323"
      featuredClubs={['Mohun Bagan SG', 'Mumbai City FC', 'Bengaluru FC', 'FC Goa', 'Kerala Blasters', 'Odisha FC']}
      aiOverviewQuestion="Why is BTTS Yes consistently profitable across Indian Super League matchweeks?"
      aiOverviewAnswer="ISL clubs deploy attacking foreign playmakers in wide-open 4-2-3-1 systems while domestic goalkeeping and defensive transition error rates elevate shot-conversion percentages, boosting BTTS and Over 2.5 hit rates above 58%."
      faqs={[
        {
          q: 'When does the Indian Super League Shield and Playoff phase take place?',
          a: 'The ISL regular season runs from autumn through spring, culminating in the top-six elimination playoffs where second-half tactical intensity spikes.',
        },
        {
          q: 'Does PredictPro isolate Indian Super League from other Super Leagues?',
          a: 'Yes. ESPN ind.1 fixtures are strictly separated from Swiss, Greek, and Chinese Super League feeds.',
        },
      ]}
    />
  );
}
