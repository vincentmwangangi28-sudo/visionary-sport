// Serverless / Edge Endpoint: /api/brave-search
// Proxies Brave Web Search & Brave News Search requests using server-side BRAVE_SEARCH_API_KEY

import { handleBraveSearchRequest } from '../server/braveSearchHandler.ts';
import { sanitizeHealthErrorMessage } from '../server/systemHealthRegistry.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
};

export default async function handler(request: Request): Promise<Response> {
  const method = (request.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (method !== 'GET' && method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: `Method ${method} not allowed.` }),
      {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
      }
    );
  }

  try {
    const reqUrl = new URL(request.url || '/api/brave-search', 'https://www.predictpro.guru');
    let q: unknown = reqUrl.searchParams.get('q') ?? reqUrl.searchParams.get('query') ?? undefined;
    let type: unknown = reqUrl.searchParams.get('type') ?? 'all';
    let count: unknown = reqUrl.searchParams.get('count') ?? '8';
    let freshness: unknown = reqUrl.searchParams.get('freshness') ?? undefined;
    let force: boolean =
      reqUrl.searchParams.get('force') === 'true' ||
      reqUrl.searchParams.get('refresh') === 'true';

    if (method === 'POST') {
      const rawBody = await request.text();
      if (rawBody.length > 16_384) {
        return new Response(
          JSON.stringify({ success: false, error: 'Search request payload too large.' }),
          {
            status: 413,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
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
              headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
            }
          );
        }
        q = body.q ?? body.query ?? q;
        type = body.type ?? type;
        count = body.count ?? count;
        freshness = body.freshness ?? freshness;
        force = Boolean(body.force || body.refresh || force);
      }
    }

    const data = await handleBraveSearchRequest({
      q: q as string | undefined,
      type: type as string | undefined,
      count: count as string | number | undefined,
      freshness: freshness as string | undefined,
      force,
    });

    const statusCode =
      typeof data.statusCode === 'number' && data.statusCode >= 400 && data.statusCode <= 599
        ? data.statusCode
        : 200;

    return new Response(JSON.stringify(data), {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control':
          statusCode === 200 && data.status === 'ok'
            ? 'public, max-age=120, s-maxage=300'
            : 'no-store, max-age=0',
        ...CORS_HEADERS,
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        status: 'unavailable',
        cacheState: 'unavailable',
        errorCategory: 'unexpected_error',
        error: sanitizeHealthErrorMessage(err),
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          ...CORS_HEADERS,
        },
      }
    );
  }
}
