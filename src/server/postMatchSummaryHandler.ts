import { GoogleGenAI, Type } from '@google/genai';
import { handleFootballRequest } from './footballHandler.ts';

export interface PostMatchTurningPoint {
  minute: string;
  title: string;
  impact: string;
}

export interface PostMatchXgAnomaly {
  metric: string;
  expectedValue: string;
  actualValue: string;
  verdict: string;
}

export interface PostMatchSummaryData {
  headline: string;
  paragraphs: [string, string, string];
  tacticalTurningPoints: PostMatchTurningPoint[];
  xgAnomalies: PostMatchXgAnomaly[];
  homeXgUsed: number;
  awayXgUsed: number;
  model: string;
  generatedAt: string;
  cached?: boolean;
}

export interface PostMatchSummaryRequest {
  matchId?: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  status?: string | null;
  homeScore: number;
  awayScore: number;
  matchDate?: string;
  homeXg?: number | string | null;
  awayXg?: number | string | null;
  homePossession?: number;
  awayPossession?: number;
  homeShots?: number;
  awayShots?: number;
  homeOnTarget?: number;
  awayOnTarget?: number;
  homeCorners?: number;
  awayCorners?: number;
  preMatchPrediction?: string;
  confidence?: number;
  keyEvents?: Array<{
    minute?: string;
    type?: string;
    team?: string;
    player?: string;
    text?: string;
  }>;
  forceRefresh?: boolean;
}

export interface PostMatchHandlerResult {
  status: number;
  body: PostMatchSummaryData | { error: string; code?: string };
}

export interface PostMatchHandlerDeps {
  apiKey?: string;
  createClient?: (apiKey: string) => {
    models: {
      generateContent: (params: any) => Promise<{ text?: string }>;
    };
  };
  fetchFootballSummary?: (eventId: string, league?: string) => Promise<any>;
  now?: () => number;
}

const CONCLUDED_STATUSES = new Set([
  'finished',
  'ft',
  'completed',
  'full_time',
  'full-time',
  'final',
  'ended',
]);

const GEMINI_SUMMARY_MODEL = 'gemini-4-hydrogen';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_SIZE = 120;

const summaryCache = new Map<string, { expiresAt: number; data: PostMatchSummaryData }>();

export function isConcludedStatus(status?: string | null): boolean {
  if (!status) return false;
  return CONCLUDED_STATUSES.has(String(status).trim().toLowerCase());
}

export function clearPostMatchSummaryCache(): void {
  summaryCache.clear();
}

function buildCacheKey(req: PostMatchSummaryRequest): string {
  const h = req.homeTeam.trim().toLowerCase();
  const a = req.awayTeam.trim().toLowerCase();
  const datePart = req.matchDate ? String(req.matchDate).slice(0, 10) : '';
  return `${h}|${a}|${req.homeScore}-${req.awayScore}|${datePart}`;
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

function estimateFallbackNumericXg(
  score: number,
  shots?: number,
  onTarget?: number,
  isHome?: boolean
): number {
  if (typeof shots === 'number' && shots > 0) {
    const sot = typeof onTarget === 'number' ? onTarget : Math.round(shots * 0.35);
    const raw = sot * 0.24 + Math.max(0, shots - sot) * 0.05 + (isHome ? 0.12 : 0);
    return Number(Math.max(0.25, Math.min(4.5, raw)).toFixed(2));
  }
  const base = score * 0.78 + (isHome ? 0.48 : 0.34);
  return Number(Math.max(0.25, Math.min(4.2, base)).toFixed(2));
}

function extractUpstreamError(err: any): { status: number; message: string; code?: string } {
  const rawStatus = Number(err?.status || err?.statusCode || err?.cause?.status || 0);
  const rawMsg = String(err?.message || err || 'Failed to generate post-match summary.');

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
      message: 'Gemini API rate limit reached. Please retry in a few moments.',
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
    code: 'GEMINI_GENERATION_FAILED',
  };
}

function isTransientError(err: any): boolean {
  const status = Number(err?.status || err?.statusCode || 0);
  if (status === 429 || (status >= 500 && status < 600)) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('timeout') || msg.includes('econnreset') || msg.includes('unavailable');
}

