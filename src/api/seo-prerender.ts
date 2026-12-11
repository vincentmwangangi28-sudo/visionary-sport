import { resolveLiveMatchSlugs, resolveRouteSeoPayload } from '../server/seoPrerenderService';

export default async function handler(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
    });
  }

  try {
    const url = new URL(request.url, 'https://www.predictpro.guru');
    const targetPath = url.searchParams.get('path') || '/';
    const [payload, liveMatches] = await Promise.all([
      resolveRouteSeoPayload(targetPath),
      resolveLiveMatchSlugs(),
    ]);

    return new Response(
      JSON.stringify({
        success: true,
        payload,
        liveMatchesCount: liveMatches.length,
        liveMatches: liveMatches.slice(0, 60),
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err?.message || 'Failed to resolve server SEO payload',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}
