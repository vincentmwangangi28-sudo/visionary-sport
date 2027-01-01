import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { LeagueNavigationStrip } from '@/components/LeagueNavigationStrip';
import { MarketQuickStrip } from '@/components/MarketQuickStrip';
import { Button } from '@/components/ui/button';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import {
  computeFixtureMultiMarketMatrix,
  deriveFixtureLambdas,
  poissonPmf,
  type MultiMarketMatrixRow,
} from '@/utils/poissonMultiMarket';
import { Prediction } from '@/types/prediction';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import { Calculator, ArrowRight, Plus, Check, Layers, Share2 } from 'lucide-react';
import { toast } from 'sonner';

export type MarketHubKey =
  | 'btts-no'
  | 'multigoals'
  | 'under-3-5'
  | 'home-win'
  | 'away-win'
  | 'win-and-over-1-5'
  | 'over-0-5'
  | 'dc-under-3-5'
  | 'home-over-1-5'
  | 'win-and-over-2-5'
  | 'away-over-1-5'
  | 'dc-and-btts'
  | 'under-1-5'
  | 'shots-on-target'
  | 'clean-sheet'
  | 'first-half-btts'
  | 'score-draw'
  | 'winning-margin'
  | 'asian-goal-lines'
  | 'first-half-over-0-5'
  | 'first-half-over-1-5'
  | 'team-over-0-5'
  | 'exact-2-3-goals'
  | 'win-either-half'
  | 'second-half-over-1-5'
  | 'first-team-to-score'
  | 'highest-scoring-half'
  | 'goal-in-1-15'
  | 'goal-in-75-90'
  | 'goal-in-both-halves'
  | 'odd-even-goals'
  | 'ah-minus-0-25'
  | 'ah-minus-0-75'
  | 'ah-plus-0-25'
  | 'home-over-2-5'
  | 'winning-margin-1'
  | 'away-under-0-5';

export interface MarketHubFaqItem {
  q: string;
  a: string;
}

export interface MarketHubRelatedLink {
  to: string;
  label: string;
}

export interface MarketPredictionsHubProps {
  marketKey: MarketHubKey;
  canonicalPath: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  eyebrow: string;
  h1: string;
  lead: string;
  aiOverviewQuestion: string;
  aiOverviewAnswer: string;
  faqs: MarketHubFaqItem[];
  relatedLinks: MarketHubRelatedLink[];
}

interface ComputedMarketRow {
  match: Prediction;
  selection: string;
  marketLabel: string;
  probability: number;
  fairOdds: number;
  marketOdds: number;
  edgePct: number;
  lambdaH: number;
  lambdaA: number;
  totalXg: number;
  metricTag: string;
  kickoffLabel: string;
  matchSlug: string;
  matrix: MultiMarketMatrixRow;
}

