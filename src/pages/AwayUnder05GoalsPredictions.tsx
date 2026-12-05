import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function AwayUnder05GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="away-under-0-5"
      canonicalPath="/away-under-0-5-goals-predictions"
      seoTitle="Away Team Under 0.5 Goals Predictions | PredictPro"
      seoDescription="Daily Away Team Under 0.5 Goals predictions identifying fortified home defenses and low away xG road sides unlikely to find the net in 90 minutes."
      seoKeywords="away team under 0.5 goals predictions, away clean sheet against tips, away fail to score predictions"
      eyebrow="Defensive Shutout Model · P(Away Goals = 0) = e^(−λ_Away)"
      h1="Away Team Under 0.5 Goals Predictions Today"
      lead="Back fortified home backlines against low-output visitors using exact zero-goal Poisson probabilities—covering 0-0 stalemate protection alongside 1-0 and 2-0 home shutouts."
      aiOverviewQuestion="Why can Away Under 0.5 Goals beat Win to Nil in defensive match-ups?"
      aiOverviewAnswer="Away Team Under 0.5 Goals cashes on both home shutout victories (1-0, 2-0, 3-0) AND a scoreless 0-0 draw—removing the risk of an upset stalemate while keeping Poisson shutout value intact."
      faqs={[
        {
          q: 'How does Away Under 0.5 Goals relate to Home Clean Sheet?',
          a: 'They are mathematically identical markets: both win whenever the away side scores 0 goals in 90 minutes, often with slightly different sportsbook pricing.',
        },
        {
          q: 'What away xG threshold signals strong Away Under 0.5 value?',
          a: 'When visiting expected goals λ_Away drops below 0.72 xG against a home defense conceding under 0.85 xGA/90, P(Away = 0) approaches 49%–58%.',
        },
      ]}
      relatedLinks={[
        { to: '/clean-sheet-predictions', label: 'Team Clean Sheet Hub' },
        { to: '/win-to-nil-predictions', label: 'Win to Nil Shutout Locks' },
        { to: '/btts-no-predictions', label: 'BTTS No (NG) Hub' },
        { to: '/lineup-shock-analyzer', label: 'Lineup Shock xG Analyzer' },
        { to: '/under-1-5-goals-predictions', label: 'Under 1.5 Low-Total Hub' },
      ]}
    />
  );
}
