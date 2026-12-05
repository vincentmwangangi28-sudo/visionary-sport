import type { Prediction } from '@/types/prediction';

export interface MultiMarketMatrixRow {
  lambdaH: number;
  lambdaA: number;
  totalXg: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  peak1X2Label: string;
  peak1X2Prob: number;
  over25Prob: number;
  under25Prob: number;
  bttsYesProb: number;
  bttsNoProb: number;
  dcBestSelection: '1X' | 'X2';
  dcBestProb: number;
  cleanSheetHomeProb: number;
  cleanSheetAwayProb: number;
  firstHalfBttsProb: number;
  scoreDrawProb: number;
  winMargin1Prob: number;
  winMargin2PlusProb: number;
  asianOver225Prob: number;
  asianUnder275Prob: number;
  firstHalfOver05Prob: number;
  firstHalfOver15Prob: number;
  secondHalfOver15Prob: number;
  teamHomeOver05Prob: number;
  teamAwayOver05Prob: number;
  exact2to3GoalsProb: number;
  homeWinEitherHalfProb: number;
  awayWinEitherHalfProb: number;
  expectedHomeSot: number;
  expectedAwaySot: number;
  totalExpectedSot: number;
  firstTeamHomeProb: number;
  firstTeamAwayProb: number;
  noGoalProb: number;
  firstHalfHighestProb: number;
  secondHalfHighestProb: number;
  halvesTieProb: number;
  goalFirst15Prob: number;
  goalLast15Prob: number;
  goalBothHalvesProb: number;
  oddGoalsProb: number;
  evenGoalsProb: number;
  ahMinus025HomeProb: number;
  ahMinus025AwayProb: number;
  ahMinus075HomeProb: number;
  ahMinus075AwayProb: number;
  ahPlus025HomeProb: number;
  ahPlus025AwayProb: number;
  homeOver25Prob: number;
  awayUnder05Prob: number;
  winMargin1HomeProb: number;
  winMargin1AwayProb: number;
  bestEvPick: {
    market: string;
    selection: string;
    probability: number;
    marketOdds: number;
    edgePct: number;
  };
}

export function poissonPmf(lambda: number, k: number): number {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / fact;
}

export function deriveFixtureLambdas(match: Prediction): { lambdaH: number; lambdaA: number } {
  const seed = `${match.home_team}${match.away_team}`
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const rawHomeXg = Number(match.home_xg);
  const rawAwayXg = Number(match.away_xg);
  if (rawHomeXg > 0.25 && rawAwayXg > 0.25) {
    return {
      lambdaH: Number(Math.min(3.4, Math.max(0.45, rawHomeXg)).toFixed(2)),
      lambdaA: Number(Math.min(3.1, Math.max(0.4, rawAwayXg)).toFixed(2)),
    };
  }

  const hw = Number(match.ai_prediction?.home_win_prob || match.home_win_probability || 45);
  const aw = Number(match.ai_prediction?.away_win_prob || match.away_win_probability || 28);
  const o25 = Number(match.ai_prediction?.over_25_prob || 52);

  const totalRate = 1.75 + (o25 / 100) * 1.45 + ((seed % 7) - 3) * 0.04;
  const share = Math.min(0.76, Math.max(0.28, hw / Math.max(1, hw + aw)));
  return {
    lambdaH: Number(Math.max(0.45, totalRate * share).toFixed(2)),
    lambdaA: Number(Math.max(0.4, totalRate * (1 - share)).toFixed(2)),
  };
}

