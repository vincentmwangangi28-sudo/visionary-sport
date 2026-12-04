import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function LigaFPredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/liga-f-predictions"
      leagueFilterName="Spanish Liga F"
      countryOrRegion="Spain · Liga F Femenina"
      tierLabel="Spain Women's Tier 1 · Dominant Possession xG"
      seoTitle="Spanish Liga F Predictions & Odds | PredictPro"
      seoDescription="Spanish Liga F women's football predictions covering Barcelona Femení, Real Madrid & Atlético Madrid with goal margins, clean sheets & Over 2.5."
      seoKeywords="spanish liga f predictions, barcelona femeni odds, real madrid women predictions, liga f xg"
      breadcrumbLabel="Spanish Liga F"
      h1="Spanish Liga F Predictions & Women's xG Edge"
      lead="Quantitative Spanish Liga F predictions covering FC Barcelona Femení, Real Madrid Femenino, Atlético Madrid, Real Sociedad, and Athletic Club across 1X2, Winning Margin, and Goal Lines."
      standingsLeagueId="142"
      featuredClubs={['Barcelona Femení', 'Real Madrid Femenino', 'Atlético Madrid', 'Real Sociedad', 'Athletic Club', 'Levante']}
      aiOverviewQuestion="Why do Win to Nil and Winning Margin outperform flat 1X2 odds in Liga F?"
      aiOverviewAnswer="Barcelona Femení and Real Madrid generate huge shot-share supremacy against bottom-half Spanish sides, turning compressed 1.05 moneyline prices into actionable Win + Over 2.5 and Clean Sheet edges."
      faqs={[
        {
          q: 'Are Liga F fixtures kept separate from men’s La Liga matches?',
          a: 'Yes. Dedicated esp.w.1 routing isolates all Spanish Liga F fixtures, team names, and women’s standings from La Liga and LaLiga 2.',
        },
        {
          q: 'Which Liga F players appear in the Player Prop Comparator?',
          a: 'Aitana Bonmatí, Alexia Putellas, Caroline Graham Hansen, and Salma Paralluelo are fully indexed with xG/90 and Anytime Scorer fair odds.',
        },
      ]}
    />
  );
}
