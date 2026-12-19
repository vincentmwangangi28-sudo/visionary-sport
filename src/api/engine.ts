import { handleEngineRequest, verifyEngineAdminRequest } from '../server/footballDataEngine';
import { buildTrustedCorsHeaders } from '../server/automationCors';

export default async function handler(request: Request) {
  const trustedCors = buildTrustedCorsHeaders(request.headers.get('origin'), 'GET, POST, OPTIONS');

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: trustedCors,
    });
  }

  try {
    const url = new URL(request.url);
    let params: Record<string, any> = {
      action: url.searchParams.get('action') || url.searchParams.get('type') || 'status',
      league: url.searchParams.get('league') || url.searchParams.get('leagueCode') || undefined,
      region: url.searchParams.get('region') || undefined,
      status: url.searchParams.get('status') || undefined,
      eventId: url.searchParams.get('eventId') || undefined,
      team: url.searchParams.get('team') || undefined,
      player: url.searchParams.get('player') || undefined,
      query: url.searchParams.get('query') || url.searchParams.get('q') || undefined,
      date: url.searchParams.get('date') || undefined,
      limit: url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : undefined,
    };

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      params = { ...params, ...body };
    }

    const actionLower = String(params.action).toLowerCase();
    const isPrivileged = actionLower === 'sync' || actionLower === 'data_control';

    // Protect admin data-control & manual DB sync behind CRON_SECRET or verified Vincent Mwangangi JWT
    if (isPrivileged) {
      const authCheck = await verifyEngineAdminRequest({
        authorization: request.headers.get('authorization') || undefined,
        'x-cron-secret': request.headers.get('x-cron-secret') || undefined,
      });
      if (!authCheck.authorized) {
        return new Response(
          JSON.stringify({
            success: false,
            error: authCheck.reason || 'Unauthorized administrative engine operation',
          }),
          {
            status: authCheck.status,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store, max-age=0',
              ...trustedCors,
            },
          }
        );
      }
    }

    const result = await handleEngineRequest(params);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...(isPrivileged ? trustedCors : { 'Access-Control-Allow-Origin': '*' }),
        'Cache-Control':
          actionLower === 'live'
            ? 'public, max-age=30, s-maxage=60, stale-while-revalidate=120'
            : isPrivileged
            ? 'no-store'
            : 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err?.message || 'Central Football Data Engine error' }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          ...trustedCors,
        },
      }
    );
  }
}
