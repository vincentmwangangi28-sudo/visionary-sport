import { GoogleGenAI, Type } from '@google/genai';
import { handleFootballRequest } from './footballHandler.ts';
import { isConcludedStatus } from './postMatchSummaryHandler.ts';

export interface PreMatchKeyBattle {
  area: string;
  homeEdge: string;
  awayEdge: string;
  verdict: string;
}

export interface PreMatchXgFactor {
  factor: string;
  impact: string;
  direction: 'home' | 'away' | 'neutral';
}

export interface PreMatchPreviewData {
  headline: string;
  tacticalOutlook: [string, string];
  keyBattles: PreMatchKeyBattle[];
  xgProjectionFactors: PreMatchXgFactor[];
  invalidationTrigger: string;
  homeXgUsed: number;
  awayXgUsed: number;
  model: string;
  generatedAt: string;
  cached?: boolean;
}

export interface PreMatchPreviewRequest {
  matchId?: string;
  homeTeam: string;
  awayTeam: string;
  league?: string;
  status?: string | null;
  matchDate?: string;
  homeXg?: number | string | null;
  awayXg?: number | string | null;
  homeOdds?: number;
  drawOdds?: number;
  awayOdds?: number;
  homeForm?: string;
  awayForm?: string;
  prediction?: string;
  confidence?: number;
  forceRefresh?: boolean;
}

export interface PreMatchHandlerResult {
  status: number;
  body: PreMatchPreviewData | { error: string; code?: string };
}

export interface PreMatchHandlerDeps {
  apiKey?: string;
  createClient?: (apiKey: string) => {
    models: {
      generateContent: (params: any) => Promise<{ text?: string }>;
    };
  };
  fetchFootballSummary?: (eventId: string, league?: string) => Promise<any>;
  now?: () => number;
}

const GEMINI_PREVIEW_MODEL = 'gemini-4-hydrogen';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_SIZE = 160;

const previewCache = new Map<string, { expiresAt: number; data: PreMatchPreviewData }>();

export function clearPreMatchPreviewCache(): void {
  previewCache.clear();
}

function buildCacheKey(req: PreMatchPreviewRequest): string {
  const h = req.homeTeam.trim().toLowerCase();
  const a = req.awayTeam.trim().toLowerCase();
  const datePart = req.matchDate ? String(req.matchDate).slice(0, 10) : '';
  return `${h}|${a}|${datePart}`;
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

function deriveNumericXgFallback(
  teamName: string,
  odds: number | undefined,
  isHome: boolean
): number {
  if (typeof odds === 'number' && Number.isFinite(odds) && odds > 1.05) {
    const implied = Math.min(0.85, Math.max(0.12, 1 / odds));
    const base = 0.72 + implied * 1.85 + (isHome ? 0.14 : 0);
    return Number(Math.max(0.65, Math.min(2.95, base)).toFixed(2));
  }
  const hash = teamName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return Number(((isHome ? 1.45 : 1.05) + (hash % 6) * 0.11).toFixed(2));
}

function extractUpstreamError(err: any): { status: number; message: string; code?: string } {
  const rawStatus = Number(err?.status || err?.statusCode || err?.cause?.status || 0);
  const rawMsg = String(err?.message || err || 'Failed to generate pre-match tactical preview.');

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

const PRE_MATCH_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: 'Concise tactical pre-match headline highlighting teams and strategic matchup.',
    },
    tacticalOutlook: {
      type: Type.ARRAY,
      description:
        'Exactly 2 substantive paragraphs: (1) tactical systems, pressing heights, and midfield control; (2) Expected Goals (xG) projection, defensive transitions, and probability edge vs odds.',
      items: { type: Type.STRING },
    },
    keyBattles: {
      type: Type.ARRAY,
      description: '2 to 4 concrete tactical battles shaping the matchup.',
      items: {
        type: Type.OBJECT,
        properties: {
          area: { type: Type.STRING, description: 'Pitch zone or phase, e.g. Wide Half-Spaces or Set Pieces' },
          homeEdge: { type: Type.STRING, description: 'Home side tactical profile in this zone' },
          awayEdge: { type: Type.STRING, description: 'Away side tactical profile in this zone' },
          verdict: { type: Type.STRING, description: 'Expected directional advantage' },
        },
        required: ['area', 'homeEdge', 'awayEdge', 'verdict'],
      },
    },
    xgProjectionFactors: {
      type: Type.ARRAY,
      description: '2 to 3 quantitative xG projection drivers for this fixture.',
      items: {
        type: Type.OBJECT,
        properties: {
          factor: { type: Type.STRING, description: 'e.g. Home High-Press PPDA vs Build-Up' },
          impact: { type: Type.STRING, description: 'Quantified xG or shot-volume effect' },
          direction: {
            type: Type.STRING,
            description: 'Must be one of: home, away, neutral',
          },
        },
        required: ['factor', 'impact', 'direction'],
      },
    },
    invalidationTrigger: {
      type: Type.STRING,
      description: 'Single concrete pre-kickoff team-news or tactical condition that invalidates the baseline projection.',
    },
    homeXgUsed: { type: Type.NUMBER },
    awayXgUsed: { type: Type.NUMBER },
  },
  required: [
    'headline',
    'tacticalOutlook',
    'keyBattles',
    'xgProjectionFactors',
    'invalidationTrigger',
    'homeXgUsed',
    'awayXgUsed',
  ],
};

