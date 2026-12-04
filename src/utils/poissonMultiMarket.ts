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
  let winMargin2Plus = 0;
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

