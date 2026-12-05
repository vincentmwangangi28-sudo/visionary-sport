import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CopaArgentinaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/copa-argentina-predictions"
      leagueFilterName="Copa Argentina"
      countryOrRegion="Argentina · Copa Argentina"
      tierLabel="Neutral-Venue Single-Elimination Cup · Low-Total xG"
      seoTitle="Copa Argentina Predictions & xG Odds | PredictPro"
      seoDescription="Copa Argentina AI predictions covering River Plate, Boca Juniors, Racing & Talleres with neutral-venue low-scoring Poisson distributions."
      seoKeywords="copa argentina predictions, river plate boca juniors cup tips, copa argentina under 2.5 odds"
      breadcrumbLabel="Copa Argentina"
      h1="Copa Argentina Predictions & Neutral-Site Model"
      lead="Poisson probabilities calibrated specifically for Copa Argentina's neutral-stadium knockout format across River Plate, Boca Juniors, Racing Club, Vélez Sarsfield, and Estudiantes."
      standingsLeagueId="130"
      featuredClubs={['River Plate', 'Boca Juniors', 'Racing Club', 'Vélez Sarsfield', 'Talleres Córdoba', 'Estudiantes LP']}
      aiOverviewQuestion="Why do Copa Argentina matches go directly to penalties after 90 minutes?"
      aiOverviewAnswer="Copa Argentina eliminates extra time prior to the final, which motivates Primera Nacional underdogs at neutral venues to defend in compact 5-4-1 blocks for 90 minutes, driving Draw and Under 2.5 probabilities sharply higher."
      faqs={[
        {
          q: 'Do Copa Argentina ties go straight to penalties if level at 90 minutes?',
          a: 'Yes, non-final rounds skip extra time and move directly to penalties after 90 minutes, boosting cautious tactical pacing.',
        },
        {
          q: 'How does neutral-venue hosting change home advantage?',
          a: 'Without a home fortress edge, our model scales host xG down toward neutral baseline and emphasizes squad quality and set-piece threat.',
        },
      ]}
    />
  );
}