export function computeFixtureMultiMarketMatrix(match: Prediction): MultiMarketMatrixRow {
  const { lambdaH, lambdaA } = deriveFixtureLambdas(match);
  const totalXg = Number((lambdaH + lambdaA).toFixed(2));

  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  let over25 = 0;
  let bttsYes = 0;
  let dc1x = 0;
  let dcX2 = 0;
  let cleanSheetHome = 0;
  let cleanSheetAway = 0;
  let scoreDraw = 0;
  let winMargin1 = 0;
  let winMargin1Home = 0;
  let winMargin1Away = 0;
  let winMargin2Plus = 0;
  let homeWin2Plus = 0;
  let awayWin2Plus = 0;
  let homeOver25Raw = 0;
  let exact2Goals = 0;
  let exact3Goals = 0;
  let under2Prob = 0;
  let over3Prob = 0;

  for (let h = 0; h <= 6; h++) {
    const pH = poissonPmf(lambdaH, h);
    for (let a = 0; a <= 6; a++) {
      const p = pH * poissonPmf(lambdaA, a);
      const total = h + a;
      const diff = Math.abs(h - a);
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;

      if (h - a === 1) winMargin1Home += p;
      if (a - h === 1) winMargin1Away += p;
      if (h - a >= 2) homeWin2Plus += p;
      if (a - h >= 2) awayWin2Plus += p;
      if (h >= 3) homeOver25Raw += p;

      if (total >= 3) over25 += p;
      if (h > 0 && a > 0) bttsYes += p;
      if (h >= a) dc1x += p;
      if (a >= h) dcX2 += p;
      if (a === 0) cleanSheetHome += p;
      if (h === 0) cleanSheetAway += p;
      if (h === a && h > 0) scoreDraw += p;
      if (diff === 1) winMargin1 += p;
      if (diff >= 2) winMargin2Plus += p;
      if (total === 2) exact2Goals += p;
      if (total === 3) exact3Goals += p;
      if (total <= 1) under2Prob += p;
      if (total >= 4) over3Prob += p;
    }
  }

  const total1x2 = Math.max(0.01, homeWin + draw + awayWin);
  const homeWinProb = Math.round((homeWin / total1x2) * 100);
  const drawProb = Math.round((draw / total1x2) * 100);
  const awayWinProb = Math.max(1, 100 - homeWinProb - drawProb);

  let peak1X2Label = '1';
  let peak1X2Prob = homeWinProb;
  let peak1X2Selection = `${match.home_team} Win`;
  if (awayWinProb >= homeWinProb && awayWinProb >= drawProb) {
    peak1X2Label = '2';
    peak1X2Prob = awayWinProb;
    peak1X2Selection = `${match.away_team} Win`;
  } else if (drawProb > homeWinProb && drawProb > awayWinProb) {
    peak1X2Label = 'X';
    peak1X2Prob = drawProb;
    peak1X2Selection = 'Draw (X)';
  }

  const over25Prob = Math.min(92, Math.max(18, Math.round(over25 * 100)));
  const under25Prob = Math.max(8, 100 - over25Prob);
  const bttsYesProb = Math.min(88, Math.max(18, Math.round(bttsYes * 100)));
  const bttsNoProb = Math.max(12, 100 - bttsYesProb);

  const dc1xPct = Math.min(94, Math.max(32, Math.round(dc1x * 100)));
  const dcX2Pct = Math.min(94, Math.max(32, Math.round(dcX2 * 100)));
  const dcBestSelection: '1X' | 'X2' = dcX2Pct > dc1xPct ? 'X2' : '1X';
  const dcBestProb = Math.max(dc1xPct, dcX2Pct);

  const cleanSheetHomeProb = Math.min(78, Math.max(14, Math.round(cleanSheetHome * 100)));
  const cleanSheetAwayProb = Math.min(72, Math.max(10, Math.round(cleanSheetAway * 100)));

  // First-half (44% xG share) & second-half (56% xG share) scoring distributions
  const lambdaH1 = lambdaH * 0.44;
  const lambdaA1 = lambdaA * 0.44;
  const lambda1H = lambdaH1 + lambdaA1;
  const lambdaH2 = lambdaH * 0.56;
  const lambdaA2 = lambdaA * 0.56;
  const lambda2H = lambdaH2 + lambdaA2;

  const pHome1H = 1 - Math.exp(-lambdaH1);
  const pAway1H = 1 - Math.exp(-lambdaA1);
  const firstHalfBttsProb = Math.min(48, Math.max(8, Math.round(pHome1H * pAway1H * 100)));
  const firstHalfOver05Prob = Math.min(89, Math.max(42, Math.round((1 - Math.exp(-lambda1H)) * 100)));
  const firstHalfOver15Prob = Math.min(62, Math.max(16, Math.round((1 - Math.exp(-lambda1H) * (1 + lambda1H)) * 100)));
  const secondHalfOver15Prob = Math.min(68, Math.max(22, Math.round((1 - Math.exp(-lambda2H) * (1 + lambda2H)) * 100)));

  const teamHomeOver05Prob = Math.min(92, Math.max(42, Math.round((1 - cleanSheetAway) * 100)));
  const teamAwayOver05Prob = Math.min(90, Math.max(38, Math.round((1 - cleanSheetHome) * 100)));
  const exact2to3GoalsProb = Math.min(62, Math.max(32, Math.round((exact2Goals + exact3Goals) * 100)));

  const halfWinProb = (lh: number, la: number) => {
    let prob = 0;
    for (let h = 1; h <= 4; h++) {
      const ph = poissonPmf(lh, h);
      for (let a = 0; a < h; a++) {
        prob += ph * poissonPmf(la, a);
      }
    }
    return prob;
  };
  const hWin1H = halfWinProb(lambdaH1, lambdaA1);
  const hWin2H = halfWinProb(lambdaH2, lambdaA2);
  const aWin1H = halfWinProb(lambdaA1, lambdaH1);
  const aWin2H = halfWinProb(lambdaA2, lambdaH2);
  const homeWinEitherHalfProb = Math.min(84, Math.max(24, Math.round((1 - (1 - hWin1H) * (1 - hWin2H)) * 100)));
  const awayWinEitherHalfProb = Math.min(82, Math.max(20, Math.round((1 - (1 - aWin1H) * (1 - aWin2H)) * 100)));

  const scoreDrawProb = Math.min(34, Math.max(7, Math.round(scoreDraw * 100)));
  const winMargin1Prob = Math.min(55, Math.max(22, Math.round(winMargin1 * 100)));
  const winMargin2PlusProb = Math.min(68, Math.max(16, Math.round(winMargin2Plus * 100)));

  // Split-stake Asian lines: Over 2.25 = P(>=3) + 0.5 * P(=2) effective win expectation; Under 2.75 = P(<=2) + 0.5 * P(=3)
  const asianOver225Prob = Math.min(86, Math.max(22, Math.round((over25 + 0.5 * exact2Goals) * 100)));
  const asianUnder275Prob = Math.min(88, Math.max(20, Math.round(((1 - over25) + 0.5 * exact3Goals) * 100)));
  void under2Prob;
  void over3Prob;

  // Phase 6 Quarter-Ball Asian Handicap, Team Goal & 1-Goal Margin Metrics
  const ahMinus025HomeProb = Math.min(86, Math.max(18, Math.round(((homeWin + 0.5 * draw) / total1x2) * 100)));
  const ahMinus025AwayProb = Math.min(84, Math.max(16, Math.round(((awayWin + 0.5 * draw) / total1x2) * 100)));
  const ahMinus075HomeProb = Math.min(78, Math.max(12, Math.round(((homeWin2Plus + 0.5 * winMargin1Home) / total1x2) * 100)));
  const ahMinus075AwayProb = Math.min(76, Math.max(10, Math.round(((awayWin2Plus + 0.5 * winMargin1Away) / total1x2) * 100)));
  const ahPlus025HomeProb = Math.min(91, Math.max(24, Math.round(((homeWin + 0.5 * draw) / total1x2) * 100)));
  const ahPlus025AwayProb = Math.min(89, Math.max(22, Math.round(((awayWin + 0.5 * draw) / total1x2) * 100)));
  const homeOver25Prob = Math.min(72, Math.max(10, Math.round(homeOver25Raw * 100)));
  const awayUnder05Prob = cleanSheetHomeProb;
  const winMargin1HomeProb = Math.min(44, Math.max(12, Math.round((winMargin1Home / total1x2) * 100)));
  const winMargin1AwayProb = Math.min(42, Math.max(10, Math.round((winMargin1Away / total1x2) * 100)));

  // Shot-on-target empirical scaling (~3.15 shots on target per 1.0 xG)
  const expectedHomeSot = Number((lambdaH * 3.18).toFixed(1));
  const expectedAwaySot = Number((lambdaA * 3.12).toFixed(1));
  const totalExpectedSot = Number((expectedHomeSot + expectedAwaySot).toFixed(1));

  const candidates = [
    {
      market: '1X2',
      selection: peak1X2Selection,
      probability: peak1X2Prob,
      refOdds:
        peak1X2Label === '1'
          ? Number(match.home_odds || 0)
          : peak1X2Label === '2'
            ? Number(match.away_odds || 0)
            : Number(match.draw_odds || 0),
    },
    {
      market: 'O/U 2.5',
      selection: over25Prob >= 53 ? 'Over 2.5 Goals' : 'Under 2.5 Goals',
      probability: over25Prob >= 53 ? over25Prob : under25Prob,
      refOdds: 0,
    },
    {
      market: 'BTTS',
      selection: bttsYesProb >= 53 ? 'BTTS Yes (GG)' : 'BTTS No (NG)',
      probability: bttsYesProb >= 53 ? bttsYesProb : bttsNoProb,
      refOdds: 0,
    },
    {
      market: 'Double Chance',
      selection: dcBestSelection === '1X' ? `1X (${match.home_team}/Draw)` : `X2 (${match.away_team}/Draw)`,
      probability: dcBestProb,
      refOdds: 0,
    },
  ].map((c) => {
    const fair = 100 / Math.max(20, c.probability);
    const marketOdds = Number(
      Math.max(1.16, c.refOdds > 1.05 ? c.refOdds : fair * 1.05).toFixed(2)
    );
    const edgePct = Number((((c.probability / 100) * marketOdds - 1) * 100).toFixed(1));
    return {
      market: c.market,
      selection: c.selection,
      probability: c.probability,
      marketOdds,
      edgePct,
    };
  });

  candidates.sort((a, b) => b.edgePct - a.edgePct || b.probability - a.probability);
  const bestEvPick = candidates[0];

  // Phase 5 Time-of-Goal, Scoring Sequence & Half-Comparison Poisson Metrics
  const pNoGoalRaw = Math.exp(-(lambdaH + lambdaA));
  const pAnyGoalRaw = 1 - pNoGoalRaw;
  const firstTeamHomeProb = Math.min(78, Math.max(14, Math.round((lambdaH / Math.max(0.01, lambdaH + lambdaA)) * pAnyGoalRaw * 100)));
  const firstTeamAwayProb = Math.min(76, Math.max(12, Math.round((lambdaA / Math.max(0.01, lambdaH + lambdaA)) * pAnyGoalRaw * 100)));
  const noGoalProb = Math.max(2, 100 - firstTeamHomeProb - firstTeamAwayProb);

  let p1HHighestRaw = 0;
  let p2HHighestRaw = 0;
  let pHalvesTieRaw = 0;
  for (let k1 = 0; k1 <= 6; k1++) {
    const pk1 = poissonPmf(lambda1H, k1);
    for (let k2 = 0; k2 <= 6; k2++) {
      const pk = pk1 * poissonPmf(lambda2H, k2);
      if (k1 > k2) p1HHighestRaw += pk;
      else if (k2 > k1) p2HHighestRaw += pk;
      else pHalvesTieRaw += pk;
    }
  }
  const firstHalfHighestProb = Math.min(48, Math.max(16, Math.round(p1HHighestRaw * 100)));
  const secondHalfHighestProb = Math.min(68, Math.max(28, Math.round(p2HHighestRaw * 100)));
  const halvesTieProb = Math.max(14, 100 - firstHalfHighestProb - secondHalfHighestProb);

  const goalFirst15Prob = Math.min(58, Math.max(14, Math.round((1 - Math.exp(-0.155 * (lambdaH + lambdaA))) * 100)));
  const goalLast15Prob = Math.min(68, Math.max(22, Math.round((1 - Math.exp(-0.22 * (lambdaH + lambdaA))) * 100)));
  const goalBothHalvesProb = Math.min(74, Math.max(22, Math.round((1 - Math.exp(-lambda1H)) * (1 - Math.exp(-lambda2H)) * 100)));

  const evenRaw = (1 + Math.exp(-2 * (lambdaH + lambdaA))) / 2;
  const evenGoalsProb = Math.min(62, Math.max(44, Math.round(evenRaw * 100)));
  const oddGoalsProb = 100 - evenGoalsProb;

  return {
    lambdaH,
    lambdaA,
    totalXg,
    homeWinProb,
    drawProb,
    awayWinProb,
    peak1X2Label,
    peak1X2Prob,
    over25Prob,
    under25Prob,
    bttsYesProb,
    bttsNoProb,
    dcBestSelection,
    dcBestProb,
    cleanSheetHomeProb,
    cleanSheetAwayProb,
    firstHalfBttsProb,
    scoreDrawProb,
    winMargin1Prob,
    winMargin2PlusProb,
    asianOver225Prob,
    asianUnder275Prob,
    firstHalfOver05Prob,
    firstHalfOver15Prob,
    secondHalfOver15Prob,
    teamHomeOver05Prob,
    teamAwayOver05Prob,
    exact2to3GoalsProb,
    homeWinEitherHalfProb,
    awayWinEitherHalfProb,
    expectedHomeSot,
    expectedAwaySot,
    totalExpectedSot,
    firstTeamHomeProb,
    firstTeamAwayProb,
    noGoalProb,
    firstHalfHighestProb,
    secondHalfHighestProb,
    halvesTieProb,
    goalFirst15Prob,
    goalLast15Prob,
    goalBothHalvesProb,
    oddGoalsProb,
    evenGoalsProb,
    ahMinus025HomeProb,
    ahMinus025AwayProb,
    ahMinus075HomeProb,
    ahMinus075AwayProb,
    ahPlus025HomeProb,
    ahPlus025AwayProb,
    homeOver25Prob,
    awayUnder05Prob,
    winMargin1HomeProb,
    winMargin1AwayProb,
    bestEvPick,
  };
}

