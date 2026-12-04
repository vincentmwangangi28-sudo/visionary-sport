import { GoogleGenAI, Type } from '@google/genai';

export interface SlipLegInput {
  id?: string;
  matchId?: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  market: string;
  odds: number;
  confidence?: number;
  matchDate?: string;
}

export interface SlipCorrelationWarning {
  severity: 'critical' | 'warning' | 'info';
  legIndices: number[];
  title: string;
  detail: string;
}

export interface BetSlipAuditResult {
  verdict: 'STRONG' | 'MODERATE' | 'HIGH_RISK';
  correlationScore: number;
  naiveCombinedProbPct: number;
  effectiveProbabilityPct: number;
  combinedOdds: number;
  portfolioEvPct: number;
  kellyStakeFractionPct: number;
  weakestLegIndex: number | null;
  weakestLegReason: string;
  recommendedAction: string;
  summary: string;
  warnings: SlipCorrelationWarning[];
  model: string;
  auditedAt: string;
  cached?: boolean;
}

export interface BetSlipAuditRequest {
  legs: SlipLegInput[];
  stake?: number;
  currency?: string;
  forceRefresh?: boolean;
}

export interface BetSlipAuditHandlerResult {
  status: number;
  body: BetSlipAuditResult | { error: string; code?: string };
}

export interface BetSlipAuditDeps {
  apiKey?: string;
  createClient?: (apiKey: string) => {
    models: {
      generateContent: (params: any) => Promise<{ text?: string }>;
    };
  };
  now?: () => number;
}

export interface DeterministicSlipMetrics {
  verdict: 'STRONG' | 'MODERATE' | 'HIGH_RISK';
  correlationScore: number;
  naiveCombinedProbPct: number;
  effectiveProbabilityPct: number;
  combinedOdds: number;
  portfolioEvPct: number;
  kellyStakeFractionPct: number;
  weakestLegIndex: number | null;
  weakestLegReason: string;
  recommendedAction: string;
  warnings: SlipCorrelationWarning[];
  legMetrics: Array<{
    index: number;
    fixture: string;
    league: string;
    market: string;
    odds: number;
    modelProbPct: number;
    impliedProbPct: number;
    evPct: number;
  }>;
}

const GEMINI_AUDITOR_MODEL = 'gemini-4-hydrogen';
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_SIZE = 120;

const auditCache = new Map<string, { expiresAt: number; data: BetSlipAuditResult }>();

export function clearBetSlipAuditCache(): void {
  auditCache.clear();
}

function normalizeText(val: string | undefined): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeFixtureKey(home: string, away: string): string {
  return `${normalizeText(home)}::${normalizeText(away)}`;
}

function classifyMarketPolarity(market: string): {
  isHomeWin: boolean;
  isAwayWin: boolean;
  isDraw: boolean;
  isDoubleChance1X: boolean;
  isDoubleChanceX2: boolean;
  isDoubleChance12: boolean;
  isOverGoals: number | null;
  isUnderGoals: number | null;
  isBttsYes: boolean;
  isBttsNo: boolean;
  isFirstHalfGoal: boolean;
} {
  const m = normalizeText(market);
  const overMatch = m.match(/over\s+(\d+(?:\.\d+)?)/);
  const underMatch = m.match(/under\s+(\d+(?:\.\d+)?)/);

  return {
    isHomeWin:
      m === 'home win' ||
      m === '1' ||
      m.includes('home win') ||
      (m.includes('win') && !m.includes('away') && !m.includes('either half') && !m.includes('draw')),
    isAwayWin: m === 'away win' || m === '2' || m.includes('away win'),
    isDraw: m === 'draw' || m === 'x' || m === 'full time draw',
    isDoubleChance1X: m.includes('1x'),
    isDoubleChanceX2: m.includes('x2'),
    isDoubleChance12: m.includes('12'),
    isOverGoals: overMatch ? parseFloat(overMatch[1]) : null,
    isUnderGoals: underMatch ? parseFloat(underMatch[1]) : null,
    isBttsYes:
      (m.includes('btts') || m.includes('both teams')) &&
      (m.includes('yes') || m.includes('gg') || !m.includes('no')),
    isBttsNo: (m.includes('btts') || m.includes('both teams')) && m.includes('no'),
    isFirstHalfGoal: m.includes('1h') || m.includes('first half') || m.includes('1st half'),
  };
}

