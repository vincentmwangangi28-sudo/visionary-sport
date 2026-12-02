import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function BttsNoPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="btts-no"
      canonicalPath="/btts-no-predictions"
      seoTitle="BTTS No Predictions Today: Clean Sheet NG | PredictPro"
      seoDescription="Free BTTS No (Both Teams Not to Score) football predictions today. Powered by Bivariate Poisson clean-sheet probabilities and defensive xGA suppression models."
      seoKeywords="btts no predictions today, both teams not to score tips, ng football predictions today, clean sheet goal suppression, btts no accumulator tips"
      eyebrow="Goal Suppression · Bivariate Poisson Zero-Goal Model"
      h1="BTTS No (NG) Predictions Today"
      lead="Isolate low-variance Both Teams Not to Score (BTTS No / NG) fixtures using Bivariate Poisson clean-sheet probabilities e^(-λ) and opponent xGA suppression splits."
      aiOverviewQuestion="How are BTTS No (Both Teams Not to Score) probabilities calculated?"
      aiOverviewAnswer="Under Bivariate Poisson modeling, BTTS No occurs whenever at least one club finishes on zero goals: P(BTTS No) = P(Home=0) + P(Away=0) − P(0-0). Fixtures where one side creates below 0.78 xG/90 against an elite defensive low-block offer strong mathematical value."
      faqs={[
        {
          q: 'What does BTTS No (NG) mean in football?',
          a: 'BTTS No (No Goal / NG) settles as a winner if either the home team, away team, or both fail to score during regular 90-minute play—for example 0-0, 1-0, 2-0, 0-1, or 0-2.',
        },
        {
          q: 'How is BTTS No different from Under 2.5 Goals?',
          a: 'BTTS No wins even if one dominant club scores 3 or 4 goals cleanly (3-0 or 4-0), whereas Under 2.5 Goals loses once a third goal is scored. Conversely, a 1-1 draw wins Under 2.5 but loses BTTS No.',
        },
      ]}
      relatedLinks={[
        { to: '/btts', label: 'BTTS Yes (GG) Hub' },
        { to: '/win-to-nil-predictions', label: 'Win to Nil & Clean Sheets' },
        { to: '/under-2-5-goals-predictions', label: 'Under 2.5 Goals' },
        { to: '/under-3-5-goals-predictions', label: 'Under 3.5 Goals' },
        { to: '/poisson-calculator', label: '6x6 Poisson Calculator' },
      ]}
    />
  );
}
