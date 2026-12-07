import { GoogleGenAI } from '@google/genai';
import {
  fetchBraveMatchGrounding,
  handleBraveSearchRequest,
  BraveNewsResultItem,
} from './braveSearchHandler.ts';
import { getCachedUpcomingFixturesSync, fetchServerUpcomingFixtures } from './footballHandler.ts';
import {
  getCompetitions,
  getFixtures,
  getPlayers,
  getStandings,
  getTeamProfile,
} from './footballDataEngine.ts';
import {
  slugifyEntity,
  type CanonicalCompetition,
  type CanonicalMatch,
  type CanonicalPlayerProfile,
  type CanonicalTeamProfile,
} from '../lib/footballEngineTypes.ts';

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

export interface SupportingMetricItem {
  label: string;
  value: string;
  isModelEstimate?: boolean;
}

export interface SupportingMetricCard {
  category: 'Team' | 'Player' | 'Competition' | 'Match';
  title: string;
  subtitle?: string;
  season: string;
  sampleSize: string;
  lastSyncedAt: string;
  source: string;
  metrics: SupportingMetricItem[];
}

export interface FootballResearchContextBundle {
  dataTimestamp: string;
  retrievedEntities: {
    teams: string[];
    players: string[];
    competitions: string[];
    matches: string[];
  };
  supportingMetrics: SupportingMetricCard[];
  unavailableNotes: string[];
}

export interface GeminiTaskResponse<T = any> {
  success: boolean;
  result: T;
  groundingMetadata: GroundingData;
  fallback_used?: boolean;
  unavailable?: boolean;
}

const GEMINI_REQUEST_TIMEOUT_MS = 18000;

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

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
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

const KNOWN_TEAM_ALIASES: Array<{ keywords: string[]; teamName: string; leagueHint?: string }> = [
  { keywords: ['arsenal'], teamName: 'Arsenal', leagueHint: 'eng.1' },
  { keywords: ['manchester city', 'man city'], teamName: 'Manchester City', leagueHint: 'eng.1' },
  { keywords: ['liverpool'], teamName: 'Liverpool', leagueHint: 'eng.1' },
  { keywords: ['chelsea'], teamName: 'Chelsea', leagueHint: 'eng.1' },
  { keywords: ['manchester united', 'man united', 'man utd'], teamName: 'Manchester United', leagueHint: 'eng.1' },
  { keywords: ['tottenham', 'spurs'], teamName: 'Tottenham Hotspur', leagueHint: 'eng.1' },
  { keywords: ['newcastle'], teamName: 'Newcastle United', leagueHint: 'eng.1' },
  { keywords: ['aston villa'], teamName: 'Aston Villa', leagueHint: 'eng.1' },
  { keywords: ['real madrid'], teamName: 'Real Madrid', leagueHint: 'esp.1' },
  { keywords: ['barcelona', 'barca'], teamName: 'Barcelona', leagueHint: 'esp.1' },
  { keywords: ['atletico madrid', 'atletico'], teamName: 'Atlético Madrid', leagueHint: 'esp.1' },
  { keywords: ['bayern', 'bayern munich'], teamName: 'Bayern Munich', leagueHint: 'ger.1' },
  { keywords: ['dortmund', 'borussia dortmund'], teamName: 'Borussia Dortmund', leagueHint: 'ger.1' },
  { keywords: ['inter', 'inter milan'], teamName: 'Inter Milan', leagueHint: 'ita.1' },
  { keywords: ['ac milan', 'milan'], teamName: 'AC Milan', leagueHint: 'ita.1' },
  { keywords: ['juventus', 'juve'], teamName: 'Juventus', leagueHint: 'ita.1' },
  { keywords: ['napoli'], teamName: 'Napoli', leagueHint: 'ita.1' },
  { keywords: ['psg', 'paris saint-germain', 'paris saint germain'], teamName: 'Paris Saint-Germain', leagueHint: 'fra.1' },
  { keywords: ['gor mahia', 'kogalo'], teamName: 'Gor Mahia', leagueHint: 'ken.1' },
  { keywords: ['afc leopards', 'ingwe'], teamName: 'AFC Leopards', leagueHint: 'ken.1' },
  { keywords: ['tusker'], teamName: 'Tusker', leagueHint: 'ken.1' },
  { keywords: ['kenya police'], teamName: 'Kenya Police', leagueHint: 'ken.1' },
  { keywords: ['bandari'], teamName: 'Bandari', leagueHint: 'ken.1' },
  { keywords: ['kcb'], teamName: 'KCB', leagueHint: 'ken.1' },
  { keywords: ['shabana'], teamName: 'Shabana', leagueHint: 'ken.1' },
  { keywords: ['kakamega homeboyz', 'homeboyz'], teamName: 'Kakamega Homeboyz', leagueHint: 'ken.1' },
];