function checkSameFixtureRelationship(
  marketA: string,
  marketB: string
): { kind: 'conflict' | 'redundant' | 'correlated' | 'neutral'; detail: string } {
  const a = classifyMarketPolarity(marketA);
  const b = classifyMarketPolarity(marketB);

  // Mutually exclusive 1X2 / Draw / DC combinations
  if ((a.isHomeWin && b.isAwayWin) || (a.isAwayWin && b.isHomeWin)) {
    return { kind: 'conflict', detail: 'Home Win and Away Win on the same fixture cannot both settle.' };
  }
  if ((a.isHomeWin && b.isDraw) || (a.isDraw && b.isHomeWin)) {
    return { kind: 'conflict', detail: 'Home Win conflicts directly with Full-Time Draw on the same fixture.' };
  }
  if ((a.isAwayWin && b.isDraw) || (a.isDraw && b.isAwayWin)) {
    return { kind: 'conflict', detail: 'Away Win conflicts directly with Full-Time Draw on the same fixture.' };
  }
  if ((a.isHomeWin && b.isDoubleChanceX2) || (a.isDoubleChanceX2 && b.isHomeWin)) {
    return { kind: 'conflict', detail: 'Home Win conflicts directly with Away/Draw (X2) on the same match.' };
  }
  if ((a.isAwayWin && b.isDoubleChance1X) || (a.isDoubleChance1X && b.isAwayWin)) {
    return { kind: 'conflict', detail: 'Away Win conflicts directly with Home/Draw (1X) on the same match.' };
  }
  if ((a.isDraw && b.isDoubleChance12) || (a.isDoubleChance12 && b.isDraw)) {
    return { kind: 'conflict', detail: 'Draw cannot settle alongside Double Chance 12.' };
  }
  if ((a.isBttsYes && b.isBttsNo) || (a.isBttsNo && b.isBttsYes)) {
    return { kind: 'conflict', detail: 'BTTS Yes and BTTS No on the same match are mutually exclusive.' };
  }
  if (a.isOverGoals !== null && b.isUnderGoals !== null && a.isOverGoals >= b.isUnderGoals) {
    return {
      kind: 'conflict',
      detail: `${marketA} cannot win together with ${marketB} on the same match.`,
    };
  }
  if (b.isOverGoals !== null && a.isUnderGoals !== null && b.isOverGoals >= a.isUnderGoals) {
    return {
      kind: 'conflict',
      detail: `${marketB} cannot win together with ${marketA} on the same match.`,
    };
  }
  if (
    (a.isBttsYes && b.isUnderGoals !== null && b.isUnderGoals <= 1.5) ||
    (b.isBttsYes && a.isUnderGoals !== null && a.isUnderGoals <= 1.5)
  ) {
    return {
      kind: 'conflict',
      detail: 'Both Teams to Score requires at least 2 goals, conflicting with Under 1.5 Goals.',
    };
  }

  // Same or tightly coupled derivative markets on the same fixture
  if (normalizeText(marketA) === normalizeText(marketB)) {
    return { kind: 'redundant', detail: 'Duplicate market selection on the same fixture.' };
  }

  if (
    (a.isBttsYes && b.isOverGoals !== null && b.isOverGoals >= 1.5) ||
    (b.isBttsYes && a.isOverGoals !== null && a.isOverGoals >= 1.5) ||
    (a.isFirstHalfGoal && b.isOverGoals !== null) ||
    (b.isFirstHalfGoal && a.isOverGoals !== null) ||
    ((a.isHomeWin || a.isAwayWin) && (b.isOverGoals !== null || b.isBttsYes)) ||
    ((b.isHomeWin || b.isAwayWin) && (a.isOverGoals !== null || a.isBttsYes))
  ) {
    return {
      kind: 'correlated',
      detail:
        'Same-fixture dependent legs violate independence assumptions in standard parlay pricing and amplify match-script variance.',
    };
  }

  return { kind: 'correlated', detail: 'Multiple legs depend on the same match outcome.' };
}

