import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function TunisianLigue1Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/tunisian-ligue-1-predictions"
      leagueFilterName="Tunisian Ligue 1"
      countryOrRegion="Tunisia · Ligue Professionnelle 1"
      tierLabel="Tunisia Tier 1 · North African Top Flight"
      seoTitle="Tunisian Ligue 1 Predictions & xG Tips | PredictPro"
      seoDescription="Tunisian Ligue 1 football predictions for Espérance Tunis, Club Africain, Étoile du Sahel & CS Sfaxien with Bivariate Poisson and Clean Sheet models."
      seoKeywords="tunisian ligue 1 predictions, esperance tunis tips, club africain predictions, etoile du sahel xg"
      breadcrumbLabel="Tunisian Ligue 1 Predictions"
      h1="Tunisian Ligue 1 Predictions & Tactical xG"
      lead="Statistical previews and Expected Goals modeling for Tunisia's Ligue Professionnelle 1 covering Espérance de Tunis, Club Africain, Étoile du Sahel, CS Sfaxien, and US Monastir."
      standingsLeagueId="202"
      featuredClubs={['Espérance Tunis', 'Club Africain', 'Étoile du Sahel', 'CS Sfaxien', 'US Monastir', 'Stade Tunisien']}
      aiOverviewQuestion="How do Espérance Tunis and Tunisian giants shape Poisson scorelines?"
      aiOverviewAnswer="Tight defensive organization keeps league-wide goals per game near 1.8–2.1, favoring 1-0, 2-0, and 1-1 scoreline densities across top-half fixtures."
      faqs={[
        {
          q: 'Are CAF Champions League weeks factored in?',
          a: 'Yes. Travel fatigue from continental trips is integrated into domestic weekend match ratings.',
        },
        {
          q: 'Which analytical markets fit Tunisian Ligue 1 best?',
          a: 'Under 2.5 goals, BTTS No, and Clean Sheet probabilities closely reflect the division’s tactical discipline.',
        },
      ]}
    />
  );
}
