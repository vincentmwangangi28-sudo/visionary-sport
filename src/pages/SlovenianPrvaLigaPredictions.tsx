import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function SlovenianPrvaLigaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/slovenian-prvaliga-predictions"
      leagueFilterName="Slovenian PrvaLiga"
      countryOrRegion="Slovenia · PrvaLiga Telemach"
      tierLabel="Slovenia Tier 1 · 10-Club Quadruple Round-Robin"
      seoTitle="Slovenian PrvaLiga Predictions & xG | PredictPro"
      seoDescription="Slovenian PrvaLiga predictions for Olimpija Ljubljana, Maribor, Celje & Koper using Bivariate Poisson xG, BTTS, and Over/Under probabilities."
      seoKeywords="slovenian prvaliga predictions, olimpija ljubljana tips, nk maribor predictions, celje xg"
      breadcrumbLabel="Slovenian PrvaLiga Predictions"
      h1="Slovenian PrvaLiga Predictions & Tactical xG"
      lead="Quadruple round-robin analytics for Slovenia's PrvaLiga tracking Olimpija Ljubljana, NK Maribor, NK Celje, FC Koper, and Bravo across 1X2, BTTS, and exact score matrices."
      standingsLeagueId="373"
      featuredClubs={['Olimpija Ljubljana', 'NK Maribor', 'NK Celje', 'FC Koper', 'NK Bravo', 'NŠ Mura']}
      aiOverviewQuestion="Why does the 10-club PrvaLiga format improve mid-season calibration?"
      aiOverviewAnswer="Playing each domestic rival four times per campaign quickly stabilizes attack and defense ratings, minimizing sample-size noise for Poisson scoreline projections."
      faqs={[
        {
          q: 'Are Slovenian PrvaLiga derbies typically high-scoring?',
          a: 'Olimpija vs Maribor clashes tend to play tighter than league average, with strong second-half goal weighting.',
        },
        {
          q: 'How are European Conference League runs reflected?',
          a: 'Clubs competing in UEFA group fixtures carry an adjusted fatigue coefficient on domestic weekends.',
        },
      ]}
    />
  );
}
