import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ConcacafChampionsCupPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/concacaf-champions-cup-predictions"
      leagueFilterName="CONCACAF Champions Cup"
      countryOrRegion="North America · CONCACAF Champions Cup"
      tierLabel="Two-Legged Knockout · Liga MX vs MLS"
      seoTitle="CONCACAF Champions Cup Predictions | PredictPro"
      seoDescription="CONCACAF Champions Cup predictions tracking Club América, Monterrey, Tigres, Inter Miami, Columbus Crew & LAFC with altitude and 2nd-leg Poisson math."
      seoKeywords="concacaf champions cup predictions, concachampions tips, club america inter miami odds, monterrey lafc predictions"
      breadcrumbLabel="CONCACAF Champions Cup"
      h1="CONCACAF Champions Cup Predictions & Altitude Modeling"
      lead="Two-legged knockout forecasting across Liga MX and MLS contenders—Club América, Monterrey, Tigres UANL, Pachuca, Inter Miami, Columbus Crew, and LAFC—built for Home Over 1.5, Shots on Target, and 2nd-leg aggregate swings."
      featuredClubs={['Club América', 'CF Monterrey', 'Tigres UANL', 'Inter Miami', 'Columbus Crew', 'LAFC']}
      aiOverviewQuestion="Why is home-leg altitude and travel recovery decisive in CONCACAF Champions Cup ties?"
      aiOverviewAnswer="MLS clubs traveling to Mexico City (Estadio Azteca), Toluca, or Pachuca face 2,200m+ altitude combined with midweek congestion, inflating Liga MX home Win & Over 1.5 probabilities while second-leg MLS home comebacks elevate BTTS and Over 2.5 totals."
      faqs={[
        {
          q: 'How are CONCACAF Champions Cup fixtures kept separate from UEFA and CAF Champions leagues?',
          a: 'Strict league-code filtering ensures ESPN concacaf.champions ties appear exclusively here and on US Soccer / Concacaf hubs.',
        },
        {
          q: 'What makes two-legged second legs high-scoring in Concacaf?',
          a: 'Trailing aggregate teams abandoning midfield structure after the 60th minute creates surging late-game BTTS and Over 2.5 conversion rates.',
        },
      ]}
    />
  );
}
