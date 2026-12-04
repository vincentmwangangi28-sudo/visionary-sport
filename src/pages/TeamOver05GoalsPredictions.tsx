import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function TeamOver05GoalsPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="team-over-0-5"
      canonicalPath="/team-over-0-5-goals-predictions"
      seoTitle="Team Over 0.5 Goals Picks Today | PredictPro"
      seoDescription="Team Total Over 0.5 Goals predictions identifying heavy attacking favorites and live road dogs priced at 78%+ to score at least once."
      seoKeywords="team over 0.5 goals predictions, team total over 0.5 tips, home away over 0.5 goal odds"
      eyebrow="Team Total Goal Floor · P(Team Goals ≥ 1)"
      h1="Team Over 0.5 Goals (To Score 1+ Goal) Predictions"
      lead="Precision Team Over 0.5 Goals selections isolating teams projected to breach opposition defenses at least once — including underdog road sides whose 1X2 price is steep despite 1.25+ xG."
      aiOverviewQuestion="Why is Team Over 0.5 Goals often safer than Backing BTTS Yes or 1X2 Favorites?"
      aiOverviewAnswer="Backing an attacking underdog Team Over 0.5 Goals wins on 1-0, 1-1, 1-3, or 2-1 scorelines alike, removing defensive variance while maintaining 72%–86% Poisson hit rates."
      faqs={[
        {
          q: 'How is Team Over 0.5 Goals derived from the Poisson grid?',
          a: 'Home Team Over 0.5 equals 1 minus Away Clean Sheet probability (1 - e^-λ_H), isolating solo scoring reliability independently of the opponent.',
        },
        {
          q: 'Can Team Over 0.5 Goals be used to anchor rollover or 2-odds slips?',
          a: 'Yes. High-floor Team Over 0.5 legs between 1.18 and 1.35 pair cleanly without introducing full-match clean-sheet exposure.',
        },
      ]}
      relatedLinks={[
        { to: '/home-over-1-5-goals-predictions', label: 'Home Over 1.5 Goals' },
        { to: '/away-over-1-5-goals-predictions', label: 'Away Over 1.5 Goals' },
        { to: '/clean-sheet-predictions', label: 'Clean Sheet Predictions' },
        { to: '/daily-2-odds-predictions', label: 'Daily 2 / 3 / 5 Odds' },
        { to: '/over-0-5-goals-predictions', label: 'Match Over 0.5 Goals' },
      ]}
    />
  );
}
