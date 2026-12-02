import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function EflLeagueOnePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/efl-league-one-predictions"
      leagueFilterName="League One"
      countryOrRegion="England · Tier 3"
      tierLabel="EFL League One · 24 Clubs · 46 Rounds"
      seoTitle="EFL League One Predictions Today & xG Tips | PredictPro"
      seoDescription="Daily English EFL League One predictions, BTTS, Over 2.5 Goals, and Asian Handicap xG projections covering Birmingham, Wrexham, Bolton, and Huddersfield."
      seoKeywords="efl league one predictions today, english league one tips, league one btts accumulator, wrexham birmingham predictions, league 1 football tips"
      breadcrumbLabel="EFL League One Predictions"
      h1="English EFL League One Predictions &amp; xG Tips"
      lead="Matchweek 1X2 probabilities, Both Teams to Score (BTTS), Corners Over 9.5, and Saturday accumulator picks across all 24 English League One clubs."
      featuredClubs={['Birmingham City', 'Wrexham', 'Wycombe', 'Stockport', 'Bolton', 'Huddersfield', 'Reading']}
      aiOverviewQuestion="What tactical traits drive PredictPro's EFL League One predictions?"
      aiOverviewAnswer="EFL League One features congested Saturday-Tuesday fixture schedules, direct set-piece tempo, and wide Expected Goals (xG) disparity between parachute-budget promotion contenders and bottom-half relegation clubs—making Over 1.5 Goals, Corners, and Win & Over 1.5 lucrative edges."
      faqs={[
        {
          q: 'Are EFL League One matches good for Saturday BTTS & Corners accumulators?',
          a: 'Yes. High crossing frequency, physical aerial duels, and open transition play push EFL League One matches above 10.2 average corners and strong Over 1.5 goal consistency.',
        },
        {
          q: 'How does midweek fixture congestion affect League One xG models?',
          a: 'Our engine applies rotation and fatigue decay adjustments whenever clubs play Tuesday-Saturday turnarounds with limited squad depth.',
        },
      ]}
    />
  );
}
