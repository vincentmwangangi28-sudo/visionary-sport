import React from 'react';
import { MarketPredictionsHub } from '@/components/MarketPredictionsHub';

export default function ShotsOnTargetPredictions() {
  return (
    <MarketPredictionsHub
      marketKey="shots-on-target"
      canonicalPath="/shots-on-target-predictions"
      seoTitle="Shots on Target Predictions & xG Props | PredictPro"
      seoDescription="Daily football Shots on Target (SoT) predictions ranked by team xG-to-shot conversion, goalkeeper save rates, and +EV prop lines."
      seoKeywords="shots on target predictions, team shots on target tips, player shots on target odds, football prop predictions"
      eyebrow="Quantitative Shot Telemetry · Team & Match SoT Props"
      h1="Shots on Target (SoT) Predictions Today"
      lead="Team and match Shots on Target projections derived from non-penalty xG rates, box-entry tempo, and defensive block heights."
      aiOverviewQuestion="How does PredictPro convert expected goals (xG) into accurate Team & Match Shots on Target predictions?"
      aiOverviewAnswer="Across top European and global competitions, elite attacking sides average roughly 3.15 shots on target per 1.00 expected goal, adjusted for opponent low-block compactiveness and shooting distance. Combining home and away SoT expectations highlights mismatches where Over 7.5 or Over 8.5 Match Shots on Target carry clear +EV margins."
      faqs={[
        {
          q: 'Why bet Team Shots on Target instead of 1X2 when facing a hot goalkeeper?',
          a: 'Even when an elite goalkeeper makes 6+ saves to steal a 0-0 or 1-1 draw, the dominating side’s Team Over 4.5 or 5.5 Shots on Target prop still cashes independently of finishing variance.',
        },
        {
          q: 'Which competitions produce the highest Match Shots on Target averages?',
          a: 'Austrian Bundesliga, Bundesliga, Premier League, and Women’s Super League top-tier fixtures regularly exceed 9.0 combined shots on target.',
        },
      ]}
      relatedLinks={[
        { to: '/anytime-goalscorer-predictions', label: 'Anytime Goalscorer xG' },
        { to: '/player-props-lab', label: 'Player Shots Lab' },
        { to: '/over-under-predictions', label: 'Over/Under 2.5 Goals' },
        { to: '/corners-predictions', label: 'Corners O/U Model' },
        { to: '/pitch-telemetry', label: 'Pitch Shot Telemetry' },
      ]}
    />
  );
}
