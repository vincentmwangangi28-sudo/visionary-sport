import { buildTrustedCorsHeaders } from '../server/automationCors';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard';
import {
  checkAndReinitializeStalledTasks,
  getCronSchedulerStatus,
  startAutonomousScheduler,
  stopAutonomousScheduler,
  triggerSchedulerJob,
} from '../server/cronScheduler';

export default async function handler(request: Request): Promise<Response> {
  const cors = buildTrustedCorsHeaders(request.headers.get('origin') || undefined, 'GET, POST, OPTIONS');
  const method = (request.method || 'GET').toUpperCase();
  const url = new URL(request.url, 'https://www.predictpro.guru');

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  const authCheck = await verifyCronOrAdminHeaders(request.headers);
  if (!authCheck.authorized) {
    const unauth = buildUnauthorizedResponse(authCheck);
    const headers = new Headers(unauth.headers);
    Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
    return new Response(unauth.body, { status: unauth.status, headers });
  }

  try {
    if (method === 'GET') {
      const task = url.searchParams.get('task') || url.searchParams.get('jobId');
      if (task) {
        const result = await triggerSchedulerJob(task);
        return new Response(JSON.stringify({ ...result, currentStatus: getCronSchedulerStatus() }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors },
        });
      }
      return new Response(JSON.stringify({ result: { ok: true }, currentStatus: getCronSchedulerStatus() }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors },
      });
    }

    let parsed: Record<string, any> = {};
    try {
      parsed = (await request.json()) as Record<string, any>;
    } catch {
      parsed = {};
    }

    let result: any = { ok: true };
    if (parsed.action === 'start') {
      startAutonomousScheduler();
      result = { ok: true, message: 'Autonomous scheduler started' };
    } else if (parsed.action === 'stop') {
      stopAutonomousScheduler();
      result = { ok: true, message: 'Autonomous scheduler paused' };
    } else if (parsed.action === 'run_now' && parsed.jobId) {
      result = await triggerSchedulerJob(String(parsed.jobId));
    } else if (parsed.action === 'health_check') {
      result = checkAndReinitializeStalledTasks(parsed.thresholdMs);
    }

    return new Response(JSON.stringify({ result, currentStatus: getCronSchedulerStatus() }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
        ...cors,
      },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err?.message || 'Failed to control cron runner' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      }
    );
  }
}
