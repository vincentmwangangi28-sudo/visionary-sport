import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CoppaItaliaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/coppa-italia-predictions"
      leagueFilterName="Coppa Italia"
      countryOrRegion="Italy · Knockout Cup"
      tierLabel="Coppa Italia Frecciarossa"
      seoTitle="Coppa Italia Predictions Today & xG Odds | PredictPro"
      seoDescription="Free Italian Coppa Italia football predictions today. Tactical Under 2.5 Goals, Draw (X), BTTS No, and To Qualify probabilities for Inter, Milan, Juventus & Napoli."
      seoKeywords="coppa italia predictions today, italian cup betting tips, inter milan juventus coppa italia odds, coppa italia under 2.5 predictions"
      breadcrumbLabel="Coppa Italia Predictions"
      h1="Italian Coppa Italia Predictions &amp; Tactical xG"
      lead="Tactical low-block modeling, 90-minute Draw (X) detection, and defensive clean-sheet xGA projections across Coppa Italia knockout ties."
      featuredClubs={['Inter Milan', 'AC Milan', 'Juventus', 'Napoli', 'Atalanta', 'AS Roma', 'Bologna', 'Lazio']}
      aiOverviewQuestion="Why do Coppa Italia knockout matches show higher 90-minute Draw and Under 2.5 frequencies?"
      aiOverviewAnswer="Because Coppa Italia quarters and earlier rounds go straight to penalties after 90 minutes without extra time (until the two-legged semi-finals), lower-seeded visitors prioritize compact defensive blocks—driving Draw (X) rates above 31% and Under 2.5 Goals past 57%."
      faqs={[
        {
          q: 'Does Coppa Italia have extra time before the semi-finals?',
          a: 'Matches prior to the semi-finals proceed directly to a penalty shootout if tied after 90 minutes, incentivizing disciplined defensive setups and making Draw (X) or Double Chance (1X/X2) strong value plays.',
        },
        {
          q: 'Which clubs traditionally overperform Coppa Italia xG metrics?',
          a: 'Deep-squad Serie A contenders such as Inter Milan, Atalanta, Juventus, and Bologna maintain strong bench xG quality during congested midweek cup windows.',
        },
      ]}
    />
  );
}