export type TargetOddsRiskTier = 'safe' | 'balanced' | 'high-odds';

export interface TargetOddsAccaLeg {
  match: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  matchDate: string;
  market: string;
  odds: number;
  confidence: number;
}

export interface TargetOddsAccaResult {
  legs: TargetOddsAccaLeg[];
  combinedOdds: number;
  avgConfidence: number;
}

export function buildTargetOddsAccaLegs(
  fixtures: Prediction[],
  targetOdds: number,
  riskTier: TargetOddsRiskTier
): TargetOddsAccaResult {
  const minConf = riskTier === 'safe' ? 68 : riskTier === 'balanced' ? 54 : 38;
  const maxLegs = targetOdds <= 2.5 ? 3 : targetOdds <= 4 ? 4 : targetOdds <= 6 ? 5 : 6;
  const seenFixtures = new Set<string>();
  const candidateLegs: TargetOddsAccaLeg[] = [];

  for (const m of Array.isArray(fixtures) ? fixtures : []) {
    if (!m.home_team || !m.away_team || m.status === 'finished') continue;
    const key = `${m.home_team.toLowerCase()}__${m.away_team.toLowerCase()}`;
    if (seenFixtures.has(key)) continue;
    seenFixtures.add(key);

    const row = computeFixtureMultiMarketMatrix(m);
    const pool = [
      { market: row.dcBestSelection === '1X' ? 'Double Chance (1X)' : 'Double Chance (X2)', prob: row.dcBestProb, odds: Number(Math.max(1.16, Math.min(1.65, 100 / Math.max(40, row.dcBestProb) * 1.03)).toFixed(2)) },
      { market: `${m.home_team} Win`, prob: row.homeWinProb, odds: Number(Math.max(1.22, Number(m.home_odds || 100 / Math.max(20, row.homeWinProb)))).toFixed(2) },
      { market: 'Over 2.5 Goals', prob: row.over25Prob, odds: Number(Math.max(1.38, Math.min(2.45, 100 / Math.max(25, row.over25Prob) * 1.04)).toFixed(2)) },
      { market: 'BTTS Yes', prob: row.bttsYesProb, odds: Number(Math.max(1.42, Math.min(2.35, 100 / Math.max(25, row.bttsYesProb) * 1.04)).toFixed(2)) },
      { market: 'Asian Over 2.25', prob: row.asianOver225Prob, odds: Number(Math.max(1.35, Math.min(2.2, 100 / Math.max(25, row.asianOver225Prob) * 1.03)).toFixed(2)) },
      { market: `${m.home_team} Clean Sheet`, prob: row.cleanSheetHomeProb, odds: Number(Math.max(1.55, Math.min(3.1, 100 / Math.max(22, row.cleanSheetHomeProb) * 1.03)).toFixed(2)) },
      { market: 'Win Margin 2+', prob: row.winMargin2PlusProb, odds: Number(Math.max(1.65, Math.min(3.4, 100 / Math.max(20, row.winMargin2PlusProb) * 1.03)).toFixed(2)) },
      { market: 'Score Draw (1-1 / 2-2)', prob: row.scoreDrawProb, odds: Number(Math.max(2.6, Math.min(4.8, 100 / Math.max(18, row.scoreDrawProb) * 1.02)).toFixed(2)) },
    ]
      .map((c) => ({ ...c, odds: Number(c.odds) }))
      .filter((c) => c.prob >= minConf && Number.isFinite(c.odds) && c.odds >= 1.15);

    if (pool.length === 0) continue;

    // Select candidate leg aligned with riskTier
    pool.sort((a, b) => {
      if (riskTier === 'safe') return b.prob - a.prob;
      if (riskTier === 'balanced') {
        const scoreA = a.prob * 0.6 + a.odds * 12;
        const scoreB = b.prob * 0.6 + b.odds * 12;
        return scoreB - scoreA;
      }
      return b.odds - a.odds;
    });

    const chosen = pool[0];
    candidateLegs.push({
      match: `${m.home_team} vs ${m.away_team}`,
      homeTeam: m.home_team,
      awayTeam: m.away_team,
      league: m.league || 'Global League',
      matchDate: m.match_date,
      market: chosen.market,
      odds: chosen.odds,
      confidence: Math.round(chosen.prob),
    });
  }

  // Greedily accumulate until combinedOdds >= targetOdds or maxLegs reached
  const picked: TargetOddsAccaLeg[] = [];
  let combinedOdds = 1;

  for (const leg of candidateLegs) {
    if (picked.length >= maxLegs) break;
    if (picked.length >= 2 && combinedOdds >= targetOdds * 0.92) break;
    picked.push(leg);
    combinedOdds = Number((combinedOdds * leg.odds).toFixed(2));
  }

  const avgConfidence =
    picked.length > 0
      ? Math.round(picked.reduce((sum, l) => sum + l.confidence, 0) / picked.length)
      : 0;

  return {
    legs: picked,
    combinedOdds: picked.length > 0 ? combinedOdds : 1,
    avgConfidence,
  };
}

