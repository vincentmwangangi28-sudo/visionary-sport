import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CopaSudamericanaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/copa-sudamericana-predictions"
      leagueFilterName="Copa Sudamericana"
      countryOrRegion="South America · CONMEBOL"
      tierLabel="Copa Sudamericana · Group & Knockouts"
      seoTitle="Copa Sudamericana Predictions & xG Odds | PredictPro"
      seoDescription="CONMEBOL Copa Sudamericana predictions modeling South American travel fatigue, stadium altitude, home fortress xG, and low-scoring group ties."
      seoKeywords="copa sudamericana predictions, sudamericana betting tips, conmebol sudamericana odds, south american cup xg predictions"
      breadcrumbLabel="Copa Sudamericana Predictions"
      h1="CONMEBOL Copa Sudamericana Predictions & Altitude xG"
      lead="Continental South American forecasts calibrating high-altitude venues (Quito, La Paz, Bogotá), Brazilian vs Argentine depth, and home-leg Under 2.5 trends."
      featuredClubs={['Flamengo', 'Boca Juniors', 'River Plate', 'Racing Club', 'Cruzeiro', 'Independiente', 'LDU Quito']}
      aiOverviewQuestion="How much does CONMEBOL stadium altitude and travel fatigue shift Copa Sudamericana xG?"
      aiOverviewAnswer="Clubs traveling across Brazil, Argentina, Colombia, and Ecuador on tight 72-hour schedules face acute altitude oxygen deficits above 2,500m (Quito, El Alto, Bogotá). PredictPro weights host home-advantage λ upward at altitude while favoring Under 2.5 Goals in knockout first legs."
      faqs={[
        {
          q: 'Why do Brazilian and Argentine hosts dominate Copa Sudamericana home legs?',
          a: 'Superior squad depth allows Brazilian Série A and Argentine clubs to rotate while visitors endure 3,000km+ midweek flights, boosting Home Win (1) and Win-to-Nil hit rates.',
        },
        {
          q: 'Are Copa Sudamericana knockout rounds typically high or low scoring?',
          a: 'Round of 16 and quarter-final first legs skew tightly toward Under 2.5 Goals and Double Chance (1X) due to cautious tactical away setups.',
        },
      ]}
    />
  );
}
