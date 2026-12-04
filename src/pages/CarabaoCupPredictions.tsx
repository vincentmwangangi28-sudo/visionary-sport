import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CarabaoCupPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/carabao-cup-predictions"
      leagueFilterName="EFL Carabao Cup"
      countryOrRegion="England · EFL Cup"
      tierLabel="EFL Carabao Cup · All Rounds & Wembley"
      seoTitle="EFL Carabao Cup Predictions & xG Odds | PredictPro"
      seoDescription="EFL Carabao Cup football predictions for English League Cup rounds and Wembley ties with rotated-XI xG adjustments and BTTS Poisson splits."
      seoKeywords="carabao cup predictions, efl cup predictions today, league cup betting tips, carabao cup semi final odds"
      breadcrumbLabel="EFL Carabao Cup Predictions"
      h1="EFL Carabao Cup Predictions & Squad-Rotation xG"
      lead="Real-time EFL Cup knockout forecasts covering rotated Premier League XIs, Championship giant-killing home legs, and two-legged semi-final xG splits."
      featuredClubs={['Liverpool', 'Arsenal', 'Manchester City', 'Chelsea', 'Newcastle United', 'Tottenham Hotspur', 'Manchester United']}
      aiOverviewQuestion="Why does Carabao Cup produce higher Draw and BTTS rates than Premier League fixtures?"
      aiOverviewAnswer="Early and quarter-final EFL Cup ties go directly to penalties after 90 minutes without Extra Time, encouraging rotated Premier League sides to field youth defenders alongside pacey bench attackers—increasing variance and Both Teams to Score probability."
      faqs={[
        {
          q: 'Are 90-minute draws treated as Draws on Carabao Cup 1X2 markets?',
          a: 'Yes. Unless you back To Qualify / Lift Trophy, a level score at 90 minutes settles 1X2 markets as a Draw even though a penalty shootout decides who advances.',
        },
        {
          q: 'How do two-legged Carabao Cup semi-finals affect second-leg goals?',
          a: 'First-leg deficits force trailing clubs to push fullbacks high early in Leg 2, shifting Bivariate Poisson total goal expectancy upward by +0.35 to +0.55 xG.',
        },
      ]}
    />
  );
}
