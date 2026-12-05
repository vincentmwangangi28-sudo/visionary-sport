import { GoogleGenAI, Type } from '@google/genai';

export interface CalibrationCritiqueRequest {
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
  tierFilter?: string;
  decileSummary: Array<{
    rangeLabel: string;
    count: number;
    avgPredictedPct: number;
    actualWinPct: number;
    calibrationGapPct: number;
  }>;
}

export interface CalibrationCritiqueResponse {
  verdictHeadline: string;
  calibrationDiagnosis: string;
  sharpMarketEdge: string;
  stakingRecommendation: string;
  model: string;
  generatedAt: string;
}

export interface CalibrationCritiqueHandlerResult {
  status: number;
  body: CalibrationCritiqueResponse | { error: string; code?: string };
}

export interface CalibrationCritiqueDeps {
  apiKey?: string;
  createClient?: (apiKey: string) => {
    models: {
      generateContent: (params: any) => Promise<{ text?: string }>;
    };
  };
  now?: () => number;
}

const GEMINI_CALIBRATION_MODEL = 'gemini-4-hydrogen';

const CALIBRATION_CRITIQUE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdictHeadline: { type: Type.STRING, description: 'Concise 6-10 word statistical verdict on calibration quality.' },
    calibrationDiagnosis: { type: Type.STRING, description: '2 sentences diagnosing Brier Skill Score and decile over/under-confidence drift.' },
    sharpMarketEdge: { type: Type.STRING, description: '1-2 sentences evaluating Closing Line Value beat rate vs market efficiency.' },
    stakingRecommendation: { type: Type.STRING, description: 'Clear operational advice comparing flat vs fractional Kelly sizing given observed calibration.' },
  },
  required: ['verdictHeadline', 'calibrationDiagnosis', 'sharpMarketEdge', 'stakingRecommendation'],
};

function cleanJsonResponse(text: string): string {
  return String(text || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export async function handleCalibrationCritique(
  payload: CalibrationCritiqueRequest,
  deps: CalibrationCritiqueDeps = {}
): Promise<CalibrationCritiqueHandlerResult> {
  if (!payload || typeof payload.totalEntries !== 'number' || payload.totalEntries <= 0) {
    return {
      status: 400,
      body: { error: 'At least one calibration entry is required.', code: 'INVALID_PAYLOAD' },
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

  const decileLines = (Array.isArray(payload.decileSummary) ? payload.decileSummary : [])
    .map(
      (b) =>
        `${b.rangeLabel} (n=${b.count}): Pred ${b.avgPredictedPct}% vs Actual ${b.actualWinPct}% (Gap ${b.calibrationGapPct > 0 ? '+' : ''}${b.calibrationGapPct}%)`
    )
    .join('\n');

  const prompt = `Audit this football forecasting ledger calibration summary:
Tier Filter: ${payload.tierFilter || 'All Competitions'}
Sample Size: ${payload.totalEntries} settled picks · Hit Rate: ${payload.overallAccuracyPct}%
Model Brier Score: ${payload.modelBrierScore} vs Baseline Bookie Implied Brier: ${payload.baselineImpliedBrier} (BSS: ${payload.brierSkillScorePct}%)
Average Log-Loss: ${payload.avgLogLoss}
Closing Line Value (CLV) Beat Rate: ${payload.clvBeatRatePct}% (Avg CLV: ${payload.avgClvPct > 0 ? '+' : ''}${payload.avgClvPct}%)
Simulated Yield: Flat ROI ${payload.flatRoiPct}% vs Fractional Kelly ROI ${payload.kellyRoiPct}%
Decile Reliability Buckets:
${decileLines || 'Single aggregate sample'}`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_CALIBRATION_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an institutional sports quantitative risk auditor. Critique probability calibration, Brier Skill Score, CLV capture, and Kelly drawdown strictly from the provided numerical metrics without exaggeration.',
        responseMimeType: 'application/json',
        responseSchema: CALIBRATION_CRITIQUE_SCHEMA,
      },
    });

    const raw = cleanJsonResponse(response.text || '');
    if (!raw) {
      return {
        status: 502,
        body: { error: 'Gemini returned an empty calibration audit.', code: 'EMPTY_RESPONSE' },
      };
    }

    const parsed = JSON.parse(raw);
    const nowMs = deps.now ? deps.now() : Date.now();
    return {
      status: 200,
      body: {
        verdictHeadline: String(parsed?.verdictHeadline || 'Brier & CLV Calibration Audit Complete').trim(),
        calibrationDiagnosis: String(parsed?.calibrationDiagnosis || '').trim(),
        sharpMarketEdge: String(parsed?.sharpMarketEdge || '').trim(),
        stakingRecommendation: String(parsed?.stakingRecommendation || '').trim(),
        model: GEMINI_CALIBRATION_MODEL,
        generatedAt: new Date(nowMs).toISOString(),
      },
    };
  } catch (err: any) {
    return {
      status: Number(err?.status) || 502,
      body: {
        error: err?.message || 'Failed to run Gemini calibration critique.',
        code: 'UPSTREAM_GEMINI_ERROR',
      },
    };
  }
}
