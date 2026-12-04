import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function EkstraklasaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/ekstraklasa-predictions"
      leagueFilterName="Polish Ekstraklasa"
      countryOrRegion="Poland · PKO BP Ekstraklasa"
      tierLabel="Poland Tier 1 · Physical Transition xG"
      seoTitle="Polish Ekstraklasa Predictions & xG | PredictPro"
      seoDescription="Polish PKO BP Ekstraklasa football predictions covering Lech Poznań, Raków Częstochowa, Legia Warsaw & Jagiellonia with Bivariate Poisson odds."
      seoKeywords="polish ekstraklasa predictions, ekstraklasa tips today, legia warsaw lech poznan odds, rakow czestochowa predictions"
      breadcrumbLabel="Polish Ekstraklasa Predictions"
      h1="Polish PKO BP Ekstraklasa Predictions & xG Edge"
      lead="Quantitative match models for Poland's Ekstraklasa tracking Lech Poznań, Raków Częstochowa, Jagiellonia Białystok, Legia Warsaw, and Pogoń Szczecin across 1X2, BTTS, and Under/Over 2.5 markets."
      standingsLeagueId="106"
      featuredClubs={['Lech Poznań', 'Raków Częstochowa', 'Jagiellonia Białystok', 'Legia Warsaw', 'Pogoń Szczecin', 'Cracovia']}
      aiOverviewQuestion="Why is home-field xG and clean-sheet dispersion uniquely valuable in the Polish Ekstraklasa?"
      aiOverviewAnswer="Poland's top division features tight squad parity between 4th and 12th place alongside high home crowd intensity in Poznań, Warsaw, and Białystok. Modeling venue-adjusted xG against set-piece concession isolates undervalued Under 2.5 and Home Win + Under 3.5 spots."
      faqs={[
        {
          q: 'Which Polish Ekstraklasa matches produce the strongest clean-sheet signals?',
          a: 'Defensive blocks led by Raków Częstochowa and Lech Poznań at home frequently hold mid-table travelers below 0.75 xGA, creating +EV edges in Clean Sheet and Win to Nil markets.',
        },
        {
          q: 'How often are Polish Ekstraklasa fixtures synced on PredictPro?',
          a: 'All ESPN pol.1 fixtures, DraftKings/market odds, and standings sync automatically on 5-minute live cycles.',
        },
      ]}
    />
  );
}
