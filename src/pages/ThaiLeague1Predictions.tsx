import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ThaiLeague1Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/thai-league-1-predictions"
      leagueFilterName="Thai League 1"
      countryOrRegion="Thailand · Hilux Revo Thai League"
      tierLabel="Thailand Tier 1 · 16-Club Top Flight"
      seoTitle="Thai League 1 Predictions & xG Tips | PredictPro"
      seoDescription="Thai League 1 football predictions for Buriram United, Bangkok United, BG Pathum & Port FC using Bivariate Poisson xG and BTTS models."
      seoKeywords="thai league 1 predictions, buriram united tips, bangkok united predictions, thailand football xg"
      breadcrumbLabel="Thai League 1 Predictions"
      h1="Thai League 1 Predictions & Tactical xG"
      lead="Full-season Expected Goals analytics for Thailand's premier division featuring Buriram United, Bangkok United, BG Pathum United, Port FC, and Muangthong United."
      standingsLeagueId="296"
      featuredClubs={['Buriram United', 'Bangkok United', 'BG Pathum United', 'Port FC', 'Muangthong United', 'Ratchaburi']}
      aiOverviewQuestion="What drives high Over 2.5 rates in Thai League 1?"
      aiOverviewAnswer="Attacking foreign-forward partnerships at Buriram, Port FC, and Bangkok United combined with open late-game transitions routinely drive total xG above 2.8 per match."
      faqs={[
        {
          q: 'Do evening kickoffs change match tempo?',
          a: 'Cooler evening schedules allow faster ball circulation than afternoon fixtures, reinforcing BTTS and Over 2.5 trends.',
        },
        {
          q: 'Are AFC Champions League rotations tracked?',
          a: 'Yes. Thai clubs competing in continental play reflect adjusted weekend rotation weighting.',
        },
      ]}
    />
  );
}
