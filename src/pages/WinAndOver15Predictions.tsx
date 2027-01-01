import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function WinAndOver15Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="win-and-over-1-5"
      canonicalPath="/win-and-over-1-5-predictions"
      seoTitle="Win & Over 1.5 Goals Predictions Today | PredictPro"
      seoDescription="Boost short 1.30x match-winner favorites with Win & Over 1.5 Goals combo predictions (1 & O1.5 / 2 & O1.5) backed by Bivariate Poisson score cells."
      seoKeywords="win and over 1.5 goals predictions, home win and over 1.5 tips, 1 and over 1.5 predictions today, match winner plus goals combo"
      eyebrow="1X2 + Goal Combo · Eliminating 1-0 Juice Compression"
      h1="Win &amp; Over 1.5 Goals Predictions Today"
      lead="Upgrade low-yielding 1.32x–1.48x straight favorites into 1.65x–2.30x returns by requiring 2+ total match goals alongside the outright winner (2-0, 2-1, 3-0, 3-1)."
      aiOverviewQuestion="When is Win & Over 1.5 Goals mathematically superior to Straight Win (1X2)?"
      aiOverviewAnswer="Whenever a dominant favorite projects above 1.85 team xG and faces a side averaging over 1.15 goals conceded, summing all Poisson scoreline cells where Winner wins AND Total Goals >= 2 (2-0, 2-1, 3-0, 3-1) adds 25% to 45% more decimal payout while excluding only the 1-0 result."
      faqs={[
        {
          q: 'Which exact scores win a Home Win & Over 1.5 Goals bet?',
          a: 'Any home victory with 2 or more total goals settles as a win: 2-0, 2-1, 3-0, 3-1, 3-2, 4-0, and higher. A 1-0 win, any draw, or an away win loses.',
        },
        {
          q: 'How does Win & Over 1.5 compare to -1.5 Asian Handicap?',
          a: 'Home Win & Over 1.5 Goals still wins on a 2-1 final score, whereas -1.5 Asian Handicap loses on 2-1. It is safer when your favorite scores 2+ goals but may concede once.',
        },
      ]}
      relatedLinks={[
        { to: '/both-teams-to-score-and-win-predictions', label: 'BTTS & Win Combos' },
        { to: '/over-1-5-goals-predictions', label: 'Over 1.5 Goals' },
        { to: '/home-win-predictions', label: 'Home Win (1)' },
        { to: '/asian-handicap-predictions', label: 'Asian Handicap' },
        { to: '/match-centre', label: 'SGP Copula Lab' },
      ]}
    />
  );
}
