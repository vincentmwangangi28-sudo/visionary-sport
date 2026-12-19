import { handleFootballRequest } from '../server/footballHandler.ts';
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
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          ...CORS_HEADERS,
        },
      }
    );
  }

  try {
    const url = new URL(request.url || '/api/football', 'https://www.predictpro.guru');
    const isHighlights = url.pathname.includes('/api/highlights') || url.searchParams.get('type') === 'highlights';
    let params: {
      type?: string;
      league?: string;
      eventId?: string;
      homeTeam?: string;
      awayTeam?: string;
      query?: string;
      date?: string;
    } = {
      type: isHighlights ? 'highlights' : (url.searchParams.get('type') || 'upcoming'),
      league: url.searchParams.get('league') || url.searchParams.get('leagueCode') || undefined,
      eventId: url.searchParams.get('eventId') || undefined,
      homeTeam: url.searchParams.get('homeTeam') || url.searchParams.get('home') || undefined,
      awayTeam: url.searchParams.get('awayTeam') || url.searchParams.get('away') || undefined,
      query: url.searchParams.get('query') || url.searchParams.get('q') || undefined,
      date: url.searchParams.get('date') || undefined,
    };

    if (method === 'POST') {
      const rawBody = await request.text();
      if (rawBody.length > 16_384) {
        return new Response(
          JSON.stringify({ success: false, error: 'Request payload too large.' }),
          {
            status: 413,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
          }
        );
      }
      if (rawBody.trim().length > 0) {
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawBody) as Record<string, unknown>;
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Body must be a JSON object');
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
        params = {
          ...params,
          ...parsed,
          type: isHighlights && !parsed.type ? 'highlights' : (typeof parsed.type === 'string' ? parsed.type : params.type),
        };
      }
    }

    const data = await handleFootballRequest(params);
    const statusCode =
      typeof data?.statusCode === 'number' && data.statusCode >= 400 && data.statusCode <= 599
        ? data.statusCode
        : 200;

    return new Response(JSON.stringify(data), {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...CORS_HEADERS,
        'Cache-Control':
          statusCode === 200
            ? data?.type === 'live'
              ? 'public, max-age=30, s-maxage=60, stale-while-revalidate=120'
              : 'public, max-age=180, s-maxage=300, stale-while-revalidate=600'
            : 'no-store, max-age=0',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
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
