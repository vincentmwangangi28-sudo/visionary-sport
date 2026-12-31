import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function MalaysiaSuperLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/malaysia-super-league-predictions"
      leagueFilterName="Malaysia Super League"
      countryOrRegion="Malaysia · Liga Super"
      tierLabel="Malaysia Tier 1 · Southeast Asian Top Flight"
      seoTitle="Malaysia Super League Predictions & xG | PredictPro"
      seoDescription="Malaysia Super League (Liga Super) predictions for Johor Darul Ta'zim (JDT), Selangor, Sabah & Terengganu with Poisson xG and Over 2.5 models."
      seoKeywords="malaysia super league predictions, jdt predictions, selangor fc tips, liga super malaysia xg"
      breadcrumbLabel="Malaysia Super League"
      h1="Malaysia Super League (Liga Super) Predictions & xG"
      lead="Quantitative match previews for Malaysia's top flight tracking Johor Darul Ta'zim (JDT), Selangor FC, Sabah FC, Terengganu, and Kedah across 1X2 and goal-line distributions."
      standingsLeagueId="278"
      featuredClubs={["Johor Darul Ta'zim", 'Selangor FC', 'Sabah FC', 'Terengganu FC', 'Kedah Darul Aman', 'KL City FC']}
      aiOverviewQuestion="Why does Johor Darul Ta'zim skew Malaysia Super League goal totals?"
      aiOverviewAnswer="JDT’s substantial squad depth and attacking volume push expected winning margins and Over 2.5 / Over 3.5 probabilities far above regional league norms."
      faqs={[
        {
          q: 'How are humidity and monsoon weather reflected?',
          a: 'Heavy tropical conditions elevate second-half defensive fatigue and late-goal (76′–90+′) probability mass.',
        },
        {
          q: 'Which non-JDT fixtures highlight parity?',
          a: 'Selangor, Sabah, and Terengganu clashes produce tightly balanced xG profiles suited for Double Chance and BTTS analysis.',
        },
      ]}
    />
  );
}
