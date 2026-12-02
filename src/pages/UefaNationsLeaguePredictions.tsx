import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function UefaNationsLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/uefa-nations-league-predictions"
      leagueFilterName="UEFA Nations League"
      countryOrRegion="Europe · UEFA International"
      tierLabel="Leagues A, B, C & D · 54 Nations"
      seoTitle="UEFA Nations League Predictions & xG Tips | PredictPro"
      seoDescription="Free UEFA Nations League football predictions today across League A–D fixtures with Expected Goals (xG), 1X2 odds, and Bivariate Poisson probabilities."
      seoKeywords="uefa nations league predictions today, nations league betting tips, nations league xg odds, international football predictions, nations league 1x2"
      breadcrumbLabel="UEFA Nations League Predictions"
      h1="UEFA Nations League Football Predictions & xG"
      lead="Quantitative 1X2, BTTS, and Over/Under 2.5 forecasts across UEFA Nations League Groups A–D, promotion playoffs, and Knockout Finals."
      featuredClubs={['Spain', 'France', 'Germany', 'Portugal', 'England', 'Netherlands', 'Italy']}
      aiOverviewQuestion="How does PredictPro model UEFA Nations League international fixtures differently from club leagues?"
      aiOverviewAnswer="International matchweeks feature condensed camp preparation and tactical cohesion gaps. Our UEFA Nations League engine blends Elo ratings across Leagues A–D, home-country travel rest, and non-penalty Expected Goals (npxG) to isolate Under 2.5 stalemates and high-value 1X2 favorites."
      faqs={[
        {
          q: 'Which markets perform best in UEFA Nations League League A vs League C/D?',
          a: 'League A heavyweight clashes frequently produce tight 1-1 or 2-1 scorelines suited to Multigoals 2-4 and BTTS, whereas League C and League D mismatches favor Home Win & Over 1.5 or Clean Sheet Win to Nil setups.',
        },
        {
          q: 'Are UEFA Nations League knockout and group fixtures refreshed automatically?',
          a: 'Yes. Upcoming Nations League matchdays, kickoff times, and Bivariate Poisson fair odds sync automatically from live ESPN international scoreboards every 15 minutes.',
        },
      ]}
    />
  );
}