function computeMarketRow(match: Prediction, marketKey: MarketHubKey): ComputedMarketRow {
  const { lambdaH, lambdaA } = deriveFixtureLambdas(match);
  const totalXg = Number((lambdaH + lambdaA).toFixed(2));
  const matrix = computeFixtureMultiMarketMatrix(match);

  let homeWinProb = 0;
  let drawProb = 0;
  let awayWinProb = 0;
  let bttsYesProb = 0;
  let over05Prob = 0;
  let under35Prob = 0;
  let homeOrDrawUnder35Prob = 0;
  let awayOrDrawUnder35Prob = 0;
  let homeOver15Prob = 0;
  let mg13Prob = 0;
  let mg23Prob = 0;
  let mg24Prob = 0;
  let awayOver15Prob = 0;
  let under15Prob = 0;
  let homeWinOver15Prob = 0;
  let awayWinOver15Prob = 0;
  let homeWinOver25Prob = 0;
  let awayWinOver25Prob = 0;
  let dc1xBttsProb = 0;
  let dcX2BttsProb = 0;

  for (let h = 0; h <= 6; h++) {
    const pH = poissonPmf(lambdaH, h);
    for (let a = 0; a <= 6; a++) {
      const p = pH * poissonPmf(lambdaA, a);
      const total = h + a;
      if (h > a) homeWinProb += p;
      else if (h === a) drawProb += p;
      else awayWinProb += p;

      if (h > 0 && a > 0) bttsYesProb += p;
      if (total >= 1) over05Prob += p;
      if (total <= 1) under15Prob += p;
      if (total <= 3) {
        under35Prob += p;
        if (h >= a) homeOrDrawUnder35Prob += p;
        if (a >= h) awayOrDrawUnder35Prob += p;
      }
      if (h >= 2) homeOver15Prob += p;
      if (a >= 2) awayOver15Prob += p;
      if (total >= 1 && total <= 3) mg13Prob += p;
      if (total >= 2 && total <= 3) mg23Prob += p;
      if (total >= 2 && total <= 4) mg24Prob += p;
      if (h > a && total >= 2) homeWinOver15Prob += p;
      if (a > h && total >= 2) awayWinOver15Prob += p;
      if (h > a && total >= 3) homeWinOver25Prob += p;
      if (a > h && total >= 3) awayWinOver25Prob += p;
      if (h >= a && h > 0 && a > 0) dc1xBttsProb += p;
      if (a >= h && h > 0 && a > 0) dcX2BttsProb += p;
    }
  }

  let selection = '';
  let marketLabel = '';
  let probability = 65;
  let metricTag = '';

  if (marketKey === 'btts-no') {
    probability = Math.round((1 - bttsYesProb) * 100);
    selection = 'BTTS - No (NG)';
    marketLabel = 'BTTS - No';
    metricTag = `Clean Sheet Edge · ${totalXg} xG`;
  } else if (marketKey === 'multigoals') {
    const p13 = Math.round(mg13Prob * 100);
    const p24 = Math.round(mg24Prob * 100);
    const p23 = Math.round(mg23Prob * 100);
    if (p24 >= p13 && p24 >= 58) {
      probability = p24;
      selection = 'Multigoals 2-4';
      metricTag = `2-4 Band · P(2-3): ${p23}%`;
    } else {
      probability = p13;
      selection = 'Multigoals 1-3';
      metricTag = `1-3 Band · P(2-4): ${p24}%`;
    }
    marketLabel = 'Multigoals';
  } else if (marketKey === 'over-0-5') {
    probability = Math.round(over05Prob * 100);
    selection = 'Over 0.5 Goals';
    marketLabel = 'Over 0.5 Goals';
    metricTag = `P(0-0) ${Math.round((1 - over05Prob) * 100)}% · ${totalXg} xG`;
  } else if (marketKey === 'dc-under-3-5') {
    if (awayOrDrawUnder35Prob > homeOrDrawUnder35Prob) {
      probability = Math.round(awayOrDrawUnder35Prob * 100);
      selection = 'X2 & Under 3.5';
      metricTag = `Away/Draw ≤3 Goals · Total ${totalXg} xG`;
    } else {
      probability = Math.round(homeOrDrawUnder35Prob * 100);
      selection = '1X & Under 3.5';
      metricTag = `Home/Draw ≤3 Goals · Total ${totalXg} xG`;
    }
    marketLabel = 'DC & Under 3.5';
  } else if (marketKey === 'home-over-1-5') {
    probability = Math.round(homeOver15Prob * 100);
    selection = `${match.home_team} Over 1.5`;
    marketLabel = 'Home Over 1.5';
    metricTag = `Home λ ${lambdaH.toFixed(2)} xG · 2+ Team Goals`;
  } else if (marketKey === 'under-3-5') {
    probability = Math.round(under35Prob * 100);
    selection = 'Under 3.5 Goals';
    marketLabel = 'Under 3.5 Goals';
    metricTag = `Total xG ${totalXg} · Low Ceiling`;
  } else if (marketKey === 'home-win') {
    probability = Math.round(homeWinProb * 100);
    selection = `${match.home_team} Win (1)`;
    marketLabel = 'Home Win (1)';
    metricTag = `xGD +${(lambdaH - lambdaA).toFixed(2)} · Draw ${Math.round(drawProb * 100)}%`;
  } else if (marketKey === 'away-win') {
    probability = Math.round(awayWinProb * 100);
    selection = `${match.away_team} Win (2)`;
    marketLabel = 'Away Win (2)';
    metricTag = `Away xG ${lambdaA.toFixed(2)} vs ${lambdaH.toFixed(2)}`;
  } else if (marketKey === 'away-over-1-5') {
    probability = Math.round(awayOver15Prob * 100);
    selection = `${match.away_team} Over 1.5`;
    marketLabel = 'Away Over 1.5';
    metricTag = `Away λ ${lambdaA.toFixed(2)} xG · 2+ Visitor Goals`;
  } else if (marketKey === 'under-1-5') {
    probability = Math.round(under15Prob * 100);
    selection = 'Under 1.5 Goals';
    marketLabel = 'Under 1.5 Goals';
    metricTag = `Total λ ${totalXg} xG · 0-0 / 1-0 Lock`;
  } else if (marketKey === 'win-and-over-2-5') {
    if (awayWinOver25Prob > homeWinOver25Prob) {
      probability = Math.round(awayWinOver25Prob * 100);
      selection = `${match.away_team} & Over 2.5`;
      metricTag = `2 + O2.5 · Total ${totalXg} xG`;
    } else {
      probability = Math.round(homeWinOver25Prob * 100);
      selection = `${match.home_team} & Over 2.5`;
      metricTag = `1 + O2.5 · Total ${totalXg} xG`;
    }
    marketLabel = 'Win & Over 2.5';
  } else if (marketKey === 'dc-and-btts') {
    if (dcX2BttsProb > dc1xBttsProb) {
      probability = Math.round(dcX2BttsProb * 100);
      selection = 'X2 & BTTS Yes';
      metricTag = `Away/Draw + GG · BTTS ${Math.round(bttsYesProb * 100)}%`;
    } else {
      probability = Math.round(dc1xBttsProb * 100);
      selection = '1X & BTTS Yes';
      metricTag = `Home/Draw + GG · BTTS ${Math.round(bttsYesProb * 100)}%`;
    }
    marketLabel = 'DC & BTTS';
  } else if (marketKey === 'shots-on-target') {
    const sotLine = matrix.totalExpectedSot >= 8.4 ? 8.5 : 7.5;
    const pSotOver = Math.min(82, Math.max(42, Math.round(52 + (matrix.totalExpectedSot - sotLine) * 14)));
    probability = pSotOver;
    selection = matrix.expectedHomeSot >= matrix.expectedAwaySot + 1.4
      ? `${match.home_team} Over 4.5 SoT`
      : `Match Over ${sotLine} SoT`;
    marketLabel = 'Shots on Target';
    metricTag = `Proj ${matrix.expectedHomeSot}–${matrix.expectedAwaySot} SoT (${matrix.totalExpectedSot} Tot)`;
  } else if (marketKey === 'clean-sheet') {
    if (matrix.cleanSheetAwayProb > matrix.cleanSheetHomeProb) {
      probability = matrix.cleanSheetAwayProb;
      selection = `${match.away_team} Clean Sheet`;
      metricTag = `Home xG ${lambdaH.toFixed(2)} · Shutout Edge`;
    } else {
      probability = matrix.cleanSheetHomeProb;
      selection = `${match.home_team} Clean Sheet`;
      metricTag = `Away xG ${lambdaA.toFixed(2)} · Shutout Edge`;
    }
    marketLabel = 'Clean Sheet';
  } else if (marketKey === 'first-half-btts') {
    probability = matrix.firstHalfBttsProb;
    selection = '1st Half BTTS Yes';
    marketLabel = '1H BTTS (GG)';
    metricTag = `1H λ ${(totalXg * 0.44).toFixed(2)} · Fast Tempo`;
  } else if (marketKey === 'score-draw') {
    probability = matrix.scoreDrawProb;
    selection = 'Score Draw (X & GG)';
    marketLabel = 'Score Draw';
    metricTag = `1-1 / 2-2 Density · Draw ${Math.round(drawProb * 100)}%`;
  } else if (marketKey === 'winning-margin') {
    if (matrix.winMargin2PlusProb >= matrix.winMargin1Prob && (lambdaH - lambdaA > 0.75 || lambdaA - lambdaH > 0.75)) {
      const fav = lambdaH >= lambdaA ? match.home_team : match.away_team;
      probability = matrix.winMargin2PlusProb;
      selection = `${fav} by 2+ Goals`;
      metricTag = `xGD ${Math.abs(lambdaH - lambdaA).toFixed(2)} · Clear Margin`;
    } else {
      probability = matrix.winMargin1Prob;
      selection = 'Winning Margin: 1 Goal';
      metricTag = `Tight Parity · ${totalXg} xG`;
    }
    marketLabel = 'Winning Margin';
  } else if (marketKey === 'asian-goal-lines') {
    if (matrix.asianOver225Prob >= matrix.asianUnder275Prob) {
      probability = matrix.asianOver225Prob;
      selection = 'Asian Over 2.25 Goals';
      metricTag = `Split 2.0 / 2.5 · Total ${totalXg} xG`;
    } else {
      probability = matrix.asianUnder275Prob;
      selection = 'Asian Under 2.75 Goals';
      metricTag = `Split 2.5 / 3.0 · Total ${totalXg} xG`;
    }
    marketLabel = 'Asian Goal Line';
  } else if (marketKey === 'first-half-over-0-5') {
    probability = matrix.firstHalfOver05Prob;
    selection = '1st Half Over 0.5 Goals';
    marketLabel = '1H Over 0.5';
    metricTag = `1H λ ${(totalXg * 0.44).toFixed(2)} · Early Tempo`;
  } else if (marketKey === 'first-half-over-1-5') {
    probability = matrix.firstHalfOver15Prob;
    selection = '1st Half Over 1.5 Goals';
    marketLabel = '1H Over 1.5';
    metricTag = `1H λ ${(totalXg * 0.44).toFixed(2)} · 2+ First-Half Goals`;
  } else if (marketKey === 'second-half-over-1-5') {
    probability = matrix.secondHalfOver15Prob;
    selection = '2nd Half Over 1.5 Goals';
    marketLabel = '2H Over 1.5';
    metricTag = `2H λ ${(totalXg * 0.56).toFixed(2)} · Late-Game Surge`;
  } else if (marketKey === 'team-over-0-5') {
    if (matrix.teamAwayOver05Prob > matrix.teamHomeOver05Prob) {
      probability = matrix.teamAwayOver05Prob;
      selection = `${match.away_team} Over 0.5 Goals`;
      metricTag = `Away λ ${lambdaA.toFixed(2)} · Score 1+ Goal`;
    } else {
      probability = matrix.teamHomeOver05Prob;
      selection = `${match.home_team} Over 0.5 Goals`;
      metricTag = `Home λ ${lambdaH.toFixed(2)} · Score 1+ Goal`;
    }
    marketLabel = 'Team Over 0.5';
  } else if (marketKey === 'exact-2-3-goals') {
    probability = matrix.exact2to3GoalsProb;
    selection = 'Exact 2–3 Total Goals';
    marketLabel = 'Exact 2–3 Goals';
    metricTag = `Narrow Band · Total ${totalXg} xG`;
  } else if (marketKey === 'win-either-half') {
    if (matrix.awayWinEitherHalfProb > matrix.homeWinEitherHalfProb) {
      probability = matrix.awayWinEitherHalfProb;
      selection = `${match.away_team} Win Either Half`;
      metricTag = `2H Share 56% · Away xG ${lambdaA.toFixed(2)}`;
    } else {
      probability = matrix.homeWinEitherHalfProb;
      selection = `${match.home_team} Win Either Half`;
      metricTag = `1H/2H Split · Home xG ${lambdaH.toFixed(2)}`;
    }
    marketLabel = 'Win Either Half';
  } else if (marketKey === 'first-team-to-score') {
    if (matrix.firstTeamAwayProb > matrix.firstTeamHomeProb) {
      probability = matrix.firstTeamAwayProb;
      selection = `${match.away_team} to Score First`;
      metricTag = `1st Goal Share · Away λ ${lambdaA.toFixed(2)}`;
    } else {
      probability = matrix.firstTeamHomeProb;
      selection = `${match.home_team} to Score First`;
      metricTag = `1st Goal Share · Home λ ${lambdaH.toFixed(2)}`;
    }
    marketLabel = '1st Team to Score';
  } else if (marketKey === 'highest-scoring-half') {
    if (matrix.firstHalfHighestProb > matrix.secondHalfHighestProb) {
      probability = matrix.firstHalfHighestProb;
      selection = 'Highest Scoring Half: 1st Half';
      metricTag = `1H λ ${(totalXg * 0.44).toFixed(2)} vs 2H ${(totalXg * 0.56).toFixed(2)}`;
    } else {
      probability = matrix.secondHalfHighestProb;
      selection = 'Highest Scoring Half: 2nd Half';
      metricTag = `2H 56% Intensity · Tie ${matrix.halvesTieProb}%`;
    }
    marketLabel = 'Highest Scoring Half';
  } else if (marketKey === 'goal-in-1-15') {
    probability = matrix.goalFirst15Prob;
    selection = "Goal Scored 1'–15'";
    marketLabel = "Early Goal 1'–15'";
    metricTag = `Fast-Start Rate · ${totalXg} xG`;
  } else if (marketKey === 'goal-in-75-90') {
    probability = matrix.goalLast15Prob;
    selection = "Goal Scored 76'–90+'";
    marketLabel = "Late Goal 76'–90'";
    metricTag = `Late Fatigue Curve · ${totalXg} xG`;
  } else if (marketKey === 'goal-in-both-halves') {
    probability = matrix.goalBothHalvesProb;
    selection = 'Goal in Both Halves (Match)';
    marketLabel = 'Goal Both Halves';
    metricTag = `1H ${(matrix.firstHalfOver05Prob)}% × 2H Surge`;
  } else if (marketKey === 'odd-even-goals') {
    if (matrix.evenGoalsProb >= matrix.oddGoalsProb) {
      probability = matrix.evenGoalsProb;
      selection = 'Total Match Goals: Even';
      metricTag = `Poisson Parity · Odd ${matrix.oddGoalsProb}%`;
    } else {
      probability = matrix.oddGoalsProb;
      selection = 'Total Match Goals: Odd';
      metricTag = `Poisson Parity · Even ${matrix.evenGoalsProb}%`;
    }
    marketLabel = 'Odd / Even Goals';
  } else if (marketKey === 'ah-minus-0-25') {
    if (matrix.ahMinus025AwayProb > matrix.ahMinus025HomeProb) {
      probability = matrix.ahMinus025AwayProb;
      selection = `${match.away_team} -0.25 AH`;
      metricTag = `50% Draw Refund · Away λ ${lambdaA.toFixed(2)}`;
    } else {
      probability = matrix.ahMinus025HomeProb;
      selection = `${match.home_team} -0.25 AH`;
      metricTag = `50% Draw Refund · Home λ ${lambdaH.toFixed(2)}`;
    }
    marketLabel = 'AH -0.25';
  } else if (marketKey === 'ah-minus-0-75') {
    if (matrix.ahMinus075AwayProb > matrix.ahMinus075HomeProb) {
      probability = matrix.ahMinus075AwayProb;
      selection = `${match.away_team} -0.75 AH`;
      metricTag = `2+ Full Win / 1G Half-Win · xGD ${(lambdaA - lambdaH).toFixed(2)}`;
    } else {
      probability = matrix.ahMinus075HomeProb;
      selection = `${match.home_team} -0.75 AH`;
      metricTag = `2+ Full Win / 1G Half-Win · xGD ${(lambdaH - lambdaA).toFixed(2)}`;
    }
    marketLabel = 'AH -0.75';
  } else if (marketKey === 'ah-plus-0-25') {
    if (lambdaH >= lambdaA) {
      probability = matrix.ahPlus025AwayProb;
      selection = `${match.away_team} +0.25 AH`;
      metricTag = `Draw = Half-Win · Draw ${Math.round(drawProb * 100)}%`;
    } else {
      probability = matrix.ahPlus025HomeProb;
      selection = `${match.home_team} +0.25 AH`;
      metricTag = `Draw = Half-Win · Draw ${Math.round(drawProb * 100)}%`;
    }
    marketLabel = 'AH +0.25';
  } else if (marketKey === 'home-over-2-5') {
    probability = matrix.homeOver25Prob;
    selection = `${match.home_team} Over 2.5 Goals`;
    marketLabel = 'Home Over 2.5';
    metricTag = `Home λ ${lambdaH.toFixed(2)} xG · 3+ Team Goals`;
  } else if (marketKey === 'winning-margin-1') {
    probability = matrix.winMargin1Prob;
    selection = 'Winning Margin: Exactly 1 Goal';
    marketLabel = 'Margin 1 Goal';
    metricTag = `Home 1G ${matrix.winMargin1HomeProb}% · Away 1G ${matrix.winMargin1AwayProb}%`;
  } else if (marketKey === 'away-under-0-5') {
    probability = matrix.awayUnder05Prob;
    selection = `${match.away_team} Under 0.5 Goals`;
    marketLabel = 'Away Under 0.5';
    metricTag = `Away λ ${lambdaA.toFixed(2)} xG · Host Clean Sheet`;
  } else {
    if (awayWinOver15Prob > homeWinOver15Prob) {
      probability = Math.round(awayWinOver15Prob * 100);
      selection = `${match.away_team} & Over 1.5`;
      metricTag = `2 + O1.5 · Away xG ${lambdaA.toFixed(2)}`;
    } else {
      probability = Math.round(homeWinOver15Prob * 100);
      selection = `${match.home_team} & Over 1.5`;
      metricTag = `1 + O1.5 · Home xG ${lambdaH.toFixed(2)}`;
    }
    marketLabel = 'Win & Over 1.5';
  }

  const maxProb = marketKey === 'over-0-5' ? 95 : 92;
  const minBound =
    marketKey === 'over-0-5'
      ? 68
      : marketKey === 'first-half-btts' ||
          marketKey === 'score-draw' ||
          marketKey === 'home-over-2-5' ||
          marketKey === 'ah-minus-0-75'
        ? 12
        : marketKey === 'first-half-over-1-5' ||
            marketKey === 'second-half-over-1-5' ||
            marketKey === 'goal-in-1-15' ||
            marketKey === 'goal-in-75-90'
          ? 16
          : marketKey === 'under-1-5' ||
              marketKey === 'win-and-over-2-5' ||
              marketKey === 'dc-and-btts' ||
              marketKey === 'away-over-1-5' ||
              marketKey === 'clean-sheet' ||
              marketKey === 'winning-margin' ||
              marketKey === 'winning-margin-1' ||
              marketKey === 'ah-minus-0-25' ||
              marketKey === 'ah-plus-0-25' ||
              marketKey === 'away-under-0-5' ||
              marketKey === 'win-either-half' ||
              marketKey === 'first-team-to-score' ||
              marketKey === 'highest-scoring-half' ||
              marketKey === 'goal-in-both-halves'
            ? 20
            : 32;
  const clampedProb = Math.min(maxProb, Math.max(minBound, probability));
  const fairOdds = Number((100 / clampedProb).toFixed(2));
  const minOdds = marketKey === 'over-0-5' ? 1.07 : 1.14;
  const marketOdds = Number(Math.max(minOdds, fairOdds * 1.05).toFixed(2));
  const edgePct = Number((((clampedProb / 100) * marketOdds - 1) * 100).toFixed(1));

  const kickoffLabel = match.match_date
    ? new Date(match.match_date).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Upcoming';

  return {
    match,
    selection,
    marketLabel,
    probability: clampedProb,
    fairOdds,
    marketOdds,
    edgePct,
    lambdaH,
    lambdaA,
    totalXg,
    metricTag,
    kickoffLabel,
    matchSlug: match.slug || formatMatchSlug(match.home_team, match.away_team),
    matrix,
  };
}