const POST_MATCH_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: 'Concise editorial match recap headline mentioning teams and tactical theme.',
    },
    paragraphs: {
      type: Type.ARRAY,
      description:
        'Exactly 3 well-structured paragraphs: (1) tactical setup and match flow, (2) key tactical turning points with timings and adjustments, (3) Expected Goals (xG) anomalies comparing underlying chance quality against the scoreline.',
      items: { type: Type.STRING },
    },
    tacticalTurningPoints: {
      type: Type.ARRAY,
      description: '2 to 4 decisive tactical inflection points from the match.',
      items: {
        type: Type.OBJECT,
        properties: {
          minute: { type: Type.STRING, description: "Minute or phase label, e.g. 58' or HT" },
          title: { type: Type.STRING, description: 'Short tactical inflection title' },
          impact: { type: Type.STRING, description: 'Concise tactical impact on shape or momentum' },
        },
        required: ['minute', 'title', 'impact'],
      },
    },
    xgAnomalies: {
      type: Type.ARRAY,
      description: '2 to 3 concrete Expected Goals (xG) vs actual outcome anomalies.',
      items: {
        type: Type.OBJECT,
        properties: {
          metric: { type: Type.STRING, description: 'e.g. Home Finishing Delta or Shot Quality Split' },
          expectedValue: { type: Type.STRING, description: 'e.g. 1.68 xG' },
          actualValue: { type: Type.STRING, description: 'e.g. 3 Goals' },
          verdict: {
            type: Type.STRING,
            description: 'Analytical takeaway on clinical overperformance, underperformance, or variance.',
          },
        },
        required: ['metric', 'expectedValue', 'actualValue', 'verdict'],
      },
    },
    homeXgUsed: { type: Type.NUMBER },
    awayXgUsed: { type: Type.NUMBER },
  },
  required: ['headline', 'paragraphs', 'tacticalTurningPoints', 'xgAnomalies', 'homeXgUsed', 'awayXgUsed'],
};

