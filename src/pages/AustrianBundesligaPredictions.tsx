import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function AustrianBundesligaPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/austrian-bundesliga-predictions"
      leagueFilterName="Austrian Bundesliga"
      countryOrRegion="Austria · Admiral Bundesliga"
      tierLabel="Austria Tier 1 · Championship & Qualification Split"
      seoTitle="Austrian Bundesliga Predictions & xG | PredictPro"
      seoDescription="Austrian Admiral Bundesliga predictions covering Red Bull Salzburg, Sturm Graz, Rapid Wien & LASK with Over 2.5 and BTTS Poisson models."
      seoKeywords="austrian bundesliga predictions, austria football tips today, red bull salzburg sturm graz odds, rapid wien predictions"
      breadcrumbLabel="Austrian Bundesliga Predictions"
      h1="Austrian Admiral Bundesliga Predictions & High-Press xG"
      lead="High-intensity Austrian pressing analytics covering RB Salzburg, SK Sturm Graz, Rapid Wien, Austria Wien, and LASK—built for Over 2.5 Goals, BTTS, and Championship Split edges."
      standingsLeagueId="218"
      featuredClubs={['Red Bull Salzburg', 'SK Sturm Graz', 'Rapid Wien', 'Austria Wien', 'LASK', 'Wolfsberger AC', 'TSV Hartberg']}
      aiOverviewQuestion="Why does the Austrian Bundesliga post higher BTTS and Over 2.5 rates than most mid-sized European leagues?"
      aiOverviewAnswer="Tactical counter-pressing DNA introduced across Austria creates aggressive vertical transitions and elevated shots inside the penalty box. Furthermore, the post-Round 22 points-halving Championship Group pit the top six high-attacking clubs against each other twice more."
      faqs={[
        {
          q: 'How does the Austrian Bundesliga points-halving Championship Round work?',
          a: 'After 22 regular-season rounds, teams split into Top-6 Championship and Bottom-6 Qualification groups with points halved, intensifying tactical urgency every matchweek.',
        },
        {
          q: 'Is Austrian Bundesliga cleanly separated from German Bundesliga predictions?',
          a: 'Yes. PredictPro strictly isolates ESPN aut.1 fixtures on this hub so German Bundesliga (ger.1) and 2. Bundesliga (ger.2) matches never mix with Austrian matches.',
        },
      ]}
    />
  );
}
