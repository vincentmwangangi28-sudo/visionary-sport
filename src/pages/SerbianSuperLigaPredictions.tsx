import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function SerbianSuperLigaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/serbian-superliga-predictions"
      leagueFilterName="Serbian SuperLiga"
      countryOrRegion="Serbia · Mozzart Bet SuperLiga"
      tierLabel="Serbia Tier 1 · 16-Club Regular & Championship Split"
      seoTitle="Serbian SuperLiga Predictions & xG Tips | PredictPro"
      seoDescription="Serbian SuperLiga football predictions for Red Star Belgrade, Partizan, TSC Bačka Topola & Čukarički using Bivariate Poisson and Clean Sheet models."
      seoKeywords="serbian superliga predictions, red star belgrade tips, partizan predictions, serbia football xg"
      breadcrumbLabel="Serbian SuperLiga Predictions"
      h1="Serbian SuperLiga Predictions & Tactical xG"
      lead="Full-season and championship-round analytics for Serbia's SuperLiga featuring Red Star Belgrade, Partizan, TSC Bačka Topola, Čukarički, and Vojvodina."
      standingsLeagueId="286"
      featuredClubs={['Red Star Belgrade', 'Partizan', 'TSC Bačka Topola', 'Čukarički', 'Vojvodina', 'Radnički 1923']}
      aiOverviewQuestion="Why is home advantage pronounced in the Serbian SuperLiga?"
      aiOverviewAnswer="Heavy stadium atmosphere in Belgrade and regional venues, paired with a steep talent gap between Red Star/Partizan and bottom-half sides, elevates home Win-to-Nil and Asian Handicap probabilities."
      faqs={[
        {
          q: 'How does the Eternal Derby affect xG volatility?',
          a: 'Red Star vs Partizan fixtures show tighter midfield pressing, higher card counts, and compressed open-play xG relative to their season averages.',
        },
        {
          q: 'Does PredictPro model the post-split championship and relegation rounds?',
          a: 'Yes. Strength-of-schedule adjustments account for the top-eight and bottom-eight split after matchday 30.',
        },
      ]}
    />
  );
}