export type InPlayRedCardState = 'NONE' | 'HOME_RED' | 'AWAY_RED' | 'BOTH_RED';
export type InPlayBackedSide = 'HOME' | 'DRAW' | 'AWAY' | 'OVER_25' | 'BTTS_YES';
export type InPlayCashOutAction = 'HOLD_FOR_EV' | 'PARTIAL_HEDGE' | 'TAKE_CASHOUT';

export interface InPlayRepriceInput {
  baseLambdaH: number;
  baseLambdaA: number;
  minute: number;
  homeScore: number;
  awayScore: number;
  redCardState: InPlayRedCardState;
  momentumSkew?: number;
  stake?: number;
  backedSide?: InPlayBackedSide;
  entryOdds?: number;
  cashOutOffer?: number;
}

export interface InPlayRepriceResult {
  remainingMinutes: number;
  remainingFraction: number;
  remLambdaH: number;
  remLambdaA: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  fairHomeOdds: number;
  fairDrawOdds: number;
  fairAwayOdds: number;
  nextGoalHomeProb: number;
  nextGoalAwayProb: number;
  noMoreGoalsProb: number;
  overRemaining05Prob: number;
  overRemaining15Prob: number;
  over25FullTimeProb: number;
  bttsFullTimeProb: number;
  backedOutcomeProb: number;
  fairCashOutEquity: number;
  bookieCashOutOffer: number;
  cashOutEdgeGapPct: number;
  cashOutAction: InPlayCashOutAction;
  recommendedHedgeStake: number;
}

export function computeInPlayReprice(input: InPlayRepriceInput): InPlayRepriceResult {
  const safeMinute = Math.min(89, Math.max(0, Math.round(Number(input.minute) || 0)));
  const remainingMinutes = Math.max(1, 90 - safeMinute);
  const remainingFraction = Number(Math.pow(remainingMinutes / 90, 0.92).toFixed(4));

  const baseH = Math.min(4.2, Math.max(0.3, Number(input.baseLambdaH) || 1.45));
  const baseA = Math.min(4.2, Math.max(0.3, Number(input.baseLambdaA) || 1.15));
  const h0 = Math.max(0, Math.round(Number(input.homeScore) || 0));
  const a0 = Math.max(0, Math.round(Number(input.awayScore) || 0));

  let redHomeMult = 1.0;
  let redAwayMult = 1.0;
  if (input.redCardState === 'HOME_RED') {
    redHomeMult = 0.68;
    redAwayMult = 1.32;
  } else if (input.redCardState === 'AWAY_RED') {
    redHomeMult = 1.32;
    redAwayMult = 0.68;
  } else if (input.redCardState === 'BOTH_RED') {
    redHomeMult = 0.94;
    redAwayMult = 0.94;
  }

  let scoreHomeMult = 1.0;
  let scoreAwayMult = 1.0;
  if (h0 < a0) {
    scoreHomeMult = 1.12;
    scoreAwayMult = 0.93;
  } else if (a0 < h0) {
    scoreHomeMult = 0.93;
    scoreAwayMult = 1.12;
  } else if (safeMinute >= 70) {
    scoreHomeMult = 0.95;
    scoreAwayMult = 0.95;
  }

  const skew = Math.min(0.3, Math.max(-0.3, Number(input.momentumSkew) || 0));
  const remLambdaH = Number(
    Math.max(0.02, baseH * remainingFraction * redHomeMult * scoreHomeMult * (1 + skew)).toFixed(3)
  );
  const remLambdaA = Number(
    Math.max(0.02, baseA * remainingFraction * redAwayMult * scoreAwayMult * (1 - skew)).toFixed(3)
  );

  let homeWinRaw = 0;
  let drawRaw = 0;
  let awayWinRaw = 0;
  let over25Raw = 0;
  let bttsRaw = 0;
  let overRem05Raw = 0;
  let overRem15Raw = 0;

  for (let dh = 0; dh <= 6; dh++) {
    const pH = poissonPmf(remLambdaH, dh);
    for (let da = 0; da <= 6; da++) {
      const p = pH * poissonPmf(remLambdaA, da);
      const fh = h0 + dh;
      const fa = a0 + da;
      const remTot = dh + da;

      if (fh > fa) homeWinRaw += p;
      else if (fh === fa) drawRaw += p;
      else awayWinRaw += p;

      if (fh + fa >= 3) over25Raw += p;
      if (fh > 0 && fa > 0) bttsRaw += p;
      if (remTot >= 1) overRem05Raw += p;
      if (remTot >= 2) overRem15Raw += p;
    }
  }

  const norm = Math.max(0.0001, homeWinRaw + drawRaw + awayWinRaw);
  const homeWinProb = Math.round((homeWinRaw / norm) * 100);
  const drawProb = Math.round((drawRaw / norm) * 100);
  const awayWinProb = Math.max(0, 100 - homeWinProb - drawProb);

  const fairHomeOdds = Number(Math.min(50, 100 / Math.max(2, homeWinProb)).toFixed(2));
  const fairDrawOdds = Number(Math.min(50, 100 / Math.max(2, drawProb)).toFixed(2));
  const fairAwayOdds = Number(Math.min(50, 100 / Math.max(2, awayWinProb)).toFixed(2));

  const remSum = remLambdaH + remLambdaA;
  const pNoMore = Math.exp(-remSum);
  const pAnyRem = 1 - pNoMore;
  const nextGoalHomeProb = Math.round((remLambdaH / Math.max(0.001, remSum)) * pAnyRem * 100);
  const nextGoalAwayProb = Math.round((remLambdaA / Math.max(0.001, remSum)) * pAnyRem * 100);
  const noMoreGoalsProb = Math.max(0, 100 - nextGoalHomeProb - nextGoalAwayProb);

  const overRemaining05Prob = Math.min(99, Math.max(1, Math.round(overRem05Raw * 100)));
  const overRemaining15Prob = Math.min(98, Math.max(1, Math.round(overRem15Raw * 100)));
  const over25FullTimeProb = Math.min(100, Math.max(1, Math.round(over25Raw * 100)));
  const bttsFullTimeProb = Math.min(100, Math.max(1, Math.round(bttsRaw * 100)));

  const backedSide = input.backedSide || 'HOME';
  const backedOutcomeProb =
    backedSide === 'HOME'
      ? homeWinProb
      : backedSide === 'DRAW'
        ? drawProb
        : backedSide === 'AWAY'
          ? awayWinProb
          : backedSide === 'OVER_25'
            ? over25FullTimeProb
            : bttsFullTimeProb;

  const stake = Math.max(1, Number(input.stake) || 100);
  const entryOdds = Math.max(1.05, Number(input.entryOdds) || 2.1);
  const fullPayout = stake * entryOdds;
  const fairCashOutEquity = Number(((backedOutcomeProb / 100) * fullPayout).toFixed(2));

  const bookieCashOutOffer =
    typeof input.cashOutOffer === 'number' && input.cashOutOffer > 0
      ? Number(input.cashOutOffer.toFixed(2))
      : Number((fairCashOutEquity * 0.91).toFixed(2));

  const cashOutEdgeGapPct = Number(
    (((bookieCashOutOffer - fairCashOutEquity) / Math.max(1, fairCashOutEquity)) * 100).toFixed(1)
  );

  let cashOutAction: InPlayCashOutAction = 'HOLD_FOR_EV';
  if (backedOutcomeProb >= 98 || cashOutEdgeGapPct >= -1.5) {
    cashOutAction = 'TAKE_CASHOUT';
  } else if (
    cashOutEdgeGapPct >= -8.0 &&
    (input.redCardState !== 'NONE' || (safeMinute >= 68 && backedOutcomeProb >= 42 && backedOutcomeProb <= 82))
  ) {
    cashOutAction = 'PARTIAL_HEDGE';
  }

  const counterProb = Math.max(5, 100 - backedOutcomeProb);
  const layMarketOdds = Number(Math.max(1.04, 100 / counterProb).toFixed(2));
  const recommendedHedgeStake =
    backedOutcomeProb > 50 && backedOutcomeProb < 98
      ? Number(((fullPayout * 0.45) / layMarketOdds).toFixed(2))
      : 0;

  return {
    remainingMinutes,
    remainingFraction,
    remLambdaH,
    remLambdaA,
    homeWinProb,
    drawProb,
    awayWinProb,
    fairHomeOdds,
    fairDrawOdds,
    fairAwayOdds,
    nextGoalHomeProb,
    nextGoalAwayProb,
    noMoreGoalsProb,
    overRemaining05Prob,
    overRemaining15Prob,
    over25FullTimeProb,
    bttsFullTimeProb,
    backedOutcomeProb,
    fairCashOutEquity,
    bookieCashOutOffer,
    cashOutEdgeGapPct,
    cashOutAction,
    recommendedHedgeStake,
  };
}

