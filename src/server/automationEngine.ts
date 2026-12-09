/**
 * PredictPro Phase 4 — Central Autonomous Operations & Automation Engine
 *
 * Single authoritative automation coordinator managing:
 * - Scheduled Football Data Operations (Upcoming Fixtures, Smart Live Updates,
 *   Completed Results, Team Stats, Player Stats, Standings, Data Quality,
 *   Non-Destructive DB Maintenance, System Health Heartbeat, Daily Reports)
 * - Smart Live-Match Scheduler (polls live scores only when provider confirms
 *   in-play/halftime fixtures; parks polling cleanly when 0 matches are live)
 * - Controlled Exponential-Backoff Retry & Error Categorization
 *   (auth/validation errors never retry infinitely; rate-limit errors respect cooldowns)
 * - API Usage & Cost Control Budgets per provider
 * - System Heartbeat Recording, Degraded Detection & Deduplicated Alerting
 * - Safe Read-Only AI Operational Diagnostics (@google/genai gemini-4-hydrogen)
 */

import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  CACHE_TTLS,
  getFootballCacheStats,
} from '../services/footballDataCache.ts';
import {
  ENGINE_COMPETITIONS,
  getAdminDataControlReport,
  getCompletedMatches,
  getEngineStatus,
  getFixtures,
  getLiveMatches,
  getModelEvaluationReport,
  getPlayers,
  getStandings,
  syncEngineToDatabase,
} from './footballDataEngine.ts';
import { handleTelegramRequest } from './telegramHandler.ts';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AutomationJobId =
  | 'upcoming-fixtures'
  | 'live-match-updates'
  | 'completed-match-results'
  | 'team-statistics'
  | 'player-statistics'
  | 'competition-standings'
  | 'data-quality-check'
  | 'database-maintenance'
  | 'system-health-check'
  | 'daily-automation-report';

export type AutomationErrorCategory =
  | 'none'
  | 'auth'
  | 'rate_limit'
  | 'network'
  | 'database'
  | 'validation'
  | 'unknown';

export type AutomationJobStatus =
  | 'idle'
  | 'running'
  | 'success'
  | 'partial'
  | 'skipped'
  | 'paused_budget'
  | 'error';

export interface RetryPolicyConfig {
  maxRetries: number;
  baseBackoffMs: number;
  maxBackoffMs: number;
  currentRetryCount: number;
  nextRetryAt: string | null;
  retryable: boolean;
}

export interface AutomationJobDefinition {
  id: AutomationJobId;
  name: string;
  purpose: string;
  category: 'Data Sync' | 'Analytics' | 'Quality & DB' | 'Health & Reporting';
  schedule: string;
  scheduleDescription: string;
  intervalMs: number;
  liveIntervalMs?: number;
  endpoint: string;
  maxRetries: number;
  baseBackoffMs: number;
  maxBackoffMs: number;
  enabled: boolean;
}

export interface AutomationJobState {
  id: AutomationJobId;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  nextScheduledAt: string;
  status: AutomationJobStatus;
  errorCategory: AutomationErrorCategory;
  lastError: string | null;
  lastDurationMs: number;
  recordsProcessed: number;
  runCount: number;
  successCount: number;
  failCount: number;
  consecutiveFailures: number;
  persistentErrorFlagged: boolean;
  retryPolicy: RetryPolicyConfig;
  enabled: boolean;
}

export interface AutomationExecutionLog {
  id: string;
  jobId: AutomationJobId;
  jobName: string;
  trigger: 'scheduler' | 'manual' | 'cron_endpoint' | 'retry';
  status: AutomationJobStatus;
  errorCategory: AutomationErrorCategory;
  errorMessage: string | null;
  recordsProcessed: number;
  durationMs: number;
  startedAt: string;
  finishedAt: string;
  details?: Record<string, unknown>;
}

export interface SmartLiveWindowState {
  mode: 'active_live' | 'standby_upcoming_soon' | 'parked_no_live_matches';
  activeLiveCount: number;
  imminentCount: number;
  recommendedPollIntervalMs: number;
  reason: string;
  evaluatedAt: string;
}

export interface ProviderBudgetUsage {
  providerId: string;
  label: string;
  requestsToday: number;
  dailyLimit: number;
  utilizationPct: number;
  throttled: boolean;
  configured: boolean;
  status: 'ok' | 'approaching_limit' | 'limit_reached' | 'unconfigured';
}

export interface SystemHeartbeatRecord {
  id: string;
  recordedAt: string;
  overallStatus: 'healthy' | 'degraded' | 'critical';
  websiteAvailable: boolean;
  backendAvailable: boolean;
  databaseStatus: 'connected' | 'unconfigured' | 'error';
  databaseLatencyMs: number | null;
  footballApiStatus: 'operational' | 'cooldown' | 'degraded';
  automationEngineStatus: 'running' | 'standby' | 'degraded';
  lastSuccessfulSyncAt: string | null;
  issues: string[];
  persistedToDb: boolean;
}

export interface SystemAlertRecord {
  id: string;
  alertKey: string;
  severity: 'warning' | 'critical';
  title: string;
  message: string;
  channel: 'telegram' | 'email' | 'webhook' | 'dashboard_only';
  dispatched: boolean;
  acknowledged: boolean;
  createdAt: string;
}

export interface DataQualityAuditResult {
  auditedAt: string;
  competitionsChecked: number;
  fixturesChecked: number;
  standingsChecked: number;
  playersChecked: number;
  issuesCount: number;
  missingLogos: string[];
  missingCompetitionInfo: string[];
  missingPlayerImages: string[];
  duplicateFixtureIds: string[];
  inconsistentTeams: string[];
  invalidStatEntries: string[];
  brokenImageUrls: string[];
  checkedImageUrlsCount: number;
}

export interface DatabaseMaintenanceAuditResult {
  auditedAt: string;
  mode: 'read_only_non_destructive';
  supabaseConfigured: boolean;
  queryLatencyMs: number | null;
  tableCounts: Array<{ table: string; count: number | null; status: string }>;
  failedSyncRunsRecent: number;
  unusualGrowthDetected: string[];
  duplicateRiskNotes: string[];
  backupPlan: {
    provider: string;
    recommendedStrategy: string;
    rpoTarget: string;
    rtoTarget: string;
    nonDestructivePolicy: string;
  };
}

export interface DailyAutomationReport {
  id: string;
  reportDate: string;
  generatedAt: string;
  jobsExecuted: number;
  successfulJobs: number;
  failedJobs: number;
  skippedJobs: number;
  recordsUpdated: number;
  apiErrors: number;
  databaseErrors: number;
  dataFreshness: {
    latestFixtureSyncAt: string | null;
    latestLiveUpdateAt: string | null;
    latestCompletedResultAt: string | null;
    latestTeamStatsAt: string | null;
    latestPlayerStatsAt: string | null;
    latestCompetitionUpdateAt: string | null;
  };
  outstandingIssues: string[];
  aiSummary: string | null;
}

export interface AiOperationalAnalysis {
  generatedAt: string;
  model: string;
  available: boolean;
  label: string;
  healthSummary: string;
  errorExplanations: string[];
  missingDataObservations: string[];
  suggestedMaintenanceActions: string[];
  guardrailNotice: string;
}

export interface AutomationOverviewPayload {
  generatedAt: string;
  systemStatus: {
    overall: 'healthy' | 'degraded' | 'critical';
    websiteAvailable: boolean;
    backendAvailable: boolean;
    databaseStatus: 'connected' | 'unconfigured' | 'error';
    databaseLatencyMs: number | null;
    footballApiStatus: 'operational' | 'cooldown' | 'degraded';
    automationEngineStatus: 'running' | 'standby' | 'degraded';
    heartbeatAgeMinutes: number | null;
    heartbeatStale: boolean;
  };
  smartLiveScheduler: SmartLiveWindowState;
  dataFreshness: DailyAutomationReport['dataFreshness'];
  jobs: Array<AutomationJobDefinition & AutomationJobState>;
  executionHistory: AutomationExecutionLog[];
  errorLogs: AutomationExecutionLog[];
  alerts: SystemAlertRecord[];
  apiBudgets: ProviderBudgetUsage[];
  latestHeartbeat: SystemHeartbeatRecord | null;
  latestQualityAudit: DataQualityAuditResult | null;
  latestDbAudit: DatabaseMaintenanceAuditResult | null;
  dailyReports: DailyAutomationReport[];
  aiAnalysisHistory: Array<{ timestamp: string; summary: string; actor: string }>;
  notificationChannels: {
    telegramConfigured: boolean;
    emailConfigured: boolean;
    webhookConfigured: boolean;
  };
  hostingAndScheduler: {
    primaryHost: string;
    databaseProvider: string;
    selectedSchedulers: string[];
    renderPlanNotice: string;
    vercelPlanNotice: string;
    supabasePgCronNotice: string;
    uptimeLimitationNotice: string;
  };
}

// ---------------------------------------------------------------------------
// Job Registry (Aligned to Phase 4 Suggested Defaults)
// ---------------------------------------------------------------------------

