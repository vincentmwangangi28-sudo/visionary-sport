/**
 * Canonical Football Data Types & Validation Layer
 *
 * Shared between the server-side Football Data Engine (/src/server/footballDataEngine.ts)
 * and the client-side engine consumer (/src/services/footballDataEngine.ts).
 *
 * Strictly analytical & non-gambling: zero betting odds, zero wagering fields,
 * and honest nullable fields when providers do not report a metric.
 */

export type MatchLifecycleStatus =
  | 'upcoming'
  | 'live'
  | 'halftime'
  | 'finished'
  | 'postponed'
  | 'cancelled';

export type DataQualityBadge =
  | 'verified_live'
  | 'verified_result'
  | 'verified_schedule'
  | 'partial';

export interface CanonicalCompetition {
  id: string; // e.g. 'eng.1', 'ken.1'
  espnCode: string;
  apiFootballId: number;
  name: string;
  country: string;
  region: 'Europe' | 'Africa' | 'Kenya' | 'Americas' | 'Asia' | 'International';
  tier: 'Top Tier' | 'Second Tier' | 'Continental' | 'Domestic Cup' | 'International';
  season: string;
  logoUrl: string | null;
  flag: string;
  isKenyanCompetition?: boolean;
}

export interface CanonicalSeason {
  id: string;
  competitionId: string;
  label: string;
  year: number;
  isCurrent: boolean;
}

export interface CanonicalMatchEvent {
  minute: string;
  type: 'goal' | 'card' | 'red_card' | 'penalty' | 'own_goal' | 'sub';
  team: 'home' | 'away';
  teamName: string;
  player: string;
  detailText: string;
}

export interface CanonicalMatchStats {
  homePossession: number | null;
  awayPossession: number | null;
  homeShots: number | null;
  awayShots: number | null;
  homeOnTarget: number | null;
  awayOnTarget: number | null;
  homeCorners: number | null;
  awayCorners: number | null;
  homeFouls: number | null;
  awayFouls: number | null;
  homeShotAssists: number | null;
  awayShotAssists: number | null;
  homeXg: number | null;
  awayXg: number | null;
  source: 'provider_boxscore' | 'unavailable';
}

export interface CanonicalOutcomeProbabilities {
  modelVersion: string;
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
  projectedOutcome: 'Home Win' | 'Draw' | 'Away Win';
  expectedHomeGoals: number;
  expectedAwayGoals: number;
  over25GoalsPct: number;
  bttsPct: number;
  uncertaintyNote: string;
  inputsUsed: string[];
}

export interface CanonicalMatch {
  id: string;
  externalId: string;
  competitionId: string;
  league: string;
  country?: string;
  kickoffAt: string; // ISO UTC
  status: MatchLifecycleStatus;
  minute: number | string | null;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo: string | null;
  awayLogo: string | null;
  homeScore: number | null;
  awayScore: number | null;
  homeForm?: string;
  awayForm?: string;
  homeRecord?: string;
  awayRecord?: string;
  venue?: string | null;
  referee?: string | null;
  events: CanonicalMatchEvent[];
  stats: CanonicalMatchStats | null;
  probabilities: CanonicalOutcomeProbabilities;
  dataQuality: DataQualityBadge;
  providerSource: string;
  lastSyncedAt: string;
}

export interface CanonicalRosterPlayer {
  id: string;
  name: string;
  jersey: string;
  position: string;
  starter: boolean;
  photoUrl?: string | null;
  subbedIn?: boolean;
  subbedOut?: boolean;
  goals?: number;
  yellowCard?: boolean;
  redCard?: boolean;
}

export interface CanonicalTeamRoster {
  teamName: string;
  formation: string;
  starters: CanonicalRosterPlayer[];
  substitutes: CanonicalRosterPlayer[];
}

export interface CanonicalHistoricalRecord {
  id: string;
  date: string;
  competition: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  homeScore: number;
  awayScore: number;
  venue?: string | null;
  source: string;
}

