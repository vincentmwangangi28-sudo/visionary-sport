import { GoogleGenAI } from '@google/genai';
import {
  fetchBraveMatchGrounding,
  handleBraveSearchRequest,
  BraveNewsResultItem,
} from './braveSearchHandler.ts';
import { getCachedUpcomingFixturesSync, fetchServerUpcomingFixtures } from './footballHandler.ts';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface GroundingData {
  webSearchQueries: string[];
  sources: GroundingSource[];
  groundedWithGoogleSearch: boolean;
  groundedWithBraveSearch?: boolean;
  modelUsed: string;
  searchEntryPoint?: string | null;
}

export interface GeminiTaskResponse<T = any> {
  success: boolean;
  result: T;
  groundingMetadata: GroundingData;
  fallback_used?: boolean;
  unavailable?: boolean;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanJsonText(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return cleaned.trim();
}

const BRAVE_GROUNDED_TASKS = new Set([
  'match_analysis',
  'quick_insight',
  'team_news_injuries',
  'match_qa',
  'football_news',
  'viral_keywords',
  'ai_chat',
]);

export async function handleGeminiTask(task: string, payload: any): Promise<GeminiTaskResponse> {
  const ai = getGeminiClient();
  const homeName = payload?.homeTeam || payload?.matchContext?.homeTeam || 'Home Team';
  const awayName = payload?.awayTeam || payload?.matchContext?.awayTeam || 'Away Team';

  let braveGrounding: {
    queries: string[];
    sources: Array<{ title: string; uri: string }>;
    contextSnippets: string[];
    newsItems?: BraveNewsResultItem[];
  } | null = null;

  if (BRAVE_GROUNDED_TASKS.has(task)) {
    if (task === 'ai_chat' || task === 'match_qa') {
      const userQuestion = String(payload?.message || payload?.question || '').trim();
      const customQuery = userQuestion
        ? `${userQuestion} football statistics tactical analysis`
        : `${homeName} vs ${awayName} football injury lineup tactical news`;
      const searchRes = await handleBraveSearchRequest({
        q: customQuery,
        type: 'match_intel',
        count: 5,
      }).catch(() => null);
      if (searchRes && (searchRes.newsResults.length > 0 || searchRes.webResults.length > 0)) {
        braveGrounding = {
          queries: [customQuery],
          sources: searchRes.groundingSources.slice(0, 6).map((s) => ({ title: s.title, uri: s.uri })),
          contextSnippets: [
            ...searchRes.newsResults.slice(0, 3).map((n) => `[${n.source} - ${n.age}] ${n.title}: ${n.description}`),
            ...searchRes.webResults.slice(0, 3).map((w) => `[${w.source}] ${w.title}: ${w.description}`),
          ].slice(0, 5),
          newsItems: searchRes.newsResults,
        };
      }
    } else if (task === 'football_news') {
      const league = payload?.league || 'Premier League Champions League';
      const searchRes = await handleBraveSearchRequest({
        q: `${league} football injury news starting lineups tactical preview`,
        type: 'match_intel',
        count: 6,
      }).catch(() => null);
      if (searchRes && searchRes.newsResults.length > 0) {
        braveGrounding = {
          queries: [`${league} latest football news injuries lineups`],
          sources: searchRes.groundingSources.slice(0, 6).map((s) => ({ title: s.title, uri: s.uri })),
          contextSnippets: searchRes.newsResults
            .slice(0, 5)
            .map((n) => `[${n.source} - ${n.age}] ${n.title}: ${n.description}`),
          newsItems: searchRes.newsResults,
        };
      }
    } else {
      braveGrounding = await fetchBraveMatchGrounding(
        homeName,
        awayName,
        payload?.league
      ).catch(() => null);
    }
  }

  if (!ai) {
    return await generateHonestUnavailableResponse(
      task,
      payload,
      'GEMINI_API_KEY is not configured on the server.',
      braveGrounding
    );
  }

  let prompt = '';
  const systemInstruction =
    'You are PredictPro Intelligence, a strictly factual, non-gambling football analytics and sports education assistant. Never fabricate scores, injuries, lineups, or statistics; clearly distinguish verified facts from statistical model estimates and never provide betting, wagering, or gambling advice.';

  if (task === 'match_analysis') {
    const { homeTeam, awayTeam, league, date, statsContext } = payload;
    prompt = `Analyze the tactical matchup, verified squad availability, and statistical expectations for:
Match: ${homeTeam} vs ${awayTeam}
League: ${league || 'Football'}
Date: ${date || 'Upcoming'}
${statsContext ? `Verified Statistical Context: ${JSON.stringify(statsContext)}` : ''}

Do NOT fabricate player injuries or statistics you cannot verify. Return ONLY a valid JSON object matching this exact schema:
{
  "outcome_projection": "Home Win" | "Draw" | "Away Win" | "Balanced",
  "home_win_prob": 0-100,
  "draw_prob": 0-100,
  "away_win_prob": 0-100,
  "projected_score": "2-1",
  "btts_likelihood": "High" | "Moderate" | "Low",
  "btts_probability": 0-100,
  "tactical_breakdown": "3-4 concise educational sentences explaining tactical shape, chance creation (xG), pressing profiles, and uncertainty.",
  "key_player_matchup": "Notable positional or stylistic matchup to watch, or 'Confirmed starting XIs pending' if unavailable.",
  "understanding_this_match": "2-3 plain-language sentences explaining what the numbers mean for fans studying this fixture.",
  "grounded_factors": {
    "latest_news_summary": "Verified news context only, or 'No confirmed team news wire available yet.'"
  }
}`;
  } else if (task === 'quick_insight') {
    const { homeTeam, awayTeam, league, date } = payload;
    prompt = `Analyze the upcoming football match strictly from an educational and statistical perspective (no betting advice, no fabricated injuries):
Match: ${homeTeam} vs ${awayTeam}
League: ${league || 'Football'}
Date: ${date || 'Upcoming'}

Return ONLY a valid JSON object matching this exact schema:
{
  "summary": "2-sentence educational match briefing explaining key tactical and statistical themes.",
  "keyInjuries": {
    "home": [],
    "away": []
  },
  "h2hTrends": [
    { "stat": "Stylistic Tempo", "trend": "Factual tactical observation based on verified team styles", "advantage": "home" | "away" | "neutral" }
  ],
  "tacticalVerdict": "One concise educational sentence summarizing the statistical balance and inherent match uncertainty.",
  "impactScore": 5
}`;
  } else if (task === 'team_news_injuries') {
    const { homeTeam, awayTeam, league, date } = payload;
    prompt = `Summarize ONLY verified squad availability, press conference notes, and tactical setup for ${homeTeam} vs ${awayTeam} (${league || 'Football'}, ${date || 'Upcoming'}). If specific player injury details are unavailable from grounding sources, return an empty injuries array and state clearly that official team sheets are pending.

Return ONLY a valid JSON object matching this exact schema:
{
  "headline": "Factual team news status for ${homeTeam} vs ${awayTeam}",
  "pressConferenceSummary": "Concise factual summary from verified news wires, or 'Official pre-match team news has not been published yet.'",
  "homeFormation": "Pending XI",
  "awayFormation": "Pending XI",
  "injuries": [],
  "lineupNotes": []
}`;
  } else if (task === 'live_momentum') {
    const { match, minute, score, league, events = [] } = payload;
    prompt = `Evaluate live match momentum objectively from verified match data (no wagering tips):
Match: ${JSON.stringify(match)}
Minute: ${minute ? `${minute}'` : 'Live'}
Score: ${score || '0 - 0'}
League: ${league || 'Football'}
Events: ${JSON.stringify(events)}

Return ONLY a valid JSON object:
{
  "game_phase": "Balanced Control" | "High Press Phase" | "Transition Battle" | "Late Tactical Push",
  "momentum_team": "Home" | "Away" | "Neutral",
  "tactical_pulse": "2 concise sentences explaining match flow from the supplied events and scoreline."
}`;
  } else if (task === 'daily_digest') {
    const { date, matches = [] } = payload;
    prompt = `Create an educational football matchday research digest for ${date || 'Today'} strictly from these verified fixtures: ${JSON.stringify(matches.slice(0, 10))}. Do NOT include betting tips or odds recommendations.
Return ONLY a valid JSON object:
{
  "headline": "Concise editorial headline summarizing today's football schedule",
  "summary": "2-3 sentences highlighting notable tactical matchups and statistical storylines.",
  "marketPulse": {
    "totalMatchesAnalyzed": ${matches.length || 0},
    "featuredCompetition": "${matches[0]?.league || 'Global Football'}"
  },
  "featuredMatches": []
}`;
  } else if (task === 'match_qa' || task === 'ai_chat') {
    const question = payload?.question || payload?.message || '';
    const contextObj = payload?.matchContext || payload?.context || {};
    const serverFixtures = await fetchServerUpcomingFixtures().catch(() => getCachedUpcomingFixturesSync());
    const compactSchedule = serverFixtures.slice(0, 12).map((m) => ({
      match: `${m.home_team} vs ${m.away_team}`,
      league: m.league,
      date: m.match_date,
      status: m.status,
    }));
    prompt = `You are the PredictPro AI Football Research Assistant. Answer the user's football analytics question using plain, accurate, educational language grounded strictly in the provided verified data and search context.
Never invent goals, xG numbers, injuries, or match events. If data is missing or not supplied in context, explicitly state what is unavailable. Do NOT provide betting, wagering, or gambling advice.

User Question: "${question}"
Verified PredictPro Data Context: ${JSON.stringify(contextObj)}
Live/Upcoming Feed Schedule Snapshot (${serverFixtures.length} total fixtures): ${JSON.stringify(compactSchedule)}`;
  } else if (task === 'football_news') {
    const { league = 'Premier League' } = payload;
    prompt = `Summarize ONLY verified football team news, tactical previews, and injury updates from the grounding context for ${league}. Do NOT include betting takeaways.
Return a JSON array of up to 5 items:
[
  {
    "id": "news-1",
    "title": "Headline",
    "summary": "2-sentence summary",
    "source": "Outlet name",
    "time": "Recent",
    "impact": "Tactical and statistical context",
    "category": "injury" | "lineup" | "transfer" | "tactics"
  }
]`;
  } else {
    prompt = `Provide a factual, educational football analytics response for: ${JSON.stringify(payload)}. Do not fabricate statistics or give betting advice.`;
  }

  if (braveGrounding?.contextSnippets?.length) {
    prompt += `\n\nVerified Search Wire Context:\n${braveGrounding.contextSnippets.join('\n')}`;
  }

  const defaultQueries = braveGrounding?.queries?.length ? braveGrounding.queries : [];
  const defaultSources: GroundingSource[] = braveGrounding?.sources || [];

  let rawText = '';
  let groundingMetadata: GroundingData = {
    webSearchQueries: defaultQueries,
    sources: defaultSources,
    groundedWithGoogleSearch: false,
    groundedWithBraveSearch: Boolean(braveGrounding?.sources?.length),
    modelUsed: 'gemini-4-hydrogen',
    searchEntryPoint: null,
  };

  let searchSuccess = false;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    });

    const candidate = response.candidates?.[0];
    const groundingMetadataRaw = candidate?.groundingMetadata;

    const sources: GroundingSource[] = [...(braveGrounding?.sources || [])];
    if (groundingMetadataRaw?.groundingChunks) {
      for (const chunk of groundingMetadataRaw.groundingChunks) {
        if (chunk.web?.uri) {
          sources.push({
            title: chunk.web.title || 'Web Source',
            uri: chunk.web.uri,
          });
        }
      }
    }

    groundingMetadata = {
      webSearchQueries: groundingMetadataRaw?.webSearchQueries?.length ? groundingMetadataRaw.webSearchQueries : defaultQueries,
      sources,
      groundedWithGoogleSearch: Boolean(groundingMetadataRaw?.groundingChunks?.length),
      groundedWithBraveSearch: Boolean(braveGrounding?.sources?.length),
      modelUsed: 'gemini-4-hydrogen',
      searchEntryPoint: groundingMetadataRaw?.searchEntryPoint?.renderedContent || null,
    };

    rawText = response.text || '';
    searchSuccess = Boolean(rawText.trim());
  } catch {
    searchSuccess = false;
  }

  if (!searchSuccess) {
    try {
      const config: any = { systemInstruction };
      if (task !== 'match_qa' && task !== 'ai_chat') {
        config.responseMimeType = 'application/json';
      }

      const directResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config,
      });
      rawText = directResponse.text || '';
      if (!rawText.trim()) {
        return await generateHonestUnavailableResponse(task, payload, 'Empty model response', braveGrounding);
      }
      groundingMetadata.modelUsed = 'gemini-4-hydrogen';
    } catch {
      return await generateHonestUnavailableResponse(task, payload, 'Gemini API request failed or rate-limited', braveGrounding);
    }
  }

  if (task === 'match_qa') {
    return {
      success: true,
      result: rawText,
      groundingMetadata,
    };
  }

  if (task === 'ai_chat') {
    return {
      success: true,
      result: { reply: rawText },
      groundingMetadata,
    };
  }

  try {
    const parsedJson = JSON.parse(cleanJsonText(rawText));
    return {
      success: true,
      result: parsedJson,
      groundingMetadata,
    };
  } catch {
    return await generateHonestUnavailableResponse(task, payload, 'Model returned non-JSON response', braveGrounding);
  }
}

async function generateHonestUnavailableResponse(
  task: string,
  payload: any,
  reason: string,
  braveGrounding?: {
    queries: string[];
    sources: Array<{ title: string; uri: string }>;
    contextSnippets: string[];
    newsItems?: BraveNewsResultItem[];
  } | null
): Promise<GeminiTaskResponse> {
  const home = payload?.homeTeam || 'Home Team';
  const away = payload?.awayTeam || 'Away Team';

  const groundingMetadata: GroundingData = {
    webSearchQueries: braveGrounding?.queries || [],
    sources: braveGrounding?.sources || [],
    groundedWithGoogleSearch: false,
    groundedWithBraveSearch: Boolean(braveGrounding?.sources?.length),
    modelUsed: 'unconfigured',
    searchEntryPoint: null,
  };

  if (task === 'quick_insight') {
    return {
      success: false,
      unavailable: true,
      fallback_used: true,
      result: {
        summary: `AI tactical briefing for ${home} vs ${away} is unavailable (${reason}). Only verified fixture and team table data should be used for analysis.`,
        keyInjuries: { home: [], away: [] },
        h2hTrends: [],
        tacticalVerdict: 'AI commentary unavailable until server Gemini configuration is active.',
        impactScore: null,
      },
      groundingMetadata,
    };
  }

  if (task === 'team_news_injuries') {
    return {
      success: false,
      unavailable: true,
      fallback_used: true,
      result: {
        headline: `${home} vs ${away} — Squad Availability Pending Verification`,
        pressConferenceSummary:
          braveGrounding?.contextSnippets?.[0] ||
          `Verified AI injury and lineup synthesis is currently unavailable (${reason}). No unverified player absences are shown.`,
        homeFormation: 'Unavailable',
        awayFormation: 'Unavailable',
        injuries: [],
        lineupNotes: braveGrounding?.contextSnippets?.slice(0, 2) || [],
      },
      groundingMetadata,
    };
  }

  if (task === 'football_news') {
    if (braveGrounding?.newsItems && braveGrounding.newsItems.length > 0) {
      return {
        success: true,
        result: braveGrounding.newsItems.slice(0, 5).map((n, idx) => ({
          id: `brave-news-${idx + 1}`,
          title: n.title,
          summary: n.description,
          source: n.source,
          time: n.age || 'Recent',
          impact: n.bettingImpact,
          category:
            n.category === 'Injury Alert'
              ? 'injury'
              : n.category === 'Transfers'
              ? 'transfer'
              : 'tactics',
          url: n.url,
        })),
        groundingMetadata,
        fallback_used: false,
      };
    }
    return {
      success: false,
      unavailable: true,
      fallback_used: true,
      result: [],
      groundingMetadata,
    };
  }

  if (task === 'daily_digest') {
    const providedMatches = Array.isArray(payload?.matches) ? payload.matches : [];
    const liveFixtures = providedMatches.length > 0 ? providedMatches : await fetchServerUpcomingFixtures().catch(() => getCachedUpcomingFixturesSync());
    return {
      success: true,
      unavailable: true,
      fallback_used: true,
      result: {
        headline: liveFixtures.length > 0
          ? `Matchday Schedule: ${liveFixtures.length} Verified Fixtures Loaded`
          : 'Matchday Schedule: Awaiting Live Fixture Sync',
        summary: liveFixtures.length > 0
          ? `Loaded ${liveFixtures.length} verified fixtures from live feeds. Narrative AI digest requires server GEMINI_API_KEY configuration.`
          : 'No active upcoming fixtures are cached right now.',
        marketPulse: {
          totalMatchesAnalyzed: liveFixtures.length,
          featuredCompetition: liveFixtures[0]?.league || 'Unavailable',
        },
        featuredMatches: liveFixtures.slice(0, 5).map((m: any) => ({
          match: m.match || `${m.home_team || m.homeTeam} vs ${m.away_team || m.awayTeam}`,
          league: m.league || 'Football',
        })),
      },
      groundingMetadata,
    };
  }

  if (task === 'ai_chat' || task === 'match_qa') {
    const liveFixtures = await fetchServerUpcomingFixtures().catch(() => getCachedUpcomingFixturesSync());
    const fixtureList = liveFixtures.slice(0, 4).map((m) => `• ${m.home_team} vs ${m.away_team} (${m.league})`).join('\n');
    const searchNotes = braveGrounding?.contextSnippets?.length
      ? `\n\nVerified news references:\n${braveGrounding.contextSnippets.slice(0, 3).map((s) => `• ${s}`).join('\n')}`
      : '';
    const reply = `AI Football Analyst is currently operating in data-only mode (${reason}).\n\n${
      fixtureList ? `Active fixtures in PredictPro feed:\n${fixtureList}` : 'No live or upcoming fixtures are currently cached in the feed.'
    }${searchNotes}`;

    return {
      success: false,
      unavailable: true,
      fallback_used: true,
      result: task === 'ai_chat' ? { reply } : reply,
      groundingMetadata,
    };
  }

  return {
    success: false,
    unavailable: true,
    fallback_used: true,
    result: {
      message: `AI analysis unavailable (${reason}). Verified statistics remain accessible in Match Centre and Football Explorer.`,
    },
    groundingMetadata,
  };
}