export function computeDeterministicSlipAudit(
  rawLegs: SlipLegInput[],
  stake = 100
): DeterministicSlipMetrics {
  const legs = Array.isArray(rawLegs) ? rawLegs.filter((l) => l && l.homeTeam && l.awayTeam && l.market) : [];
  if (legs.length === 0) {
    return {
      verdict: 'HIGH_RISK',
      correlationScore: 0,
      naiveCombinedProbPct: 0,
      effectiveProbabilityPct: 0,
      combinedOdds: 1,
      portfolioEvPct: -100,
      kellyStakeFractionPct: 0,
      weakestLegIndex: null,
      weakestLegReason: 'No valid selections provided.',
      recommendedAction: 'Add at least one fixture leg before running the audit.',
      warnings: [],
      legMetrics: [],
    };
  }

  const legMetrics = legs.map((leg, index) => {
    const odds = Math.max(1.01, Number(leg.odds) || 1.75);
    const impliedProbPct = Number(((1 / odds) * 100).toFixed(1));
    const rawConf = Number(leg.confidence);
    const modelProbPct =
      Number.isFinite(rawConf) && rawConf > 5 && rawConf < 99
        ? Number(rawConf.toFixed(1))
        : Number(Math.min(92, Math.max(14, impliedProbPct * 1.03)).toFixed(1));
    const evPct = Number((((modelProbPct / 100) * odds - 1) * 100).toFixed(1));
    return {
      index,
      fixture: `${leg.homeTeam.trim()} vs ${leg.awayTeam.trim()}`,
      league: (leg.league || 'Football').trim(),
      market: leg.market.trim(),
      odds: Number(odds.toFixed(2)),
      modelProbPct,
      impliedProbPct,
      evPct,
    };
  });

  const combinedOdds = Number(
    legMetrics.reduce((acc, l) => acc * l.odds, 1).toFixed(2)
  );
  const naiveProb = legMetrics.reduce((acc, l) => acc * (l.modelProbPct / 100), 1);

  const warnings: SlipCorrelationWarning[] = [];
  let correlationScore = 94;
  let probCorrelationFactor = 1;
  let hasCriticalConflict = false;
  const conflictedLegIndices = new Set<number>();

  // 1. Check same-fixture relationships
  const byFixture = new Map<string, number[]>();
  legs.forEach((leg, i) => {
    const key = normalizeFixtureKey(leg.homeTeam, leg.awayTeam);
    const list = byFixture.get(key) || [];
    list.push(i);
    byFixture.set(key, list);
  });

  byFixture.forEach((indices) => {
    if (indices.length < 2) return;
    for (let a = 0; a < indices.length; a++) {
      for (let b = a + 1; b < indices.length; b++) {
        const idxA = indices[a];
        const idxB = indices[b];
        const rel = checkSameFixtureRelationship(legs[idxA].market, legs[idxB].market);
        if (rel.kind === 'conflict') {
          hasCriticalConflict = true;
          conflictedLegIndices.add(idxA);
          conflictedLegIndices.add(idxB);
          correlationScore -= 48;
          probCorrelationFactor *= 0.15;
          warnings.push({
            severity: 'critical',
            legIndices: [idxA, idxB],
            title: `Conflicting Legs: ${legMetrics[idxA].fixture}`,
            detail: rel.detail,
          });
        } else if (rel.kind === 'redundant') {
          correlationScore -= 28;
          probCorrelationFactor *= 0.72;
          warnings.push({
            severity: 'warning',
            legIndices: [idxA, idxB],
            title: `Redundant Same-Match Market: ${legMetrics[idxA].fixture}`,
            detail: rel.detail,
          });
        } else {
          correlationScore -= 18;
          probCorrelationFactor *= 0.86;
          warnings.push({
            severity: 'warning',
            legIndices: [idxA, idxB],
            title: `Same-Fixture Correlation: ${legMetrics[idxA].fixture}`,
            detail: rel.detail,
          });
        }
      }
    }
  });

  // 2. Check league concentration (3+ legs from the same competition)
  const byLeague = new Map<string, number[]>();
  legMetrics.forEach((lm) => {
    const k = normalizeText(lm.league);
    if (!k || k === 'football') return;
    const arr = byLeague.get(k) || [];
    arr.push(lm.index);
    byLeague.set(k, arr);
  });

  byLeague.forEach((indices) => {
    if (indices.length >= 3) {
      correlationScore -= 10 + (indices.length - 3) * 4;
      probCorrelationFactor *= 0.94;
      warnings.push({
        severity: 'warning',
        legIndices: indices,
        title: `League Concentration (${legMetrics[indices[0]].league})`,
        detail: `${indices.length} legs share one competition schedule; refereeing trends, weather, or matchday variance affect all ${indices.length} simultaneously.`,
      });
    }
  });

  // 3. Check acca over-extension / longshot tail risk
  if (legMetrics.length >= 7) {
    correlationScore -= Math.min(18, (legMetrics.length - 6) * 3);
    warnings.push({
      severity: 'info',
      legIndices: legMetrics.map((l) => l.index),
      title: `Tail-Variance Warning (${legMetrics.length}-Fold Slip)`,
      detail: `Multiplying ${legMetrics.length} outcomes compounds vig tax and lowers baseline joint hit probability.`,
    });
  }

  correlationScore = Math.max(8, Math.min(99, Math.round(correlationScore)));

  const effectiveProb = hasCriticalConflict
    ? Math.min(0.02, naiveProb * probCorrelationFactor)
    : Math.min(0.95, Math.max(0.005, naiveProb * probCorrelationFactor));

  const naiveCombinedProbPct = Number((naiveProb * 100).toFixed(1));
  const effectiveProbabilityPct = Number((effectiveProb * 100).toFixed(1));
  const portfolioEvPct = Number(((effectiveProb * combinedOdds - 1) * 100).toFixed(1));

  // Quarter-Kelly fraction for bankroll discipline (capped cleanly)
  const b = Math.max(0.01, combinedOdds - 1);
  const fullKelly = (b * effectiveProb - (1 - effectiveProb)) / b;
  const kellyStakeFractionPct = Number(
    Math.max(0, Math.min(8.5, fullKelly * 0.25 * 100)).toFixed(2)
  );

  // Identify weakest leg (prioritize critical conflict leg with worst EV, otherwise lowest EV / highest odds variance)
  let weakestLegIndex: number | null = null;
  let weakestScore = Infinity;
  for (const lm of legMetrics) {
    const conflictPenalty = conflictedLegIndices.has(lm.index) ? -45 : 0;
    const variancePenalty = lm.odds >= 3.2 ? -6 : 0;
    const rankScore = lm.evPct + conflictPenalty + variancePenalty;
    if (rankScore < weakestScore) {
      weakestScore = rankScore;
      weakestLegIndex = lm.index;
    }
  }

  const weakestLeg = weakestLegIndex !== null ? legMetrics[weakestLegIndex] : null;
  const weakestLegReason = weakestLeg
    ? conflictedLegIndices.has(weakestLeg.index)
      ? `${weakestLeg.fixture} (${weakestLeg.market} @ ${weakestLeg.odds.toFixed(2)}) creates a mutually exclusive or overlapping conflict on the same fixture.`
      : weakestLeg.evPct < 0
      ? `${weakestLeg.fixture} (${weakestLeg.market} @ ${weakestLeg.odds.toFixed(2)}) carries ${weakestLeg.evPct.toFixed(1)}% expected value drag vs ${weakestLeg.modelProbPct}% model probability.`
      : `${weakestLeg.fixture} (${weakestLeg.market} @ ${weakestLeg.odds.toFixed(2)}) offers the narrowest EV edge (+${weakestLeg.evPct.toFixed(1)}%) and highest slip variance.`
    : 'No weak leg isolated.';

  let verdict: 'STRONG' | 'MODERATE' | 'HIGH_RISK' = 'MODERATE';
  if (hasCriticalConflict || correlationScore < 55 || portfolioEvPct < -6 || effectiveProbabilityPct < 8) {
    verdict = 'HIGH_RISK';
  } else if (correlationScore >= 80 && portfolioEvPct >= 2 && warnings.every((w) => w.severity !== 'critical')) {
    verdict = 'STRONG';
  }

  const safeStake = Math.max(10, Number(stake) || 100);
  const recommendedAction = hasCriticalConflict
    ? `Remove one of the conflicting same-match legs immediately to restore a valid slip structure.`
    : verdict === 'STRONG'
    ? `Portfolio diversification is healthy. Limit exposure to ~${Math.max(1, kellyStakeFractionPct).toFixed(1)}% of bankroll (~${Math.round(safeStake)} unit discipline).`
    : weakestLeg
    ? `Consider trimming or replacing ${weakestLeg.fixture} (${weakestLeg.market}) to lift joint probability and curb variance.`
    : 'Maintain flat unit staking across uncorrelated leagues.';

  return {
    verdict,
    correlationScore,
    naiveCombinedProbPct,
    effectiveProbabilityPct,
    combinedOdds,
    portfolioEvPct,
    kellyStakeFractionPct,
    weakestLegIndex,
    weakestLegReason,
    recommendedAction,
    warnings,
    legMetrics,
  };
}

