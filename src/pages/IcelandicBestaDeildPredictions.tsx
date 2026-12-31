import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function IcelandicBestaDeildPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/icelandic-besta-deild-predictions"
      leagueFilterName="Icelandic Besta deild"
      countryOrRegion="Iceland · Besta deild karla"
      tierLabel="Iceland Tier 1 · Summer Turf Season"
      seoTitle="Icelandic Besta deild Predictions & xG | PredictPro"
      seoDescription="Icelandic Besta deild karla predictions for Víkingur Reykjavík, Breiðablik, Valur & KR using Poisson xG and Over 2.5 goal models."
      seoKeywords="icelandic besta deild predictions, vikingur reykjavik tips, breidablik predictions, iceland football xg"
      breadcrumbLabel="Besta deild Predictions"
      h1="Icelandic Besta deild karla Predictions & xG"
      lead="Summer-league analytics for Iceland's top division covering Víkingur Reykjavík, Breiðablik, Valur, Stjarnan, and KR across 1X2, Over 2.5, and BTTS."
      standingsLeagueId="164"
      featuredClubs={['Víkingur Reykjavík', 'Breiðablik', 'Valur', 'Stjarnan', 'KR Reykjavík', 'FH Hafnarfjörður']}
      aiOverviewQuestion="Why does Iceland's Besta deild regularly rank high for Over 2.5 goals?"
      aiOverviewAnswer="Fast artificial-turf surfaces, open attacking philosophies, and summer daylight conditions combine to sustain elevated shot volume and high BTTS frequency."
      faqs={[
        {
          q: 'When does the Besta deild season run?',
          a: 'Fixtures typically run from April through October to avoid severe winter weather, peaking during European qualifying months.',
        },
        {
          q: 'Are artificial-turf home edges adjusted?',
          a: 'Yes. Wind exposure and home turf familiarity are folded into attacking lambda calculations.',
        },
      ]}
    />
  );
}
