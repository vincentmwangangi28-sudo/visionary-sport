import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function AlgerianLigue1Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/algerian-ligue-1-predictions"
      leagueFilterName="Algerian Ligue 1"
      countryOrRegion="Algeria · Ligue Professionnelle 1"
      tierLabel="Algeria Tier 1 · North African Top Flight"
      seoTitle="Algerian Ligue 1 Predictions & xG Tips | PredictPro"
      seoDescription="Algerian Ligue 1 football predictions for MC Alger, CR Belouizdad, USM Alger & JS Kabylie using home-advantage adjusted Poisson and Under/Over models."
      seoKeywords="algerian ligue 1 predictions, mc alger tips, cr belouizdad predictions, usm alger xg"
      breadcrumbLabel="Algerian Ligue 1 Predictions"
      h1="Algerian Ligue 1 Predictions & Tactical xG"
      lead="Low-scoring North African football modeling for Algeria's Ligue Professionnelle 1 covering MC Alger, CR Belouizdad, USM Alger, JS Kabylie, CS Constantine, and ES Sétif."
      standingsLeagueId="186"
      featuredClubs={['MC Alger', 'CR Belouizdad', 'USM Alger', 'JS Kabylie', 'CS Constantine', 'ES Sétif']}
      aiOverviewQuestion="Why is Under 2.5 goals structurally common in Algerian Ligue 1?"
      aiOverviewAnswer="Compact away defensive setups, passionate home crowds, and lower average shot conversion yield one of Africa's lowest per-match goal distributions, emphasizing Clean Sheet and Draw probabilities."
      faqs={[
        {
          q: 'How strongly is home advantage weighted in Algeria?',
          a: 'Home clubs historically collect a large share of total points, so our Dixon-Coles adjustment boosts home lambda values relative to European averages.',
        },
        {
          q: 'Does PredictPro cover Algiers derbies?',
          a: 'Yes. MC Alger vs USM Alger and CR Belouizdad clashes include adjusted venue neutrality and low-tempo priors.',
        },
      ]}
    />
  );
}
