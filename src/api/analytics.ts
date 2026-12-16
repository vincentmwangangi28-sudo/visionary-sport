import { buildTrustedCorsHeaders } from '../server/automationCors.ts';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard.ts';
import {
  checkAnalyticsRateLimit,
  getPrivacyAnalyticsSummary,
  isValidPrivacyEventType,
  recordPrivacyAnalyticsEvent,
} from '../server/privacyAnalyticsStore.ts';
import { sanitizeHealthErrorMessage } from '../server/systemHealthRegistry.ts';

const MAX_ANALYTICS_BODY_BYTES = 16_384;

function resolveAnonymousCallerKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '';
  const firstIp = forwarded.split(',')[0]?.trim();
  if (firstIp) {
    // Non-reversible coarse bucket key
    return `ip_${firstIp.slice(0, 24)}`;
  }
  const ua = request.headers.get('user-agent') || 'ua';
  return `ua_${ua.slice(0, 24)}`;
}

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

    try {
      const rawBody = await request.text();
      if (!rawBody || rawBody.trim().length === 0) {
        return new Response(
          JSON.stringify({ success: false, error: 'Request body must be a valid JSON object.' }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
          }
        );
      }

      if (rawBody.length > MAX_ANALYTICS_BODY_BYTES) {
        return new Response(
          JSON.stringify({ success: false, error: 'Analytics payload exceeds size limit.' }),
          {
            status: 413,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
          }
        );
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawBody) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('JSON body must be an object');
        }
      } catch {
        return new Response(
          JSON.stringify({ success: false, error: 'Malformed JSON request body.' }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
          }
        );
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

      const callerKey = resolveAnonymousCallerKey(request);
      const rateCheck = checkAnalyticsRateLimit(callerKey);
      if (!rateCheck.allowed) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Analytics rate limit exceeded. Please slow down.',
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Retry-After': String(rateCheck.retryAfterSec),
              'Cache-Control': 'no-store',
              ...cors,
            },
          }
        );
      }

      const outcome = recordPrivacyAnalyticsEvent(parsed.eventType, parsed.context, callerKey);
      return new Response(JSON.stringify({ success: true, ...outcome }), {
        status: 202,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          ...cors,
        },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({
          success: false,
          error: sanitizeHealthErrorMessage(err),
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...cors,
          },
        }
      );
    }
  }

  return new Response(
    JSON.stringify({ success: false, error: `Analytics endpoint not found: ${pathname}` }),
    {
      status: 404,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
    }
  );
}
