/**
 * PredictPro Phase 4 — Protected Automation API & Cron Dispatcher
 *
 * Used identically by:
 * - Vercel Serverless Functions (/api/automation.ts, /api/automation-cron.ts)
 * - Node/Vite middleware (/vite.config.ts)
 * - Unit / Integration tests
 */

import {
  AUTOMATION_JOB_DEFINITIONS,
  type AutomationJobId,
  getAutomationEngine,
} from './automationEngine.ts';
import { verifyCronOrAdminHeaders } from './cronAuthGuard.ts';

const VALID_JOB_IDS = new Set<string>(AUTOMATION_JOB_DEFINITIONS.map((j) => j.id));

function isValidJobId(id: string): id is AutomationJobId {
  return VALID_JOB_IDS.has(id);
}

export interface ApiDispatchResult {
  status: number;
  body: Record<string, unknown>;
}

export async function handleProtectedAutomationApiRequest(input: {
  method: string;
  headers: Headers | Record<string, string | string[] | undefined>;
  searchParams: URLSearchParams;
  body?: Record<string, unknown>;
}): Promise<ApiDispatchResult> {
  const authCheck = await verifyCronOrAdminHeaders(input.headers);
  if (!authCheck.authorized) {
    return {
      status: authCheck.status,
      body: {
        success: false,
        error: authCheck.reason || 'Unauthorized',
      },
    };
  }

  const engine = getAutomationEngine();
  const method = input.method.toUpperCase();

  if (method === 'GET') {
    const action = (input.searchParams.get('action') || 'overview').toLowerCase();
    const overview = engine.getOverviewSnapshot();

    switch (action) {
      case 'overview':
        return { status: 200, body: { success: true, data: overview } };

      case 'health': {
        const hb = await engine.recordSystemHeartbeat(`api_health_${authCheck.actor}`);
        return {
          status: 200,
          body: {
            success: true,
            data: {
              systemStatus: engine.getOverviewSnapshot().systemStatus,
              heartbeat: hb,
            },
          },
        };
      }

      case 'reports':
        return {
          status: 200,
          body: {
            success: true,
            data: {
              reports: overview.dailyReports,
              latestQualityAudit: overview.latestQualityAudit,
              latestDbAudit: overview.latestDbAudit,
            },
          },
        };

      case 'budgets':
        return {
          status: 200,
          body: {
            success: true,
            data: {
              budgets: overview.apiBudgets,
              smartLiveScheduler: overview.smartLiveScheduler,
            },
          },
        };

      default:
        return {
          status: 400,
          body: { success: false, error: `Unsupported GET action: ${action}` },
        };
    }
  }

  if (method === 'POST') {
    const payload = input.body || {};
    const action = String(payload.action || '').trim().toLowerCase();

    switch (action) {
      case 'run_job':
      case 'retry_job': {
        const jobId = String(payload.jobId || '').trim();
        if (!isValidJobId(jobId)) {
          return {
            status: 400,
            body: { success: false, error: `Invalid automation jobId: ${jobId}` },
          };
        }
        const log = await engine.executeJob(jobId, {
          trigger: action === 'retry_job' ? 'retry' : 'manual',
          force: true,
        });
        return {
          status: 200,
          body: {
            success: log.status !== 'error',
            data: {
              log,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'toggle_job': {
        const jobId = String(payload.jobId || '').trim();
        if (!isValidJobId(jobId)) {
          return {
            status: 400,
            body: { success: false, error: `Invalid automation jobId: ${jobId}` },
          };
        }
        if (typeof payload.enabled !== 'boolean') {
          return {
            status: 400,
            body: { success: false, error: 'Field "enabled" must be boolean.' },
          };
        }
        const updated = engine.toggleJobEnabled(jobId, payload.enabled);
        return {
          status: updated ? 200 : 404,
          body: {
            success: updated,
            data: { overview: engine.getOverviewSnapshot() },
          },
        };
      }

      case 'health_check': {
        const hb = await engine.recordSystemHeartbeat(`manual_${authCheck.actor}`);
        return {
          status: 200,
          body: {
            success: true,
            data: {
              heartbeat: hb,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'evaluate_live_window': {
        const smart = await engine.evaluateSmartLiveWindow();
        return {
          status: 200,
          body: {
            success: true,
            data: {
              smartLiveScheduler: smart,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'quality_audit': {
        const log = await engine.executeJob('data-quality-check', {
          trigger: 'manual',
          force: true,
        });
        return {
          status: 200,
          body: {
            success: log.status !== 'error',
            data: {
              log,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'db_audit': {
        const log = await engine.executeJob('database-maintenance', {
          trigger: 'manual',
          force: true,
        });
        return {
          status: 200,
          body: {
            success: log.status !== 'error',
            data: {
              log,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'daily_report': {
        const log = await engine.executeJob('daily-automation-report', {
          trigger: 'manual',
          force: true,
        });
        return {
          status: 200,
          body: {
            success: log.status !== 'error',
            data: {
              log,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'ai_analyze': {
        const analysis = await engine.runSafeAiOperationalAnalysis(authCheck.actor);
        return {
          status: 200,
          body: {
            success: true,
            data: {
              analysis,
              overview: engine.getOverviewSnapshot(),
            },
          },
        };
      }

      case 'acknowledge_alert': {
        const alertId = String(payload.alertId || '').trim();
        if (!alertId) {
          return {
            status: 400,
            body: { success: false, error: 'Missing alertId.' },
          };
        }
        const ok = engine.acknowledgeAlert(alertId);
        return {
          status: ok ? 200 : 404,
          body: {
            success: ok,
            data: { overview: engine.getOverviewSnapshot() },
          },
        };
      }

      default:
        return {
          status: 400,
          body: { success: false, error: `Unsupported POST action: ${action}` },
        };
    }
  }

  return {
    status: 405,
    body: { success: false, error: 'Method not allowed' },
  };
}

export async function handleProtectedAutomationCronRequest(input: {
  headers: Headers | Record<string, string | string[] | undefined>;
  searchParams: URLSearchParams;
}): Promise<ApiDispatchResult> {
  const authCheck = await verifyCronOrAdminHeaders(input.headers);
  if (!authCheck.authorized) {
    return {
      status: authCheck.status,
      body: {
        success: false,
        error: authCheck.reason || 'Unauthorized cron request',
      },
    };
  }

  const engine = getAutomationEngine();
  const jobParam = (input.searchParams.get('job') || 'tick').trim().toLowerCase();

  if (jobParam === 'tick') {
    const dueLogs = await engine.runDueJobsTick();
    const hb = await engine.recordSystemHeartbeat('cron_tick');
    return {
      status: 200,
      body: {
        success: true,
        mode: 'tick',
        dueJobsExecuted: dueLogs.length,
        logs: dueLogs,
        heartbeat: hb,
      },
    };
  }

  if (!isValidJobId(jobParam)) {
    return {
      status: 400,
      body: {
        success: false,
        error: `Invalid automation cron job: ${jobParam}`,
        supportedJobs: AUTOMATION_JOB_DEFINITIONS.map((j) => j.id),
      },
    };
  }

  const log = await engine.executeJob(jobParam, { trigger: 'cron_endpoint' });
  return {
    status: log.status === 'error' ? 500 : 200,
    body: {
      success: log.status !== 'error',
      mode: 'single_job',
      log,
    },
  };
}
