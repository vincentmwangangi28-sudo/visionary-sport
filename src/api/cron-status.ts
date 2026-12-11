import { buildTrustedCorsHeaders } from '../server/automationCors';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard';
import { getCronSchedulerStatus } from '../server/cronScheduler';

export default async function handler(request: Request): Promise<Response> {
  const cors = buildTrustedCorsHeaders(request.headers.get('origin') || undefined, 'GET, OPTIONS');
  const method = (request.method || 'GET').toUpperCase();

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

  return new Response(JSON.stringify(getCronSchedulerStatus()), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      ...cors,
    },
  });
}
