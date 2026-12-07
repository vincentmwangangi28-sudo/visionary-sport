import { handleProtectedAutomationApiRequest } from '../src/server/automationApiHandler';
import { buildTrustedCorsHeaders } from '../src/server/automationCors';

export default async function handler(request: Request) {
  const corsHeaders = buildTrustedCorsHeaders(request.headers.get('origin'), 'GET, POST, OPTIONS');

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  try {
    const url = new URL(request.url);
    const body =
      request.method === 'POST'
        ? await request.json().catch(() => ({}))
        : undefined;

    const result = await handleProtectedAutomationApiRequest({
      method: request.method,
      headers: request.headers,
      searchParams: url.searchParams,
      body,
    });

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
        ...corsHeaders,
      },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err?.message || 'Automation API failure',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          ...corsHeaders,
        },
      }
    );
  }
}
