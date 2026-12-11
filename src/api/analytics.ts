import { buildTrustedCorsHeaders } from '../server/automationCors';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard';
import {
  getPrivacyAnalyticsSummary,
  isValidPrivacyEventType,
  recordPrivacyAnalyticsEvent,
} from '../server/privacyAnalyticsStore';

export default async function handler(request: Request): Promise<Response> {
  const origin = request.headers.get('origin') || undefined;
  const cors = buildTrustedCorsHeaders(origin, 'GET, POST, OPTIONS');
  const url = new URL(request.url, 'https://www.predictpro.guru');
  const method = (request.method || 'GET').toUpperCase();
  const pathname = url.pathname.replace(/\/+$/, '');

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  if (pathname.endsWith('/summary')) {
    if (method !== 'GET') {
      return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      });
    }
    const authCheck = await verifyCronOrAdminHeaders(request.headers);
    if (!authCheck.authorized) {
      const unauth = buildUnauthorizedResponse(authCheck);
      const headers = new Headers(unauth.headers);
      Object.entries(cors).forEach(([k, v]) => headers.set(k, v));
      return new Response(unauth.body, { status: unauth.status, headers });
    }
    return new Response(
      JSON.stringify({ success: true, summary: getPrivacyAnalyticsSummary() }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          ...cors,
        },
      }
    );
  }

  if (pathname.endsWith('/event') || pathname === '/api/analytics') {
    if (method !== 'POST') {
      return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      });
    }
    let parsed: Record<string, unknown> = {};
    try {
      parsed = (await request.json()) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
    if (!isValidPrivacyEventType(parsed.eventType)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid or unsupported analytics eventType.',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
        }
      );
    }
    const outcome = recordPrivacyAnalyticsEvent(parsed.eventType, parsed.context);
    return new Response(JSON.stringify({ success: true, ...outcome }), {
      status: 202,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...cors,
      },
    });
  }

  return new Response(
    JSON.stringify({ success: false, error: `Analytics endpoint not found: ${pathname}` }),
    {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
    }
  );
}