export interface CanonicalMatchCentrePayload {
  match: CanonicalMatch;
  venue: string | null;
  city: string | null;
  attendance: number | null;
  referee: string | null;
  homeRoster: CanonicalTeamRoster | null;
  awayRoster: CanonicalTeamRoster | null;
  commentary: Array<{ minute: string; text: string; type?: string }>;
  headToHead: CanonicalHistoricalRecord[];
  homeStanding: CanonicalStandingRow | null;
  awayStanding: CanonicalStandingRow | null;
  newsContext: Array<{
    id: string;
    headline: string;
    description: string;
    published: string;
    category: string;
    sourceUrl?: string;
  }>;
  limitations: string[];
}

export interface CanonicalStandingRow {
  position: number;
  teamId: string;
  team: string;
  logo: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  pointsPerGame: number;
  goalsPerGame: number;
  concededPerGame: number;
  form: string;
}

export interface CanonicalStandingsSummary {
  competition: CanonicalCompetition;
  season: string;
  rows: CanonicalStandingRow[];
  teamCount: number;
  totalMatchesPlayed: number;
  totalGoalsScored: number;
  avgGoalsPerMatch: number | null;
  source: 'live_espn' | 'live_api_football' | 'unavailable';
  lastSyncedAt: string;
}

export interface CanonicalTeamProfile {
  id: string;
  slug: string;
  name: string;
  competitionId: string;
  league: string;
  country: string;
  logoUrl: string | null;
  venue: string | null;
  standing: CanonicalStandingRow | null;
  recentMatches: CanonicalHistoricalRecord[];
  upcomingMatches: CanonicalMatch[];
  liveMatches: CanonicalMatch[];
  derivedMetrics: {
    pointsPerGame: number | null;
    goalsScoredPerMatch: number | null;
    goalsConcededPerMatch: number | null;
    cleanSheetsObserved: number | null;
    winRatePct: number | null;
    goalDifference: number | null;
    recentForm: string;
  };
  dataSource: 'live_engine' | 'partial';
  limitations: string[];
}

export interface CanonicalPlayerProfile {
  id: string;
  slug: string;
  name: string;
  team: string;
  league: string;
  nationality: string | null;
  position: string | null;
  age: number | null;
  jerseyNumber: string | number | null;
  photoUrl: string | null;
  stats: {
    appearances: number | null;
    minutes: number | null;
    goals: number | null;
    assists: number | null;
    yellowCards: number | null;
    redCards: number | null;
    shotsOnTarget: number | null;
    rating: number | null;
  };
  recentMatchEvents: Array<{
    date: string;
    matchLabel: string;
    competition: string;
    minute: string;
    eventType: string;
  }>;
  source: 'api_football' | 'live_match_events' | 'reference_catalog';
  isLiveStatsVerified: boolean;
  limitations: string[];
}

export interface EngineProviderHealth {
  id: string;
  name: string;
  configured: boolean;
  requiredEnvVars: string[];
  status: 'operational' | 'unconfigured' | 'cooldown' | 'degraded';
  cooldownRemainingSec: number;
  rateLimitNote: string;
}

export interface EngineStatusReport {
  engineVersion: string;
  timestamp: string;
  providers: EngineProviderHealth[];
  cache: {
    activeEntries: number;
    keys: string[];
  };
  supabasePersistence: {
    customConfigured: boolean;
    hasServiceRoleKey: boolean;
    normalizedSchemaReady: boolean | null;
  };
  lastSyncAt: string | null;
}

export interface FootballEngineResponse<T> {
  success: boolean;
  data: T;
  source: string;
  cached: boolean;
  lastUpdated: string;
  limitations?: string[];
  error?: string;
}

// ---------------------------------------------------------------------------
// Validation & Sanitization Utilities
// ---------------------------------------------------------------------------

export function slugifyEntity(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function toValidIsoDate(raw: unknown): string | null {
  if (!raw) return null;
  const parsed = new Date(String(raw));
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function validateMatchStatus(raw: unknown): MatchLifecycleStatus {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'halftime' || s === 'ht') return 'halftime';
  if (s === 'live' || s === 'in' || s === '1h' || s === '2h' || s === 'et') return 'live';
  if (s === 'finished' || s === 'ft' || s === 'aet' || s === 'pen' || s === 'post') return 'finished';
  if (s === 'postponed' || s === 'pst') return 'postponed';
  if (s === 'cancelled' || s === 'canc' || s === 'abd') return 'cancelled';
  return 'upcoming';
}

export function sanitizeGoalScore(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 30) return null;
  return Math.round(num);
}

