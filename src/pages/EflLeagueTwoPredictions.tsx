import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function EflLeagueTwoPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/efl-league-two-predictions"
      leagueFilterName="League Two"
      countryOrRegion="England · Tier 4"
      tierLabel="EFL League Two · 24 Clubs"
      seoTitle="EFL League Two Predictions & English Tips | PredictPro"
      seoDescription="Daily English EFL League Two football predictions with home advantage ratings, Both Teams to Score (BTTS) rates, and Poisson probability models today."
      seoKeywords="efl league two predictions today, english league 2 betting tips, league two accumulator picks, league two btts tips, english tier 4 xg"
      breadcrumbLabel="EFL League Two Predictions"
      h1="English EFL League Two Predictions & xG Tips"
      lead="46-matchweek EFL League Two 1X2, Over 1.5 Goals, Both Teams to Score, and Home Fortress xG predictions across all 24 English Tier 4 clubs."
      featuredClubs={['Walsall', 'Port Vale', 'Bradford City', 'Doncaster Rovers', 'Notts County', 'AFC Wimbledon', 'Crewe Alexandra']}
      aiOverviewQuestion="What statistical edges stand out in English EFL League Two accumulators?"
      aiOverviewAnswer="Across the 46-round EFL League Two calendar, heavy pitch travel fatigue, direct set-piece volume, and tight home-venue edges create frequent soft market lines for Over 1.5 Goals, Home Double Chance, and BTTS Yes combinations."
      faqs={[
        {
          q: 'How does PredictPro differentiate EFL League Two from French Ligue 2?',
          a: 'Strict competition disambiguation isolates English EFL League Two (eng.4) cleanly away from French Ligue 2 (fra.2) and EFL League One (eng.3) across every feed and hub.',
        },
        {
          q: 'Which EFL League Two props offer the strongest value?',
          a: 'Home Over 1.5 Team Goals for top-6 promotion contenders at home and Over 9.5 Corners in wing-heavy matchups regularly outpace closing bookmaker prices.',
        },
      ]}
    />
  );
}
