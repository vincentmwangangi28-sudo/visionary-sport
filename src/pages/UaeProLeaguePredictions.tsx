import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function UaeProLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/uae-pro-league-predictions"
      leagueFilterName="UAE Pro League"
      countryOrRegion="United Arab Emirates · ADNOC Pro League"
      tierLabel="Middle East Tier 1 · High-Tempo BTTS & Over 2.5"
      seoTitle="UAE Pro League Predictions & Odds | PredictPro"
      seoDescription="UAE Pro League (ADNOC Pro League) AI predictions covering Al Ain, Shabab Al Ahli, Al Wasl & Al Jazira with Over 2.5 & BTTS xG models."
      seoKeywords="uae pro league predictions, adnoc pro league tips, al ain shabab al ahli odds, uae football xg"
      breadcrumbLabel="UAE Pro League"
      h1="UAE Pro League Predictions & xG Value Matrix"
      lead="Real-time Poisson matchday projections for the ADNOC UAE Pro League covering Al Ain, Shabab Al Ahli, Al Wasl, Sharjah, and Al Jazira across Over 2.5, BTTS, and First-Half Goal markets."
      standingsLeagueId="301"
      featuredClubs={['Al Ain', 'Shabab Al Ahli', 'Al Wasl', 'Sharjah FC', 'Al Jazira', 'Al Wahda']}
      aiOverviewQuestion="Why do UAE Pro League fixtures carry elevated Over 2.5 and BTTS frequencies?"
      aiOverviewAnswer="High-investment attacking imports combined with warm evening match tempos produce open transition spaces, pushing ADNOC Pro League fixture averages past 2.95 expected goals."
      faqs={[
        {
          q: 'Are UAE Pro League feeds isolated from Saudi Pro League and Qatar Stars League?',
          a: 'Yes. Dedicated uae.1 fixtures and standings strictly filter ADNOC Pro League clubs without mixing neighboring Gulf divisions.',
        },
        {
          q: 'Which markets perform best on UAE Pro League cards?',
          a: 'First-Half Over 0.5 Goals and BTTS Yes consistently rate high on matches involving Al Ain, Al Wasl, and Shabab Al Ahli.',
        },
      ]}
    />
  );
}
