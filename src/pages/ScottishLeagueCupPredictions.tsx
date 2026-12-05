import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ScottishLeagueCupPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/scottish-league-cup-predictions"
      leagueFilterName="Scottish League Cup"
      countryOrRegion="Scotland · Scottish League Cup"
      tierLabel="Premier Sports Cup · July Group & Hampden Knockouts"
      seoTitle="Scottish League Cup Predictions & Odds | PredictPro"
      seoDescription="Scottish League Cup AI predictions covering Celtic, Rangers, Hearts & Aberdeen with Hampden Park knockout xG & corner tempo analytics."
      seoKeywords="scottish league cup predictions, premier sports cup tips, celtic rangers cup odds, scotland cup xg"
      breadcrumbLabel="Scottish League Cup"
      h1="Scottish League Cup Predictions & Cup Model"
      lead="Poisson probability matrices for Scotland's Premier Sports Cup tracking Celtic, Rangers, Aberdeen, Heart of Midlothian, Hibernian, and Motherwell from group stages through Hampden Park finals."
      standingsLeagueId="185"
      featuredClubs={['Celtic', 'Rangers', 'Aberdeen', 'Heart of Midlothian', 'Hibernian', 'Motherwell']}
      aiOverviewQuestion="Why does Scottish League Cup group stage xG diverge from late knockout ties?"
      aiOverviewAnswer="July group-stage ties pit Premiership clubs against League One and Two sides—creating massive Home Over 2.5 and AH -0.75 edges—while Hampden semi-finals tighten into intense physical battles."
      faqs={[
        {
          q: 'How are Scottish League Cup group draws handled in 90-minute markets?',
          a: 'While group draws trigger a bonus-point penalty shootout, all standard 1X2, Asian Handicap, and Total Goals bets settle strictly at 90 minutes.',
        },
        {
          q: 'Do Celtic and Rangers press harder in League Cup home fixtures?',
          a: 'Yes, strong home xG differentials regularly lift Home Over 2.5 Goals above 52% against non-Old Firm domestic opposition.',
        },
      ]}
    />
  );
}
