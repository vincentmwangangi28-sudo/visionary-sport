import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function ScottishChampionshipPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/scottish-championship-predictions"
      leagueFilterName="Scottish Championship"
      countryOrRegion="Scotland · William Hill Championship"
      tierLabel="Scotland Tier 2 · Physical Parity & Tight Lines"
      seoTitle="Scottish Championship Predictions | PredictPro"
      seoDescription="Scottish Championship football predictions covering Falkirk, Livingston, Ayr United & Partick Thistle with Bivariate Poisson 1X2 & Under 2.5 odds."
      seoKeywords="scottish championship predictions, scotland tier 2 football tips, falkirk livingston ayr united odds"
      breadcrumbLabel="Scottish Championship"
      h1="Scottish Championship Predictions & Tier-2 Edge"
      lead="Dedicated Scottish second-tier quantitative projections covering Falkirk, Livingston, Ayr United, Partick Thistle, and Raith Rovers with strict disambiguation from the English EFL Championship."
      standingsLeagueId="180"
      featuredClubs={['Falkirk', 'Livingston', 'Ayr United', 'Partick Thistle', 'Raith Rovers', 'Queen\'s Park']}
      aiOverviewQuestion="Why does Scottish Championship modeling reward Score Draw and Win Either Half splits?"
      aiOverviewAnswer="Narrow squad budgets between 2nd and 8th place yield frequent 1-1 draws and tactical mid-game momentum swings, elevating Score Draw and Win Either Half value against standard 1X2 chalk."
      faqs={[
        {
          q: 'Does Scottish Championship data ever collide with the English EFL Championship?',
          a: 'No. Strict sco.2 vs eng.2 route and filter guards guarantee Scottish Championship fixtures stay completely separate.',
        },
        {
          q: 'When are Scottish Championship odds and tables refreshed?',
          a: 'Every weekend and Tuesday-night card syncs continuously via ESPN sco.2 live polling.',
        },
      ]}
    />
  );
}