export const MarketPredictionsHub: React.FC<MarketPredictionsHubProps> = ({
  marketKey,
  canonicalPath,
  seoTitle,
  seoDescription,
  seoKeywords,
  eyebrow,
  h1,
  lead,
  aiOverviewQuestion,
  aiOverviewAnswer,
  faqs,
  relatedLinks,
}) => {
  const { predictions = [], isLoading } = usePredictions(7);
  const { addSelection, addSelections, isSelected } = useBetSlip();
  const [leagueFilter, setLeagueFilter] = useState<string>('All');
  const [minProb, setMinProb] = useState<number>(0);

  const computedRows = useMemo(() => {
    return predictions
      .map((m) => computeMarketRow(m, marketKey))
      .sort((a, b) => b.probability - a.probability);
  }, [predictions, marketKey]);

  const leagueOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of computedRows) {
      const lg = row.match.league || 'International';
      counts.set(lg, (counts.get(lg) || 0) + 1);
    }
    return ['All', ...Array.from(counts.keys()).slice(0, 7)];
  }, [computedRows]);

  const filteredRows = useMemo(() => {
    return computedRows
      .filter((r) => leagueFilter === 'All' || (r.match.league || 'International') === leagueFilter)
      .filter((r) => r.probability >= minProb)
      .slice(0, 20);
  }, [computedRows, leagueFilter, minProb]);

  const top3CombinedOdds = useMemo(() => {
    if (filteredRows.length < 3) return null;
    return (filteredRows[0].marketOdds * filteredRows[1].marketOdds * filteredRows[2].marketOdds).toFixed(2);
  }, [filteredRows]);

  const summaryMetrics = useMemo(() => {
    if (filteredRows.length === 0) {
      return { topProb: 0, topEdge: '0.0', avgXg: '0.00' };
    }
    const topProb = filteredRows[0].probability;
    const topEdge = Math.max(...filteredRows.map((r) => r.edgePct)).toFixed(1);
    const avgXg = (
      filteredRows.reduce((sum, r) => sum + r.totalXg, 0) / filteredRows.length
    ).toFixed(2);
    return { topProb, topEdge, avgXg };
  }, [filteredRows]);

  const handleLoadTop3 = () => {
    if (filteredRows.length === 0) return;
    const top = filteredRows.slice(0, 3);
    addSelections(
      top.map((r) => ({
        matchId: r.match.id,
        match: `${r.match.home_team} vs ${r.match.away_team}`,
        homeTeam: r.match.home_team,
        awayTeam: r.match.away_team,
        league: r.match.league,
        kickoff: r.match.match_date,
        market: r.marketLabel,
        selection: r.selection,
        odds: r.marketOdds,
        confidence: r.probability,
      }))
    );
    toast.success(`Loaded Top ${top.length} ${h1} picks to Bet Slip!`);
  };

  const handleShareMarketHub = async () => {
    const shareUrl = buildCanonicalShareUrl(canonicalPath);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: seoTitle,
          text: lead,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Market analysis link copied to clipboard.');
    } catch {
      toast.info(shareUrl);
    }
  };

  const combinedFaqs = useMemo(() => {
    if (filteredRows.length === 0) return faqs;
    const topPick = filteredRows[0];
    const dynamicItem: MarketHubFaqItem = {
      q: `What does today's live ${h1} slate average?`,
      a: `Across ${filteredRows.length} tracked fixtures, the slate averages ${summaryMetrics.avgXg} total expected goals (xG) per match. The highest-probability projection currently is ${topPick.selection} in ${topPick.match.home_team} vs ${topPick.match.away_team} at ${topPick.probability}% (fair odds ${topPick.fairOdds.toFixed(2)}), with a peak modeled edge of +${summaryMetrics.topEdge}%.`,
    };
    return [...faqs, dynamicItem];
  }, [faqs, filteredRows, h1, summaryMetrics]);

  const faqSchema = useMemo(
    () => ({
      '@type': 'FAQPage',
      mainEntity: combinedFaqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    }),
    [combinedFaqs]
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title={seoTitle}
        description={seoDescription}
        canonical={canonicalPath}
        keywords={seoKeywords}
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: h1, item: canonicalPath },
        ]}
        structuredData={faqSchema}
      />

      <Navbar />
      <LeagueNavigationStrip currentPath={canonicalPath} />
      <MarketQuickStrip />

      <main className="flex-1 container mx-auto max-w-6xl px-4 py-6 pb-20 space-y-6" id="main-content">
        <Breadcrumbs
          items={[
            { label: 'Predictions Hub', href: '/' },
            { label: h1 },
          ]}
        />

        {/* High-Contrast Architectural Header */}
        <header className="rounded-xl border border-border bg-slate-950 text-white p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                {eyebrow}
              </p>
              <h1 data-speakable="true" className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {h1}
              </h1>
              <p data-speakable="true" className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {lead}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={handleLoadTop3}
                disabled={filteredRows.length === 0}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs gap-1.5"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load Top 3{top3CombinedOdds ? ` (${top3CombinedOdds}x)` : ''}</span>
              </Button>
              <Link to="/poisson-calculator">
                <Button
                  size="sm"
                  variant="outline"
                  className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white text-xs gap-1.5"
                >
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Poisson Matrix</span>
                </Button>
              </Link>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleShareMarketHub}
                className="bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white text-xs gap-1.5"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Share</span>
              </Button>
            </div>
          </div>

          {/* Interactive Filter Strip */}
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {leagueOptions.map((lg) => (
                <button
                  key={lg}
                  type="button"
                  onClick={() => setLeagueFilter(lg)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    leagueFilter === lg
                      ? 'bg-emerald-500 text-slate-950 border-emerald-500 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {lg}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {[0, 55, 68].map((threshold) => (
                <button
                  key={threshold}
                  type="button"
                  onClick={() => setMinProb(threshold)}
                  className={`px-2.5 py-1 rounded font-mono text-[11px] border transition-colors cursor-pointer ${
                    minProb === threshold
                      ? 'bg-white text-slate-950 border-white font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {threshold === 0 ? 'All Prob' : `${threshold}%+ Conf`}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Speakable AI Overview Summary Box */}
        <section
          data-speakable="true"
          data-ai-citation-block="true"
          className="rounded-xl border border-border bg-card p-4 space-y-1.5"
        >
          <h2 className="text-sm font-extrabold text-foreground">{aiOverviewQuestion}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{aiOverviewAnswer}</p>
        </section>

        {/* Market KPI Summary Strip (1px hairline dividers, tabular-nums, zero pills) */}
        <section
          aria-label={`${h1} quantitative summary`}
          className="rounded-xl border border-border bg-card grid grid-cols-3 divide-x divide-border"
        >
          <div className="px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Top Model Prob
            </div>
            <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-emerald-800 dark:text-emerald-300 mt-0.5">
              {summaryMetrics.topProb}%
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Peak +EV Edge
            </div>
            <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground mt-0.5">
              +{summaryMetrics.topEdge}%
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Slate Avg Total xG
            </div>
            <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-foreground mt-0.5">
              {summaryMetrics.avgXg}
            </div>
          </div>
        </section>

        {/* Data-Dense Match Table (1px hairline dividers, tabular-nums) */}
        <section aria-label={`${h1} fixture projections`} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-muted/30">
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-foreground">
              Live Bivariate Poisson Slate ({filteredRows.length} Fixtures)
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
              Prob % · Fair Odds · +EV Edge
            </span>
          </div>

          {isLoading && filteredRows.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Computing Bivariate Poisson probabilities across upcoming fixtures...
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                No fixtures matched your active filter threshold right now.
              </p>
              <Button size="sm" variant="outline" onClick={() => { setLeagueFilter('All'); setMinProb(0); }}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredRows.map((row, idx) => {
                const selected = isSelected(row.match.id, row.selection);
                return (
                  <React.Fragment key={row.match.id}>
                    <div
                      className="p-4 space-y-3 hover:bg-muted/20 transition-colors"
                    >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
                          <span className="font-semibold text-foreground">{row.match.league}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{row.kickoffLabel}</span>
                        </div>
                        <Link
                          to={`/predict/${row.matchSlug}`}
                          className="text-sm sm:text-base font-bold text-foreground hover:text-primary transition-colors block truncate"
                        >
                          {row.match.home_team} vs {row.match.away_team}
                        </Link>
                        <div className="text-[11px] font-mono text-muted-foreground tabular-nums">
                          xG: {row.lambdaH.toFixed(2)} – {row.lambdaA.toFixed(2)} · {row.metricTag}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right font-mono tabular-nums">
                          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            {row.selection}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {row.probability}% · Odds {row.marketOdds.toFixed(2)} ·{' '}
                            <span className="text-emerald-800 dark:text-emerald-300 font-semibold">
                              +{row.edgePct}% EV
                            </span>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant={selected ? 'default' : 'outline'}
                          onClick={() => {
                            addSelection({
                              matchId: row.match.id,
                              match: `${row.match.home_team} vs ${row.match.away_team}`,
                              homeTeam: row.match.home_team,
                              awayTeam: row.match.away_team,
                              league: row.match.league,
                              kickoff: row.match.match_date,
                              market: row.marketLabel,
                              selection: row.selection,
                              odds: row.marketOdds,
                              confidence: row.probability,
                            });
                            toast.success(`Added ${row.selection} (${row.match.home_team} vs ${row.match.away_team})`);
                          }}
                          className="text-xs font-semibold gap-1 shrink-0"
                        >
                          {selected ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                          <span>{selected ? 'Added' : 'Add Pick'}</span>
                        </Button>
                      </div>
                    </div>

                    {/* Inline Bivariate Poisson Multi-Market Strip */}
                    <div
                      data-testid="market-row-multimarket-strip"
                      className="rounded-lg border border-border bg-muted/20 grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-border font-mono tabular-nums text-[11px]"
                    >
                      <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-sans">1X2 Peak</span>
                        <span className="font-bold text-foreground">
                          {row.matrix.peak1X2Label} · {row.matrix.peak1X2Prob}%
                        </span>
                      </div>
                      <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-sans">O/U 2.5</span>
                        <span className="font-bold text-foreground">
                          {row.matrix.over25Prob >= 53 ? `O2.5 ${row.matrix.over25Prob}%` : `U2.5 ${row.matrix.under25Prob}%`}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-sans">BTTS</span>
                        <span className="font-bold text-foreground">
                          {row.matrix.bttsYesProb >= 53 ? `GG ${row.matrix.bttsYesProb}%` : `NG ${row.matrix.bttsNoProb}%`}
                        </span>
                      </div>
                      <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-sans">Double Chance</span>
                        <span className="font-bold text-foreground">
                          {row.matrix.dcBestSelection} · {row.matrix.dcBestProb}%
                        </span>
                      </div>
                    </div>
                    </div>
                    {(idx === 2 || idx === 8 || idx === 14) && idx < filteredRows.length - 1 && (
                      <AdBannerInFeed feedStyle="compact" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </section>

        {/* Cross-Cluster Links */}
        <section className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Related Quantitative Markets &amp; Tools
              </h2>
              <Link to="/directory" className="text-xs font-semibold text-primary hover:underline">
                Full Leagues &amp; Markets Directory →
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {relatedLinks.map((lnk) => (
                <Link
                  key={lnk.to}
                  to={lnk.to}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:border-primary/50 text-xs font-semibold transition-colors"
                >
                  <span>{lnk.label}</span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                </Link>
              ))}
              <Link
                to="/odds-converter"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:border-primary/50 text-xs font-semibold transition-colors"
              >
                <span>Odds Converter</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
              </Link>
              <Link
                to="/margin-calculator"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:border-primary/50 text-xs font-semibold transition-colors"
              >
                <span>Margin Calculator</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
              </Link>
              <Link
                to="/match-centre"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:border-primary/50 text-xs font-semibold transition-colors"
              >
                <span>Match Analytics Workbench</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
              </Link>
            </div>
            <div className="pt-2 border-t border-border/60 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Top League Hubs:</span>
              <Link to="/premier-league-predictions" className="hover:text-primary transition-colors">Premier League</Link>
              <Link to="/champions-league-predictions" className="hover:text-primary transition-colors">Champions League</Link>
              <Link to="/la-liga-predictions" className="hover:text-primary transition-colors">La Liga</Link>
              <Link to="/serie-a-predictions" className="hover:text-primary transition-colors">Serie A</Link>
              <Link to="/bundesliga-predictions" className="hover:text-primary transition-colors">Bundesliga</Link>
              <Link to="/eredivisie-predictions" className="hover:text-primary transition-colors">Eredivisie</Link>
              <Link to="/kpl-predictions" className="hover:text-primary transition-colors">KPL</Link>
            </div>
          </div>
          <AdBannerCardFooter />
        </section>

        {/* FAQ Grid */}
        <section className="pt-2 space-y-3">
          <h2 className="text-lg font-extrabold tracking-tight">{h1} — FAQ</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {combinedFaqs.map((faq) => (
              <div key={faq.q} className="rounded-xl border border-border bg-card p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-foreground">{faq.q}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