/**
 * Pure educational statistical outcome estimator based on form strings,
 * league table goal rates (when supplied), and home pitch baseline.
 * Returns calibrated probabilities summing to 100% with transparent uncertainty.
 */
export function computeStatisticalMatchProbabilities(input: {
  homeTeam: string;
  awayTeam: string;
  homeForm?: string;
  awayForm?: string;
  homeStanding?: CanonicalStandingRow | null;
  awayStanding?: CanonicalStandingRow | null;
}): CanonicalOutcomeProbabilities {
  const inputsUsed: string[] = [];

  const parseFormScore = (form?: string): number | null => {
    if (!form) return null;
    const cleaned = form.toUpperCase().replace(/[^WDL]/g, '').slice(-5);
    if (!cleaned) return null;
    let pts = 0;
    for (const ch of cleaned) {
      if (ch === 'W') pts += 3;
      else if (ch === 'D') pts += 1;
    }
    return pts / (cleaned.length * 3); // 0..1
  };

  let lambdaHome = 1.42; // Baseline football home xG
  let lambdaAway = 1.12; // Baseline football away xG

  if (input.homeStanding && input.homeStanding.played > 0 && input.awayStanding && input.awayStanding.played > 0) {
    const hAtk = input.homeStanding.goalsPerGame;
    const hDef = input.homeStanding.concededPerGame;
    const aAtk = input.awayStanding.goalsPerGame;
    const aDef = input.awayStanding.concededPerGame;

    lambdaHome = clampNumber(((hAtk + aDef) / 2) * 1.08, 0.45, 3.3);
    lambdaAway = clampNumber(((aAtk + hDef) / 2) * 0.94, 0.35, 3.0);
    inputsUsed.push('Verified league standings attack/defense goal rates');
  } else {
    const hf = parseFormScore(input.homeForm);
    const af = parseFormScore(input.awayForm);
    if (hf !== null) {
      lambdaHome = clampNumber(1.15 + hf * 0.75, 0.55, 2.6);
      inputsUsed.push('Home recent W/D/L form');
    }
    if (af !== null) {
      lambdaAway = clampNumber(0.95 + af * 0.65, 0.45, 2.4);
      inputsUsed.push('Away recent W/D/L form');
    }
  }

  if (inputsUsed.length === 0) {
    inputsUsed.push('League home-advantage baseline (no team table/form available yet)');
  }

  // Independent bivariate Poisson grid up to 6 goals each
  const factorial = [1, 1, 2, 6, 24, 120, 720];
  const pois = (lambda: number, k: number) =>
    (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial[k];

  let pHome = 0;
  let pDraw = 0;
  let pAway = 0;
  let pUnder25 = 0;
  const pZeroHome = pois(lambdaHome, 0);
  const pZeroAway = pois(lambdaAway, 0);

  for (let h = 0; h <= 6; h++) {
    const ph = pois(lambdaHome, h);
    for (let a = 0; a <= 6; a++) {
      const pa = pois(lambdaAway, a);
      const joint = ph * pa;
      if (h > a) pHome += joint;
      else if (h === a) pDraw += joint;
      else pAway += joint;
      if (h + a <= 2) pUnder25 += joint;
    }
  }

  const total = pHome + pDraw + pAway || 1;
  const homeWinPct = Math.round((pHome / total) * 100);
  const drawPct = Math.round((pDraw / total) * 100);
  const awayWinPct = Math.max(1, 100 - homeWinPct - drawPct);

  let projectedOutcome: 'Home Win' | 'Draw' | 'Away Win' = 'Home Win';
  if (awayWinPct > homeWinPct && awayWinPct > drawPct) {
    projectedOutcome = 'Away Win';
  } else if (drawPct >= homeWinPct && drawPct >= awayWinPct) {
    projectedOutcome = 'Draw';
  }

  const bttsProb = (1 - pZeroHome) * (1 - pZeroAway);
  const over25Prob = Math.max(0.05, Math.min(0.95, 1 - pUnder25));

  return {
    modelVersion: 'poisson-baseline-v1',
    homeWinPct,
    drawPct,
    awayWinPct,
    projectedOutcome,
    expectedHomeGoals: Number(lambdaHome.toFixed(2)),
    expectedAwayGoals: Number(lambdaAway.toFixed(2)),
    over25GoalsPct: Math.round(over25Prob * 100),
    bttsPct: Math.round(bttsProb * 100),
    uncertaintyNote:
      inputsUsed[0].includes('baseline')
        ? 'High uncertainty: derived from league baseline without confirmed lineups or full season splits.'
        : 'Moderate statistical uncertainty: lineup changes, red cards, and match state can shift true outcome probabilities.',
    inputsUsed,
  };
}

export function validateCanonicalStandingRow(raw: any, index: number): CanonicalStandingRow | null {
  const team = String(raw?.team || raw?.team_name || '').trim();
  if (!team) return null;

  const played = Math.max(0, Math.round(clampNumber(raw?.played, 0, 100, 0)));
  const won = Math.max(0, Math.round(clampNumber(raw?.won, 0, played || 100, 0)));
  const drawn = Math.max(0, Math.round(clampNumber(raw?.drawn, 0, played || 100, 0)));
  const lost = Math.max(0, Math.round(clampNumber(raw?.lost, 0, played || 100, 0)));
  const gf = Math.max(0, Math.round(clampNumber(raw?.gf ?? raw?.goals_for, 0, 300, 0)));
  const ga = Math.max(0, Math.round(clampNumber(raw?.ga ?? raw?.goals_against, 0, 300, 0)));
  const gd = Number.isFinite(Number(raw?.gd ?? raw?.goal_difference))
    ? Math.round(Number(raw?.gd ?? raw?.goal_difference))
    : gf - ga;
  const points = Math.max(0, Math.round(clampNumber(raw?.points ?? raw?.pts, 0, 300, won * 3 + drawn)));
  const position = Math.max(1, Math.round(clampNumber(raw?.position ?? raw?.rank, 1, 60, index + 1)));

  return {
    position,
    teamId: slugifyEntity(team),
    team,
    logo: typeof raw?.logo === 'string' && raw.logo.startsWith('http') ? raw.logo : null,
    played,
    won,
    drawn,
    lost,
    gf,
    ga,
    gd,
    points,
    pointsPerGame: played > 0 ? Number((points / played).toFixed(2)) : 0,
    goalsPerGame: played > 0 ? Number((gf / played).toFixed(2)) : 0,
    concededPerGame: played > 0 ? Number((ga / played).toFixed(2)) : 0,
    form: String(raw?.form || '').replace(/[^WDL]/gi, '').toUpperCase().slice(0, 5),
  };
}

// ---------------------------------------------------------------------------
// Reproducible Football Model Evaluation & Calibration Mathematics
// ---------------------------------------------------------------------------

export interface ModelEvaluationRecord {
  id: string;
  fixtureExternalId: string;
  modelVersion: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: string;
  probHome: number; // 0..1
  probDraw: number; // 0..1
  probAway: number; // 0..1
  projectedOutcome: 'Home Win' | 'Draw' | 'Away Win';
  actualOutcome: 'Home Win' | 'Draw' | 'Away Win' | null;
  actualHomeScore: number | null;
  actualAwayScore: number | null;
  brierScore: number | null;
  logLoss: number | null;
  isCorrect: boolean | null;
  evaluatedAt: string | null;
  source: 'model_evaluations_db' | 'engine_backtest';
}

export interface CalibrationBinRow {
  binLabel: string;
  expectedPct: number;
  observedPct: number;
  count: number;
}

export interface CanonicalModelEvaluationReport {
  modelVersion: string;
  availableModelVersions: string[];
  evaluationSource: 'model_evaluations_db' | 'engine_completed_backtest' | 'hybrid';
  sampleSize: number;
  totalCompletedObserved: number;
  predictionCoveragePct: number | null;
  dateRange: {
    from: string | null;
    to: string | null;
  };
  metrics: {
    brierScore3Way: number | null;
    logLoss: number | null;
    topPickAccuracyPct: number | null;
    meanProjectedProbPct: number | null;
    observedProjectedHitPct: number | null;
  };
  calibrationBins: CalibrationBinRow[];
  leagueBreakdown: Array<{
    league: string;
    sampleSize: number;
    brierScore3Way: number | null;
    logLoss: number | null;
    accuracyPct: number | null;
  }>;
  records: ModelEvaluationRecord[];
  limitations: string[];
  evaluatedAt: string;
}

export function evaluateSingleMatchProbabilities(input: {
  probHome: number;
  probDraw: number;
  probAway: number;
  projectedOutcome: 'Home Win' | 'Draw' | 'Away Win';
  actualHomeScore: number;
  actualAwayScore: number;
}): {
  actualOutcome: 'Home Win' | 'Draw' | 'Away Win';
  brierScore: number;
  logLoss: number;
  isCorrect: boolean;
} {
  const sum = input.probHome + input.probDraw + input.probAway || 1;
  const pH = clampNumber(input.probHome / sum, 0.01, 0.98, 0.34);
  const pD = clampNumber(input.probDraw / sum, 0.01, 0.98, 0.33);
  const pA = clampNumber(input.probAway / sum, 0.01, 0.98, 0.33);

  const actualOutcome: 'Home Win' | 'Draw' | 'Away Win' =
    input.actualHomeScore > input.actualAwayScore
      ? 'Home Win'
      : input.actualAwayScore > input.actualHomeScore
      ? 'Away Win'
      : 'Draw';

  const yH = actualOutcome === 'Home Win' ? 1 : 0;
  const yD = actualOutcome === 'Draw' ? 1 : 0;
  const yA = actualOutcome === 'Away Win' ? 1 : 0;

  // Multi-class 3-way Brier Score: 0.000 = perfect, ~0.667 = uniform baseline
  const brierScore = Number(
    (Math.pow(pH - yH, 2) + Math.pow(pD - yD, 2) + Math.pow(pA - yA, 2)).toFixed(4)
  );

  const pActual =
    actualOutcome === 'Home Win' ? pH : actualOutcome === 'Draw' ? pD : pA;
  const logLoss = Number((-Math.log(Math.max(0.01, Math.min(0.99, pActual)))).toFixed(4));
  const isCorrect = input.projectedOutcome === actualOutcome;

  return { actualOutcome, brierScore, logLoss, isCorrect };
}

export function computeMulticlassEvaluationSummary(
  records: ModelEvaluationRecord[],
  totalCompletedObserved: number
): Pick<
  CanonicalModelEvaluationReport,
  'sampleSize' | 'predictionCoveragePct' | 'dateRange' | 'metrics' | 'calibrationBins' | 'leagueBreakdown'
> {
  const settled = records.filter(
    (r) => r.actualOutcome !== null && r.brierScore !== null && r.logLoss !== null
  );
  const n = settled.length;

  if (n === 0) {
    return {
      sampleSize: 0,
      predictionCoveragePct: totalCompletedObserved > 0 ? 0 : null,
      dateRange: { from: null, to: null },
      metrics: {
        brierScore3Way: null,
        logLoss: null,
        topPickAccuracyPct: null,
        meanProjectedProbPct: null,
        observedProjectedHitPct: null,
      },
      calibrationBins: [],
      leagueBreakdown: [],
    };
  }

  let brierSum = 0;
  let logLossSum = 0;
  let hits = 0;
  let topProbSum = 0;

  const dates = settled
    .map((r) => r.kickoffAt)
    .filter(Boolean)
    .sort();

  const byLeague = new Map<
    string,
    { brierSum: number; logLossSum: number; hits: number; count: number }
  >();

  for (const r of settled) {
    const brier = r.brierScore as number;
    const ll = r.logLoss as number;
    const hit = r.isCorrect ? 1 : 0;
    const maxProb = Math.max(r.probHome, r.probDraw, r.probAway);

    brierSum += brier;
    logLossSum += ll;
    hits += hit;
    topProbSum += maxProb;

    const bucket = byLeague.get(r.league) || {
      brierSum: 0,
      logLossSum: 0,
      hits: 0,
      count: 0,
    };
    bucket.brierSum += brier;
    bucket.logLossSum += ll;
    bucket.hits += hit;
    bucket.count += 1;
    byLeague.set(r.league, bucket);
  }

  const binDefs = [
    { label: '33–45%', min: 0.3, max: 0.45 },
    { label: '45–55%', min: 0.45, max: 0.55 },
    { label: '55–65%', min: 0.55, max: 0.65 },
    { label: '65–75%', min: 0.65, max: 0.75 },
    { label: '75%+', min: 0.75, max: 1.01 },
  ];

  const calibrationBins: CalibrationBinRow[] = binDefs
    .map((def) => {
      const items = settled.filter((r) => {
        const pMax = Math.max(r.probHome, r.probDraw, r.probAway);
        return pMax >= def.min && pMax < def.max;
      });
      if (items.length === 0) return null;
      const expectedPct = Math.round(
        (items.reduce((s, r) => s + Math.max(r.probHome, r.probDraw, r.probAway), 0) /
          items.length) *
          100
      );
      const observedPct = Math.round(
        (items.reduce((s, r) => s + (r.isCorrect ? 1 : 0), 0) / items.length) * 100
      );
      return {
        binLabel: def.label,
        expectedPct,
        observedPct,
        count: items.length,
      };
    })
    .filter((b): b is CalibrationBinRow => Boolean(b));

  const leagueBreakdown = Array.from(byLeague.entries())
    .map(([league, agg]) => ({
      league,
      sampleSize: agg.count,
      brierScore3Way: Number((agg.brierSum / agg.count).toFixed(4)),
      logLoss: Number((agg.logLossSum / agg.count).toFixed(4)),
      accuracyPct: Number(((agg.hits / agg.count) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.sampleSize - a.sampleSize);

  const denominator = Math.max(totalCompletedObserved, n);
  const predictionCoveragePct =
    denominator > 0 ? Number(Math.min(100, (n / denominator) * 100).toFixed(1)) : null;

  return {
    sampleSize: n,
    predictionCoveragePct,
    dateRange: {
      from: dates[0]?.slice(0, 10) || null,
      to: dates[dates.length - 1]?.slice(0, 10) || null,
    },
    metrics: {
      brierScore3Way: Number((brierSum / n).toFixed(4)),
      logLoss: Number((logLossSum / n).toFixed(4)),
      topPickAccuracyPct: Number(((hits / n) * 100).toFixed(1)),
      meanProjectedProbPct: Number(((topProbSum / n) * 100).toFixed(1)),
      observedProjectedHitPct: Number(((hits / n) * 100).toFixed(1)),
    },
    calibrationBins,
    leagueBreakdown,
  };
}

// ---------------------------------------------------------------------------
// Admin Data Control & User Personalisation Types
// ---------------------------------------------------------------------------

export interface DataSyncRunRecord {
  id: string;
  jobName: string;
  provider: string;
  status: 'running' | 'success' | 'partial' | 'failed';
  recordsSynced: number;
  errorMessage: string | null;
  metadata: Record<string, unknown>;
  startedAt: string;
  finishedAt: string | null;
  source: 'supabase_db' | 'server_runtime';
}

export interface AdminDbTableCount {
  table: string;
  count: number | null;
  status: 'ok' | 'error' | 'unconfigured';
  error?: string;
}

export interface AdminDataControlReport {
  engineStatus: EngineStatusReport;
  syncRuns: DataSyncRunRecord[];
  dbRecordCounts: AdminDbTableCount[];
  supportedCompetitionsCount: number;
  lastSuccessfulSyncAt: string | null;
  failedSyncCount: number;
  missingAssetsSummary: {
    competitionsMissingLogo: number;
    totalCompetitions: number;
  };
  cronDaemonStatus: {
    running: boolean;
    totalRuns: number;
    totalFails: number;
    startedAt: string | null;
  } | null;
  generatedAt: string;
}

export interface SavedMatchRecord {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: string;
  savedAt: string;
  pick?: string;
  confidence?: number;
}

export interface RecentlyViewedRecord {
  path: string;
  label: string;
  category: 'match' | 'team' | 'player' | 'competition' | 'tool';
  viewedAt: string;
}

export interface AlertCenterSyncPrefs {
  minConfidence: number;
  enabledTriggerIds: string[];
  customChatId: string;
}

export interface UserNotificationPreferences {
  matchKickoff: boolean;
  goalAlerts: boolean;
  weeklyResearchDigest: boolean;
  alertCenter?: AlertCenterSyncPrefs;
}

export interface SavedArticleRecord {
  slug: string;
  title: string;
  category: string;
  savedAt: string;
}