function buildCacheKey(legs: SlipLegInput[], stake: number): string {
  const sig = legs
    .map(
      (l) =>
        `${normalizeText(l.homeTeam)}-${normalizeText(l.awayTeam)}:${normalizeText(l.market)}@${Number(l.odds || 0).toFixed(2)}:${Math.round(Number(l.confidence || 0))}`
    )
    .sort()
    .join('|');
  return `${sig}::${Math.round(Number(stake) || 100)}`;
}

function cleanJsonResponse(raw: string): string {
  let s = String(raw || '').trim();
  if (s.startsWith('```json')) {
    s = s.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  } else if (s.startsWith('```')) {
    s = s.replace(/^```\s*/i, '').replace(/\s*```$/, '');
  }
  return s.trim();
}

function extractUpstreamError(err: any): { status: number; message: string; code?: string } {
  const rawStatus = Number(err?.status || err?.statusCode || err?.cause?.status || 0);
  const rawMsg = String(err?.message || err || 'Failed to audit bet slip.');

  if (rawStatus === 401 || rawStatus === 403 || /api key|permission|unauthenticated/i.test(rawMsg)) {
    return {
      status: rawStatus === 401 ? 401 : 403,
      message: 'Gemini API authentication failed on the server. Verify GEMINI_API_KEY permissions.',
      code: 'GEMINI_AUTH_ERROR',
    };
  }
  if (rawStatus === 429 || /quota|rate limit|resource_exhausted/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please retry shortly.',
      code: 'GEMINI_RATE_LIMIT',
    };
  }
  if (rawStatus >= 500 && rawStatus < 600) {
    return {
      status: 502,
      message: 'Gemini model service is temporarily unavailable. Please retry.',
      code: 'GEMINI_UPSTREAM_5XX',
    };
  }
  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502,
    message: rawMsg,
    code: 'GEMINI_AUDIT_FAILED',
  };
}

