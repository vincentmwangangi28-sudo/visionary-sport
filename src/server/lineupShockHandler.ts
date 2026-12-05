import { GoogleGenAI, Type } from '@google/genai';

export interface LineupShockApiRequest {
  homeTeam: string;
  awayTeam: string;
  league?: string;
  formationShift?: string;
  absences: Array<{
    team: 'HOME' | 'AWAY';
    playerName: string;
    role: string;
    status: string;
  }>;
  preLambdaH: number;
  preLambdaA: number;
  postLambdaH: number;
  postLambdaA: number;
  deltaHomeProb: number;
  deltaAhMinus025Prob: number;
  deltaOver25Prob: number;
  netXgSwing: number;
}

export interface LineupShockApiResponse {
  headline: string;
  tacticalBreakdown: string;
  vulnerableZones: string;
  repricedMarketAngles: string;
  model: string;
  generatedAt: string;
}

export interface LineupShockHandlerResult {
  status: number;
  body: LineupShockApiResponse | { error: string; code?: string };
}

export interface LineupShockDeps {
  apiKey?: string;
  createClient?: (apiKey: string) => {
    models: {
      generateContent: (params: any) => Promise<{ text?: string }>;
    };
  };
  now?: () => number;
}

const GEMINI_LINEUP_MODEL = 'gemini-4-hydrogen';

const LINEUP_SHOCK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING, description: 'Concise 6-10 word tactical lineup shock summary.' },
    tacticalBreakdown: { type: Type.STRING, description: '2 crisp sentences analyzing how the exact absences and tactical shift alter progression and finishing xG.' },
    vulnerableZones: { type: Type.STRING, description: '1-2 sentences identifying the specific flank, half-space, or defensive set-piece vulnerability created.' },
    repricedMarketAngles: { type: Type.STRING, description: 'Practical market translation across Asian Handicap -0.25/-0.75, Team Totals, and O/U 2.5 lines.' },
  },
  required: ['headline', 'tacticalBreakdown', 'vulnerableZones', 'repricedMarketAngles'],
};

function cleanJsonResponse(text: string): string {
  return String(text || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export async function handleLineupShockAnalysis(
  payload: LineupShockApiRequest,
  deps: LineupShockDeps = {}
): Promise<LineupShockHandlerResult> {
  if (!payload?.homeTeam || !payload?.awayTeam) {
    return {
      status: 400,
      body: { error: 'Both homeTeam and awayTeam are required.', code: 'INVALID_PAYLOAD' },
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

  const absenceText =
    Array.isArray(payload.absences) && payload.absences.length > 0
      ? payload.absences
          .map((a) => `[${a.team}] ${a.playerName} (${a.role}, ${a.status})`)
          .join(' | ')
      : 'Full starting XI reported fit; evaluating formation shift only.';

  const prompt = `Evaluate this pre-match starting-XI lineup shock and Poisson xG re-pricing:
Fixture: ${payload.homeTeam} vs ${payload.awayTeam} (${payload.league || 'Global Football'})
Formation / Tempo Shift: ${payload.formationShift || 'NONE'}
Reported Absences / Rotations: ${absenceText}
Expected Goals Shift: Home ${payload.preLambdaH.toFixed(2)} -> ${payload.postLambdaH.toFixed(2)} | Away ${payload.preLambdaA.toFixed(2)} -> ${payload.postLambdaA.toFixed(2)} (Net Swing: ${payload.netXgSwing > 0 ? '+' : ''}${payload.netXgSwing.toFixed(2)} xG)
Probability Shifts: Home Win ${payload.deltaHomeProb > 0 ? '+' : ''}${payload.deltaHomeProb}% | AH -0.25 Home ${payload.deltaAhMinus025Prob > 0 ? '+' : ''}${payload.deltaAhMinus025Prob}% | Over 2.5 ${payload.deltaOver25Prob > 0 ? '+' : ''}${payload.deltaOver25Prob}%`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_LINEUP_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          'You are a tactical football analyst and Asian Handicap pricing strategist. Explain lineup absence cascades strictly from the supplied roles, formation change, and xG shifts. Never fabricate injury news or match outcomes.',
        responseMimeType: 'application/json',
        responseSchema: LINEUP_SHOCK_SCHEMA,
      },
    });

    const raw = cleanJsonResponse(response.text || '');
    if (!raw) {
      return {
        status: 502,
        body: { error: 'Gemini returned an empty lineup shock analysis.', code: 'EMPTY_RESPONSE' },
      };
    }

    const parsed = JSON.parse(raw);
    const nowMs = deps.now ? deps.now() : Date.now();
    return {
      status: 200,
      body: {
        headline: String(parsed?.headline || `${payload.homeTeam} vs ${payload.awayTeam} Tactical Shock`).trim(),
        tacticalBreakdown: String(parsed?.tacticalBreakdown || '').trim(),
        vulnerableZones: String(parsed?.vulnerableZones || '').trim(),
        repricedMarketAngles: String(parsed?.repricedMarketAngles || '').trim(),
        model: GEMINI_LINEUP_MODEL,
        generatedAt: new Date(nowMs).toISOString(),
      },
    };
  } catch (err: any) {
    return {
      status: Number(err?.status) || 502,
      body: {
        error: err?.message || 'Failed to generate tactical lineup shock briefing.',
        code: 'UPSTREAM_GEMINI_ERROR',
      },
    };
  }
}
