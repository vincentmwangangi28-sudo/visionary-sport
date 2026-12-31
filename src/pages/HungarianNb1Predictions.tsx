import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function HungarianNb1Predictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/hungarian-nb-1-predictions"
      leagueFilterName="Hungarian NB I"
      countryOrRegion="Hungary · OTP Bank Liga"
      tierLabel="Hungary Tier 1 · 12-Club Triple Round-Robin"
      seoTitle="Hungarian NB I Predictions & xG Tips | PredictPro"
      seoDescription="Hungarian OTP Bank Liga (NB I) football predictions for Ferencváros, Puskás Akadémia, Debrecen & Fehérvár using Bivariate Poisson and xG models."
      seoKeywords="hungarian nb i predictions, otp bank liga tips, ferencvaros predictions, hungary football xg"
      breadcrumbLabel="Hungarian NB I Predictions"
      h1="Hungarian NB I (OTP Bank Liga) Predictions & xG"
      lead="Triple round-robin football analytics for Hungary's top flight tracking Ferencváros, Puskás Akadémia, MOL Fehérvár, Debrecen, and MTK Budapest across 1X2, Over/Under, and BTTS."
      standingsLeagueId="271"
      featuredClubs={['Ferencváros', 'Puskás Akadémia', 'MOL Fehérvár', 'Debrecen', 'MTK Budapest', 'Paksi FC']}
      aiOverviewQuestion="How does PredictPro adjust Hungarian NB I xG priors around European qualifying weeks?"
      aiOverviewAnswer="Ferencváros and fellow European entrants experience compressed Thursday-Sunday turnarounds; our Poisson model downgrades away intensity and elevates rotation risk following continental fixtures."
      faqs={[
        {
          q: 'Which Hungarian NB I teams produce the highest total Expected Goals?',
          a: 'Ferencváros and Paksi FC consistently top league shot-creation tables, frequently driving fixtures past Over 2.5 goals at home.',
        },
        {
          q: 'How many times do clubs face each other in Hungary NB I?',
          a: 'The 12-club OTP Bank Liga uses a 33-match triple round-robin format, delivering rich intra-season H2H data by spring.',
        },
      ]}
    />
  );
}
