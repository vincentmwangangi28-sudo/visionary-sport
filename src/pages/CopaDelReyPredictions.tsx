import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CopaDelReyPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/copa-del-rey-predictions"
      leagueFilterName="Copa del Rey"
      countryOrRegion="Spain · Knockout Cup"
      tierLabel="Copa del Rey · Single-Leg & Semi-Finals"
      seoTitle="Copa del Rey Predictions Today & Cup Odds | PredictPro"
      seoDescription="Free Spanish Copa del Rey football predictions today. Squad-rotation adjusted xG forecasts, 90-minute vs extra-time splits, and Underdog +1.5 Asian Handicap tips."
      seoKeywords="copa del rey predictions today, spanish cup football tips, real madrid barcelona copa del rey odds, copa del rey upset predictions"
      breadcrumbLabel="Copa del Rey Predictions"
      h1="Spanish Copa del Rey Predictions &amp; Knockout xG"
      lead="Squad-rotation calibrated 90-minute 1X2 probabilities, single-leg giant-killing upset indicators, and semi-final aggregate xG projections."
      featuredClubs={['Real Madrid', 'Barcelona', 'Atlético Madrid', 'Athletic Club', 'Real Sociedad', 'Valencia', 'Mallorca']}
      aiOverviewQuestion="How does Copa del Rey modeling account for squad rotation in early single-leg rounds?"
      aiOverviewAnswer="Top LaLiga sides routinely rotate 6 to 8 starters when visiting Primera Federación or Segunda opponents on tight pitches. PredictPro discounts baseline LaLiga attacking xG by projected XI drop-off, flagging value on Home +1.5 Asian Handicap and Under 3.5 Goals."
      faqs={[
        {
          q: 'Do Copa del Rey predictions settle on 90 minutes or Extra Time?',
          a: 'All standard 1X2, Over/Under, BTTS, and Asian Handicap predictions settle on regular 90 minutes plus stoppage time unless a specific To Qualify market is selected.',
        },
        {
          q: 'Why do lower-tier home teams cover +1.5 handicaps so often in Copa del Rey?',
          a: 'Single-leg matches hosted at smaller municipal stadiums combined with rotated visitor lineups compress early xG tempo and produce frequent 0-0 or 1-1 halftime scores.',
        },
      ]}
    />
  );
}
