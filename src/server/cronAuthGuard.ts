/**
 * Shared server-side authentication guard for Cron jobs, Telegram dispatchers,
 * and protected administrative API routes.
 *
 * Accepts either:
 * 1. Matching `x-cron-secret` or `Authorization: Bearer <CRON_SECRET>` header.
 * 2. Verified Supabase user JWT belonging exclusively to the sole administrator.
 */

export const SOLE_ADMIN_EMAIL_LOWER = 'vincentmwangangi28@gmail.com';

export interface ServerAuthResult {
  authorized: boolean;
  actor: string;
  status: number;
  reason?: string;
}

function getEnv(key: string): string {
  if (typeof process === 'undefined' || !process.env) return '';
  return String(process.env[key] || '').trim();
}

function readHeaderValue(
  headers: Headers | Record<string, string | string[] | undefined>,
  name: string
): string {
  if (typeof (headers as Headers).get === 'function') {
    return String((headers as Headers).get(name) || '').trim();
  }
  const record = headers as Record<string, string | string[] | undefined>;
  const val = record[name] ?? record[name.toLowerCase()];
  if (Array.isArray(val)) return String(val[0] || '').trim();
  return String(val || '').trim();
}

export async function verifyCronOrAdminHeaders(
  headers: Headers | Record<string, string | string[] | undefined>
): Promise<ServerAuthResult> {
  const cronSecret = getEnv('CRON_SECRET');
  const providedCronSecret = readHeaderValue(headers, 'x-cron-secret');
  const authHeader = readHeaderValue(headers, 'authorization');
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (cronSecret && (providedCronSecret === cronSecret || bearerToken === cronSecret)) {
    return { authorized: true, actor: 'cron_secret', status: 200 };
  }

  if (!bearerToken) {
    return {
      authorized: false,
      actor: 'anonymous',
      status: 401,
      reason: 'Administrator authentication token or CRON_SECRET required.',
    };
  }

  const supaUrl = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const supaApiKey =
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_SERVICE_ROLE_KEY');

  if (!supaUrl || !supaApiKey) {
    return {
      authorized: false,
      actor: 'unverified',
      status: 403,
      reason: 'Supabase server auth verification environment variables are not configured.',
    };
  }

  try {
    const res = await fetch(`${supaUrl.replace(/\/$/, '')}/auth/v1/user`, {
      headers: {
        apikey: supaApiKey,
        Authorization: `Bearer ${bearerToken}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      return {
        authorized: false,
        actor: 'invalid_token',
        status: 401,
        reason: `Token verification failed (HTTP ${res.status}).`,
      };
    }
    const userJson = (await res.json()) as { email?: string };
    const email = String(userJson?.email || '').toLowerCase().trim();
    if (email !== SOLE_ADMIN_EMAIL_LOWER) {
      return {
        authorized: false,
        actor: email || 'non_admin',
        status: 403,
        reason: `Forbidden: Administrative access restricted exclusively to ${SOLE_ADMIN_EMAIL_LOWER}.`,
      };
    }
    return { authorized: true, actor: email, status: 200 };
  } catch (err: any) {
    return {
      authorized: false,
      actor: 'verification_error',
      status: 401,
      reason: err?.message || 'Unable to verify administrator token.',
    };
  }
}

export function buildUnauthorizedResponse(authCheck: ServerAuthResult): Response {
  return new Response(
    JSON.stringify({
      success: false,
      error: authCheck.reason || 'Unauthorized request',
    }),
    {
      status: authCheck.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
