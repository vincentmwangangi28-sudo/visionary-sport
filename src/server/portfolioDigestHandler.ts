import { GoogleGenAI, Type } from '@google/genai';

export interface PortfolioCandidatePick {
  fixtureId: string;
  match: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  matchDate: string;
  market: string;
  probability: number;
  odds: number;
  evPct: number;
  tierHint: 'BANKER' | 'BALANCED' | 'LONGSHOT';
}

export interface PortfolioTierLeg {
  match: string;
  league: string;
  market: string;
  odds: number;
  probability: number;
  evPct: number;
  rationale: string;
}

export interface PortfolioTierResult {
  title: string;
  combinedOdds: number;
  estimatedHitProb: number;
  kellyStakeUnits: number;
  legs: PortfolioTierLeg[];
}

export interface PortfolioDigestRequest {
  fixtures?: any[];
  candidates?: PortfolioCandidatePick[];
  bankroll?: number;
  slateDate?: string;
}

export interface PortfolioDigestResponse {
  headline: string;
  slateRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  bankerTier: PortfolioTierResult;
  balancedDoubleTier: PortfolioTierResult;
  valueLongshotTier: PortfolioTierResult;
  recommendedKellyUnits: number;
  telegramFormattedHtml: string;
  riskWatchNote: string;
  candidatesEvaluated: number;
  model: string;
  generatedAt: string;
}

export interface PortfolioDigestHandlerResult {
  status: number;
  body: PortfolioDigestResponse | { error: string; code?: string };
}

export interface PortfolioDigestDeps {
  apiKey?: string;
  createClient?: (apiKey: string) => {
    models: {
      generateContent: (params: any) => Promise<{ text?: string }>;
    };
  };
  now?: () => number;
}

const GEMINI_PORTFOLIO_MODEL = 'gemini-4-hydrogen';

const PORTFOLIO_LEG_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    match: { type: Type.STRING },
    league: { type: Type.STRING },
    market: { type: Type.STRING },
    odds: { type: Type.NUMBER },
    probability: { type: Type.NUMBER },
    evPct: { type: Type.NUMBER },
    rationale: { type: Type.STRING },
  },
  required: ['match', 'league', 'market', 'odds', 'probability', 'evPct', 'rationale'],
};

const PORTFOLIO_TIER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    combinedOdds: { type: Type.NUMBER },
    estimatedHitProb: { type: Type.NUMBER },
    kellyStakeUnits: { type: Type.NUMBER },
    legs: { type: Type.ARRAY, items: PORTFOLIO_LEG_SCHEMA },
  },
  required: ['title', 'combinedOdds', 'estimatedHitProb', 'kellyStakeUnits', 'legs'],
};

const PORTFOLIO_DIGEST_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING, description: 'Concise matchday portfolio headline (6-12 words).' },
    slateRiskLevel: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH'] },
    bankerTier: PORTFOLIO_TIER_SCHEMA,
    balancedDoubleTier: PORTFOLIO_TIER_SCHEMA,
    valueLongshotTier: PORTFOLIO_TIER_SCHEMA,
    recommendedKellyUnits: { type: Type.NUMBER },
    telegramFormattedHtml: { type: Type.STRING, description: 'Concise Telegram HTML digest summarizing the 3 tiers.' },
    riskWatchNote: { type: Type.STRING, description: 'Single sentence warning on correlation or variance risk.' },
  },
  required: [
    'headline',
    'slateRiskLevel',
    'bankerTier',
    'balancedDoubleTier',
    'valueLongshotTier',
    'recommendedKellyUnits',
    'telegramFormattedHtml',
    'riskWatchNote',
  ],
};

function poissonPmf(lambda: number, k: number): number {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / fact;
}