// --- Phase 6 Quantitative Simulators: Calibration Auditor, AH Dutching Lab & Lineup Shock ---

export type CalibrationLeagueTier = 'Top 5' | 'UEFA / Cup' | 'Emerging / Global';

export interface CalibrationAuditEntry {
  id: string;
  match: string;
  league: string;
  tier: CalibrationLeagueTier;
  market: string;
  predictedProbPct: number;
  takenOdds: number;
  closingOddsNoVig: number;
  outcomeWon: boolean;
}

export interface CalibrationBucketRow {
  rangeLabel: string;
  count: number;
  avgPredictedPct: number;
  actualWinPct: number;
  calibrationGapPct: number;
  brierScore: number;
  logLoss: number;
  avgClvPct: number;
  flatRoiPct: number;
}

export interface CalibrationAuditSummary {
  totalEntries: number;
  overallAccuracyPct: number;
  modelBrierScore: number;
  baselineImpliedBrier: number;
  brierSkillScorePct: number;
  avgLogLoss: number;
  clvBeatRatePct: number;
  avgClvPct: number;
  flatRoiPct: number;
  kellyRoiPct: number;
  flatBankrollCurve: number[];
  kellyBankrollCurve: number[];
  decileBuckets: CalibrationBucketRow[];
}

export const DEFAULT_CALIBRATION_LEDGER: CalibrationAuditEntry[] = [
  { id: 'cal-1', match: 'Arsenal vs Chelsea', league: 'Premier League', tier: 'Top 5', market: 'AH -0.25 Home', predictedProbPct: 68, takenOdds: 1.72, closingOddsNoVig: 1.61, outcomeWon: true },
  { id: 'cal-2', match: 'Bayern Munich vs Stuttgart', league: 'Bundesliga', tier: 'Top 5', market: 'Home Over 2.5', predictedProbPct: 58, takenOdds: 1.98, closingOddsNoVig: 1.84, outcomeWon: true },
  { id: 'cal-3', match: 'Inter Milan vs Napoli', league: 'Serie A', tier: 'Top 5', market: 'Win Margin 1 Goal', predictedProbPct: 47, takenOdds: 2.38, closingOddsNoVig: 2.26, outcomeWon: false },
  { id: 'cal-4', match: 'Real Madrid vs Villarreal', league: 'La Liga', tier: 'Top 5', market: 'AH -0.75 Home', predictedProbPct: 74, takenOdds: 1.56, closingOddsNoVig: 1.48, outcomeWon: true },
  { id: 'cal-5', match: 'PSG vs Lens', league: 'Ligue 1', tier: 'Top 5', market: 'Away Under 0.5', predictedProbPct: 54, takenOdds: 2.04, closingOddsNoVig: 1.92, outcomeWon: true },
  { id: 'cal-6', match: 'Flamengo vs Palmeiras', league: 'Copa do Brasil', tier: 'UEFA / Cup', market: 'AH -0.25 Home', predictedProbPct: 56, takenOdds: 1.95, closingOddsNoVig: 1.86, outcomeWon: true },
  { id: 'cal-7', match: 'Feyenoord vs AZ Alkmaar', league: 'KNVB Beker', tier: 'UEFA / Cup', market: 'Over 2.25 Goals', predictedProbPct: 64, takenOdds: 1.78, closingOddsNoVig: 1.69, outcomeWon: true },
  { id: 'cal-8', match: 'FC Porto vs Braga', league: 'Taça de Portugal', tier: 'UEFA / Cup', market: 'AH -0.75 Home', predictedProbPct: 61, takenOdds: 1.88, closingOddsNoVig: 1.90, outcomeWon: false },
  { id: 'cal-9', match: 'RS Berkane vs Zamalek', league: 'CAF Confederation Cup', tier: 'UEFA / Cup', market: 'Away Under 0.5', predictedProbPct: 63, takenOdds: 1.80, closingOddsNoVig: 1.70, outcomeWon: true },
  { id: 'cal-10', match: 'River Plate vs Talleres', league: 'Copa Argentina', tier: 'UEFA / Cup', market: 'Home Win (1)', predictedProbPct: 71, takenOdds: 1.62, closingOddsNoVig: 1.55, outcomeWon: true },
  { id: 'cal-11', match: 'Leixões vs Penafiel', league: 'Liga Portugal 2', tier: 'Emerging / Global', market: 'Win Margin 1 Goal', predictedProbPct: 45, takenOdds: 2.42, closingOddsNoVig: 2.31, outcomeWon: true },
  { id: 'cal-12', match: 'Beveren vs Deinze', league: 'Belgian Challenger Pro League', tier: 'Emerging / Global', market: 'Over 2.5 Goals', predictedProbPct: 66, takenOdds: 1.74, closingOddsNoVig: 1.66, outcomeWon: false },
  { id: 'cal-13', match: 'JEF United vs Montedio', league: 'Japan J2 League', tier: 'Emerging / Global', market: 'AH +0.25 Away', predictedProbPct: 59, takenOdds: 1.91, closingOddsNoVig: 1.82, outcomeWon: true },
  { id: 'cal-14', match: 'Cerro Porteño vs Libertad', league: 'Paraguay Primera División', tier: 'Emerging / Global', market: 'BTTS Yes', predictedProbPct: 62, takenOdds: 1.86, closingOddsNoVig: 1.76, outcomeWon: true },
  { id: 'cal-15', match: 'Celtic vs Hearts', league: 'Scottish League Cup', tier: 'UEFA / Cup', market: 'Home Over 2.5', predictedProbPct: 52, takenOdds: 2.15, closingOddsNoVig: 2.02, outcomeWon: true },
  { id: 'cal-16', match: 'Barcelona vs Sevilla', league: 'La Liga', tier: 'Top 5', market: 'AH -0.75 Home', predictedProbPct: 81, takenOdds: 1.42, closingOddsNoVig: 1.36, outcomeWon: true },
];

