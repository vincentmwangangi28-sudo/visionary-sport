import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function WinAndOver25Predictions() {
  return (
    <MarketPredictionsHub
      marketKey="win-and-over-2-5"
      canonicalPath="/win-and-over-2-5-predictions"
      seoTitle="Win & Over 2.5 Goals Predictions Today | PredictPro"
      seoDescription="Daily Win & Over 2.5 Goals football predictions ranked by Bivariate Poisson P(1 + O2.5) and P(2 + O2.5) probabilities and +EV decimal odds."
      seoKeywords="win and over 2.5 goals predictions, 1 and over 2.5 predictions, home win and over 2.5 tips, match winner plus goals combo"
      eyebrow="Correlated Same-Game Combo · 1X2 + Over 2.5 Goals"
      h1="Win & Over 2.5 Goals Combo Predictions Today"
      lead="Boost short-priced 1X2 favorites by pairing Match Winner with Over 2.5 Total Goals where joint Bivariate Poisson scorelines (2-1, 3-0, 3-1) hold +EV upside."
      aiOverviewQuestion="When does pairing a Match Winner with Over 2.5 Goals deliver higher expected value than a straight 1X2 bet?"
      aiOverviewAnswer="Heavy home and road favorites priced around 1.40 often force bettors into low-return parlays. When combined team xG exceeds 2.85 and the underdog poses a counter-attacking threat, pairing Win + Over 2.5 captures scorelines like 2-1, 3-0, and 3-1 via joint Poisson distribution (excluding only narrow 1-0 or 2-0 wins) at 2.00–2.50 decimal odds."
      faqs={[
        {
          q: 'Which exact scorelines cash a Home Win & Over 2.5 Goals selection?',
          a: 'Any victory by the backed side featuring three or more total match goals in regular 90 minutes wins: 2-1, 3-0, 3-1, 3-2, 4-0, and higher.',
        },
        {
          q: 'Why does PredictPro use Bivariate Poisson instead of multiplying 1X2 × O2.5 odds?',
          a: 'Match Winner and Total Goals are positively correlated when a strong favorite pushes forward. Multiplying independent probabilities misprices 2-1 and 3-1 outcomes, whereas summing the winning upper-triangle Poisson cells gives the true joint rate.',
        },
      ]}
      relatedLinks={[
        { to: '/win-and-over-1-5-predictions', label: 'Win & Over 1.5 Goals' },
        { to: '/both-teams-to-score-and-win-predictions', label: 'BTTS & Win Combos' },
        { to: '/over-under-predictions', label: 'Over/Under 2.5 Goals' },
        { to: '/home-over-1-5-goals-predictions', label: 'Home Over 1.5 Goals' },
        { to: '/poisson-calculator', label: 'Poisson Score Matrix' },
      ]}
    />
  );
}
