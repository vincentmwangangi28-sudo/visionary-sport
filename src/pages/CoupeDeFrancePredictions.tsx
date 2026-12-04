import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CoupeDeFrancePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/coupe-de-france-predictions"
      leagueFilterName="Coupe de France"
      countryOrRegion="France · Knockout Cup"
      tierLabel="Coupe de France · Single-Leg Knockouts"
      seoTitle="Coupe de France Predictions & Cup Odds | PredictPro"
      seoDescription="French Coupe de France knockout predictions with squad-rotation adjusted xG projections, 90-minute 1X2 odds, and Underdog +1.5 Handicap tips."
      seoKeywords="coupe de france predictions, french cup predictions today, psg marseille coupe de france odds, coupe de france upset tips"
      breadcrumbLabel="Coupe de France Predictions"
      h1="Coupe de France AI Predictions & Knockout xG"
      lead="90-minute regular-time 1X2 probabilities, direct penalty-shootout draw risk (since Coupe de France skips Extra Time before the final), and rotation-adjusted cup odds."
      featuredClubs={['Paris Saint-Germain', 'Olympique de Marseille', 'AS Monaco', 'Olympique Lyonnais', 'LOSC Lille', 'RC Lens', 'OGC Nice']}
      aiOverviewQuestion="How does skipping Extra Time in early Coupe de France rounds affect 90-minute draw probability?"
      aiOverviewAnswer="Because Coupe de France ties prior to the final proceed straight to a penalty shootout if level after 90 minutes, underdog clubs defend compact low blocks deep into the second half to reach penalties. PredictPro boosts 90-minute Draw (X) and Under 2.5 probabilities accordingly."
      faqs={[
        {
          q: 'Do Coupe de France predictions settle on 90 minutes or penalties?',
          a: 'All standard 1X2, Double Chance, Over/Under, and Asian Handicap predictions settle strictly on 90 minutes plus stoppage time, prior to any penalty shootout.',
        },
        {
          q: 'How does PredictPro adjust xG for Ligue 1 clubs facing National/Ligue 2 hosts?',
          a: 'Our cup model discounts visitor attacking λ for rotated midweek XIs while accounting for tight municipal pitch dimensions that suppress early goal volume.',
        },
      ]}
    />
  );
}