export const AUTOMATION_JOB_DEFINITIONS: AutomationJobDefinition[] = [
  {
    id: 'upcoming-fixtures',
    name: 'Upcoming Fixtures Synchronization',
    purpose: 'Fetch upcoming fixtures, update kickoff times, detect postponed/cancelled matches, and deduplicate.',
    category: 'Data Sync',
    schedule: '0 */6 * * *',
    scheduleDescription: 'Every 6 hours',
    intervalMs: 6 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=upcoming-fixtures',
    maxRetries: 3,
    baseBackoffMs: 2 * 60 * 1000,
    maxBackoffMs: 30 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'live-match-updates',
    name: 'Smart Live Match Updates',
    purpose: 'Update live scores, match minutes, and boxscore stats every 2m ONLY when matches are live.',
    category: 'Data Sync',
    schedule: '*/2 * * * * (adaptive)',
    scheduleDescription: 'Every 2 mins when live · Parked when idle',
    intervalMs: 15 * 60 * 1000,
    liveIntervalMs: 2 * 60 * 1000,
    endpoint: '/api/automation-cron?job=live-match-updates',
    maxRetries: 2,
    baseBackoffMs: 60 * 1000,
    maxBackoffMs: 10 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'completed-match-results',
    name: 'Completed Match Results & Reconciliation',
    purpose: 'Fetch finished match scores, verify final statuses, reconcile model evaluations, prevent duplicates.',
    category: 'Data Sync',
    schedule: '*/20 * * * *',
    scheduleDescription: 'Every 20 mins during active matchdays',
    intervalMs: 20 * 60 * 1000,
    endpoint: '/api/automation-cron?job=completed-match-results',
    maxRetries: 3,
    baseBackoffMs: 3 * 60 * 1000,
    maxBackoffMs: 30 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'team-statistics',
    name: 'Team Performance Statistics',
    purpose: 'Refresh team season aggregates, home/away splits, goals for/against, and W/D/L form records.',
    category: 'Analytics',
    schedule: '0 */12 * * *',
    scheduleDescription: 'Every 12 hours',
    intervalMs: 12 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=team-statistics',
    maxRetries: 3,
    baseBackoffMs: 5 * 60 * 1000,
    maxBackoffMs: 60 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'player-statistics',
    name: 'Player Performance Statistics',
    purpose: 'Refresh appearances, minutes, goals, assists, and valid per-90 rates within provider limits.',
    category: 'Analytics',
    schedule: '0 5,17 * * *',
    scheduleDescription: 'Every 12 hours (budget-guarded)',
    intervalMs: 12 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=player-statistics',
    maxRetries: 2,
    baseBackoffMs: 10 * 60 * 1000,
    maxBackoffMs: 60 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'competition-standings',
    name: 'Competition Standings Sync',
    purpose: 'Update league tables, points, positions, matches played, and season metadata across active tiers.',
    category: 'Data Sync',
    schedule: '0 */6 * * *',
    scheduleDescription: 'Every 6 hours',
    intervalMs: 6 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=competition-standings',
    maxRetries: 3,
    baseBackoffMs: 3 * 60 * 1000,
    maxBackoffMs: 30 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'data-quality-check',
    name: 'Data Quality & Asset Integrity Audit',
    purpose: 'Detect missing data, duplicate fixtures, inconsistent teams, invalid stats, and broken logo URLs.',
    category: 'Quality & DB',
    schedule: '0 3 * * *',
    scheduleDescription: 'Once daily at 03:00 UTC',
    intervalMs: 24 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=data-quality-check',
    maxRetries: 2,
    baseBackoffMs: 5 * 60 * 1000,
    maxBackoffMs: 30 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'database-maintenance',
    name: 'Non-Destructive Database Maintenance',
    purpose: 'Audit table growth, duplicate risk, and failed sync logs without deleting production records.',
    category: 'Quality & DB',
    schedule: '15 3 * * *',
    scheduleDescription: 'Once daily at 03:15 UTC',
    intervalMs: 24 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=database-maintenance',
    maxRetries: 2,
    baseBackoffMs: 5 * 60 * 1000,
    maxBackoffMs: 30 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'system-health-check',
    name: 'System Health & Heartbeat Sentinel',
    purpose: 'Verify backend, DB connectivity, football API status, and data freshness; record heartbeat.',
    category: 'Health & Reporting',
    schedule: '*/5 * * * *',
    scheduleDescription: 'Every 5–10 minutes',
    intervalMs: 5 * 60 * 1000,
    endpoint: '/api/automation-cron?job=system-health-check',
    maxRetries: 2,
    baseBackoffMs: 60 * 1000,
    maxBackoffMs: 5 * 60 * 1000,
    enabled: true,
  },
  {
    id: 'daily-automation-report',
    name: 'Daily Automation Operations Report',
    purpose: 'Compile executed/failed job summary, updated record counts, errors, and freshness report.',
    category: 'Health & Reporting',
    schedule: '0 23 * * *',
    scheduleDescription: 'Once daily at 23:00 UTC',
    intervalMs: 24 * 60 * 60 * 1000,
    endpoint: '/api/automation-cron?job=daily-automation-report',
    maxRetries: 2,
    baseBackoffMs: 5 * 60 * 1000,
    maxBackoffMs: 30 * 60 * 1000,
    enabled: true,
  },
];

// ---------------------------------------------------------------------------
// Helpers & Environment Readers
// ---------------------------------------------------------------------------

function readEnv(key: string): string {
  if (typeof process === 'undefined' || !process.env) return '';
  return String(process.env[key] || '').trim();
}

function getBudgetLimit(envKey: string, fallback: number): number {
  const raw = Number(readEnv(envKey));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : fallback;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().trim();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) return true;
  return false;
}

function validateSafeExternalHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (!['https:', 'http:'].includes(parsed.protocol)) return null;
    if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function classifyAutomationError(message: string): {
  category: AutomationErrorCategory;
  retryable: boolean;
} {
  const msg = String(message || '').toLowerCase();
  if (!msg) return { category: 'none', retryable: false };

  if (
    msg.includes('401') ||
    msg.includes('403') ||
    msg.includes('unauthorized') ||
    msg.includes('forbidden') ||
    msg.includes('invalid api key') ||
    msg.includes('permission_denied') ||
    msg.includes('api_key_invalid')
  ) {
    return { category: 'auth', retryable: false };
  }

  if (
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('rate_limit') ||
    msg.includes('cooldown') ||
    msg.includes('quota') ||
    msg.includes('budget') ||
    msg.includes('resource_exhausted')
  ) {
    return { category: 'rate_limit', retryable: true };
  }

  if (
    msg.includes('pgrst') ||
    msg.includes('postgres') ||
    msg.includes('supabase') ||
    msg.includes('relation') ||
    msg.includes('constraint')
  ) {
    return { category: 'database', retryable: true };
  }

  if (
    msg.includes('validation') ||
    msg.includes('invalid input') ||
    msg.includes('malformed') ||
    msg.includes('unknown job')
  ) {
    return { category: 'validation', retryable: false };
  }

  if (
    msg.includes('fetch') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('econn') ||
    msg.includes('enotfound') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('network')
  ) {
    return { category: 'network', retryable: true };
  }

  return { category: 'unknown', retryable: true };
}

// ---------------------------------------------------------------------------
// Persistent State Manager
// ---------------------------------------------------------------------------

const STATE_PATH = path.join(process.cwd(), '.data', 'automation-engine-state.json');
const ALERT_DEDUP_MS = 60 * 60 * 1000; // 1 hour deduplication per alert key
const HEARTBEAT_STALE_MINUTES = 20;

interface PersistedAutomationStore {
  budgetDate: string;
  providerRequestsToday: Record<string, number>;
  jobStates: Record<string, AutomationJobState>;
  executionHistory: AutomationExecutionLog[];
  alerts: SystemAlertRecord[];
  lastAlertDispatchAt: Record<string, number>;
  latestHeartbeat: SystemHeartbeatRecord | null;
  smartLiveWindow: SmartLiveWindowState;
  latestQualityAudit: DataQualityAuditResult | null;
  latestDbAudit: DatabaseMaintenanceAuditResult | null;
  previousTableCounts: Record<string, number>;
  dailyReports: DailyAutomationReport[];
  dataFreshness: DailyAutomationReport['dataFreshness'];
  aiAnalysisHistory: Array<{ timestamp: string; summary: string; actor: string }>;
}

function todayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

class CentralAutomationEngine {
  private store: PersistedAutomationStore;
  private runningJobs = new Set<AutomationJobId>();
  private lastLeagueStandingsCursor = 0;
  private lastFixtureDbSyncCursor = 0;

  constructor() {
    this.store = this.createInitialStore();
    this.loadStore();
  }

  private createInitialStore(): PersistedAutomationStore {
    const nowIso = new Date().toISOString();
    const jobStates: Record<string, AutomationJobState> = {};
    for (const def of AUTOMATION_JOB_DEFINITIONS) {
      jobStates[def.id] = {
        id: def.id,
        lastRunAt: null,
        lastSuccessAt: null,
        nextScheduledAt: new Date(Date.now() + Math.min(def.intervalMs, 10 * 60 * 1000)).toISOString(),
        status: 'idle',
        errorCategory: 'none',
        lastError: null,
        lastDurationMs: 0,
        recordsProcessed: 0,
        runCount: 0,
        successCount: 0,
        failCount: 0,
        consecutiveFailures: 0,
        persistentErrorFlagged: false,
        retryPolicy: {
          maxRetries: def.maxRetries,
          baseBackoffMs: def.baseBackoffMs,
          maxBackoffMs: def.maxBackoffMs,
          currentRetryCount: 0,
          nextRetryAt: null,
          retryable: true,
        },
        enabled: def.enabled,
      };
    }

    return {
      budgetDate: todayUtcKey(),
      providerRequestsToday: {
        espn_scoreboard: 0,
        api_football: 0,
        football_data: 0,
        gemini: 0,
      },
      jobStates,
      executionHistory: [],
      alerts: [],
      lastAlertDispatchAt: {},
      latestHeartbeat: null,
      smartLiveWindow: {
        mode: 'parked_no_live_matches',
        activeLiveCount: 0,
        imminentCount: 0,
        recommendedPollIntervalMs: 15 * 60 * 1000,
        reason: 'Awaiting initial fixture schedule evaluation.',
        evaluatedAt: nowIso,
      },
      latestQualityAudit: null,
      latestDbAudit: null,
      previousTableCounts: {},
      dailyReports: [],
      dataFreshness: {
        latestFixtureSyncAt: null,
        latestLiveUpdateAt: null,
        latestCompletedResultAt: null,
        latestTeamStatsAt: null,
        latestPlayerStatsAt: null,
        latestCompetitionUpdateAt: null,
      },
      aiAnalysisHistory: [],
    };
  }

