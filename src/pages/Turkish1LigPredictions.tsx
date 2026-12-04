import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function Turkish1LigPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/turkish-1-lig-predictions"
      leagueFilterName="Turkish 1. Lig"
      countryOrRegion="Turkey · Trendyol 1. Lig"
      tierLabel="Turkey Tier 2 · Home Pressure & Promotion Race"
      seoTitle="Turkish 1. Lig Predictions & Odds | PredictPro"
      seoDescription="Turkish 1. Lig (Trendyol 1. Lig) football predictions with home-away Poisson splits, Double Chance & Under/Over 2.5 odds."
      seoKeywords="turkish 1 lig predictions, tff 1 lig betting tips, trendyol 1 lig odds today"
      breadcrumbLabel="Turkish 1. Lig"
      h1="Turkish 1. Lig Predictions & Promotion Edge"
      lead="Quantitative match models for Turkey's Trendyol 1. Lig tracking Kocaelispor, Fatih Karagümrük, Gençlerbirliği, Erzurumspor, and MKE Ankaragücü across 1X2, Exact 2–3 Goals, and BTTS markets."
      standingsLeagueId="204"
      featuredClubs={['Kocaelispor', 'Fatih Karagümrük', 'Gençlerbirliği', 'Erzurumspor FK', 'MKE Ankaragücü', 'Pendikspor']}
      aiOverviewQuestion="What defines value betting in Turkey's Trendyol 1. Lig?"
      aiOverviewAnswer="Heavy regional travel across Anatolia and intense home support create wide home-versus-away xG splits, while promotion contenders reliably land inside the 2–3 Exact Goals band."
      faqs={[
        {
          q: 'Are Turkish 1. Lig matches isolated from Turkish Süper Lig?',
          a: 'Yes. ESPN tur.2 fixtures and standings are strictly isolated from tur.1 Süper Lig feeds.',
        },
        {
          q: 'Which quantitative markets excel in Turkish 1. Lig?',
          a: 'Home Over 0.5 Goals, Exact 2–3 Goals, and Double Chance + Under 3.5 capture Turkey Tier 2 match scripts cleanly.',
        },
      ]}
    />
  );
}