const KNOWN_PLAYER_ALIASES = [
  'erling haaland',
  'haaland',
  'bukayo saka',
  'saka',
  'mohamed salah',
  'mo salah',
  'salah',
  'kylian mbappe',
  'mbappe',
  'vinicius junior',
  'vinicius',
  'jude bellingham',
  'bellingham',
  'harry kane',
  'kane',
  'cole palmer',
  'palmer',
  'benson omala',
  'omala',
  'michael olunga',
  'olunga',
  'austin odhiambo',
  'lamine yamal',
  'yamal',
  'robert lewandowski',
  'lewandowski',
  'lautaro martinez',
  'declan rice',
  'martin odegaard',
  'odegaard',
];

const COMPETITION_KEYWORDS: Array<{ pattern: RegExp; espnCode: string }> = [
  { pattern: /\b(kenyan premier league|kenya premier league|fkf|kpl|ken\.1)\b/i, espnCode: 'ken.1' },
  { pattern: /\b(premier league|epl|eng\.1|english premier)\b/i, espnCode: 'eng.1' },
  { pattern: /\b(champions league|ucl|uefa\.champions)\b/i, espnCode: 'uefa.champions' },
  { pattern: /\b(la liga|esp\.1|spanish)\b/i, espnCode: 'esp.1' },
  { pattern: /\b(serie a|ita\.1|italian)\b/i, espnCode: 'ita.1' },
  { pattern: /\b(bundesliga|ger\.1|german)\b/i, espnCode: 'ger.1' },
  { pattern: /\b(ligue 1|fra\.1|french)\b/i, espnCode: 'fra.1' },
  { pattern: /\b(caf champions|african champions|caf)\b/i, espnCode: 'caf.champions' },
  { pattern: /\b(south africa|psl|betway premiership|rsa\.1)\b/i, espnCode: 'rsa.1' },
];

function extractPlayerSearchTerms(question: string): string[] {
  const lower = question.toLowerCase();
  const matched = new Set<string>();
  for (const alias of KNOWN_PLAYER_ALIASES) {
    if (lower.includes(alias)) {
      matched.add(alias);
    }
  }
  return Array.from(matched).slice(0, 3);
}

/**
 * Step 2 & 3 of Research Architecture:
 * Identify football entities (competitions, teams, players, matches) from the user's question
 * and retrieve verified statistics directly from the Central Football Data Engine.
 */