export function computeCalibrationAudit(
  entries: CalibrationAuditEntry[],
  kellyFraction = 0.25
): CalibrationAuditSummary {
  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      totalEntries: 0,
      overallAccuracyPct: 0,
      modelBrierScore: 0,
      baselineImpliedBrier: 0,
      brierSkillScorePct: 0,
      avgLogLoss: 0,
      clvBeatRatePct: 0,
      avgClvPct: 0,
      flatRoiPct: 0,
      kellyRoiPct: 0,
      flatBankrollCurve: [100],
      kellyBankrollCurve: [100],
      decileBuckets: [],
    };
  }

  let wins = 0;
  let brierSum = 0;
  let baseBrierSum = 0;
  let logLossSum = 0;
  let clvBeats = 0;
  let clvSum = 0;
  let flatNet = 0;

  let flatBank = 100;
  let kellyBank = 100;
  const flatBankrollCurve: number[] = [100];
  const kellyBankrollCurve: number[] = [100];

  const bucketDefs = [
    { rangeLabel: '40%–49%', min: 0, max: 49.99 },
    { rangeLabel: '50%–59%', min: 50, max: 59.99 },
    { rangeLabel: '60%–69%', min: 60, max: 69.99 },
    { rangeLabel: '70%–79%', min: 70, max: 79.99 },
    { rangeLabel: '80%–95%', min: 80, max: 100 },
  ];

  const bucketMap = new Map<string, CalibrationAuditEntry[]>();
  bucketDefs.forEach((b) => bucketMap.set(b.rangeLabel, []));

  for (const row of entries) {
    const p = Math.min(0.97, Math.max(0.05, Number(row.predictedProbPct || 55) / 100));
    const taken = Math.max(1.05, Number(row.takenOdds) || 1.9);
    const closing = Math.max(1.03, Number(row.closingOddsNoVig) || taken);
    const baseP = Math.min(0.95, Math.max(0.05, 1 / taken));
    const y = row.outcomeWon ? 1 : 0;

    if (row.outcomeWon) wins += 1;
    brierSum += Math.pow(p - y, 2);
    baseBrierSum += Math.pow(baseP - y, 2);
    logLossSum += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));

    const clvPct = ((taken / closing) - 1) * 100;
    clvSum += clvPct;
    if (taken > closing) clvBeats += 1;

    const unitReturn = row.outcomeWon ? taken - 1 : -1;
    flatNet += unitReturn;

    flatBank = Number(Math.max(1, flatBank + 2 * unitReturn).toFixed(2));
    flatBankrollCurve.push(flatBank);

    const fullKelly = Math.max(0.005, Math.min(0.12, ((p * taken - 1) / Math.max(0.1, taken - 1)) * kellyFraction));
    const kStake = kellyBank * fullKelly;
    kellyBank = Number(Math.max(1, kellyBank + kStake * unitReturn).toFixed(2));
    kellyBankrollCurve.push(kellyBank);

    const pct = p * 100;
    const matchBucket =
      bucketDefs.find((b) => pct >= b.min && pct <= b.max) || bucketDefs[1];
    bucketMap.get(matchBucket.rangeLabel)!.push(row);
  }

  const n = entries.length;
  const modelBrierScore = Number((brierSum / n).toFixed(4));
  const baselineImpliedBrier = Number((baseBrierSum / n).toFixed(4));
  const brierSkillScorePct =
    baselineImpliedBrier > 0
      ? Number((((baselineImpliedBrier - modelBrierScore) / baselineImpliedBrier) * 100).toFixed(1))
      : 0;

  const decileBuckets: CalibrationBucketRow[] = bucketDefs
    .map((b) => {
      const rows = bucketMap.get(b.rangeLabel) || [];
      if (rows.length === 0) return null;
      const cnt = rows.length;
      const avgPred = rows.reduce((s, r) => s + r.predictedProbPct, 0) / cnt;
      const winPct = (rows.filter((r) => r.outcomeWon).length / cnt) * 100;
      const bSum = rows.reduce((s, r) => s + Math.pow(r.predictedProbPct / 100 - (r.outcomeWon ? 1 : 0), 2), 0);
      const lSum = rows.reduce((s, r) => {
        const p = Math.min(0.97, Math.max(0.05, r.predictedProbPct / 100));
        const y = r.outcomeWon ? 1 : 0;
        return s - (y * Math.log(p) + (1 - y) * Math.log(1 - p));
      }, 0);
      const bClv = rows.reduce((s, r) => s + ((r.takenOdds / Math.max(1.02, r.closingOddsNoVig)) - 1) * 100, 0) / cnt;
      const bRoi = (rows.reduce((s, r) => s + (r.outcomeWon ? r.takenOdds - 1 : -1), 0) / cnt) * 100;

      return {
        rangeLabel: b.rangeLabel,
        count: cnt,
        avgPredictedPct: Number(avgPred.toFixed(1)),
        actualWinPct: Number(winPct.toFixed(1)),
        calibrationGapPct: Number((winPct - avgPred).toFixed(1)),
        brierScore: Number((bSum / cnt).toFixed(4)),
        logLoss: Number((lSum / cnt).toFixed(3)),
        avgClvPct: Number(bClv.toFixed(1)),
        flatRoiPct: Number(bRoi.toFixed(1)),
      };
    })
    .filter((b): b is CalibrationBucketRow => b !== null);

  return {
    totalEntries: n,
    overallAccuracyPct: Number(((wins / n) * 100).toFixed(1)),
    modelBrierScore,
    baselineImpliedBrier,
    brierSkillScorePct,
    avgLogLoss: Number((logLossSum / n).toFixed(3)),
    clvBeatRatePct: Number(((clvBeats / n) * 100).toFixed(1)),
    avgClvPct: Number((clvSum / n).toFixed(2)),
    flatRoiPct: Number(((flatNet / n) * 100).toFixed(1)),
    kellyRoiPct: Number((kellyBank - 100).toFixed(1)),
    flatBankrollCurve,
    kellyBankrollCurve,
    decileBuckets,
  };
}