function isTransientError(err: any): boolean {
  const status = Number(err?.status || err?.statusCode || 0);
  if (status === 429 || (status >= 500 && status < 600)) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('timeout') || msg.includes('econnreset') || msg.includes('unavailable');
}

const SLIP_AUDIT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Must be one of: STRONG, MODERATE, HIGH_RISK',
    },
    summary: {
      type: Type.STRING,
      description: '2-3 sentence institutional quantitative risk assessment of correlation, vig drag, and payout probability.',
    },
    weakestLegReason: {
      type: Type.STRING,
      description: 'Concise quantitative reason why the identified weakest leg drags slip EV or creates correlation risk.',
    },
    recommendedAction: {
      type: Type.STRING,
      description: 'Single concrete portfolio optimization step (e.g. drop leg, hedge, or trim stake sizing).',
    },
    warnings: {
      type: Type.ARRAY,
      description: 'Up to 4 prioritized risk or correlation warnings grounded in the supplied slip.',
      items: {
        type: Type.OBJECT,
        properties: {
          severity: { type: Type.STRING, description: 'critical, warning, or info' },
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
        },
        required: ['severity', 'title', 'detail'],
      },
    },
  },
  required: ['verdict', 'summary', 'weakestLegReason', 'recommendedAction', 'warnings'],
};

