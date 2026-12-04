import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function WomensChampionsLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/womens-champions-league-predictions"
      leagueFilterName="UEFA Women's Champions League"
      countryOrRegion="Europe · UEFA Women's Champions League"
      tierLabel="Europe Elite Women's · Group & Knockout"
      seoTitle="Women's Champions League Predictions | PredictPro"
      seoDescription="UEFA Women's Champions League (UWCL) predictions covering Barcelona Femení, Lyon Féminin, Chelsea Women & Bayern Munich Women with Poisson xG."
      seoKeywords="womens champions league predictions, uwcl betting tips, barcelona femeni lyon odds, chelsea women uwcl predictions"
      breadcrumbLabel="Women's Champions League"
      h1="UEFA Women's Champions League (UWCL) Predictions & xG"
      lead="European knockout and group-stage predictions for Barcelona Femení, Olympique Lyonnais Féminin, Chelsea Women, Arsenal Women, Bayern Munich Women, and VfL Wolfsburg Women."
      featuredClubs={['Barcelona Femení', 'Lyon Féminin', 'Chelsea Women', 'Arsenal Women', 'Bayern Munich Women', 'VfL Wolfsburg Women']}
      aiOverviewQuestion="How should bettors model wide xG spreads in UEFA Women's Champions League group matches?"
      aiOverviewAnswer="European powerhouses like Barcelona Femení and Lyon frequently outshoot group outsiders by 18+ shots, making Winning Margin 2+ Goals, Asian Goal Lines (Over 2.75), and Clean Sheet models far sharper than flat 1X2 moneyline prices."
      faqs={[
        {
          q: 'Does UWCL exclude Men’s UEFA Champions League fixtures on this page?',
          a: 'Yes. PredictPro strictly isolates ESPN uefa.wchampions matches from uefa.champions so each tournament maintains independent Poisson calibration.',
        },
        {
          q: 'When do UWCL knockout ties play?',
          a: 'Group stages run through late autumn, with two-legged quarterfinals, semifinals, and the final staged in spring.',
        },
      ]}
    />
  );
}
