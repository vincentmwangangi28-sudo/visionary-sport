import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function QatarStarsLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/qatar-stars-league-predictions"
      leagueFilterName="Qatar Stars League"
      countryOrRegion="Qatar · Ooredoo Stars League"
      tierLabel="Gulf Tier 1 · Goal-Band & Home-Edge xG"
      seoTitle="Qatar Stars League Predictions | PredictPro"
      seoDescription="Qatar Stars League AI predictions covering Al Sadd, Al Duhail, Al Gharafa & Al Rayyan with Bivariate Poisson xG & BTTS odds."
      seoKeywords="qatar stars league predictions, qsl betting tips, al sadd al duhail xg, qatar football odds"
      breadcrumbLabel="Qatar Stars League"
      h1="Qatar Stars League Predictions & Odds"
      lead="Quantitative matchday forecasting for the Ooredoo Qatar Stars League tracking Al Sadd, Al Duhail, Al Rayyan, Al Gharafa, and Al Wakrah with climate-adjusted xG and half-split goal projections."
      standingsLeagueId="305"
      featuredClubs={['Al Sadd', 'Al Duhail', 'Al Gharafa', 'Al Rayyan', 'Al Wakrah', 'Al Arabi']}
      aiOverviewQuestion="How does PredictPro price favorites in the Qatar Stars League?"
      aiOverviewAnswer="Our Poisson core separates dominant possession clubs like Al Sadd and Al Duhail from mid-table counter-attacking sides, highlighting -1.5 Asian Handicap and Win & Over 2.5 value edges."
      faqs={[
        {
          q: 'Does Qatar Stars League include live standings and team xG profiles?',
          a: 'Yes. Official qat.1 tables sync daily alongside club attack and defense Poisson strength ratings.',
        },
        {
          q: 'Why do late goals spike in QSL evening fixtures?',
          a: 'Fatigue after 70 minutes in high-humidity venues elevates Second-Half Over 1.5 and 76-90 minute goal conversion rates.',
        },
      ]}
    />
  );
}
