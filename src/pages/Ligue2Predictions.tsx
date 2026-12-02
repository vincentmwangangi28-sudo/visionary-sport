import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function Ligue2Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/ligue-2-predictions"
      leagueFilterName="Ligue 2"
      countryOrRegion="France · Tier 2"
      tierLabel="Ligue 2 BKT · 18 Clubs"
      seoTitle="French Ligue 2 Predictions & Defensive xG | PredictPro"
      seoDescription="Daily French Ligue 2 football predictions featuring low-scoring Under 2.5 trends, Draw probabilities, home clean sheets, and Expected Goals (xG) odds."
      seoKeywords="ligue 2 predictions today, french ligue 2 betting tips, ligue 2 under 2.5 tips, ligue 2 btts no clean sheets, french tier 2 xg"
      breadcrumbLabel="Ligue 2 Predictions"
      h1="French Ligue 2 BKT Football Predictions & xG"
      lead="Data-driven Under 2.5 Goals, BTTS No (NG), Multigoals 1–3, and Draw probabilities across France’s disciplined 18-club Ligue 2 division."
      featuredClubs={['Lorient', 'Paris FC', 'Metz', 'Dunkerque', 'Annecy', 'Guingamp', 'Caen']}
      aiOverviewQuestion="Why is French Ligue 2 a premier division for Under 2.5 Goals and BTTS No (NG) models?"
      aiOverviewAnswer="Ligue 2 BKT clubs prioritize defensive organization, physical midfield duels, and low-block transitions, yielding lower total shot quality (median 2.15–2.30 combined xG) and frequent clean-sheet outcomes compared to top-tier Ligue 1."
      faqs={[
        {
          q: 'Which betting markets suit French Ligue 2 matchdays?',
          a: 'Under 2.5 Goals, Under 3.5 Goals, BTTS No (NG), and Home Double Chance (1X) & Under 3.5 align directly with Ligue 2 tactical scoring distributions.',
        },
        {
          q: 'Are Ligue 2 fixtures isolated from Ligue 1 and English League Two?',
          a: 'Yes. Competition filtering strictly isolates French Ligue 2 (fra.2) away from French Ligue 1 (fra.1) and English EFL League Two (eng.4).',
        },
      ]}
    />
  );
}
