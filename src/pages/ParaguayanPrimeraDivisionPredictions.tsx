import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ParaguayanPrimeraDivisionPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/paraguayan-primera-division-predictions"
      leagueFilterName="Paraguay Primera División"
      countryOrRegion="Paraguay · Primera División"
      tierLabel="CONMEBOL Tier 1 · Apertura & Clausura Asunción xG"
      seoTitle="Paraguay Primera División Predictions | PredictPro"
      seoDescription="Paraguay Primera División AI predictions tracking Cerro Porteño, Libertad & Olimpia with Asunción home advantage & Poisson xG."
      seoKeywords="paraguay primera division predictions, cerro porteno olimpia libertad tips, paraguay football odds"
      breadcrumbLabel="Paraguay Primera"
      h1="Paraguay Primera División Predictions & xG Hub"
      lead="Quantitative matchday forecasting for Paraguay's División Profesional (Copa de Primera) covering Club Libertad, Cerro Porteño, Olimpia, Guaraní, and Sportivo Trinidense across Apertura and Clausura tables."
      standingsLeagueId="250"
      featuredClubs={['Club Libertad', 'Cerro Porteño', 'Club Olimpia', 'Club Guaraní', 'Nacional Asunción', 'Sportivo Luqueño']}
      aiOverviewQuestion="What defines value pricing in Paraguay's Apertura and Clausura campaigns?"
      aiOverviewAnswer="While Olimpia, Cerro Porteño, and Libertad dominate possession in Asunción, high-humidity away matches and Libertadores midweek rotation frequently compress favorite margins into tight 1-goal victories."
      faqs={[
        {
          q: 'Are Apertura and Clausura tracked separately in Paraguay?',
          a: 'Yes. Both 22-round half-season championships feed live par.1 fixtures and updated standings tables into PredictPro.',
        },
        {
          q: 'Which markets perform best during Cerro Porteño vs Olimpia derbies?',
          a: 'Superclásico fixtures carry elevated card intensity and balanced mid-range totals, favoring AH +0.25 underdog value and Winning Margin 1 Goal.',
        },
      ]}
    />
  );
}
