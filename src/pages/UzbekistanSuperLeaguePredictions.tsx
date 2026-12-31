import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function UzbekistanSuperLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/uzbekistan-super-league-predictions"
      leagueFilterName="Uzbekistan Super League"
      countryOrRegion="Uzbekistan · Super Liga"
      tierLabel="Uzbekistan Tier 1 · Central Asian Top Flight"
      seoTitle="Uzbekistan Super League Predictions & xG | PredictPro"
      seoDescription="Uzbekistan Super League predictions for Pakhtakor, Nasaf, Navbahor & AGMK using Bivariate Poisson xG, BTTS, and Clean Sheet probabilities."
      seoKeywords="uzbekistan super league predictions, pakhtakor tips, nasaf qarshi predictions, uzbekistan football xg"
      breadcrumbLabel="Uzbekistan Super League"
      h1="Uzbekistan Super League Predictions & xG"
      lead="Central Asian top-flight analytics covering Pakhtakor Tashkent, Nasaf Qarshi, Navbahor Namangan, AGMK, and Neftchi Fergana with calibrated Expected Goals projections."
      standingsLeagueId="369"
      featuredClubs={['Pakhtakor', 'Nasaf Qarshi', 'Navbahor', 'AGMK Olmaliq', 'Neftchi Fergana', 'Sogdiana']}
      aiOverviewQuestion="Which tactical patterns define the Uzbekistan Super League?"
      aiOverviewAnswer="AFC Champions League contenders Pakhtakor and Nasaf drive strong possession control and low goals conceded, while mid-table clashes often settle around 1–0 or 1–1 scorelines."
      faqs={[
        {
          q: 'Does PredictPro adjust for AFC continental fixtures?',
          a: 'Yes. Midweek Asian club travel is reflected in domestic weekend rotation and intensity adjustments.',
        },
        {
          q: 'Are summer heat conditions factored in?',
          a: 'Peak-summer fixtures reduce sustained high-pressing tempo, shifting goal weighting toward the final 30 minutes.',
        },
      ]}
    />
  );
}
