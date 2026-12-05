import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function EcuadorLigaProPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/ecuador-ligapro-predictions"
      leagueFilterName="Ecuador LigaPro"
      countryOrRegion="Ecuador · Serie A LigaPro"
      tierLabel="South America Tier 1 · Altitude vs Sea-Level xG"
      seoTitle="Ecuador LigaPro Predictions & Tips | PredictPro"
      seoDescription="Ecuador LigaPro AI predictions covering Independiente del Valle, LDU Quito, Barcelona SC & Emelec with altitude-adjusted xG probabilities."
      seoKeywords="ecuador ligapro predictions, ldu quito independiente del valle tips, ecuador football odds"
      breadcrumbLabel="Ecuador LigaPro"
      h1="Ecuador LigaPro Predictions & Altitude Model"
      lead="Live quantitative forecasting for Ecuador's LigaPro Serie A tracking Independiente del Valle, LDU Quito, Barcelona SC, Emelec, and Aucas—explicitly calibrating Quito's 2,850m altitude edge against Guayaquil sea-level clubs."
      standingsLeagueId="242"
      featuredClubs={['Independiente del Valle', 'LDU Quito', 'Barcelona SC', 'Emelec', 'Universidad Católica', 'SD Aucas']}
      aiOverviewQuestion="How heavily does Quito altitude swing Ecuador LigaPro predictions?"
      aiOverviewAnswer="Matches hosted above 2,800m by LDU Quito, Aucas, or Independiente del Valle generate a measurable second-half fatigue drop for coastal visitors, lifting Home Win Either Half and Late Goal 76-90' probabilities."
      faqs={[
        {
          q: 'Does Ecuador LigaPro include both Fase 1 and Fase 2 tables?',
          a: 'Yes. Official ecu.1 ESPN fixtures and live LigaPro tables track every matchweek across Apertura and Clausura stages.',
        },
        {
          q: 'Why do altitude fixtures favor second-half goals in Ecuador?',
          a: 'Oxygen thinning accelerates defensive fatigue after minute 65 for visiting sea-level teams from Guayaquil and Manta.',
        },
      ]}
    />
  );
}