  private loadStore() {
    try {
      if (!fs.existsSync(STATE_PATH)) return;
      const raw = fs.readFileSync(STATE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedAutomationStore>;
      if (!parsed || typeof parsed !== 'object') return;

      const fresh = this.createInitialStore();
      const sameDay = parsed.budgetDate === todayUtcKey();

      const mergedJobs = { ...fresh.jobStates };
      if (parsed.jobStates && typeof parsed.jobStates === 'object') {
        for (const def of AUTOMATION_JOB_DEFINITIONS) {
          const prev = parsed.jobStates[def.id];
          if (prev) {
            mergedJobs[def.id] = {
              ...fresh.jobStates[def.id],
              ...prev,
              status: prev.status === 'running' ? 'idle' : prev.status || 'idle',
              retryPolicy: {
                ...fresh.jobStates[def.id].retryPolicy,
                ...(prev.retryPolicy || {}),
              },
            };
          }
        }
      }

      this.store = {
        ...fresh,
        ...parsed,
        budgetDate: todayUtcKey(),
        providerRequestsToday: sameDay && parsed.providerRequestsToday
          ? { ...fresh.providerRequestsToday, ...parsed.providerRequestsToday }
          : fresh.providerRequestsToday,
        jobStates: mergedJobs,
        executionHistory: Array.isArray(parsed.executionHistory) ? parsed.executionHistory.slice(0, 80) : [],
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts.slice(0, 40) : [],
        dailyReports: Array.isArray(parsed.dailyReports) ? parsed.dailyReports.slice(0, 14) : [],
        aiAnalysisHistory: Array.isArray(parsed.aiAnalysisHistory) ? parsed.aiAnalysisHistory.slice(0, 20) : [],
      };
    } catch {
      // ignore corrupt or ephemeral state file
    }
  }

  private saveStore() {
    try {
      const dir = path.dirname(STATE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(STATE_PATH, JSON.stringify(this.store, null, 2), 'utf-8');
    } catch {
      // read-only serverless runtimes ignore local disk persistence cleanly
    }
  }

  private rollBudgetDayIfNeeded() {
    const today = todayUtcKey();
    if (this.store.budgetDate !== today) {
      this.store.budgetDate = today;
      this.store.providerRequestsToday = {
        espn_scoreboard: 0,
        api_football: 0,
        football_data: 0,
        gemini: 0,
      };
    }
  }

  public recordProviderUsage(providerId: string, count = 1) {
    this.rollBudgetDayIfNeeded();
    this.store.providerRequestsToday[providerId] =
      (this.store.providerRequestsToday[providerId] || 0) + count;
    this.saveStore();
  }

  public getApiBudgets(): ProviderBudgetUsage[] {
    this.rollBudgetDayIfNeeded();
    const engine = getEngineStatus();
    const configs: Array<{ id: string; label: string; limit: number }> = [
      { id: 'espn_scoreboard', label: 'ESPN Global Soccer API v2', limit: getBudgetLimit('ESPN_DAILY_BUDGET', 2500) },
      { id: 'api_football', label: 'API-Football (v3)', limit: getBudgetLimit('API_FOOTBALL_DAILY_BUDGET', 90) },
      { id: 'football_data', label: 'Football-Data.org (v4)', limit: getBudgetLimit('FOOTBALL_DATA_DAILY_BUDGET', 200) },
      { id: 'gemini', label: 'Gemini AI Operations', limit: getBudgetLimit('GEMINI_DAILY_BUDGET', 120) },
    ];

    return configs.map((cfg) => {
      const providerHealth = engine.providers.find((p) => p.id === cfg.id);
      const configured =
        cfg.id === 'gemini'
          ? Boolean(readEnv('GEMINI_API_KEY'))
          : Boolean(providerHealth?.configured);
      const used = this.store.providerRequestsToday[cfg.id] || 0;
      const pct = Math.min(100, Math.round((used / cfg.limit) * 100));
      let status: ProviderBudgetUsage['status'] = 'ok';
      if (!configured) status = 'unconfigured';
      else if (pct >= 100) status = 'limit_reached';
      else if (pct >= 85) status = 'approaching_limit';

      return {
        providerId: cfg.id,
        label: cfg.label,
        requestsToday: used,
        dailyLimit: cfg.limit,
        utilizationPct: pct,
        throttled: configured && (pct >= 100 || providerHealth?.status === 'cooldown'),
        configured,
        status,
      };
    });
  }

  public isProviderBudgetExhausted(providerId: string): boolean {
    const entry = this.getApiBudgets().find((b) => b.providerId === providerId);
    return Boolean(entry && entry.configured && entry.throttled);
  }

  // -------------------------------------------------------------------------
  // Smart Live-Match Scheduler
  // -------------------------------------------------------------------------

  public async evaluateSmartLiveWindow(): Promise<SmartLiveWindowState> {
    const nowMs = Date.now();
    const evaluatedAt = new Date(nowMs).toISOString();

    try {
      const [liveRes, upcomingRes] = await Promise.all([
        getLiveMatches(),
        getFixtures({ status: 'upcoming', limit: 60 }),
      ]);
      this.recordProviderUsage('espn_scoreboard', 1);

      const liveMatches = (liveRes.data || []).filter(
        (m) => m.status === 'live' || m.status === 'halftime'
      );
      const activeLiveCount = liveMatches.length;

      // Imminent window: upcoming fixtures starting within next 30 minutes (or 15m past kickoff awaiting provider status flip)
      const imminentMatches = (upcomingRes.data || []).filter((m) => {
        if (m.status !== 'upcoming') return false;
        const koMs = new Date(m.kickoffAt).getTime();
        if (!Number.isFinite(koMs)) return false;
        const diffMin = (koMs - nowMs) / 60000;
        return diffMin >= -15 && diffMin <= 30;
      });
      const imminentCount = imminentMatches.length;

      let state: SmartLiveWindowState;
      if (activeLiveCount > 0) {
        state = {
          mode: 'active_live',
          activeLiveCount,
          imminentCount,
          recommendedPollIntervalMs: 2 * 60 * 1000,
          reason: `${activeLiveCount} match(es) confirmed live/halftime by provider. Active 2-minute live sync enabled.`,
          evaluatedAt,
        };
      } else if (imminentCount > 0) {
        state = {
          mode: 'standby_upcoming_soon',
          activeLiveCount: 0,
          imminentCount,
          recommendedPollIntervalMs: 5 * 60 * 1000,
          reason: `0 live matches confirmed yet; ${imminentCount} upcoming fixture(s) near kickoff window. Checking at 5m standby.`,
          evaluatedAt,
        };
      } else {
        state = {
          mode: 'parked_no_live_matches',
          activeLiveCount: 0,
          imminentCount: 0,
          recommendedPollIntervalMs: 15 * 60 * 1000,
          reason: 'No matches currently live or near kickoff. Live-score polling paused to conserve provider quota.',
          evaluatedAt,
        };
      }

      this.store.smartLiveWindow = state;
      this.saveStore();
      return state;
    } catch (err: any) {
      const fallbackState: SmartLiveWindowState = {
        ...this.store.smartLiveWindow,
        reason: `Smart window check deferred: ${err?.message || 'provider unreachable'}`,
        evaluatedAt,
      };
      this.store.smartLiveWindow = fallbackState;
      this.saveStore();
      return fallbackState;
    }
  }

  // -------------------------------------------------------------------------
  // Heartbeat & Alerting
  // -------------------------------------------------------------------------

  public async recordSystemHeartbeat(trigger = 'automation_sentinel'): Promise<SystemHeartbeatRecord> {
    const nowIso = new Date().toISOString();
    const engine = getEngineStatus();
    const supaUrl = readEnv('SUPABASE_URL') || readEnv('VITE_SUPABASE_URL');
    const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
    const readKey = serviceKey || readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') || readEnv('VITE_SUPABASE_ANON_KEY');

    let databaseStatus: SystemHeartbeatRecord['databaseStatus'] = 'unconfigured';
    let databaseLatencyMs: number | null = null;
    let persistedToDb = false;
    const issues: string[] = [];

    if (supaUrl && readKey) {
      const t0 = Date.now();
      try {
        const base = supaUrl.replace(/\/$/, '');
        const res = serviceKey
          ? await fetch(`${base}/rest/v1/rpc/record_site_heartbeat`, {
              method: 'POST',
              headers: {
                apikey: serviceKey,
                Authorization: `Bearer ${serviceKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                p_source: trigger,
                p_metadata: { engineVersion: engine.engineVersion, smartMode: this.store.smartLiveWindow.mode },
              }),
            })
          : await fetch(`${base}/rest/v1/competitions?select=id&limit=1`, {
              headers: { apikey: readKey, Authorization: `Bearer ${readKey}` },
            });
        databaseLatencyMs = Date.now() - t0;
        if (res.ok) {
          databaseStatus = 'connected';
          persistedToDb = Boolean(serviceKey);
        } else {
          databaseStatus = 'error';
          issues.push(`Supabase connectivity returned HTTP ${res.status}.`);
        }
      } catch (err: any) {
        databaseLatencyMs = Date.now() - t0;
        databaseStatus = 'error';
        issues.push(`Supabase connection failed: ${err?.message || 'timeout'}.`);
      }
    } else {
      issues.push('Supabase database server credentials (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) not configured in runtime env.');
    }

    const espnProvider = engine.providers.find((p) => p.id === 'espn_scoreboard');
    const footballApiStatus: SystemHeartbeatRecord['footballApiStatus'] =
      espnProvider?.status === 'cooldown'
        ? 'cooldown'
        : espnProvider?.status === 'degraded'
        ? 'degraded'
        : 'operational';

    if (footballApiStatus !== 'operational') {
      issues.push(`Primary football provider status is ${footballApiStatus}.`);
    }

    const persistentFailures = Object.values(this.store.jobStates).filter((j) => j.persistentErrorFlagged);
    if (persistentFailures.length > 0) {
      issues.push(`${persistentFailures.length} scheduled job(s) flagged with persistent failures.`);
    }

    const budgetsApproaching = this.getApiBudgets().filter(
      (b) => b.status === 'approaching_limit' || b.status === 'limit_reached'
    );
    for (const b of budgetsApproaching) {
      issues.push(`${b.label} API usage at ${b.utilizationPct}% (${b.requestsToday}/${b.dailyLimit}).`);
    }

    // Detect stale data synchronization (>14 hours since last fixture/results sync when previously synced)
    const SYNC_STALE_THRESHOLD_MS = 14 * 60 * 60 * 1000;
    const latestSyncIso = this.getLatestFreshnessTimestamp();
    if (latestSyncIso) {
      const syncAgeMs = Date.now() - new Date(latestSyncIso).getTime();
      if (Number.isFinite(syncAgeMs) && syncAgeMs > SYNC_STALE_THRESHOLD_MS) {
        const hours = Math.round(syncAgeMs / 3600000);
        issues.push(`Data synchronization stalled (${hours}h since last verified sync).`);
        await this.dispatchOperationalAlert({
          alertKey: 'data_sync_stalled',
          severity: 'warning',
          title: 'Football Data Synchronization Stalled',
          message: `No successful data sync recorded for ${hours} hours (last sync: ${latestSyncIso}).`,
        });
      }
    }

    const overallStatus: SystemHeartbeatRecord['overallStatus'] =
      databaseStatus === 'error' || footballApiStatus === 'degraded'
        ? 'critical'
        : persistentFailures.length > 0 ||
          budgetsApproaching.length > 0 ||
          footballApiStatus === 'cooldown' ||
          issues.some((i) => i.includes('Data synchronization stalled'))
        ? 'degraded'
        : 'healthy';

    const record: SystemHeartbeatRecord = {
      id: `hb-${Date.now()}`,
      recordedAt: nowIso,
      overallStatus,
      websiteAvailable: true,
      backendAvailable: true,
      databaseStatus,
      databaseLatencyMs,
      footballApiStatus,
      automationEngineStatus: overallStatus === 'healthy' ? 'running' : 'degraded',
      lastSuccessfulSyncAt: latestSyncIso,
      issues,
      persistedToDb,
    };

    this.store.latestHeartbeat = record;
    this.saveStore();

    if (overallStatus === 'critical') {
      await this.dispatchOperationalAlert({
        alertKey: `heartbeat_${databaseStatus}_${footballApiStatus}`,
        severity: 'critical',
        title: 'PredictPro System Health Critical',
        message: issues.join(' '),
      });
    } else if (budgetsApproaching.length > 0) {
      for (const hit of budgetsApproaching) {
        await this.dispatchOperationalAlert({
          alertKey: `budget_${hit.status}_${hit.providerId}`,
          severity: 'warning',
          title:
            hit.status === 'limit_reached'
              ? `API Usage Budget Reached: ${hit.label}`
              : `API Usage Approaching Limit: ${hit.label}`,
          message:
            hit.status === 'limit_reached'
              ? `Daily request limit (${hit.requestsToday}/${hit.dailyLimit}) reached. Non-critical sync paused.`
              : `Daily API usage at ${hit.utilizationPct}% (${hit.requestsToday}/${hit.dailyLimit}). Monitor scheduled polling.`,
        });
      }
    }

    return record;
  }

  public getConfiguredAlertChannels() {
    const telegramConfigured = Boolean(readEnv('TELEGRAM_BOT_TOKEN'));
    const resendKey = readEnv('RESEND_API_KEY');
    const adminAlertEmail = readEnv('ADMIN_ALERT_EMAIL');
    const emailConfigured = Boolean(resendKey && adminAlertEmail && adminAlertEmail.includes('@'));
    const webhookUrlRaw = readEnv('ALERT_WEBHOOK_URL');
    const webhookConfigured = Boolean(webhookUrlRaw && validateSafeExternalHttpUrl(webhookUrlRaw));
    return {
      telegramConfigured,
      emailConfigured,
      webhookConfigured,
    };
  }

  public async dispatchOperationalAlert(input: {
    alertKey: string;
    severity: 'warning' | 'critical';
    title: string;
    message: string;
  }): Promise<SystemAlertRecord> {
    const now = Date.now();
    const prevTs = this.store.lastAlertDispatchAt[input.alertKey] || 0;
    if (now - prevTs < ALERT_DEDUP_MS) {
      const existing = this.store.alerts.find((a) => a.alertKey === input.alertKey);
      if (existing) return existing;
    }

    let channel: SystemAlertRecord['channel'] = 'dashboard_only';
    let dispatched = false;

    const hasTelegram = Boolean(readEnv('TELEGRAM_BOT_TOKEN'));
    const resendKey = readEnv('RESEND_API_KEY');
    const adminAlertEmail = readEnv('ADMIN_ALERT_EMAIL');
    const webhookUrlRaw = readEnv('ALERT_WEBHOOK_URL');
    const safeWebhook = webhookUrlRaw ? validateSafeExternalHttpUrl(webhookUrlRaw) : null;

    if (hasTelegram) {
      try {
        const res = await handleTelegramRequest({
          action: 'broadcast',
          parse_mode: 'HTML',
          message: `⚠️ <b>${input.title}</b>\n\n${input.message}\n\n<i>Time: ${new Date().toISOString()}</i>`,
        });
        if (res.success && !res.simulated) {
          channel = 'telegram';
          dispatched = true;
        }
      } catch {
        // non-blocking
      }
    }

    if (!dispatched && resendKey && adminAlertEmail && adminAlertEmail.includes('@')) {
      try {
        const fromAddress = readEnv('ALERT_FROM_EMAIL') || 'PredictPro Ops <alerts@predictpro.guru>';
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [adminAlertEmail],
            subject: `[PredictPro ${input.severity.toUpperCase()}] ${input.title}`,
            text: `${input.title}\n\n${input.message}\n\nTimestamp: ${new Date(now).toISOString()}`,
          }),
        });
        if (res.ok) {
          channel = 'email';
          dispatched = true;
        }
      } catch {
        // non-blocking
      }
    }

    if (!dispatched && safeWebhook) {
      try {
        const res = await fetch(safeWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service: 'PredictPro Automation',
            severity: input.severity,
            title: input.title,
            message: input.message,
            timestamp: new Date().toISOString(),
          }),
        });
        if (res.ok) {
          channel = 'webhook';
          dispatched = true;
        }
      } catch {
        // non-blocking
      }
    }

    const alert: SystemAlertRecord = {
      id: `alert-${now}-${Math.random().toString(36).slice(2, 6)}`,
      alertKey: input.alertKey,
      severity: input.severity,
      title: input.title,
      message: input.message,
      channel,
      dispatched,
      acknowledged: false,
      createdAt: new Date(now).toISOString(),
    };

    this.store.lastAlertDispatchAt[input.alertKey] = now;
    this.store.alerts.unshift(alert);
    if (this.store.alerts.length > 40) this.store.alerts.pop();
    this.saveStore();

    // Persist alert to Supabase system_alerts if service key configured
    await this.persistAlertToSupabase(alert);
    return alert;
  }

  public acknowledgeAlert(alertId: string): boolean {
    const found = this.store.alerts.find((a) => a.id === alertId);
    if (!found) return false;
    found.acknowledged = true;
    this.saveStore();
    return true;
  }

  public toggleJobEnabled(jobId: AutomationJobId, enabled: boolean): boolean {
    const state = this.store.jobStates[jobId];
    if (!state) return false;
    state.enabled = enabled;
    if (enabled && state.persistentErrorFlagged) {
      state.persistentErrorFlagged = false;
      state.consecutiveFailures = 0;
      state.retryPolicy.currentRetryCount = 0;
    }
    this.saveStore();
    return true;
  }

  // -------------------------------------------------------------------------
  // Data Quality & Non-Destructive DB Maintenance
  // -------------------------------------------------------------------------

  public async runDataQualityAudit(): Promise<DataQualityAuditResult> {
    const [fixturesRes, completedRes, standingsRes, playersRes] = await Promise.all([
      getFixtures({ status: 'upcoming', limit: 100 }),
      getCompletedMatches(undefined, 80),
      getStandings('eng.1').catch(() => null),
      getPlayers({ league: 'eng.1' }).catch(() => null),
    ]);

    const allFixtures = [...(fixturesRes.data || []), ...(completedRes.data || [])];
    const missingLogos: string[] = [];
    const missingCompetitionInfo: string[] = [];
    const missingPlayerImages: string[] = [];
    const duplicateFixtureIds: string[] = [];
    const inconsistentTeams: string[] = [];
    const invalidStatEntries: string[] = [];
    const seenIds = new Set<string>();
    const imageCandidates = new Set<string>();

    for (const c of ENGINE_COMPETITIONS) {
      if (!c.logoUrl) missingLogos.push(`Competition: ${c.name}`);
      else imageCandidates.add(c.logoUrl);
      if (!c.name || !c.season || !c.country) {
        missingCompetitionInfo.push(`Competition metadata incomplete: ${c.id}`);
      }
    }

    for (const m of allFixtures) {
      if (seenIds.has(m.externalId)) {
        duplicateFixtureIds.push(`${m.externalId} (${m.homeTeam} vs ${m.awayTeam})`);
      }
      seenIds.add(m.externalId);

      if (!m.homeLogo) missingLogos.push(`Club crest missing: ${m.homeTeam}`);
      else imageCandidates.add(m.homeLogo);
      if (!m.awayLogo) missingLogos.push(`Club crest missing: ${m.awayTeam}`);
      else imageCandidates.add(m.awayLogo);

      if (m.homeTeamId === m.awayTeamId) {
        inconsistentTeams.push(`Self-match team ID conflict on ${m.externalId}`);
      }
      if (m.status === 'finished' && (m.homeScore === null || m.awayScore === null)) {
        invalidStatEntries.push(`Finished fixture ${m.externalId} missing final score`);
      }
      if (m.stats && m.stats.homeShots !== null && m.stats.homeOnTarget !== null && m.stats.homeOnTarget > m.stats.homeShots) {
        invalidStatEntries.push(`Shots on target exceeds total shots on ${m.externalId}`);
      }
      const probSum = m.probabilities.homeWinPct + m.probabilities.drawPct + m.probabilities.awayWinPct;
      if (Math.abs(probSum - 100) > 2) {
        invalidStatEntries.push(`Probability sum anomaly (${probSum}%) on ${m.externalId}`);
      }
    }

    const standingsRows = standingsRes?.data?.rows || [];
    const playersList = playersRes?.data || [];

    for (const p of playersList.slice(0, 40)) {
      if (!p.photoUrl) {
        missingPlayerImages.push(`Player headshot missing: ${p.name}`);
      } else {
        imageCandidates.add(p.photoUrl);
      }
      if (p.teamLogo) {
        imageCandidates.add(p.teamLogo);
      }
    }

    // Safe bounded image URL health check (SSRF-safe allowlisted public hosts only, capped at 16 URLs)
    const brokenImageUrls: string[] = [];
    const urlsToProbe = Array.from(imageCandidates).slice(0, 16);
    await Promise.allSettled(
      urlsToProbe.map(async (rawUrl) => {
        const safeUrl = validateSafeExternalHttpUrl(rawUrl);
        if (!safeUrl) {
          brokenImageUrls.push(rawUrl);
          return;
        }
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3500);
        try {
          const res = await fetch(safeUrl, {
            method: 'HEAD',
            redirect: 'manual',
            signal: ctrl.signal,
          });
          if (res.status >= 400 && res.status !== 405) {
            brokenImageUrls.push(safeUrl);
          }
        } catch {
          // Network sandbox restrictions should not crash audit; mark only on HTTP 4xx/5xx
        } finally {
          clearTimeout(timer);
        }
      })
    );

    const issuesCount =
      missingLogos.length +
      missingCompetitionInfo.length +
      missingPlayerImages.length +
      duplicateFixtureIds.length +
      inconsistentTeams.length +
      invalidStatEntries.length +
      brokenImageUrls.length;

    const result: DataQualityAuditResult = {
      auditedAt: new Date().toISOString(),
      competitionsChecked: ENGINE_COMPETITIONS.length,
      fixturesChecked: allFixtures.length,
      standingsChecked: standingsRows.length,
      playersChecked: playersList.length,
      issuesCount,
      missingLogos: Array.from(new Set(missingLogos)).slice(0, 20),
      missingCompetitionInfo: missingCompetitionInfo.slice(0, 15),
      missingPlayerImages: Array.from(new Set(missingPlayerImages)).slice(0, 15),
      duplicateFixtureIds: duplicateFixtureIds.slice(0, 15),
      inconsistentTeams: inconsistentTeams.slice(0, 15),
      invalidStatEntries: invalidStatEntries.slice(0, 15),
      brokenImageUrls: brokenImageUrls.slice(0, 15),
      checkedImageUrlsCount: urlsToProbe.length,
    };

    this.store.latestQualityAudit = result;
    this.saveStore();
    return result;
  }

  public async runNonDestructiveDbAudit(): Promise<DatabaseMaintenanceAuditResult> {
    const t0 = Date.now();
    const report = await getAdminDataControlReport();
    const queryLatencyMs = Date.now() - t0;
    const d = report.data;
    const failedRuns = d.syncRuns.filter((r) => r.status === 'failed').length;
    const duplicateRiskNotes: string[] = [];
    const unusualGrowthDetected: string[] = [];

    const matchesCount = d.dbRecordCounts.find((t) => t.table === 'matches')?.count;
    if (matchesCount === null) {
      duplicateRiskNotes.push('Database tables are operating via server-side memory cache until SUPABASE_SERVICE_ROLE_KEY is configured.');
    } else {
      duplicateRiskNotes.push(`Normalized schema active with UNIQUE(external_id) and UNIQUE(fixture_external_id, model_version) upsert guards.`);
    }

    const prevCounts = this.store.previousTableCounts || {};
    const nextCounts: Record<string, number> = { ...prevCounts };
    for (const row of d.dbRecordCounts) {
      if (typeof row.count === 'number' && Number.isFinite(row.count)) {
        const prev = prevCounts[row.table];
        if (typeof prev === 'number' && prev >= 50) {
          const delta = row.count - prev;
          const pctIncrease = prev > 0 ? delta / prev : 0;
          if (delta > 1000 && pctIncrease > 0.5) {
            const note = `Table ${row.table} grew rapidly from ${prev.toLocaleString()} to ${row.count.toLocaleString()} (+${delta.toLocaleString()} rows).`;
            unusualGrowthDetected.push(note);
          }
        }
        nextCounts[row.table] = row.count;
      }
    }
    this.store.previousTableCounts = nextCounts;

    if (unusualGrowthDetected.length > 0) {
      await this.dispatchOperationalAlert({
        alertKey: 'unusual_db_growth',
        severity: 'warning',
        title: 'Unusual Database Row Growth Detected',
        message: unusualGrowthDetected.join(' '),
      });
    }

    const result: DatabaseMaintenanceAuditResult = {
      auditedAt: new Date().toISOString(),
      mode: 'read_only_non_destructive',
      supabaseConfigured: d.engineStatus.supabasePersistence.hasServiceRoleKey,
      queryLatencyMs,
      tableCounts: d.dbRecordCounts.map((t) => ({
        table: t.table,
        count: t.count,
        status: t.status,
      })),
      failedSyncRunsRecent: failedRuns,
      unusualGrowthDetected,
      duplicateRiskNotes,
      backupPlan: {
        provider: 'Supabase Managed PostgreSQL',
        recommendedStrategy:
          'Daily automated Supabase physical backups (Pro PITR recommended) + weekly non-destructive pg_dump schema/data snapshot prior to migrations.',
        rpoTarget: '24h (Daily Backup) / 5m (Supabase PITR)',
        rtoTarget: '< 30 minutes via Supabase Restore / SQL migration replay',
        nonDestructivePolicy:
          'Routine automation never executes DROP, TRUNCATE, or DELETE on matches, predictions, model_evaluations, or user_preferences.',
      },
    };

    this.store.latestDbAudit = result;
    this.saveStore();
    return result;
  }

  // -------------------------------------------------------------------------
  // Daily Automation Report
  // -------------------------------------------------------------------------

  public generateDailyAutomationReport(aiSummary: string | null = null): DailyAutomationReport {
    const today = todayUtcKey();
    const todayRuns = this.store.executionHistory.filter((r) => r.startedAt.startsWith(today));
    const runsPool = todayRuns.length > 0 ? todayRuns : this.store.executionHistory.slice(0, 25);

    const successfulJobs = runsPool.filter((r) => r.status === 'success' || r.status === 'partial').length;
    const failedJobs = runsPool.filter((r) => r.status === 'error').length;
    const skippedJobs = runsPool.filter((r) => r.status === 'skipped' || r.status === 'paused_budget').length;
    const recordsUpdated = runsPool.reduce((acc, r) => acc + r.recordsProcessed, 0);
    const apiErrors = runsPool.filter(
      (r) => r.errorCategory === 'network' || r.errorCategory === 'rate_limit' || r.errorCategory === 'auth'
    ).length;
    const databaseErrors = runsPool.filter((r) => r.errorCategory === 'database').length;

    const outstandingIssues: string[] = [];
    for (const st of Object.values(this.store.jobStates)) {
      if (st.persistentErrorFlagged && st.lastError) {
        outstandingIssues.push(`${st.id}: ${st.lastError}`);
      }
    }
    if (this.store.latestHeartbeat?.issues?.length) {
      outstandingIssues.push(...this.store.latestHeartbeat.issues);
    }

    const report: DailyAutomationReport = {
      id: `daily-rep-${today}-${Date.now()}`,
      reportDate: today,
      generatedAt: new Date().toISOString(),
      jobsExecuted: runsPool.length,
      successfulJobs,
      failedJobs,
      skippedJobs,
      recordsUpdated,
      apiErrors,
      databaseErrors,
      dataFreshness: { ...this.store.dataFreshness },
      outstandingIssues: Array.from(new Set(outstandingIssues)).slice(0, 12),
      aiSummary,
    };

    this.store.dailyReports = [report, ...this.store.dailyReports.filter((r) => r.reportDate !== today)].slice(0, 14);
    this.saveStore();
    return report;
  }

  // -------------------------------------------------------------------------
  // Job Execution Engine with Controlled Recovery & Budget Guards
  // -------------------------------------------------------------------------

  public async executeJob(
    jobId: AutomationJobId,
    options?: { trigger?: AutomationExecutionLog['trigger']; force?: boolean }
  ): Promise<AutomationExecutionLog> {
    const def = AUTOMATION_JOB_DEFINITIONS.find((j) => j.id === jobId);
    if (!def) {
      throw new Error(`Unknown automation job: ${jobId}`);
    }

    const state = this.store.jobStates[jobId];
    const trigger = options?.trigger || 'cron_endpoint';
    const startedAt = new Date().toISOString();
    const startMs = Date.now();

    if (this.runningJobs.has(jobId)) {
      return {
        id: `run-${startMs}`,
        jobId,
        jobName: def.name,
        trigger,
        status: 'skipped',
        errorCategory: 'none',
        errorMessage: 'Execution skipped: job is already running.',
        recordsProcessed: 0,
        durationMs: 0,
        startedAt,
        finishedAt: new Date().toISOString(),
      };
    }

    if (!state.enabled && !options?.force) {
      return {
        id: `run-${startMs}`,
        jobId,
        jobName: def.name,
        trigger,
        status: 'skipped',
        errorCategory: 'none',
        errorMessage: 'Job is paused by administrator.',
        recordsProcessed: 0,
        durationMs: 0,
        startedAt,
        finishedAt: new Date().toISOString(),
      };
    }

    // Stop automatic retrying if persistent error flagged unless manual trigger/force
    if (
      trigger === 'scheduler' &&
      state.persistentErrorFlagged &&
      !options?.force
    ) {
      return {
        id: `run-${startMs}`,
        jobId,
        jobName: def.name,
        trigger,
        status: 'skipped',
        errorCategory: state.errorCategory,
        errorMessage: 'Paused after max retries; awaiting administrator review.',
        recordsProcessed: 0,
        durationMs: 0,
        startedAt,
        finishedAt: new Date().toISOString(),
      };
    }

    this.runningJobs.add(jobId);
    state.status = 'running';
    state.lastRunAt = startedAt;
    this.saveStore();

    try {
      const outcome = await this.dispatchJobLogic(jobId, Boolean(options?.force));
      const durationMs = Date.now() - startMs;
      const finishedAt = new Date().toISOString();

      state.status = outcome.status;
      state.lastDurationMs = durationMs;
      state.recordsProcessed = outcome.recordsProcessed;
      state.runCount += 1;

      if (outcome.status === 'success' || outcome.status === 'partial') {
        state.lastSuccessAt = finishedAt;
        state.successCount += 1;
        state.consecutiveFailures = 0;
        state.persistentErrorFlagged = false;
        state.errorCategory = 'none';
        state.lastError = null;
        state.retryPolicy = {
          ...state.retryPolicy,
          currentRetryCount: 0,
          nextRetryAt: null,
          retryable: true,
        };
      } else if (outcome.status === 'skipped' || outcome.status === 'paused_budget') {
        state.errorCategory = outcome.status === 'paused_budget' ? 'rate_limit' : 'none';
        state.lastError = outcome.note || null;
      }

      const pollInterval =
        jobId === 'live-match-updates'
          ? this.store.smartLiveWindow.recommendedPollIntervalMs
          : def.intervalMs;
      state.nextScheduledAt = new Date(Date.now() + pollInterval).toISOString();

      const logEntry: AutomationExecutionLog = {
        id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        jobId,
        jobName: def.name,
        trigger,
        status: outcome.status,
        errorCategory: state.errorCategory,
        errorMessage: outcome.note || null,
        recordsProcessed: outcome.recordsProcessed,
        durationMs,
        startedAt,
        finishedAt,
        details: outcome.details,
      };

      this.recordLog(logEntry);
      await this.persistRunToSupabase(logEntry);
      return logEntry;
    } catch (err: any) {
      const durationMs = Date.now() - startMs;
      const finishedAt = new Date().toISOString();
      const errMsg = err?.message || 'Unexpected automation job exception';
      const { category, retryable } = classifyAutomationError(errMsg);

      state.status = 'error';
      state.errorCategory = category;
      state.lastError = errMsg;
      state.lastDurationMs = durationMs;
      state.runCount += 1;
      state.failCount += 1;
      state.consecutiveFailures += 1;

      const nextRetryNum = state.retryPolicy.currentRetryCount + 1;
      const canRetry = retryable && nextRetryNum <= state.retryPolicy.maxRetries;

      if (canRetry) {
        const backoffMs = Math.min(
          state.retryPolicy.maxBackoffMs,
          state.retryPolicy.baseBackoffMs * Math.pow(2, nextRetryNum - 1)
        );
        const retryAt = new Date(Date.now() + backoffMs).toISOString();
        state.retryPolicy = {
          ...state.retryPolicy,
          currentRetryCount: nextRetryNum,
          nextRetryAt: retryAt,
          retryable: true,
        };
        state.nextScheduledAt = retryAt;
      } else {
        state.persistentErrorFlagged = true;
        state.retryPolicy = {
          ...state.retryPolicy,
          currentRetryCount: nextRetryNum,
          nextRetryAt: null,
          retryable: false,
        };
        state.nextScheduledAt = new Date(Date.now() + def.intervalMs).toISOString();

        await this.dispatchOperationalAlert({
          alertKey: `job_persistent_failure_${jobId}`,
          severity: category === 'auth' ? 'critical' : 'warning',
          title: `Automation Job Requires Review: ${def.name}`,
          message: `Job failed (${category}): ${errMsg}. Automatic retries halted after ${nextRetryNum} attempt(s).`,
        });
      }

      const logEntry: AutomationExecutionLog = {
        id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        jobId,
        jobName: def.name,
        trigger,
        status: 'error',
        errorCategory: category,
        errorMessage: errMsg,
        recordsProcessed: 0,
        durationMs,
        startedAt,
        finishedAt,
      };

      this.recordLog(logEntry);
      await this.persistRunToSupabase(logEntry);
      return logEntry;
    } finally {
      this.runningJobs.delete(jobId);
      this.saveStore();
    }
  }

  private async dispatchJobLogic(
    jobId: AutomationJobId,
    force: boolean
  ): Promise<{
    status: AutomationJobStatus;
    recordsProcessed: number;
    note?: string;
    details?: Record<string, unknown>;
  }> {
    const nowIso = new Date().toISOString();

    switch (jobId) {
      case 'upcoming-fixtures': {
        if (!force && this.isProviderBudgetExhausted('espn_scoreboard')) {
          return { status: 'paused_budget', recordsProcessed: 0, note: 'ESPN daily budget reached; cached fixtures preserved.' };
        }
        const fixtures = await getFixtures({ status: 'upcoming', limit: 120 });
        this.recordProviderUsage('espn_scoreboard', 1);
        const count = fixtures.data.length;
        const rotatingLeagues = ['ken.1', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'];
        const syncLeague = rotatingLeagues[this.lastFixtureDbSyncCursor % rotatingLeagues.length];
        this.lastFixtureDbSyncCursor = (this.lastFixtureDbSyncCursor + 1) % rotatingLeagues.length;
        const syncRes = readEnv('SUPABASE_SERVICE_ROLE_KEY')
          ? await syncEngineToDatabase(syncLeague).catch(() => null)
          : null;
        this.store.dataFreshness.latestFixtureSyncAt = nowIso;
        return {
          status: 'success',
          recordsProcessed: count,
          details: {
            fixturesSynced: count,
            syncedLeague: syncLeague,
            dbPersisted: Boolean(syncRes?.persisted),
          },
        };
      }

      case 'live-match-updates': {
        const windowState = await this.evaluateSmartLiveWindow();
        if (!force && windowState.mode === 'parked_no_live_matches') {
          return {
            status: 'skipped',
            recordsProcessed: 0,
            note: 'Smart Scheduler: 0 live matches active — live polling skipped to save quota.',
            details: { smartMode: windowState.mode },
          };
        }
        if (this.isProviderBudgetExhausted('espn_scoreboard')) {
          return { status: 'paused_budget', recordsProcessed: 0, note: 'Live polling paused by API budget cap.' };
        }
        const live = await getLiveMatches();
        this.recordProviderUsage('espn_scoreboard', 1);
        this.store.dataFreshness.latestLiveUpdateAt = nowIso;
        return {
          status: 'success',
          recordsProcessed: live.data.length,
          details: { activeLiveCount: live.data.length, smartMode: windowState.mode },
        };
      }

      case 'completed-match-results': {
        if (!force && this.isProviderBudgetExhausted('espn_scoreboard')) {
          return { status: 'paused_budget', recordsProcessed: 0, note: 'Budget cap reached; previous results preserved.' };
        }
        const completed = await getCompletedMatches(undefined, 80);
        const evalReport = await getModelEvaluationReport().catch(() => null);
        this.recordProviderUsage('espn_scoreboard', 1);
        this.store.dataFreshness.latestCompletedResultAt = nowIso;
        return {
          status: 'success',
          recordsProcessed: completed.data.length,
          details: {
            completedResults: completed.data.length,
            evaluatedSampleSize: evalReport?.data?.sampleSize ?? 0,
          },
        };
      }

      case 'team-statistics': {
        const leagueBatch = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'ken.1'];
        const results = await Promise.allSettled(leagueBatch.map((code) => getStandings(code)));
        this.recordProviderUsage('espn_scoreboard', leagueBatch.length);
        const rows = results.reduce(
          (sum, r) => sum + (r.status === 'fulfilled' ? r.value.data.rows.length : 0),
          0
        );
        this.store.dataFreshness.latestTeamStatsAt = nowIso;
        return {
          status: 'success',
          recordsProcessed: rows,
          details: { leaguesRefreshed: leagueBatch.length, teamRows: rows },
        };
      }

      case 'player-statistics': {
        const hasApiFootball = Boolean(readEnv('API_FOOTBALL_KEY'));
        if (hasApiFootball && this.isProviderBudgetExhausted('api_football')) {
          return { status: 'paused_budget', recordsProcessed: 0, note: 'API-Football daily budget reached.' };
        }
        const players = await getPlayers({ league: 'eng.1' });
        if (hasApiFootball) this.recordProviderUsage('api_football', 1);
        else this.recordProviderUsage('espn_scoreboard', 1);
        this.store.dataFreshness.latestPlayerStatsAt = nowIso;
        return {
          status: hasApiFootball ? 'success' : 'partial',
          recordsProcessed: players.data.length,
          note: hasApiFootball
            ? undefined
            : 'Synced live match-event player tallies (API_FOOTBALL_KEY not set for full per-90 season stats).',
          details: { playersProcessed: players.data.length, apiFootballConfigured: hasApiFootball },
        };
      }

      case 'competition-standings': {
        // Incremental rotation: 5 leagues per run instead of querying all competitions at once
        const tableLeagues = ENGINE_COMPETITIONS.filter((c) => c.tier !== 'Continental');
        const batchSize = 5;
        const batch: typeof tableLeagues = [];
        for (let i = 0; i < Math.min(batchSize, tableLeagues.length); i++) {
          batch.push(tableLeagues[(this.lastLeagueStandingsCursor + i) % tableLeagues.length]);
        }
        this.lastLeagueStandingsCursor =
          (this.lastLeagueStandingsCursor + batchSize) % Math.max(1, tableLeagues.length);

        const settled = await Promise.allSettled(batch.map((c) => getStandings(c.id)));
        this.recordProviderUsage('espn_scoreboard', batch.length);
        const totalRows = settled.reduce(
          (acc, r) => acc + (r.status === 'fulfilled' ? r.value.data.rows.length : 0),
          0
        );
        this.store.dataFreshness.latestCompetitionUpdateAt = nowIso;
        return {
          status: 'success',
          recordsProcessed: totalRows,
          details: { leaguesSynced: batch.map((b) => b.id), rowsUpdated: totalRows },
        };
      }

      case 'data-quality-check': {
        const audit = await this.runDataQualityAudit();
        return {
          status: audit.issuesCount > 0 ? 'partial' : 'success',
          recordsProcessed: audit.fixturesChecked + audit.standingsChecked + audit.playersChecked,
          note: audit.issuesCount > 0 ? `${audit.issuesCount} data quality observation(s) flagged.` : undefined,
          details: { issuesCount: audit.issuesCount, brokenImageUrls: audit.brokenImageUrls.length },
        };
      }

      case 'database-maintenance': {
        const dbAudit = await this.runNonDestructiveDbAudit();
        return {
          status: 'success',
          recordsProcessed: dbAudit.tableCounts.length,
          details: {
            mode: dbAudit.mode,
            supabaseConfigured: dbAudit.supabaseConfigured,
            failedSyncRunsRecent: dbAudit.failedSyncRunsRecent,
          },
        };
      }

      case 'system-health-check': {
        const hb = await this.recordSystemHeartbeat('scheduled_health_check');
        return {
          status: hb.overallStatus === 'healthy' ? 'success' : 'partial',
          recordsProcessed: 1,
          note: hb.issues.length > 0 ? hb.issues.join(' | ') : undefined,
          details: { overallStatus: hb.overallStatus, databaseStatus: hb.databaseStatus },
        };
      }

      case 'daily-automation-report': {
        const report = this.generateDailyAutomationReport();
        await this.persistDailyReportToSupabase(report);
        return {
          status: 'success',
          recordsProcessed: report.jobsExecuted,
          details: {
            reportDate: report.reportDate,
            successfulJobs: report.successfulJobs,
            failedJobs: report.failedJobs,
          },
        };
      }
    }
  }

  public async runDueJobsTick(): Promise<AutomationExecutionLog[]> {
    const now = Date.now();
    const results: AutomationExecutionLog[] = [];
    for (const def of AUTOMATION_JOB_DEFINITIONS) {
      const state = this.store.jobStates[def.id];
      if (!state?.enabled) continue;
      if (state.persistentErrorFlagged) continue;
      const dueMs = new Date(state.nextScheduledAt).getTime();
      if (Number.isFinite(dueMs) && now >= dueMs && !this.runningJobs.has(def.id)) {
        const log = await this.executeJob(def.id, { trigger: 'scheduler' });
        results.push(log);
      }
    }
    return results;
  }

  // -------------------------------------------------------------------------
  // Safe Read-Only AI Operational Diagnostics (@google/genai)
  // -------------------------------------------------------------------------

  public async runSafeAiOperationalAnalysis(actor = 'admin'): Promise<AiOperationalAnalysis> {
    const generatedAt = new Date().toISOString();
    const overview = this.getOverviewSnapshot();
    const errorExplanations = overview.errorLogs.slice(0, 5).map(
      (e) => `${e.jobName} (${e.errorCategory}): ${e.errorMessage || 'Unknown failure'}`
    );
    const missingDataObservations: string[] = [];
    if (overview.latestQualityAudit?.missingLogos.length) {
      missingDataObservations.push(`${overview.latestQualityAudit.missingLogos.length} missing club/competition logo(s) detected.`);
    }
    if (!readEnv('API_FOOTBALL_KEY')) {
      missingDataObservations.push('API_FOOTBALL_KEY is not set; player per-90 minutes and seasonal shot telemetry are unavailable.');
    }
    if (!readEnv('SUPABASE_SERVICE_ROLE_KEY')) {
      missingDataObservations.push('SUPABASE_SERVICE_ROLE_KEY is not set; sync runs persist in runtime memory rather than PostgreSQL.');
    }

    const fallbackActions = [
      'Review any jobs flagged with persistent errors in the Error Logs panel before manually retrying.',
      'Verify SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and CRON_SECRET in Render / GitHub CI Secrets before enabling production scheduled runs.',
      'Keep Live Match Updates in Smart Live mode so provider rate limits are preserved when 0 matches are in play.',
    ];

    const geminiKey = readEnv('GEMINI_API_KEY');
    if (!geminiKey || this.isProviderBudgetExhausted('gemini')) {
      const reason = !geminiKey
        ? 'GEMINI_API_KEY is not configured in server environment; displaying deterministic operational diagnostics.'
        : 'Gemini daily operational budget reached; displaying deterministic diagnostics.';
      const fallback: AiOperationalAnalysis = {
        generatedAt,
        model: 'deterministic-ops-fallback',
        available: false,
        label: 'Deterministic System Summary (AI Unavailable)',
        healthSummary: `System is ${overview.systemStatus.overall}. Football API is ${overview.systemStatus.footballApiStatus}, Database is ${overview.systemStatus.databaseStatus}, Smart Live Scheduler is ${overview.smartLiveScheduler.mode}. ${reason}`,
        errorExplanations: errorExplanations.length > 0 ? errorExplanations : ['No recent job failures recorded.'],
        missingDataObservations:
          missingDataObservations.length > 0
            ? missingDataObservations
            : ['No critical data gaps flagged in the latest audit.'],
        suggestedMaintenanceActions: fallbackActions,
        guardrailNotice:
          'Read-only advisory mode: AI never deletes records, edits RLS/security policies, changes credentials, or deploys code.',
      };
      this.recordAiAudit(actor, fallback.healthSummary);
      return fallback;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      this.recordProviderUsage('gemini', 1);

      const promptPayload = {
        systemStatus: overview.systemStatus,
        smartLiveScheduler: overview.smartLiveScheduler,
        recentErrors: overview.errorLogs.slice(0, 6).map((e) => ({
          jobId: e.jobId,
          category: e.errorCategory,
          message: e.errorMessage,
          at: e.finishedAt,
        })),
        budgets: overview.apiBudgets,
        qualityAudit: overview.latestQualityAudit,
        dataFreshness: overview.dataFreshness,
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this sanitized PredictPro automation telemetry snapshot and return strict JSON with keys: healthSummary (string), errorExplanations (string[]), missingDataObservations (string[]), suggestedMaintenanceActions (string[]). Telemetry: ${JSON.stringify(promptPayload)}`,
        config: {
          systemInstruction:
            'You are a read-only DevOps & Football Data Operations assistant. Summarize health factually from the JSON only. Never invent numbers. Never recommend deleting production data or bypassing security.',
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      const result: AiOperationalAnalysis = {
        generatedAt,
        model: 'gemini-4-hydrogen',
        available: true,
        label: 'AI Operational Interpretation (Read-Only Advisory)',
        healthSummary: String(parsed.healthSummary || `System overall status: ${overview.systemStatus.overall}.`),
        errorExplanations: Array.isArray(parsed.errorExplanations) ? parsed.errorExplanations.map(String) : errorExplanations,
        missingDataObservations: Array.isArray(parsed.missingDataObservations)
          ? parsed.missingDataObservations.map(String)
          : missingDataObservations,
        suggestedMaintenanceActions: Array.isArray(parsed.suggestedMaintenanceActions)
          ? parsed.suggestedMaintenanceActions.map(String)
          : fallbackActions,
        guardrailNotice:
          'Read-only AI advisory: Requires explicit administrator approval in the dashboard for all manual retries or maintenance.',
      };
      this.recordAiAudit(actor, result.healthSummary);
      return result;
    } catch (err: any) {
      const fallback: AiOperationalAnalysis = {
        generatedAt,
        model: 'gemini-4-hydrogen',
        available: false,
        label: 'Deterministic System Summary (AI Error Fallback)',
        healthSummary: `System status: ${overview.systemStatus.overall}. AI diagnostic call failed: ${err?.message || 'error'}.`,
        errorExplanations,
        missingDataObservations,
        suggestedMaintenanceActions: fallbackActions,
        guardrailNotice: 'Read-only advisory mode.',
      };
      this.recordAiAudit(actor, fallback.healthSummary);
      return fallback;
    }
  }

  private recordAiAudit(actor: string, summary: string) {
    this.store.aiAnalysisHistory.unshift({
      timestamp: new Date().toISOString(),
      actor,
      summary: summary.slice(0, 240),
    });
    if (this.store.aiAnalysisHistory.length > 20) this.store.aiAnalysisHistory.pop();
    this.saveStore();
  }

  // -------------------------------------------------------------------------
  // Persistence Helpers (Optional Supabase Writes with Service Role Key)
  // -------------------------------------------------------------------------

  private async persistRunToSupabase(log: AutomationExecutionLog) {
    const supaUrl = readEnv('SUPABASE_URL');
    const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
    if (!supaUrl || !serviceKey) return;

    const base = supaUrl.replace(/\/$/, '');
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    };

    await fetch(`${base}/rest/v1/automation_job_runs`, {
      method: 'POST',
      headers,
      body: JSON.stringify([
        {
          job_id: log.jobId,
          job_name: log.jobName,
          trigger_source: log.trigger,
          status: log.status,
          error_category: log.errorCategory,
          error_message: log.errorMessage,
          records_processed: log.recordsProcessed,
          duration_ms: log.durationMs,
          started_at: log.startedAt,
          finished_at: log.finishedAt,
          metadata: log.details || {},
        },
      ]),
    }).catch(() => null);
  }

  private async persistDailyReportToSupabase(report: DailyAutomationReport) {
    const supaUrl = readEnv('SUPABASE_URL');
    const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
    if (!supaUrl || !serviceKey) return;

    await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/daily_automation_reports`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify([
        {
          report_date: report.reportDate,
          jobs_executed: report.jobsExecuted,
          successful_jobs: report.successfulJobs,
          failed_jobs: report.failedJobs,
          skipped_jobs: report.skippedJobs,
          records_updated: report.recordsUpdated,
          api_errors: report.apiErrors,
          database_errors: report.databaseErrors,
          data_freshness: report.dataFreshness,
          outstanding_issues: report.outstandingIssues,
          ai_summary: report.aiSummary,
          generated_at: report.generatedAt,
        },
      ]),
    }).catch(() => null);
  }

  private async persistAlertToSupabase(alert: SystemAlertRecord) {
    const supaUrl = readEnv('SUPABASE_URL');
    const serviceKey = readEnv('SUPABASE_SERVICE_ROLE_KEY');
    if (!supaUrl || !serviceKey) return;

    await fetch(`${supaUrl.replace(/\/$/, '')}/rest/v1/system_alerts`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify([
        {
          alert_key: alert.alertKey,
          severity: alert.severity,
          title: alert.title,
          message: alert.message,
          channel: alert.channel,
          dispatched: alert.dispatched,
          acknowledged: alert.acknowledged,
          created_at: alert.createdAt,
        },
      ]),
    }).catch(() => null);
  }

  // -------------------------------------------------------------------------
  // Snapshot & Overview Builders
  // -------------------------------------------------------------------------

  private recordLog(entry: AutomationExecutionLog) {
    this.store.executionHistory.unshift(entry);
    if (this.store.executionHistory.length > 80) {
      this.store.executionHistory.pop();
    }
    this.saveStore();
  }

  private getLatestFreshnessTimestamp(): string | null {
    const values = Object.values(this.store.dataFreshness).filter(Boolean) as string[];
    if (values.length === 0) return getEngineStatus().lastSyncAt;
    return values.sort((a, b) => b.localeCompare(a))[0];
  }

  public getOverviewSnapshot(): AutomationOverviewPayload {
    const engine = getEngineStatus();
    const hb = this.store.latestHeartbeat;
    const heartbeatAgeMinutes = hb
      ? Math.round((Date.now() - new Date(hb.recordedAt).getTime()) / 60000)
      : null;
    const heartbeatStale = heartbeatAgeMinutes !== null && heartbeatAgeMinutes > HEARTBEAT_STALE_MINUTES;

    const espnProvider = engine.providers.find((p) => p.id === 'espn_scoreboard');
    const footballApiStatus: 'operational' | 'cooldown' | 'degraded' =
      espnProvider?.status === 'cooldown'
        ? 'cooldown'
        : espnProvider?.status === 'degraded'
        ? 'degraded'
        : 'operational';

    const overall: 'healthy' | 'degraded' | 'critical' =
      hb?.overallStatus === 'critical'
        ? 'critical'
        : heartbeatStale || hb?.overallStatus === 'degraded' || footballApiStatus !== 'operational'
        ? 'degraded'
        : 'healthy';

    const jobs = AUTOMATION_JOB_DEFINITIONS.map((def) => ({
      ...def,
      ...this.store.jobStates[def.id],
    }));

    return {
      generatedAt: new Date().toISOString(),
      systemStatus: {
        overall,
        websiteAvailable: true,
        backendAvailable: true,
        databaseStatus: hb?.databaseStatus || (engine.supabasePersistence.hasServiceRoleKey ? 'connected' : 'unconfigured'),
        databaseLatencyMs: hb?.databaseLatencyMs ?? null,
        footballApiStatus,
        automationEngineStatus: heartbeatStale || overall !== 'healthy' ? 'degraded' : 'running',
        heartbeatAgeMinutes,
        heartbeatStale,
      },
      smartLiveScheduler: this.store.smartLiveWindow,
      dataFreshness: this.store.dataFreshness,
      jobs,
      executionHistory: this.store.executionHistory.slice(0, 40),
      errorLogs: this.store.executionHistory.filter((l) => l.status === 'error').slice(0, 25),
      alerts: this.store.alerts.slice(0, 20),
      apiBudgets: this.getApiBudgets(),
      latestHeartbeat: hb,
      latestQualityAudit: this.store.latestQualityAudit,
      latestDbAudit: this.store.latestDbAudit,
      dailyReports: this.store.dailyReports,
      aiAnalysisHistory: this.store.aiAnalysisHistory.slice(0, 15),
      notificationChannels: this.getConfiguredAlertChannels(),
      hostingAndScheduler: {
        primaryHost: process.env.RENDER || process.env.RENDER_EXTERNAL_URL
          ? `Render Node Web Service (${process.env.RENDER_EXTERNAL_URL || 'server.ts -> dist-server/server.mjs'})`
          : process.env.VERCEL
          ? 'Vercel (Vite SPA + Serverless /api/* Functions)'
          : 'Render-Ready Node.js Web Service (dist-server/server.mjs + Vite SPA)',
        databaseProvider: 'Supabase PostgreSQL (project bhgjlhgevyggkhyytulv)',
        selectedSchedulers: [
          'Render Web Service In-Process Node Scheduler (dist-server/server.mjs)',
          'GitHub Actions keepalive-uptime-heartbeat.yml (*/5 tick + Render warm-up)',
          'GitHub Actions scheduled-crons.yml (30m fallback + workflow_dispatch)',
          'Supabase pg_cron + pg_net (when extensions enabled)',
        ],
        renderPlanNotice:
          'Render Free Web Services spin down after 15m of inactivity (ephemeral .data/ resets on sleep; use Supabase persistence + 5m GitHub Actions heartbeat). Render Starter+ avoids idle sleep. Native Render Cron Jobs are paid add-ons and are NOT required.',
        vercelPlanNotice:
          'If also deploying to Vercel: Hobby limits vercel.json crons to 2 daily jobs max; sub-hourly schedules require Vercel Pro or external triggers.',
        supabasePgCronNotice:
          'Supabase pg_cron + pg_net migrations are active when extensions pg_cron and pg_net are enabled on the Supabase project.',
        uptimeLimitationNotice:
          'Cron jobs and heartbeats monitor health and sync data, but cannot prevent downtime from underlying Render/Supabase cloud outages or Free-tier monthly hour limits.',
      },
    };
  }

  // Test/diagnostic helper (does not mutate production DB)
  public _getCacheStatsForDiagnostics() {
    return {
      cacheEntries: getFootballCacheStats(),
      ttlConfig: CACHE_TTLS,
    };
  }
}

const globalRef = globalThis as unknown as { __predictProAutomationEngine?: CentralAutomationEngine };

export function getAutomationEngine(): CentralAutomationEngine {
  if (!globalRef.__predictProAutomationEngine) {
    globalRef.__predictProAutomationEngine = new CentralAutomationEngine();
  }
  return globalRef.__predictProAutomationEngine;
}
