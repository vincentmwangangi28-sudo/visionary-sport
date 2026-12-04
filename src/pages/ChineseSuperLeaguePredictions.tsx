import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ChineseSuperLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/chinese-super-league-predictions"
      leagueFilterName="Chinese Super League"
      countryOrRegion="China · Chinese Super League (CSL)"
      tierLabel="China Tier 1 · High-Goal Attacking Calendar"
      seoTitle="Chinese Super League Predictions & xG | PredictPro"
      seoDescription="Chinese Super League (CSL) predictions covering Shanghai Port, Shanghai Shenhua, Beijing Guoan & Chengdu Rongcheng with Over 2.5 and BTTS models."
      seoKeywords="chinese super league predictions, csl football tips, shanghai port shenhua odds, beijing guoan predictions"
      breadcrumbLabel="Chinese Super League Predictions"
      h1="Chinese Super League (CSL) Predictions & Goal Models"
      lead="Quantitative CSL predictions tracking Shanghai Port, Shanghai Shenhua, Chengdu Rongcheng, Beijing Guoan, and Shandong Taishan—optimized for Over 2.5 Goals, 1H BTTS, and Winning Margin markets."
      standingsLeagueId="169"
      featuredClubs={['Shanghai Port', 'Shanghai Shenhua', 'Chengdu Rongcheng', 'Beijing Guoan', 'Shandong Taishan', 'Zhejiang FC']}
      aiOverviewQuestion="Why do Chinese Super League top-tier teams post some of Asia's highest Over 2.5 and Win & Over 2.5 rates?"
      aiOverviewAnswer="Heavy concentration of foreign attacking forwards against domestic defensive lines creates sharp xG asymmetry in Shanghai and Beijing fixtures, driving league-leading 3+ goal outcomes and Winning Margin 2+ opportunities."
      faqs={[
        {
          q: 'What time window do Chinese Super League fixtures kick off?',
          a: 'CSL matches typically kick off between 07:35 and 12:00 UTC, providing early Asian-window value before European weekend schedules begin.',
        },
        {
          q: 'Are Chinese Super League standings synced?',
          a: 'Yes, official ESPN chn.1 tables and fixture odds are synced into our central standings engine.',
        },
      ]}
    />
  );
}
