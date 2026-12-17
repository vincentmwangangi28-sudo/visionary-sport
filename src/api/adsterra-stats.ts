import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard.ts';
import { buildTrustedCorsHeaders } from '../server/automationCors.ts';
import { handleAdsterraApiRequest } from '../server/adsterraApiHandler.ts';

export default async function handler(request: Request): Promise<Response> {
  const origin = request.headers.get('origin') || undefined;
  const cors = buildTrustedCorsHeaders(origin, 'GET, OPTIONS');
  const method = (request.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  if (method !== 'GET') {
    return new Response(
      JSON.stringify({ success: false, error: `Method ${method} not allowed.` }),
      {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      }
    );
  }

  const authCheck = await verifyCronOrAdminHeaders(request.headers);
  if (!authCheck.authorized) {
    const unauth = buildUnauthorizedResponse(authCheck);
    const headers = new Headers(unauth.headers);
    Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
    return new Response(unauth.body, { status: unauth.status, headers });
  }

  const url = new URL(request.url || '/api/adsterra-stats', 'https://www.predictpro.guru');
  const result = await handleAdsterraApiRequest(url.searchParams);

  return new Response(JSON.stringify(result.payload), {
    status: result.statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      ...cors,
    },
  });
}
