import { handleTelegramRequest, type TelegramRequestPayload } from '../server/telegramHandler.ts';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../server/cronAuthGuard.ts';
import { buildTrustedCorsHeaders } from '../server/automationCors.ts';
import { sanitizeHealthErrorMessage } from '../server/systemHealthRegistry.ts';

export default async function handler(request: Request): Promise<Response> {
  const origin = request.headers.get('origin') || undefined;
  const cors = buildTrustedCorsHeaders(origin, 'GET, POST, OPTIONS');
  const method = (request.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  if (method !== 'GET' && method !== 'POST') {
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

  try {
    const url = new URL(request.url || '/api/telegram-broadcast', 'https://www.predictpro.guru');
    const mode = url.searchParams.get('mode');
    const queryAction = url.searchParams.get('action') as TelegramRequestPayload['action'] | null;
    const dryRunQuery = url.searchParams.get('dryRun') === 'true' || url.searchParams.get('dry_run') === 'true';

    let payload: TelegramRequestPayload = {
      action: queryAction || (mode === 'config' ? 'get_config' : 'check_bot'),
      ...(dryRunQuery ? { dryRun: true } : {}),
    };

    if (method === 'POST') {
      const rawBody = await request.text();
      if (rawBody.length > 65_536) {
        return new Response(
          JSON.stringify({ success: false, error: 'Telegram request payload exceeds 64KB limit.' }),
          {
            status: 413,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
          }
        );
      }

      if (rawBody.trim().length > 0) {
        let body: Record<string, unknown>;
        try {
          body = JSON.parse(rawBody) as Record<string, unknown>;
          if (!body || typeof body !== 'object' || Array.isArray(body)) {
            throw new Error('Body must be an object');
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

        payload = {
          ...(body as unknown as TelegramRequestPayload),
          action:
            (body.action as TelegramRequestPayload['action']) ||
            queryAction ||
            (mode === 'config' ? 'configure_bot' : 'check_bot'),
          ...(dryRunQuery ? { dryRun: true } : {}),
        };
      }
    }

    const result = await handleTelegramRequest(payload);
    const statusCode =
      typeof result.statusCode === 'number' && result.statusCode >= 400 && result.statusCode <= 599
        ? result.statusCode
        : 200;

    return new Response(JSON.stringify(result), {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
        ...cors,
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        errorCategory: 'unexpected_error',
        error: sanitizeHealthErrorMessage(err),
      }),
      {
        status: 502,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          ...cors,
        },
      }
    );
  }
}
