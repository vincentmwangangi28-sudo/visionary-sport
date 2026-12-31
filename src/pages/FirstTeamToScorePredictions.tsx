import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function FirstTeamToScorePredictions() {
  return (
    <MarketPredictionsHub
      marketKey="first-team-to-score"
      canonicalPath="/first-team-to-score-predictions"
      seoTitle="First Team to Score Predictions & Poisson Share | PredictPro"
      seoDescription="First Team to Score probabilities computed from home and away Expected Goals (xG) share via λ_home / (λ_home + λ_away)."
      seoKeywords="first team to score predictions, ftts probability, first goal xG share, football scoring first model"
      eyebrow="First-Goal Probability Model · λ₁ / (λ₁ + λ₂)"
      h1="First Team to Score Predictions & xG Share"
      lead="Measure which side holds the highest probability of breaking the deadlock first using relative attacking intensity, opening-30-minute pressing metrics, and zero-zero stalemate adjustments."
      aiOverviewQuestion="How is First Team to Score probability derived from Expected Goals?"
      aiOverviewAnswer="Under a competing-risks Poisson process, conditional on at least one goal being scored, the probability the home side scores first equals λ_home / (λ_home + λ_away), scaled by (1 − P(0–0))."
      faqs={[
        {
          q: 'Why does First Team to Score matter beyond 1X2?',
          a: 'Early-pressing sides often score first at higher frequency than their full-time win rate suggests, even when late defensive fatigue leads to draws.',
        },
        {
          q: 'How is the 0–0 no-goal probability handled?',
          a: 'Low-xG fixtures discount both teams’ first-goal probabilities by subtracting the Dixon-Coles adjusted 0–0 scoreline probability.',
        },
      ]}
      relatedLinks={[
        { to: '/early-goal-15-minutes-predictions', label: "Early Goal (1'–15') Probabilities" },
        { to: '/first-half-goals-predictions', label: 'First Half Goals Models' },
        { to: '/clean-sheet-predictions', label: 'Clean Sheet Projections' },
        { to: '/home-win-predictions', label: 'Home Win Probabilities' },
      ]}
    />
  );
}