export type DutchingLabHedgeType = 'NONE' | 'AH_MINUS_025' | 'AH_MINUS_075' | 'AH_PLUS_025' | 'OVER_225';

export interface DutchingScoreCell {
  home: number;
  away: number;
  label: string;
  probPct: number;
  fairOdds: number;
  marketOdds: number;
}

export function computePoissonScoreMatrix(lambdaH: number, lambdaA: number): DutchingScoreCell[] {
  const safeH = Math.min(4.2, Math.max(0.25, lambdaH));
  const safeA = Math.min(4.2, Math.max(0.25, lambdaA));
  const cells: DutchingScoreCell[] = [];
  for (let h = 0; h <= 4; h++) {
    const pH = poissonPmf(safeH, h);
    for (let a = 0; a <= 4; a++) {
      const probRaw = pH * poissonPmf(safeA, a);
      const probPct = Number((probRaw * 100).toFixed(2));
      const fairOdds = Number(Math.min(120, 100 / Math.max(0.9, probPct)).toFixed(2));
      const marketOdds = Number(Math.max(3.5, Math.min(95, fairOdds * 0.94)).toFixed(2));
      cells.push({
        home: h,
        away: a,
        label: `${h}-${a}`,
        probPct,
        fairOdds,
        marketOdds,
      });
    }
  }
  return cells;
}

export interface AhDutchingLegResult {
  label: string;
  odds: number;
  stake: number;
  grossReturnOnHit: number;
  impliedProbPct: number;
}

export interface AhDutchingScenarioRow {
  scoreLabel: string;
  scorelineNet: number;
  hedgeNet: number;
  combinedNet: number;
  status: 'FULL WIN' | 'PARTIAL / HEDGE SAVE' | 'LOSS';
}

export interface AhDutchingPlanResult {
  scoreLegs: AhDutchingLegResult[];
  scoreBankStake: number;
  hedgeStake: number;
  hedgeOdds: number;
  hedgeLabel: string;
  equalScoreReturn: number;
  combinedCoverageProbPct: number;
  effectiveScoreOdds: number;
  scenarios: AhDutchingScenarioRow[];
}

export function computeAhDutchingPlan(params: {
  lambdaH: number;
  lambdaA: number;
  totalStake: number;
  selectedScores: string[];
  scoreOddsOverrides?: Record<string, number>;
  hedgeType: DutchingLabHedgeType;
  hedgeMarketOdds?: number;
  hedgeSharePct?: number;
}): AhDutchingPlanResult {
  const matrix = computePoissonScoreMatrix(params.lambdaH, params.lambdaA);
  const totalStake = Math.max(5, Number(params.totalStake) || 100);
  const hedgePct =
    params.hedgeType === 'NONE'
      ? 0
      : Math.min(60, Math.max(10, Number(params.hedgeSharePct ?? 25))) / 100;

  const hedgeStake = Number((totalStake * hedgePct).toFixed(2));
  const scoreBankStake = Number((totalStake - hedgeStake).toFixed(2));

  const pickedCells = params.selectedScores
    .map((lbl) => matrix.find((c) => c.label === lbl))
    .filter((c): c is DutchingScoreCell => Boolean(c));

  const fallbackCells = pickedCells.length > 0 ? pickedCells : [matrix[5], matrix[10], matrix[11]].filter(Boolean);

  const enriched = fallbackCells.map((cell) => {
    const customOdds = params.scoreOddsOverrides?.[cell.label];
    const odds = Math.max(1.2, Number(customOdds && customOdds > 1.1 ? customOdds : cell.marketOdds));
    return { ...cell, odds };
  });

  const impliedSum = Math.max(0.01, enriched.reduce((sum, c) => sum + 1 / c.odds, 0));
  const scoreLegs: AhDutchingLegResult[] = enriched.map((c) => {
    const stake = Number(((scoreBankStake * (1 / c.odds)) / impliedSum).toFixed(2));
    return {
      label: `CS ${c.label}`,
      odds: c.odds,
      stake,
      grossReturnOnHit: Number((stake * c.odds).toFixed(2)),
      impliedProbPct: c.probPct,
    };
  });

  const equalScoreReturn = scoreLegs[0]?.grossReturnOnHit || 0;
  const combinedCoverageProbPct = Number(
    Math.min(92, enriched.reduce((sum, c) => sum + c.probPct, 0)).toFixed(1)
  );
  const effectiveScoreOdds = Number((equalScoreReturn / Math.max(1, scoreBankStake)).toFixed(2));

  const hedgeOdds = Math.max(1.15, Number(params.hedgeMarketOdds) || 1.92);
  const hedgeLabelMap: Record<DutchingLabHedgeType, string> = {
    NONE: 'No Asian Hedge',
    AH_MINUS_025: 'Home AH -0.25 Hedge',
    AH_MINUS_075: 'Home AH -0.75 Hedge',
    AH_PLUS_025: 'Away AH +0.25 Hedge',
    OVER_225: 'Asian Over 2.25 Hedge',
  };

  const evaluateAhSettlement = (h: number, a: number): number => {
    if (params.hedgeType === 'NONE' || hedgeStake <= 0) return 0;
    const diff = h - a;
    const tot = h + a;
    if (params.hedgeType === 'AH_MINUS_025') {
      if (diff >= 1) return hedgeStake * (hedgeOdds - 1);
      if (diff === 0) return -hedgeStake * 0.5;
      return -hedgeStake;
    }
    if (params.hedgeType === 'AH_MINUS_075') {
      if (diff >= 2) return hedgeStake * (hedgeOdds - 1);
      if (diff === 1) return hedgeStake * (hedgeOdds - 1) * 0.5;
      return -hedgeStake;
    }
    if (params.hedgeType === 'AH_PLUS_025') {
      if (a > h) return hedgeStake * (hedgeOdds - 1);
      if (diff === 0) return hedgeStake * (hedgeOdds - 1) * 0.5;
      return -hedgeStake;
    }
    // OVER_225
    if (tot >= 3) return hedgeStake * (hedgeOdds - 1);
    if (tot === 2) return -hedgeStake * 0.5;
    return -hedgeStake;
  };

  const probeScores = ['1-0', '2-0', '2-1', '1-1', '0-0', '0-1', '2-2', '3-1'];
  const scenarios: AhDutchingScenarioRow[] = probeScores.map((lbl) => {
    const [hStr, aStr] = lbl.split('-');
    const h = Number(hStr);
    const a = Number(aStr);
    const hitScore = scoreLegs.find((l) => l.label === `CS ${lbl}`);
    const scorelineNet = Number(((hitScore ? hitScore.grossReturnOnHit : 0) - scoreBankStake).toFixed(2));
    const hedgeNet = Number(evaluateAhSettlement(h, a).toFixed(2));
    const combinedNet = Number((scorelineNet + hedgeNet).toFixed(2));
    const status: AhDutchingScenarioRow['status'] =
      combinedNet > 0 ? 'FULL WIN' : combinedNet > -totalStake * 0.65 ? 'PARTIAL / HEDGE SAVE' : 'LOSS';
    return {
      scoreLabel: lbl,
      scorelineNet,
      hedgeNet,
      combinedNet,
      status,
    };
  });

  return {
    scoreLegs,
    scoreBankStake,
    hedgeStake,
    hedgeOdds,
    hedgeLabel: hedgeLabelMap[params.hedgeType],
    equalScoreReturn,
    combinedCoverageProbPct,
    effectiveScoreOdds,
    scenarios,
  };
}

