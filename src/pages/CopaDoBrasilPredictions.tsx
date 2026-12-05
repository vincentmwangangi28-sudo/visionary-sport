import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CopaDoBrasilPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/copa-do-brasil-predictions"
      leagueFilterName="Copa do Brasil"
      countryOrRegion="Brazil · Copa do Brasil"
      tierLabel="CONMEBOL Domestic Cup · Two-Legged Knockout xG"
      seoTitle="Copa do Brasil Predictions & xG Odds | PredictPro"
      seoDescription="Copa do Brasil AI predictions covering Flamengo, Palmeiras, Atlético-MG & Corinthians with two-legged knockout Poisson xG probabilities."
      seoKeywords="copa do brasil predictions, flamengo palmeiras cup tips, copa do brasil betting odds, brazilian cup xg"
      breadcrumbLabel="Copa do Brasil"
      h1="Copa do Brasil Predictions & Knockout Model"
      lead="Live quantitative forecasting for Brazil's Copa do Brasil tracking Flamengo, Palmeiras, Atlético Mineiro, São Paulo, and Corinthians across home-and-away knockout ties."
      standingsLeagueId="73"
      featuredClubs={['Flamengo', 'Palmeiras', 'Atlético Mineiro', 'São Paulo', 'Corinthians', 'Internacional']}
      aiOverviewQuestion="How do first-leg results alter Copa do Brasil second-leg predictions?"
      aiOverviewAnswer="With no away-goals tiebreaker in Copa do Brasil, a team trailing by 1–2 goals after the first leg increases second-half attacking tempo by +18%, elevating Over 2.5 and Late Goal 76–90' probabilities."
      faqs={[
        {
          q: 'Do Copa do Brasil fixtures settle 90-minute markets?',
          a: 'Yes. All 1X2, Asian Handicap, Over/Under, and BTTS projections settle strictly on 90 minutes plus stoppage time prior to any penalty shootout.',
        },
        {
          q: 'Why does home-away travel distance impact Copa do Brasil xG?',
          a: 'Domestic flights spanning 3,000+ km across Brazil compress away recovery windows and sharpen home-side first-half pressing intensity.',
        },
      ]}
    />
  );
}