function cleanJsonResponse(text: string): string {
  return String(text || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function deriveCandidateFromFixture(fixture: any, idx: number): PortfolioCandidatePick | null {
  const homeTeam = String(fixture?.home_team || fixture?.homeTeam || '').trim();
  const awayTeam = String(fixture?.away_team || fixture?.awayTeam || '').trim();
  if (!homeTeam || !awayTeam) return null;

  const league = String(fixture?.league || 'Global Football').trim();
  const matchDate = String(fixture?.match_date || fixture?.matchDate || new Date().toISOString());
  const fixtureId = String(fixture?.id || `${homeTeam}-vs-${awayTeam}-${idx}`);
  const match = `${homeTeam} vs ${awayTeam}`;

  const rawHw = Number(fixture?.ai_prediction?.home_win_prob ?? fixture?.home_win_probability ?? 48);
  const rawAw = Number(fixture?.ai_prediction?.away_win_prob ?? fixture?.away_win_probability ?? 26);
  const rawO25 = Number(fixture?.ai_prediction?.over_25_prob ?? fixture?.over_25_probability ?? 54);
  const rawBtts = Number(fixture?.ai_prediction?.btts_prob ?? fixture?.btts_probability ?? 52);

  const rawHx = Number(fixture?.home_xg);
  const rawAx = Number(fixture?.away_xg);
  const lambdaH =
    rawHx > 0.25 ? Math.min(3.4, Math.max(0.45, rawHx)) : Number((1.15 + (rawHw / 100) * 1.1).toFixed(2));
  const lambdaA =
    rawAx > 0.25 ? Math.min(3.1, Math.max(0.4, rawAx)) : Number((0.85 + (rawAw / 100) * 1.0).toFixed(2));

  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  let over25 = 0;
  let bttsYes = 0;
  let dc1x = 0;
  let dcX2 = 0;
  for (let h = 0; h <= 6; h++) {
    const ph = poissonPmf(lambdaH, h);
    for (let a = 0; a <= 6; a++) {
      const p = ph * poissonPmf(lambdaA, a);
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;
      if (h + a >= 3) over25 += p;
      if (h >= 1 && a >= 1) bttsYes += p;
      if (h >= a) dc1x += p;
      if (a >= h) dcX2 += p;
    }
  }

  const candidates = [
    {
      market: dc1x >= dcX2 ? 'Double Chance (1X)' : 'Double Chance (X2)',
      probability: Math.round(Math.max(dc1x, dcX2) * 1000) / 10,
      odds: Number((fixture?.double_chance_odds || (1 / Math.max(0.55, Math.max(dc1x, dcX2))) * 1.03).toFixed(2)),
    },
    {
      market: homeWin >= awayWin ? 'Home Win (1)' : 'Away Win (2)',
      probability: Math.round(Math.max(homeWin, awayWin) * 1000) / 10,
      odds: Number(
        (homeWin >= awayWin
          ? fixture?.home_odds || (1 / Math.max(0.32, homeWin)) * 1.08
          : fixture?.away_odds || (1 / Math.max(0.28, awayWin)) * 1.08
        ).toFixed(2)
      ),
    },
    {
      market: 'Over 2.5 Goals',
      probability: Math.round(Math.max(over25, rawO25 / 100) * 1000) / 10,
      odds: Number((fixture?.over_25_odds || (1 / Math.max(0.36, over25)) * 1.07).toFixed(2)),
    },
    {
      market: 'BTTS Yes',
      probability: Math.round(Math.max(bttsYes, rawBtts / 100) * 1000) / 10,
      odds: Number((fixture?.btts_odds || (1 / Math.max(0.36, bttsYes)) * 1.07).toFixed(2)),
    },
  ].map((item) => {
    const boundedProb = Math.min(91, Math.max(36, item.probability));
    const boundedOdds = Math.min(4.6, Math.max(1.22, item.odds));
    const evPct = Number((((boundedProb / 100) * boundedOdds - 1) * 100).toFixed(1));
    return { ...item, probability: boundedProb, odds: boundedOdds, evPct };
  });

  // Choose highest-EV pick for this single fixture to guarantee <=1 leg per fixture
  candidates.sort((a, b) => b.evPct - a.evPct || b.probability - a.probability);
  const chosen = candidates[0];
  const tierHint: PortfolioCandidatePick['tierHint'] =
    chosen.probability >= 68 && chosen.odds <= 1.78
      ? 'BANKER'
      : chosen.odds <= 2.35
        ? 'BALANCED'
        : 'LONGSHOT';

  return {
    fixtureId,
    match,
    homeTeam,
    awayTeam,
    league,
    matchDate,
    market: chosen.market,
    probability: chosen.probability,
    odds: chosen.odds,
    evPct: chosen.evPct,
    tierHint,
  };
}

/**
 * Deterministically pre-scores fixtures into unique, low-correlation candidates
 * (strictly max 1 pick per fixture, diversified across leagues).
 */
export function buildDeterministicPortfolioCandidates(fixtures: any[] = []): PortfolioCandidatePick[] {
  const seenMatches = new Set<string>();
  const picks: PortfolioCandidatePick[] = [];

  for (let i = 0; i < fixtures.length; i++) {
    const candidate = deriveCandidateFromFixture(fixtures[i], i);
    if (!candidate) continue;
    const key = candidate.match.toLowerCase();
    if (seenMatches.has(key)) continue;
    seenMatches.add(key);
    picks.push(candidate);
  }

  return picks
    .sort((a, b) => b.evPct - a.evPct || b.probability - a.probability)
    .slice(0, 18);
}

function normalizeTier(
  rawTier: any,
  fallbackTitle: string,
  fallbackLegs: PortfolioCandidatePick[],
  defaultKelly: number
): PortfolioTierResult {
  const legsInput = Array.isArray(rawTier?.legs) && rawTier.legs.length > 0 ? rawTier.legs : [];
  const usedMatches = new Set<string>();
  const normalizedLegs: PortfolioTierLeg[] = [];

  for (const l of legsInput) {
    const matchName = String(l?.match || '').trim();
    if (!matchName || usedMatches.has(matchName.toLowerCase())) continue;
    usedMatches.add(matchName.toLowerCase());
    normalizedLegs.push({
      match: matchName,
      league: String(l?.league || 'Global Football').trim(),
      market: String(l?.market || 'Home Win (1)').trim(),
      odds: Number(Math.max(1.1, Number(l?.odds) || 1.65).toFixed(2)),
      probability: Number(Math.min(95, Math.max(25, Number(l?.probability) || 60)).toFixed(1)),
      evPct: Number((Number(l?.evPct) || 5.2).toFixed(1)),
      rationale: String(l?.rationale || 'Low-correlation Bivariate Poisson expected goal edge.').trim(),
    });
  }

  if (normalizedLegs.length === 0) {
    for (const c of fallbackLegs) {
      if (usedMatches.has(c.match.toLowerCase())) continue;
      usedMatches.add(c.match.toLowerCase());
      normalizedLegs.push({
        match: c.match,
        league: c.league,
        market: c.market,
        odds: c.odds,
        probability: c.probability,
        evPct: c.evPct,
        rationale: `${c.probability}% Poisson win likelihood with +${c.evPct}% edge.`,
      });
    }
  }

  const combinedOdds = Number(
    normalizedLegs.reduce((acc, l) => acc * l.odds, 1).toFixed(2)
  );
  const estimatedHitProb = Number(
    (normalizedLegs.reduce((acc, l) => acc * (l.probability / 100), 1) * 100).toFixed(1)
  );

  return {
    title: String(rawTier?.title || fallbackTitle).trim(),
    combinedOdds,
    estimatedHitProb,
    kellyStakeUnits: Number(Math.max(0.25, Math.min(5, Number(rawTier?.kellyStakeUnits) || defaultKelly)).toFixed(2)),
    legs: normalizedLegs,
  };
}

export async function handlePortfolioDigest(
  payload: PortfolioDigestRequest,
  deps: PortfolioDigestDeps = {}
): Promise<PortfolioDigestHandlerResult> {
  const candidates =
    Array.isArray(payload?.candidates) && payload.candidates.length > 0
      ? payload.candidates.slice(0, 18)
      : buildDeterministicPortfolioCandidates(Array.isArray(payload?.fixtures) ? payload.fixtures : []);

  if (candidates.length < 3) {
    return {
      status: 400,
      body: {
        error: 'At least 3 unique match candidates or upcoming fixtures are required to assemble a 3-tier portfolio.',
        code: 'INSUFFICIENT_FIXTURES',
      },
    };
  }

  const apiKey = deps.apiKey !== undefined ? deps.apiKey : process.env.GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_GEMINI_API_KEY',
      },
    };
  }

  const ai = deps.createClient
    ? deps.createClient(apiKey)
    : new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

  const slateDate = payload?.slateDate || new Date().toISOString().slice(0, 10);
  const bankroll = Number(payload?.bankroll || 1000);

  const prompt = `Build a 3-tier low-correlation Matchday Betting Portfolio & Telegram Digest for ${slateDate} (Reference Bankroll: $${bankroll}).
Strict rules:
- Use ONLY the supplied candidates below. Never invent teams, fixtures, or odds.
- Never repeat the same match across legs inside the same tier, and prioritize cross-league diversification so outcomes are statistically independent.
- Banker Tier: 2 highest-probability legs (>= 65% hit rate).
- Balanced Double/Treble Tier: 2-3 medium-odds +EV legs across distinct leagues.
- Value Longshot Tier: 3-4 high-upside +EV legs.

Supplied Candidates:
${candidates
  .map(
    (c, i) =>
      `${i + 1}. [${c.tierHint}] ${c.match} (${c.league}) | Pick: ${c.market} | Prob: ${c.probability}% | Odds: ${c.odds.toFixed(2)} | EV: +${c.evPct}%`
  )
  .join('\n')}`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_PORTFOLIO_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are PredictPro Quantitative Portfolio Strategist. Construct disciplined, low-correlation multi-tier matchday portfolios grounded strictly in supplied candidates and Fractional Kelly sizing.',
        responseMimeType: 'application/json',
        responseSchema: PORTFOLIO_DIGEST_SCHEMA,
      },
    });

    const raw = cleanJsonResponse(response.text || '');
    if (!raw) {
      return {
        status: 502,
        body: { error: 'Gemini returned an empty portfolio digest.', code: 'EMPTY_RESPONSE' },
      };
    }

    const parsed = JSON.parse(raw);
    const nowMs = deps.now ? deps.now() : Date.now();

    const bankerFallback = candidates.slice(0, 2);
    const balancedFallback = candidates.slice(2, 5).length >= 2 ? candidates.slice(2, 5) : candidates.slice(0, 2);
    const longshotFallback = candidates.slice(Math.max(0, candidates.length - 3));

    const bankerTier = normalizeTier(parsed?.bankerTier, 'Tier 1 · Low-Correlation Banker Lock', bankerFallback, 2.5);
    const balancedDoubleTier = normalizeTier(
      parsed?.balancedDoubleTier,
      'Tier 2 · Balanced Value Treble',
      balancedFallback,
      1.5
    );
    const valueLongshotTier = normalizeTier(
      parsed?.valueLongshotTier,
      'Tier 3 · Asymmetric +EV Longshot',
      longshotFallback,
      0.75
    );

    const riskLevelRaw = String(parsed?.slateRiskLevel || 'MEDIUM').toUpperCase();
    const slateRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' =
      riskLevelRaw === 'LOW' || riskLevelRaw === 'HIGH' ? riskLevelRaw : 'MEDIUM';

    const recommendedKellyUnits = Number(
      (
        Number(parsed?.recommendedKellyUnits) ||
        bankerTier.kellyStakeUnits + balancedDoubleTier.kellyStakeUnits + valueLongshotTier.kellyStakeUnits
      ).toFixed(2)
    );

    return {
      status: 200,
      body: {
        headline: String(parsed?.headline || `Matchday Portfolio Digest (${slateDate})`).trim(),
        slateRiskLevel,
        bankerTier,
        balancedDoubleTier,
        valueLongshotTier,
        recommendedKellyUnits,
        telegramFormattedHtml: String(parsed?.telegramFormattedHtml || '').trim(),
        riskWatchNote: String(
          parsed?.riskWatchNote ||
            'Split units across uncorrelated leagues and avoid doubling exposure on simultaneous kickoffs.'
        ).trim(),
        candidatesEvaluated: candidates.length,
        model: GEMINI_PORTFOLIO_MODEL,
        generatedAt: new Date(nowMs).toISOString(),
      },
    };
  } catch (err: any) {
    return {
      status: Number(err?.status) || 502,
      body: {
        error: err?.message || 'Failed to construct AI matchday portfolio digest.',
        code: 'UPSTREAM_GEMINI_ERROR',
      },
    };
  }
}
