import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CafWorldCupQualifiersPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/caf-world-cup-qualifiers-predictions"
      leagueFilterName="CAF World Cup Qualifiers"
      countryOrRegion="Africa · CAF African Qualification Groups"
      tierLabel="International · African Road to World Cup"
      seoTitle="CAF World Cup Qualifiers Predictions | PredictPro"
      seoDescription="CAF World Cup Qualifier football predictions covering Kenya Harambee Stars, Morocco, Nigeria, Egypt & Senegal with Under 2.5 & home edge models."
      seoKeywords="caf world cup qualifiers predictions, african world cup qualifying tips, harambee stars morocco nigeria odds"
      breadcrumbLabel="CAF World Cup Qualifiers"
      h1="CAF World Cup Qualifiers Predictions & xG Edge"
      lead="Structured African qualifier predictions tracking all nine CAF qualification groups across Morocco, Senegal, Nigeria, Egypt, Ivory Coast, South Africa, and Kenya."
      standingsLeagueId="29"
      featuredClubs={['Morocco', 'Senegal', 'Egypt', 'Nigeria', 'South Africa', 'Kenya']}
      aiOverviewQuestion="Why are CAF World Cup Qualifiers heavily skewed toward home Unders and BTTS No?"
      aiOverviewAnswer="Long transcontinental flights, varied pitch surfaces, and knockout-style group tightness depress away attacking volume in CAF qualification groups, producing strong statistical edges on Home Double Chance and Under 2.5 Goals."
      faqs={[
        {
          q: 'Does CAF qualification modeling separate AFCON fixtures from World Cup Qualifiers?',
          a: 'Yes. Dedicated fifa.worldq.caf routing isolates official FIFA World Cup African qualifiers from AFCON Cup fixtures.',
        },
        {
          q: 'Are Harambee Stars, Super Eagles & Bafana Bafana fixtures included?',
          a: 'All 54 CAF member nations across Groups A–I sync automatically through the live ESPN qualifier feed.',
        },
      ]}
    />
  );
}
