import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function CroatianHnlPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/croatian-hnl-predictions"
      leagueFilterName="Croatian HNL"
      countryOrRegion="Croatia · SuperSport HNL"
      tierLabel="Croatia Tier 1 · 10-Club Quadruple Round-Robin"
      seoTitle="Croatian HNL Predictions & xG Tips | PredictPro"
      seoDescription="Croatian SuperSport HNL football predictions for Dinamo Zagreb, Hajduk Split, Rijeka & Osijek using Bivariate Poisson and Clean Sheet models."
      seoKeywords="croatian hnl predictions, supersport hnl tips, dinamo zagreb hajduk split odds, rijeka predictions"
      breadcrumbLabel="Croatian HNL Predictions"
      h1="Croatian SuperSport HNL Predictions & Tactical xG"
      lead="Quadruple round-robin analytics for Croatia's SuperSport HNL tracking Dinamo Zagreb, Hajduk Split, HNK Rijeka, NK Osijek, and Varaždin across 1X2, Clean Sheets, and Winning Margin."
      standingsLeagueId="210"
      featuredClubs={['Dinamo Zagreb', 'Hajduk Split', 'HNK Rijeka', 'NK Osijek', 'NK Varaždin', 'Slaven Belupo']}
      aiOverviewQuestion="Why does the 10-club quadruple round-robin in Croatia create reliable H2H Poisson priors?"
      aiOverviewAnswer="Facing every domestic opponent four times per season—twice home and twice away—produces dense head-to-head tactical data, allowing Bivariate Poisson models to price Eternal Derby (Dinamo vs Hajduk) tight Under 2.5 spots and home dominance accurately."
      faqs={[
        {
          q: 'Which Croatian HNL clubs outperform Clean Sheet expectations?',
          a: 'HNK Rijeka and Hajduk Split regularly post compact low-block home defensive metrics, keeping expected goals conceded under 0.70 against bottom-half visitors.',
        },
        {
          q: 'Does PredictPro track UEFA coefficient carryover fatigue for Croatian clubs?',
          a: 'Yes. Midweek European qualifiers are factored into weekend fixture intensity and rotation risk.',
        },
      ]}
    />
  );
}
