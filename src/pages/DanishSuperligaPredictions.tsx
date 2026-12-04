import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function DanishSuperligaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/danish-superliga-predictions"
      leagueFilterName="Danish Superliga"
      countryOrRegion="Denmark · 3F Superliga"
      tierLabel="Denmark Tier 1 · Regular & Championship Split"
      seoTitle="Danish Superliga Predictions & xG Odds | PredictPro"
      seoDescription="Danish 3F Superliga predictions covering FC Copenhagen, FC Midtjylland & Brondby with rolling npxG metrics, Championship Round & BTTS picks."
      seoKeywords="danish superliga predictions, denmark superliga tips today, fc copenhagen midtjylland brondby odds, 3f superliga xg"
      breadcrumbLabel="Danish Superliga Predictions"
      h1="Danish 3F Superliga Predictions & Set-Piece xG"
      lead="Nordic analytical coverage for FC Copenhagen, FC Midtjylland, Brøndby IF, AGF, and Nordsjælland—spotlighting Denmark’s elite set-piece xG efficiency and Championship Round splits."
      standingsLeagueId="119"
      featuredClubs={['FC Copenhagen', 'FC Midtjylland', 'Brøndby IF', 'AGF Aarhus', 'FC Nordsjælland', 'Silkeborg IF']}
      aiOverviewQuestion="Why is set-piece xG especially predictive in the Danish 3F Superliga?"
      aiOverviewAnswer="Danish clubs—led by FC Midtjylland and AGF—invest heavily in dead-ball choreography, long throw-ins, and near-post corner routines, generating 30%+ of total season xG from set-piece scenarios modeled in our Bivariate Poisson splits."
      faqs={[
        {
          q: 'How does the Danish Superliga 12-team format split after Round 22?',
          a: 'Unlike Austria, clubs carry full points into the Top-6 Championship Round and Bottom-6 Relegation Round for the final 10 high-stakes matchweeks.',
        },
        {
          q: 'Do Danish summer-to-winter scheduling breaks impact winter xG?',
          a: 'Early spring restarts in February often produce higher defensive variance on heavy pitches before mid-season rhythm returns.',
        },
      ]}
    />
  );
}