export type LineupShockFormationShift =
  | 'NONE'
  | 'HOME_LOW_BLOCK'
  | 'HOME_HIGH_PRESS'
  | 'AWAY_LOW_BLOCK'
  | 'AWAY_HIGH_PRESS';

export interface LineupAbsenceInput {
  team: 'HOME' | 'AWAY';
  playerName: string;
  role: 'STRIKER' | 'CREATOR' | 'DEFENDER' | 'GK';
  status: 'OUT' | 'DOUBTFUL' | 'ROTATED';
}

export interface LineupShockSnapshot {
  lambdaH: number;
  lambdaA: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  ahMinus025HomeProb: number;
  ahMinus075HomeProb: number;
  over25Prob: number;
  bttsYesProb: number;
}

export interface LineupShockResult {
  preMatch: LineupShockSnapshot;
  postShock: LineupShockSnapshot;
  deltas: {
    deltaLambdaH: number;
    deltaLambdaA: number;
    deltaHomeProb: number;
    deltaDrawProb: number;
    deltaAwayProb: number;
    deltaAhMinus025Prob: number;
    deltaOver25Prob: number;
    netXgSwing: number;
    headlineDirection: string;
  };
}

function priceSnapshot(lambdaH: number, lambdaA: number): LineupShockSnapshot {
  let hWin = 0;
  let drw = 0;
  let aWin = 0;
  let o25 = 0;
  let btts = 0;
  let hMargin1 = 0;
  let hMargin2Plus = 0;

  for (let h = 0; h <= 6; h++) {
    const pH = poissonPmf(lambdaH, h);
    for (let a = 0; a <= 6; a++) {
      const p = pH * poissonPmf(lambdaA, a);
      if (h > a) hWin += p;
      else if (h === a) drw += p;
      else aWin += p;
      if (h - a === 1) hMargin1 += p;
      if (h - a >= 2) hMargin2Plus += p;
      if (h + a >= 3) o25 += p;
      if (h > 0 && a > 0) btts += p;
    }
  }
  const norm = Math.max(0.001, hWin + drw + aWin);
  const homeWinProb = Math.round((hWin / norm) * 100);
  const drawProb = Math.round((drw / norm) * 100);
  const awayWinProb = Math.max(1, 100 - homeWinProb - drawProb);

  return {
    lambdaH: Number(lambdaH.toFixed(2)),
    lambdaA: Number(lambdaA.toFixed(2)),
    homeWinProb,
    drawProb,
    awayWinProb,
    ahMinus025HomeProb: Math.round(((hWin + 0.5 * drw) / norm) * 100),
    ahMinus075HomeProb: Math.round(((hMargin2Plus + 0.5 * hMargin1) / norm) * 100),
    over25Prob: Math.round(o25 * 100),
    bttsYesProb: Math.round(btts * 100),
  };
}

export function computeLineupShockDelta(params: {
  baseLambdaH: number;
  baseLambdaA: number;
  absences: LineupAbsenceInput[];
  formationShift?: LineupShockFormationShift;
}): LineupShockResult {
  const baseH = Math.min(3.8, Math.max(0.35, Number(params.baseLambdaH) || 1.65));
  const baseA = Math.min(3.8, Math.max(0.35, Number(params.baseLambdaA) || 1.2));

  let postH = baseH;
  let postA = baseA;

  for (const ab of params.absences || []) {
    const weight = ab.status === 'OUT' ? 1.0 : ab.status === 'ROTATED' ? 0.65 : 0.45;
    let attackPenalty = 0;
    let concedePenalty = 0;

    if (ab.role === 'STRIKER') {
      attackPenalty = 0.28 * weight;
      concedePenalty = 0.03 * weight;
    } else if (ab.role === 'CREATOR') {
      attackPenalty = 0.22 * weight;
      concedePenalty = 0.08 * weight;
    } else if (ab.role === 'DEFENDER') {
      attackPenalty = 0.05 * weight;
      concedePenalty = 0.25 * weight;
    } else {
      // GK
      attackPenalty = 0.02 * weight;
      concedePenalty = 0.31 * weight;
    }

    if (ab.team === 'HOME') {
      postH -= attackPenalty;
      postA += concedePenalty;
    } else {
      postA -= attackPenalty;
      postH += concedePenalty;
    }
  }

  const shift = params.formationShift || 'NONE';
  if (shift === 'HOME_LOW_BLOCK') {
    postH *= 0.84;
    postA *= 0.82;
  } else if (shift === 'HOME_HIGH_PRESS') {
    postH *= 1.14;
    postA *= 1.11;
  } else if (shift === 'AWAY_LOW_BLOCK') {
    postH *= 0.83;
    postA *= 0.85;
  } else if (shift === 'AWAY_HIGH_PRESS') {
    postH *= 1.12;
    postA *= 1.13;
  }

  postH = Math.min(3.9, Math.max(0.28, postH));
  postA = Math.min(3.9, Math.max(0.28, postA));

  const preMatch = priceSnapshot(baseH, baseA);
  const postShock = priceSnapshot(postH, postA);

  const deltaLambdaH = Number((postShock.lambdaH - preMatch.lambdaH).toFixed(2));
  const deltaLambdaA = Number((postShock.lambdaA - preMatch.lambdaA).toFixed(2));
  const netXgSwing = Number((deltaLambdaH - deltaLambdaA).toFixed(2));

  const headlineDirection =
    netXgSwing >= 0.15
      ? `Net +${netXgSwing.toFixed(2)} xG Swing Toward Home`
      : netXgSwing <= -0.15
        ? `Net ${netXgSwing.toFixed(2)} xG Swing Against Home (Away Edge)`
        : 'Balanced Lineup Delta (Minimal 1X2 Drift)';

  return {
    preMatch,
    postShock,
    deltas: {
      deltaLambdaH,
      deltaLambdaA,
      deltaHomeProb: postShock.homeWinProb - preMatch.homeWinProb,
      deltaDrawProb: postShock.drawProb - preMatch.drawProb,
      deltaAwayProb: postShock.awayWinProb - preMatch.awayWinProb,
      deltaAhMinus025Prob: postShock.ahMinus025HomeProb - preMatch.ahMinus025HomeProb,
      deltaOver25Prob: postShock.over25Prob - preMatch.over25Prob,
      netXgSwing,
      headlineDirection,
    },
  };
}



