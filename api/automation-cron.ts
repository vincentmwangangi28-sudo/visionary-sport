import { handleProtectedAutomationCronRequest } from '../src/server/automationApiHandler';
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
    const result = await handleProtectedAutomationCronRequest({
      headers: request.headers,
      searchParams: url.searchParams,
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
        error: err?.message || 'Automation cron execution failure',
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