export async function handleBetSlipAudit(
  payload: BetSlipAuditRequest,
  deps: BetSlipAuditDeps = {}
): Promise<BetSlipAuditHandlerResult> {
  const legs = Array.isArray(payload?.legs)
    ? payload.legs.filter((l) => l && l.homeTeam && l.awayTeam && l.market)
    : [];

  if (legs.length === 0) {
    return {
      status: 400,
      body: {
        error: 'At least one valid bet slip selection is required to run an audit.',
        code: 'INVALID_LEGS',
      },
    };
  }

  const stake = Math.max(1, Number(payload?.stake) || 100);
  const currency = String(payload?.currency || 'USD').trim().toUpperCase();
  const nowMs = deps.now ? deps.now() : Date.now();
  const cacheKey = buildCacheKey(legs, stake);

  if (!payload?.forceRefresh) {
    const cached = auditCache.get(cacheKey);
    if (cached && cached.expiresAt > nowMs) {
      return {
        status: 200,
        body: {
          ...cached.data,
          cached: true,
        },
      };
    }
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

  const metrics = computeDeterministicSlipAudit(legs, stake);

  const legSummaryLines = metrics.legMetrics.map(
    (l) =>
      `Leg #${l.index + 1}: ${l.fixture} (${l.league}) · Market: ${l.market} @ ${l.odds.toFixed(2)} · Model Prob: ${l.modelProbPct}% vs Implied: ${l.impliedProbPct}% · EV: ${l.evPct >= 0 ? '+' : ''}${l.evPct}%`
  );

  const preWarningsText =
    metrics.warnings.length > 0
      ? metrics.warnings.map((w) => `[${w.severity.toUpperCase()}] ${w.title}: ${w.detail}`).join('\n')
      : 'None detected by rule pre-screen.';

  const prompt = `Audit the following multi-leg football bet slip for correlation conflicts, EV efficiency, and portfolio variance.

Slip Stake: ${currency} ${stake}
Combined Decimal Odds: ${metrics.combinedOdds.toFixed(2)}x
Correlation Independence Score: ${metrics.correlationScore}/100
Naive Joint Hit Probability: ${metrics.naiveCombinedProbPct}%
Correlation-Adjusted Effective Probability: ${metrics.effectiveProbabilityPct}%
Portfolio Expected Value: ${metrics.portfolioEvPct >= 0 ? '+' : ''}${metrics.portfolioEvPct}%
Quarter-Kelly Recommended Bankroll Fraction: ${metrics.kellyStakeFractionPct}%
Deterministic Verdict Baseline: ${metrics.verdict}
Weakest Leg Index (0-based): ${metrics.weakestLegIndex !== null ? metrics.weakestLegIndex : 'none'} (${metrics.weakestLegReason})

Selections:
${legSummaryLines.join('\n')}

Deterministic Pre-Screen Alerts:
${preWarningsText}`;

  const systemInstruction = `You are a quantitative sports risk manager auditing multi-leg football accumulators.
Rules:
1. Anchor all risk conclusions strictly to the provided selections, odds, probabilities, and pre-screen alerts. Never invent fixtures or odds not present in the slip.
2. Keep "verdict" strictly one of "STRONG", "MODERATE", or "HIGH_RISK". If any critical same-match conflict exists, verdict MUST be "HIGH_RISK".
3. Write a concise, objective "summary" (2-3 sentences), concrete "weakestLegReason", and actionable "recommendedAction".
4. Do not use promotional gambling promises or guarantees.`;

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

  let lastError: any = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_AUDITOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: SLIP_AUDIT_RESPONSE_SCHEMA,
        },
      });

      const rawText = cleanJsonResponse(response.text || '');
      if (!rawText) {
        return {
          status: 502,
          body: { error: 'Gemini returned an empty slip audit.', code: 'EMPTY_RESPONSE' },
        };
      }

      const parsed = JSON.parse(rawText);
      const rawVerdict = String(parsed?.verdict || metrics.verdict).toUpperCase();
      const hasCritical = metrics.warnings.some((w) => w.severity === 'critical');
      const normalizedVerdict: BetSlipAuditResult['verdict'] = hasCritical
        ? 'HIGH_RISK'
        : rawVerdict === 'STRONG' || rawVerdict === 'MODERATE' || rawVerdict === 'HIGH_RISK'
        ? (rawVerdict as BetSlipAuditResult['verdict'])
        : metrics.verdict;

      const modelWarnings: SlipCorrelationWarning[] = Array.isArray(parsed?.warnings)
        ? parsed.warnings.slice(0, 4).map((w: any, idx: number) => {
            const sev = String(w?.severity || 'info').toLowerCase();
            return {
              severity:
                sev === 'critical' || sev === 'warning' || sev === 'info'
                  ? (sev as 'critical' | 'warning' | 'info')
                  : 'info',
              legIndices: metrics.warnings[idx]?.legIndices || [],
              title: String(w?.title || 'Portfolio Observation').trim(),
              detail: String(w?.detail || '').trim(),
            };
          })
        : [];

      // Always preserve critical deterministic conflict alerts alongside Gemini risk insights
      const mergedWarnings = [
        ...metrics.warnings.filter((w) => w.severity === 'critical'),
        ...modelWarnings.filter(
          (mw) =>
            !metrics.warnings.some(
              (dw) => dw.severity === 'critical' && dw.title.toLowerCase() === mw.title.toLowerCase()
            )
        ),
      ].slice(0, 5);

      const result: BetSlipAuditResult = {
        verdict: normalizedVerdict,
        correlationScore: metrics.correlationScore,
        naiveCombinedProbPct: metrics.naiveCombinedProbPct,
        effectiveProbabilityPct: metrics.effectiveProbabilityPct,
        combinedOdds: metrics.combinedOdds,
        portfolioEvPct: metrics.portfolioEvPct,
        kellyStakeFractionPct: metrics.kellyStakeFractionPct,
        weakestLegIndex: metrics.weakestLegIndex,
        weakestLegReason: String(parsed?.weakestLegReason || metrics.weakestLegReason).trim(),
        recommendedAction: String(parsed?.recommendedAction || metrics.recommendedAction).trim(),
        summary: String(parsed?.summary || metrics.recommendedAction).trim(),
        warnings: mergedWarnings.length > 0 ? mergedWarnings : metrics.warnings,
        model: GEMINI_AUDITOR_MODEL,
        auditedAt: new Date(nowMs).toISOString(),
        cached: false,
      };

      if (auditCache.size >= MAX_CACHE_SIZE) {
        const oldestKey = auditCache.keys().next().value;
        if (oldestKey) auditCache.delete(oldestKey);
      }
      auditCache.set(cacheKey, { expiresAt: nowMs + CACHE_TTL_MS, data: result });

      return { status: 200, body: result };
    } catch (err: any) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      break;
    }
  }

  const mapped = extractUpstreamError(lastError);
  return {
    status: mapped.status,
    body: {
      error: mapped.message,
      code: mapped.code,
    },
  };
}
