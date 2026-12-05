import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function TacaDePortugalPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/taca-de-portugal-predictions"
      leagueFilterName="Taça de Portugal"
      countryOrRegion="Portugal · Taça de Portugal"
      tierLabel="Portuguese Domestic Cup · Asymmetric xG Edge"
      seoTitle="Taça de Portugal Predictions & Cup Odds | PredictPro"
      seoDescription="Taça de Portugal AI predictions tracking Benfica, Sporting CP, FC Porto & Braga across Jamor knockout rounds with Bivariate Poisson xG."
      seoKeywords="taca de portugal predictions, portuguese cup betting tips, benfica sporting porto cup xg"
      breadcrumbLabel="Taça de Portugal"
      h1="Taça de Portugal Predictions & Cup Analytics"
      lead="Quantitative match intelligence for Portugal's historic Taça de Portugal following Benfica, Sporting CP, FC Porto, SC Braga, and Vitória de Guimarães on the road to Jamor."
      standingsLeagueId="96"
      featuredClubs={['Benfica', 'Sporting CP', 'FC Porto', 'SC Braga', 'Vitória SC', 'Famalicão']}
      aiOverviewQuestion="What separates Taça de Portugal semi-finals from earlier cup rounds?"
      aiOverviewAnswer="Early rounds match Primeira Liga contenders against Liga Portugal 2 and Campeonato de Portugal sides with steep Winning Margin 2+ gaps, whereas two-legged semi-finals mirror tight Under 2.5 Primeira Liga tactical blocks."
      faqs={[
        {
          q: 'Are Taça de Portugal quarter-finals single-leg fixtures?',
          a: 'Yes. Ties through the quarter-finals and the Jamor final are single-elimination, while the semi-finals are played across two legs.',
        },
        {
          q: 'How do rotation keepers affect Taça de Portugal BTTS markets?',
          a: 'Top-4 Portuguese clubs routinely deploy backup goalkeepers in early cup rounds, nudging Away/Home Over 0.5 underdog scoring rates higher.',
        },
      ]}
    />
  );
}