export async function handlePostMatchSummary(
  payload: PostMatchSummaryRequest,
  deps: PostMatchHandlerDeps = {}
): Promise<PostMatchHandlerResult> {
  const homeTeam = String(payload?.homeTeam || '').trim();
  const awayTeam = String(payload?.awayTeam || '').trim();
  const homeScore = Number(payload?.homeScore);
  const awayScore = Number(payload?.awayScore);

  if (!homeTeam || !awayTeam) {
    return {
      status: 400,
      body: { error: 'Both homeTeam and awayTeam are required.', code: 'INVALID_TEAMS' },
    };
  }

  if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore) || homeScore < 0 || awayScore < 0) {
    return {
      status: 400,
      body: {
        error: 'Valid non-negative final homeScore and awayScore are required.',
        code: 'INVALID_SCORE',
      },
    };
  }

  if (payload?.status && !isConcludedStatus(payload.status)) {
    return {
      status: 400,
      body: {
        error: 'Post-match summary can only be generated after the match has concluded.',
        code: 'MATCH_NOT_CONCLUDED',
      },
    };
  }

  const nowMs = deps.now ? deps.now() : Date.now();
  const cacheKey = buildCacheKey(payload);
  if (!payload.forceRefresh) {
    const cachedEntry = summaryCache.get(cacheKey);
    if (cachedEntry && cachedEntry.expiresAt > nowMs) {
      return {
        status: 200,
        body: {
          ...cachedEntry.data,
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

  // Optionally enrich from server ESPN summary if numeric eventId is available and telemetry is sparse
  let enrichedEvents = Array.isArray(payload.keyEvents) ? [...payload.keyEvents] : [];
  let homePossession = payload.homePossession;
  let awayPossession = payload.awayPossession;
  let homeShots = payload.homeShots;
  let awayShots = payload.awayShots;
  let homeOnTarget = payload.homeOnTarget;
  let awayOnTarget = payload.awayOnTarget;
  let homeCorners = payload.homeCorners;
  let awayCorners = payload.awayCorners;

  const eventIdMatch = String(payload.matchId || '').match(/(\d{6,})/);
  if (
    eventIdMatch &&
    (enrichedEvents.length === 0 || homeShots === undefined || homePossession === undefined)
  ) {
    try {
      const fetchSummary =
        deps.fetchFootballSummary ||
        ((eventId: string, league?: string) =>
          handleFootballRequest({ type: 'summary', eventId, league }));
      const espnData = await fetchSummary(eventIdMatch[1], payload.league);
      const espnSummary = espnData?.summary || espnData;
      if (espnSummary) {
        if (enrichedEvents.length === 0 && Array.isArray(espnSummary.matchEvents)) {
          enrichedEvents = espnSummary.matchEvents.slice(0, 18);
        }
        const st = espnSummary.matchStats;
        if (st) {
          if (homePossession === undefined && typeof st.homePossession === 'number') {
            homePossession = st.homePossession;
            awayPossession = st.awayPossession;
          }
          if (homeShots === undefined && typeof st.homeShots === 'number') {
            homeShots = st.homeShots;
            awayShots = st.awayShots;
          }
          if (homeOnTarget === undefined && typeof st.homeOnTarget === 'number') {
            homeOnTarget = st.homeOnTarget;
            awayOnTarget = st.awayOnTarget;
          }
          if (homeCorners === undefined && typeof st.homeCorners === 'number') {
            homeCorners = st.homeCorners;
            awayCorners = st.awayCorners;
          }
        }
      }
    } catch {
      // Enrichment failure should not block Gemini post-match generation
    }
  }

  const parsedHomeXg = Number(payload.homeXg);
  const parsedAwayXg = Number(payload.awayXg);
  const homeXgUsed =
    Number.isFinite(parsedHomeXg) && parsedHomeXg > 0
      ? Number(parsedHomeXg.toFixed(2))
      : estimateFallbackNumericXg(homeScore, homeShots, homeOnTarget, true);
  const awayXgUsed =
    Number.isFinite(parsedAwayXg) && parsedAwayXg > 0
      ? Number(parsedAwayXg.toFixed(2))
      : estimateFallbackNumericXg(awayScore, awayShots, awayOnTarget, false);

  const homeXgDiff = Number((homeScore - homeXgUsed).toFixed(2));
  const awayXgDiff = Number((awayScore - awayXgUsed).toFixed(2));

  const telemetryLines: string[] = [
    `Competition: ${payload.league || 'Football League'}`,
    `Fixture: ${homeTeam} ${homeScore} - ${awayScore} ${awayTeam} (Full-Time Concluded)`,
    `Expected Goals (xG): ${homeTeam} ${homeXgUsed.toFixed(2)} xG (actual delta ${homeXgDiff >= 0 ? '+' : ''}${homeXgDiff.toFixed(2)}) vs ${awayTeam} ${awayXgUsed.toFixed(2)} xG (actual delta ${awayXgDiff >= 0 ? '+' : ''}${awayXgDiff.toFixed(2)})`,
  ];

  if (payload.matchDate) {
    telemetryLines.push(`Match Date: ${payload.matchDate}`);
  }
  if (typeof homePossession === 'number' && typeof awayPossession === 'number') {
    telemetryLines.push(`Possession: ${homePossession}% - ${awayPossession}%`);
  }
  if (typeof homeShots === 'number' && typeof awayShots === 'number') {
    telemetryLines.push(
      `Total Shots (On Target): ${homeTeam} ${homeShots} (${homeOnTarget ?? 'N/A'}) vs ${awayTeam} ${awayShots} (${awayOnTarget ?? 'N/A'})`
    );
  }
  if (typeof homeCorners === 'number' && typeof awayCorners === 'number') {
    telemetryLines.push(`Corners: ${homeCorners} - ${awayCorners}`);
  }
  if (payload.preMatchPrediction) {
    telemetryLines.push(
      `Pre-Match Model Projection: ${payload.preMatchPrediction}${
        typeof payload.confidence === 'number' ? ` (${payload.confidence}% model confidence)` : ''
      }`
    );
  }
  if (enrichedEvents.length > 0) {
    const formattedEvents = enrichedEvents
      .slice(0, 14)
      .map((ev) => {
        const min = ev.minute ? `${ev.minute}'` : '';
        const teamSide = ev.team === 'home' ? homeTeam : ev.team === 'away' ? awayTeam : '';
        const actor = ev.player ? ` (${ev.player})` : '';
        return `- ${[min, ev.type, teamSide, ev.text].filter(Boolean).join(' · ')}${actor}`;
      })
      .join('\n');
    telemetryLines.push(`Recorded Match Timeline & Events:\n${formattedEvents}`);
  } else {
    telemetryLines.push(
      'Recorded Match Timeline: Minute-by-minute event log unavailable; focus tactical turning-point commentary on phase shifts, game-state transitions after the opening goal, half-time structural adjustments, and late game management grounded strictly in the final score and xG metrics.'
    );
  }

  const systemInstruction = `You are a senior football tactical analyst and Expected Goals (xG) quantitative researcher writing an authoritative post-match briefing.
Rules:
1. Write EXACTLY 3 substantive paragraphs in the "paragraphs" array:
   - Paragraph 1: Overall match flow, territorial/possession balance, and tactical shape across both halves.
   - Paragraph 2: Key tactical turning points (goal timings, pressing height changes, half-time adjustments, structural counters, or disciplinary shifts). Never fabricate specific player names unless they appear in the supplied timeline.
   - Paragraph 3: Expected Goals (xG) anomaly analysis — explicitly evaluate the difference between actual goals and xG (${homeTeam}: ${homeScore} goals vs ${homeXgUsed.toFixed(2)} xG; ${awayTeam}: ${awayScore} goals vs ${awayXgUsed.toFixed(2)} xG), shot quality versus volume, finishing efficiency or goalkeeping overperformance, and whether the result reflected underlying chance creation.
2. Provide 2 to 4 concise entries in "tacticalTurningPoints" and 2 to 3 concrete entries in "xgAnomalies".
3. Keep tone strictly analytical and neutral. Never use promotional gambling phrases or guarantees.`;

  const prompt = `Generate the 3-paragraph post-match tactical & xG anomaly breakdown for this concluded match:\n\n${telemetryLines.join('\n')}`;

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
        model: GEMINI_SUMMARY_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: POST_MATCH_RESPONSE_SCHEMA,
        },
      });

      const rawText = cleanJsonResponse(response.text || '');
      if (!rawText) {
        return {
          status: 502,
          body: { error: 'Gemini returned an empty response for this match.', code: 'EMPTY_RESPONSE' },
        };
      }

      const parsed = JSON.parse(rawText);
      const rawParagraphs = Array.isArray(parsed?.paragraphs)
        ? parsed.paragraphs.map((p: any) => String(p || '').trim()).filter(Boolean)
        : [];

      if (rawParagraphs.length < 3) {
        return {
          status: 502,
          body: {
            error: 'Gemini response did not include the required 3-paragraph tactical breakdown.',
            code: 'INVALID_STRUCTURE',
          },
        };
      }

      const result: PostMatchSummaryData = {
        headline: String(parsed?.headline || `${homeTeam} ${homeScore}–${awayScore} ${awayTeam}: Post-Match Tactical & xG Review`).trim(),
        paragraphs: [rawParagraphs[0], rawParagraphs[1], rawParagraphs[2]],
        tacticalTurningPoints: Array.isArray(parsed?.tacticalTurningPoints)
          ? parsed.tacticalTurningPoints.slice(0, 4).map((tp: any) => ({
              minute: String(tp?.minute || 'FT').trim(),
              title: String(tp?.title || 'Tactical Shift').trim(),
              impact: String(tp?.impact || '').trim(),
            }))
          : [],
        xgAnomalies: Array.isArray(parsed?.xgAnomalies)
          ? parsed.xgAnomalies.slice(0, 3).map((xa: any) => ({
              metric: String(xa?.metric || 'xG Differential').trim(),
              expectedValue: String(xa?.expectedValue || '').trim(),
              actualValue: String(xa?.actualValue || '').trim(),
              verdict: String(xa?.verdict || '').trim(),
            }))
          : [],
        homeXgUsed: Number.isFinite(Number(parsed?.homeXgUsed)) ? Number(Number(parsed.homeXgUsed).toFixed(2)) : homeXgUsed,
        awayXgUsed: Number.isFinite(Number(parsed?.awayXgUsed)) ? Number(Number(parsed.awayXgUsed).toFixed(2)) : awayXgUsed,
        model: GEMINI_SUMMARY_MODEL,
        generatedAt: new Date(nowMs).toISOString(),
        cached: false,
      };

      if (summaryCache.size >= MAX_CACHE_SIZE) {
        const oldestKey = summaryCache.keys().next().value;
        if (oldestKey) summaryCache.delete(oldestKey);
      }
      summaryCache.set(cacheKey, { expiresAt: nowMs + CACHE_TTL_MS, data: result });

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