export async function handlePreMatchPreview(
  payload: PreMatchPreviewRequest,
  deps: PreMatchHandlerDeps = {}
): Promise<PreMatchHandlerResult> {
  const homeTeam = String(payload?.homeTeam || '').trim();
  const awayTeam = String(payload?.awayTeam || '').trim();

  if (!homeTeam || !awayTeam) {
    return {
      status: 400,
      body: { error: 'Both homeTeam and awayTeam are required.', code: 'INVALID_TEAMS' },
    };
  }

  if (payload?.status && isConcludedStatus(payload.status)) {
    return {
      status: 409,
      body: {
        error: 'Match has already concluded; use /api/post-match-summary instead.',
        code: 'MATCH_ALREADY_CONCLUDED',
      },
    };
  }

  const nowMs = deps.now ? deps.now() : Date.now();
  const cacheKey = buildCacheKey(payload);
  if (!payload.forceRefresh) {
    const cachedEntry = previewCache.get(cacheKey);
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

  // Enrich with server ESPN summary (venue, referee, H2H, starters) when numeric eventId is available
  let venueName = '';
  let refereeName = '';
  let h2hLines: string[] = [];
  let projectedLineupNote = '';

  const eventIdMatch = String(payload.matchId || '').match(/(\d{6,})/);
  if (eventIdMatch) {
    try {
      const fetchSummary =
        deps.fetchFootballSummary ||
        ((eventId: string, league?: string) =>
          handleFootballRequest({ type: 'summary', eventId, league }));
      const espnData = await fetchSummary(eventIdMatch[1], payload.league);
      const espnSummary = espnData?.summary || espnData;
      if (espnSummary) {
        if (espnSummary.venue?.name) {
          venueName = [espnSummary.venue.name, espnSummary.venue.city].filter(Boolean).join(', ');
        }
        if (espnSummary.referee) {
          refereeName = String(espnSummary.referee);
        }
        if (Array.isArray(espnSummary.headToHead) && espnSummary.headToHead.length > 0) {
          h2hLines = espnSummary.headToHead.slice(0, 4).map((g: any) => {
            const h = g.homeTeam || homeTeam;
            const a = g.awayTeam || awayTeam;
            const hs = g.homeScore ?? '';
            const as = g.awayScore ?? '';
            return `${h} ${hs}-${as} ${a}${g.date ? ` (${String(g.date).slice(0, 10)})` : ''}`;
          });
        }
        const homeStarters = Array.isArray(espnSummary.rosters?.home?.starters)
          ? espnSummary.rosters.home.starters.slice(0, 6).map((p: any) => p.name).filter(Boolean)
          : [];
        const awayStarters = Array.isArray(espnSummary.rosters?.away?.starters)
          ? espnSummary.rosters.away.starters.slice(0, 6).map((p: any) => p.name).filter(Boolean)
          : [];
        if (homeStarters.length > 0 || awayStarters.length > 0) {
          projectedLineupNote = `Listed personnel: ${homeTeam} [${homeStarters.join(', ') || 'TBD'}] vs ${awayTeam} [${awayStarters.join(', ') || 'TBD'}]`;
        }
      }
    } catch {
      // Enrichment failure should not block pre-match Gemini generation
    }
  }

  const parsedHomeXg = Number(payload.homeXg);
  const parsedAwayXg = Number(payload.awayXg);
  const homeXgUsed =
    Number.isFinite(parsedHomeXg) && parsedHomeXg > 0
      ? Number(parsedHomeXg.toFixed(2))
      : deriveNumericXgFallback(homeTeam, payload.homeOdds, true);
  const awayXgUsed =
    Number.isFinite(parsedAwayXg) && parsedAwayXg > 0
      ? Number(parsedAwayXg.toFixed(2))
      : deriveNumericXgFallback(awayTeam, payload.awayOdds, false);

  const contextLines: string[] = [
    `Competition: ${payload.league || 'Football League'}`,
    `Fixture: ${homeTeam} vs ${awayTeam} (Pre-Match Tactical Preview)`,
    `Model xG Baseline: ${homeTeam} ${homeXgUsed.toFixed(2)} xG vs ${awayTeam} ${awayXgUsed.toFixed(2)} xG`,
  ];

  if (payload.matchDate) contextLines.push(`Kickoff: ${payload.matchDate}`);
  if (venueName) contextLines.push(`Venue: ${venueName}`);
  if (refereeName) contextLines.push(`Match Official: ${refereeName}`);
  if (payload.homeForm) contextLines.push(`${homeTeam} Recent Form: ${payload.homeForm}`);
  if (payload.awayForm) contextLines.push(`${awayTeam} Recent Form: ${payload.awayForm}`);
  if (
    typeof payload.homeOdds === 'number' &&
    typeof payload.drawOdds === 'number' &&
    typeof payload.awayOdds === 'number'
  ) {
    contextLines.push(
      `1X2 Reference Odds: Home ${payload.homeOdds.toFixed(2)} · Draw ${payload.drawOdds.toFixed(2)} · Away ${payload.awayOdds.toFixed(2)}`
    );
  }
  if (payload.prediction) {
    contextLines.push(
      `Quantitative Poisson Leaning: ${payload.prediction}${
        typeof payload.confidence === 'number' ? ` (${payload.confidence}% model confidence)` : ''
      }`
    );
  }
  if (h2hLines.length > 0) {
    contextLines.push(`Recent Head-to-Head Meetings: ${h2hLines.join('; ')}`);
  }
  if (projectedLineupNote) {
    contextLines.push(projectedLineupNote);
  }

  const systemInstruction = `You are a senior football tactical analyst and Expected Goals (xG) researcher preparing an objective pre-match briefing.
Rules:
1. Write EXACTLY 2 substantive paragraphs in "tacticalOutlook":
   - Paragraph 1: Tactical setup, build-up vs pressing dynamics, territorial zones, and midfield structure. Never invent player names that were not provided.
   - Paragraph 2: Expected Goals (xG) balance (${homeTeam} ${homeXgUsed.toFixed(2)} xG vs ${awayTeam} ${awayXgUsed.toFixed(2)} xG), chance-creation asymmetries, and transition risk vs bookmaker pricing.
2. Provide 2 to 4 concrete entries in "keyBattles" and 2 to 3 concrete entries in "xgProjectionFactors" (each direction strictly "home", "away", or "neutral").
3. Provide a crisp "invalidationTrigger" specifying what team-news or tactical shift prior to kickoff would materially alter the forecast.
4. Maintain a neutral, analytical editorial tone. Never use promotional gambling claims, guarantees, or hype.`;

  const prompt = `Generate a structured pre-match tactical & xG preview for:\n\n${contextLines.join('\n')}`;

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
        model: GEMINI_PREVIEW_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: PRE_MATCH_RESPONSE_SCHEMA,
        },
      });

      const rawText = cleanJsonResponse(response.text || '');
      if (!rawText) {
        return {
          status: 502,
          body: { error: 'Gemini returned an empty pre-match preview.', code: 'EMPTY_RESPONSE' },
        };
      }

      const parsed = JSON.parse(rawText);
      const rawOutlook = Array.isArray(parsed?.tacticalOutlook)
        ? parsed.tacticalOutlook.map((p: any) => String(p || '').trim()).filter(Boolean)
        : [];

      if (rawOutlook.length < 2) {
        return {
          status: 502,
          body: {
            error: 'Gemini response did not include the required 2-paragraph tactical outlook.',
            code: 'INVALID_STRUCTURE',
          },
        };
      }

      const normalizeDirection = (dir: any): 'home' | 'away' | 'neutral' => {
        const clean = String(dir || '').trim().toLowerCase();
        if (clean === 'home' || clean === 'away') return clean;
        return 'neutral';
      };

      const result: PreMatchPreviewData = {
        headline: String(parsed?.headline || `${homeTeam} vs ${awayTeam}: Pre-Match Tactical & xG Briefing`).trim(),
        tacticalOutlook: [rawOutlook[0], rawOutlook[1]],
        keyBattles: Array.isArray(parsed?.keyBattles)
          ? parsed.keyBattles.slice(0, 4).map((b: any) => ({
              area: String(b?.area || 'Midfield Control').trim(),
              homeEdge: String(b?.homeEdge || '').trim(),
              awayEdge: String(b?.awayEdge || '').trim(),
              verdict: String(b?.verdict || '').trim(),
            }))
          : [],
        xgProjectionFactors: Array.isArray(parsed?.xgProjectionFactors)
          ? parsed.xgProjectionFactors.slice(0, 3).map((f: any) => ({
              factor: String(f?.factor || 'Chance Creation Split').trim(),
              impact: String(f?.impact || '').trim(),
              direction: normalizeDirection(f?.direction),
            }))
          : [],
        invalidationTrigger: String(
          parsed?.invalidationTrigger || 'Late rotation to core midfield or primary striker lineup availability.'
        ).trim(),
        homeXgUsed: Number.isFinite(Number(parsed?.homeXgUsed)) ? Number(Number(parsed.homeXgUsed).toFixed(2)) : homeXgUsed,
        awayXgUsed: Number.isFinite(Number(parsed?.awayXgUsed)) ? Number(Number(parsed.awayXgUsed).toFixed(2)) : awayXgUsed,
        model: GEMINI_PREVIEW_MODEL,
        generatedAt: new Date(nowMs).toISOString(),
        cached: false,
      };

      if (previewCache.size >= MAX_CACHE_SIZE) {
        const oldestKey = previewCache.keys().next().value;
        if (oldestKey) previewCache.delete(oldestKey);
      }
      previewCache.set(cacheKey, { expiresAt: nowMs + CACHE_TTL_MS, data: result });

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