export async function resolveFootballResearchContext(
  question: string,
  clientContext?: any
): Promise<FootballResearchContextBundle> {
  const nowIso = new Date().toISOString();
  const qLower = String(question || '').toLowerCase();
  const supportingMetrics: SupportingMetricCard[] = [];
  const unavailableNotes = new Set<string>();

  const teamNames = new Set<string>();
  const playerNames = new Set<string>();
  const competitionNames = new Set<string>();
  const matchLabels = new Set<string>();

  // 1. Identify competitions + active fixtures in parallel
  const [compRes, fixturesRes] = await Promise.all([
    getCompetitions().catch(() => null),
    getFixtures({ status: 'all', limit: 60 }).catch(() => null),
  ]);

  const allCompetitions: CanonicalCompetition[] = compRes?.data || [];
  const allFixtures: CanonicalMatch[] = fixturesRes?.data || [];

  const matchedCompCodes = new Set<string>();
  for (const rule of COMPETITION_KEYWORDS) {
    if (rule.pattern.test(question)) {
      matchedCompCodes.add(rule.espnCode);
    }
  }
  for (const comp of allCompetitions) {
    if (qLower.includes(comp.name.toLowerCase())) {
      matchedCompCodes.add(comp.espnCode);
    }
  }
  // If user asks general competition scoring trends, load top benchmark leagues
  if (matchedCompCodes.size === 0 && /league|competition|scoring trend|goals per match|average goals/i.test(question)) {
    matchedCompCodes.add('eng.1');
    matchedCompCodes.add('ken.1');
    matchedCompCodes.add('ger.1');
  }

  // 2. Identify teams from known aliases + live fixture team names
  const teamQueries: Array<{ name: string; leagueHint?: string }> = [];
  const seenTeamSlugs = new Set<string>();

  for (const alias of KNOWN_TEAM_ALIASES) {
    if (alias.keywords.some((kw) => qLower.includes(kw))) {
      const slug = slugifyEntity(alias.teamName);
      if (!seenTeamSlugs.has(slug)) {
        seenTeamSlugs.add(slug);
        teamQueries.push({ name: alias.teamName, leagueHint: alias.leagueHint });
      }
    }
  }

  for (const f of allFixtures) {
    for (const side of [f.homeTeam, f.awayTeam]) {
      const slug = slugifyEntity(side);
      if (side.length > 3 && qLower.includes(side.toLowerCase()) && !seenTeamSlugs.has(slug)) {
        seenTeamSlugs.add(slug);
        teamQueries.push({ name: side, leagueHint: f.competitionId });
      }
    }
  }

  // 3. Identify players
  const playerTerms = extractPlayerSearchTerms(question);

  // Fetch competition standings, team profiles, and player profiles concurrently (bounded)
  const [standingsBundles, teamBundles, playerBundles] = await Promise.all([
    Promise.all(
      Array.from(matchedCompCodes)
        .slice(0, 3)
        .map((code) => getStandings(code).catch(() => null))
    ),
    Promise.all(
      teamQueries.slice(0, 3).map((t) => getTeamProfile(t.name, t.leagueHint).catch(() => null))
    ),
    Promise.all(
      playerTerms.map((term) => getPlayers({ query: term }).catch(() => null))
    ),
  ]);

  // Build Competition cards
  for (const stRes of standingsBundles) {
    if (!stRes?.data) continue;
    const summary = stRes.data;
    competitionNames.add(summary.competition.name);

    if (summary.rows.length === 0) {
      unavailableNotes.add(
        `Standings rows for ${summary.competition.name} (${summary.season}) are currently unavailable in the provider feed.`
      );
      continue;
    }

    const leader = summary.rows[0];
    supportingMetrics.push({
      category: 'Competition',
      title: summary.competition.name,
      subtitle: `${summary.competition.country} · ${summary.competition.tier}`,
      season: summary.season,
      sampleSize: `${summary.totalMatchesPlayed} matches across ${summary.teamCount} clubs`,
      lastSyncedAt: summary.lastSyncedAt || stRes.lastUpdated || nowIso,
      source: summary.source === 'live_espn' ? 'ESPN Live Standings' : summary.source === 'live_api_football' ? 'API-Football Standings' : 'Engine Standings',
      metrics: [
        {
          label: 'Avg Goals / Match',
          value: summary.avgGoalsPerMatch != null ? summary.avgGoalsPerMatch.toFixed(2) : 'Unavailable',
        },
        {
          label: 'Total Goals Recorded',
          value: String(summary.totalGoalsScored),
        },
        {
          label: 'Current Leader',
          value: leader ? `${leader.team} (${leader.points} pts in ${leader.played} MP)` : 'Unavailable',
        },
      ],
    });
  }

  // Build Team cards
  for (const teamRes of teamBundles) {
    const profile: CanonicalTeamProfile | null = teamRes?.data || null;
    if (!profile) continue;
    teamNames.add(profile.name);

    const played = profile.standing?.played ?? profile.recentMatches.length;
    const metrics: SupportingMetricItem[] = [];

    if (profile.standing) {
      metrics.push(
        {
          label: 'League Position & Points',
          value: `#${profile.standing.position} · ${profile.standing.points} pts (${profile.standing.played} MP)`,
        },
        {
          label: 'Record (W-D-L)',
          value: `${profile.standing.won}-${profile.standing.drawn}-${profile.standing.lost}`,
        },
        {
          label: 'Goals Scored / Conceded',
          value: `${profile.standing.gf} GF / ${profile.standing.ga} GA (GD ${profile.standing.gd >= 0 ? `+${profile.standing.gd}` : profile.standing.gd})`,
        },
        {
          label: 'Scoring / Conceding Rate',
          value: `${profile.standing.goalsPerGame.toFixed(2)} GF/gm · ${profile.standing.concededPerGame.toFixed(2)} GA/gm`,
        }
      );
    } else {
      if (profile.derivedMetrics.goalsScoredPerMatch != null) {
        metrics.push({
          label: 'Recent Scoring Rate',
          value: `${profile.derivedMetrics.goalsScoredPerMatch.toFixed(2)} GF/match`,
        });
      }
      if (profile.derivedMetrics.goalsConcededPerMatch != null) {
        metrics.push({
          label: 'Recent Conceded Rate',
          value: `${profile.derivedMetrics.goalsConcededPerMatch.toFixed(2)} GA/match`,
        });
      }
    }

    if (profile.derivedMetrics.recentForm) {
      metrics.push({ label: 'Recent Form', value: profile.derivedMetrics.recentForm });
    }
    if (profile.derivedMetrics.cleanSheetsObserved != null) {
      metrics.push({
        label: 'Recent Clean Sheets Observed',
        value: `${profile.derivedMetrics.cleanSheetsObserved} of ${profile.recentMatches.length} recent matches`,
      });
    }

    for (const lim of profile.limitations || []) {
      unavailableNotes.add(`${profile.name}: ${lim}`);
    }

    supportingMetrics.push({
      category: 'Team',
      title: profile.name,
      subtitle: `${profile.league} · ${profile.country}`,
      season: '2026/2027',
      sampleSize: played > 0 ? `${played} matches` : 'Limited sample',
      lastSyncedAt: teamRes?.lastUpdated || nowIso,
      source: profile.dataSource === 'live_engine' ? 'Central Engine (Live)' : 'Central Engine (Partial)',
      metrics,
    });
  }

  // Build Player cards
  const seenPlayers = new Set<string>();
  for (const pRes of playerBundles) {
    const first: CanonicalPlayerProfile | undefined = pRes?.data?.[0];
    if (!first || seenPlayers.has(first.slug)) continue;
    seenPlayers.add(first.slug);
    playerNames.add(first.name);

    const mins = first.stats.minutes;
    const goals = first.stats.goals;
    const goalsPer90 =
      mins && mins > 0 && goals != null ? ((goals / mins) * 90).toFixed(2) : 'Unavailable';

    const metrics: SupportingMetricItem[] = [
      {
        label: 'Appearances / Minutes',
        value:
          first.stats.appearances != null
            ? `${first.stats.appearances} apps (${mins != null ? `${mins} min` : 'minutes unavailable'})`
            : 'Unavailable in active feed',
      },
      {
        label: 'Goals / Assists',
        value: `${first.stats.goals ?? 'Unavailable'} G · ${first.stats.assists ?? 'Unavailable'} A`,
      },
      {
        label: 'Goals per 90',
        value: goalsPer90,
      },
      {
        label: 'Shots on Target',
        value: first.stats.shotsOnTarget != null ? String(first.stats.shotsOnTarget) : 'Unavailable',
      },
    ];

    for (const lim of first.limitations || []) {
      unavailableNotes.add(`${first.name}: ${lim}`);
    }

    supportingMetrics.push({
      category: 'Player',
      title: first.name,
      subtitle: `${first.team} · ${first.league}${first.position ? ` · ${first.position}` : ''}`,
      season: '2026/2027',
      sampleSize:
        first.stats.appearances != null
          ? `${first.stats.appearances} appearances`
          : `${first.recentMatchEvents.length} recorded match events`,
      lastSyncedAt: pRes?.lastUpdated || nowIso,
      source:
        first.source === 'api_football'
          ? 'API-Football Verified Player Stats'
          : first.source === 'live_match_events'
          ? 'Live Match Events Feed'
          : 'Player Catalog (Awaiting Live Telemetry)',
      metrics,
    });
  }

  // Build Match cards for any fixture matching queried teams OR upcoming showcase when asked about a match
  const matchedFixtures = allFixtures.filter((f) => {
    const h = f.homeTeam.toLowerCase();
    const a = f.awayTeam.toLowerCase();
    if (teamNames.size > 0) {
      return Array.from(teamNames).some(
        (t) => h.includes(t.toLowerCase()) || a.includes(t.toLowerCase())
      );
    }
    return qLower.includes('match') || qLower.includes('fixture');
  });

  for (const m of matchedFixtures.slice(0, 2)) {
    const label = `${m.homeTeam} vs ${m.awayTeam}`;
    matchLabels.add(label);
    const scoreText =
      m.homeScore !== null && m.awayScore !== null ? `${m.homeScore} - ${m.awayScore}` : 'Scheduled (not started)';

    const metrics: SupportingMetricItem[] = [
      { label: 'Status / Score', value: `${m.status.toUpperCase()} · ${scoreText}` },
      { label: 'Kickoff (UTC)', value: m.kickoffAt.slice(0, 16).replace('T', ' ') },
      {
        label: 'Poisson Home / Draw / Away',
        value: `${m.probabilities.homeWinPct}% / ${m.probabilities.drawPct}% / ${m.probabilities.awayWinPct}%`,
        isModelEstimate: true,
      },
      {
        label: 'Model Expected Goals (xG)',
        value: `${m.probabilities.expectedHomeGoals.toFixed(2)} - ${m.probabilities.expectedAwayGoals.toFixed(2)}`,
        isModelEstimate: true,
      },
    ];

    if (m.stats && m.stats.source === 'provider_boxscore') {
      if (m.stats.homePossession != null && m.stats.awayPossession != null) {
        metrics.push({
          label: 'Verified Possession',
          value: `${m.stats.homePossession}% - ${m.stats.awayPossession}%`,
        });
      }
      if (m.stats.homeShots != null && m.stats.awayShots != null) {
        metrics.push({
          label: 'Verified Shots (On Target)',
          value: `${m.stats.homeShots} (${m.stats.homeOnTarget ?? '?'}) - ${m.stats.awayShots} (${m.stats.awayOnTarget ?? '?'})`,
        });
      }
    } else {
      unavailableNotes.add(`${label}: Live boxscore shots/possession telemetry is unavailable until match boxscore publishes.`);
    }

    supportingMetrics.push({
      category: 'Match',
      title: label,
      subtitle: m.league,
      season: '2026/2027',
      sampleSize: 'Single fixture + table inputs',
      lastSyncedAt: m.lastSyncedAt || nowIso,
      source: m.providerSource || 'Central Football Data Engine',
      metrics,
    });
  }

  // Merge any explicit structured context passed by client (when engine lookup yielded few matches)
  if (supportingMetrics.length === 0 && clientContext && typeof clientContext === 'object') {
    const activeFixtures = Array.isArray(clientContext.activeFixtures)
      ? clientContext.activeFixtures.slice(0, 2)
      : [];
    for (const fx of activeFixtures) {
      if (fx?.match) {
        matchLabels.add(String(fx.match));
      }
    }
  }

  if (!process.env.API_FOOTBALL_KEY && !process.env.RAPIDAPI_KEY && playerTerms.length > 0) {
    unavailableNotes.add(
      'Deep seasonal player telemetry (xG, xA, key passes, passing accuracy) requires API_FOOTBALL_KEY or RAPIDAPI_KEY on the server.'
    );
  }

  return {
    dataTimestamp: nowIso,
    retrievedEntities: {
      teams: Array.from(teamNames),
      players: Array.from(playerNames),
      competitions: Array.from(competitionNames),
      matches: Array.from(matchLabels),
    },
    supportingMetrics,
    unavailableNotes: Array.from(unavailableNotes),
  };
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

  let researchBundle: FootballResearchContextBundle | null = null;
  if (task === 'ai_chat' || task === 'match_qa') {
    const userQuestion = String(payload?.message || payload?.question || '').trim();
    researchBundle = await resolveFootballResearchContext(
      userQuestion || `${homeName} vs ${awayName}`,
      payload?.context || payload?.matchContext
    ).catch(() => null);
  }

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
      const searchRes = await withTimeout(
        handleBraveSearchRequest({
          q: customQuery,
          type: 'match_intel',
          count: 5,
        }),
        6000,
        'Brave Search'
      ).catch(() => null);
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
      const searchRes = await withTimeout(
        handleBraveSearchRequest({
          q: `${league} football injury news starting lineups tactical preview`,
          type: 'match_intel',
          count: 6,
        }),
        6000,
        'Brave Search'
      ).catch(() => null);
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
      braveGrounding = await withTimeout(
        fetchBraveMatchGrounding(homeName, awayName, payload?.league),
        6000,
        'Brave Match Grounding'
      ).catch(() => null);
    }
  }

  if (!ai) {
    return await generateHonestUnavailableResponse(
      task,
      payload,
      'GEMINI_API_KEY is not configured on the server.',
      braveGrounding,
      researchBundle
    );
  }

  let prompt = '';
  const systemInstruction =
    'You are PredictPro Intelligence, a strictly factual, non-gambling football analytics and sports education assistant. Never fabricate scores, injuries, lineups, or statistics; clearly distinguish verified historical facts from statistical model estimates, always cite season, sample size, and uncertainty in plain language, and never provide betting, wagering, or gambling advice.';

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
    const compactSchedule = serverFixtures.slice(0, 10).map((m) => ({
      match: `${m.home_team} vs ${m.away_team}`,
      league: m.league,
      date: m.match_date,
      status: m.status,
    }));
    prompt = `You are the PredictPro AI Football Research Assistant. Answer the user's football research question using plain, accurate, educational language grounded strictly in the server-retrieved verified statistics below.

STRICT RULES:
1. Label what comes from verified historical/table records vs what is a statistical model estimate (such as Poisson probabilities or expected goals).
2. Explicitly state the relevant season (e.g. 2026/2027), sample size (e.g. matches played or appearances), and source sync timestamp.
3. Never invent goals, xG numbers, injuries, shots, or match results. If a metric is listed in unavailableNotes or missing from context, explicitly tell the user it is unavailable in the connected provider feed.
4. Explain statistical uncertainty in simple, plain English (e.g., finishing variance over small samples or how missing lineups shift expected outcomes).
5. This is strictly football education and statistical research — never offer betting, odds, or wagering advice.

User Question: "${question}"
Server-Retrieved Entity & Metric Bundle (${researchBundle?.dataTimestamp || new Date().toISOString()}): ${JSON.stringify(researchBundle || {})}
Client Context Snapshot: ${JSON.stringify(contextObj)}
Upcoming Schedule Snapshot (${serverFixtures.length} fixtures): ${JSON.stringify(compactSchedule)}`;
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
    const response = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
        },
      }),
      GEMINI_REQUEST_TIMEOUT_MS,
      'Gemini Grounded Search'
    );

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

      const directResponse = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config,
        }),
        GEMINI_REQUEST_TIMEOUT_MS,
        'Gemini Direct Generation'
      );
      rawText = directResponse.text || '';
      if (!rawText.trim()) {
        return await generateHonestUnavailableResponse(
          task,
          payload,
          'Empty model response',
          braveGrounding,
          researchBundle
        );
      }
      groundingMetadata.modelUsed = 'gemini-4-hydrogen';
    } catch (err: any) {
      return await generateHonestUnavailableResponse(
        task,
        payload,
        err?.message || 'Gemini API request failed or rate-limited',
        braveGrounding,
        researchBundle
      );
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
      result: {
        reply: rawText,
        interpretationLabel: 'AI Statistical Interpretation (PredictPro Research Assistant)',
        modelVersion: groundingMetadata.modelUsed,
        dataTimestamp: researchBundle?.dataTimestamp || new Date().toISOString(),
        retrievedEntities: researchBundle?.retrievedEntities || {
          teams: [],
          players: [],
          competitions: [],
          matches: [],
        },
        supportingMetrics: researchBundle?.supportingMetrics || [],
        unavailableNotes: researchBundle?.unavailableNotes || [],
      },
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
    return await generateHonestUnavailableResponse(
      task,
      payload,
      'Model returned non-JSON response',
      braveGrounding,
      researchBundle
    );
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
  } | null,
  researchBundle?: FootballResearchContextBundle | null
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
          impact: 'Verified team news & squad availability update',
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
    const metricsSummary = researchBundle?.supportingMetrics?.length
      ? `\n\nVerified engine records retrieved for your query (${researchBundle.supportingMetrics.length} datasets below).`
      : '';
    const reply = `AI narrative synthesis is currently unavailable (${reason}).${metricsSummary}\n\n${
      fixtureList ? `Active fixtures in PredictPro feed:\n${fixtureList}` : 'No live or upcoming fixtures are currently cached in the feed.'
    }${searchNotes}`;

    return {
      success: false,
      unavailable: true,
      fallback_used: true,
      result:
        task === 'ai_chat'
          ? {
              reply,
              interpretationLabel: 'AI Narrative Unavailable — Verified Engine Records Displayed',
              modelVersion: 'unconfigured',
              dataTimestamp: researchBundle?.dataTimestamp || new Date().toISOString(),
              retrievedEntities: researchBundle?.retrievedEntities || {
                teams: [],
                players: [],
                competitions: [],
                matches: [],
              },
              supportingMetrics: researchBundle?.supportingMetrics || [],
              unavailableNotes: [reason, ...(researchBundle?.unavailableNotes || [])],
            }
          : reply,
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
