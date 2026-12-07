// Vercel Serverless / Edge Function: Gemini Pre-Match Tactical & Post-Match xG Prewarm Cron
// Invoked on schedule: "0 */4 * * *" (Every 4 Hours)

import { handleCronTask } from '../src/server/cronApiHandler';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../src/server/cronAuthGuard';

export default async function handler(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cron-secret',
      },
    });
  }

  const authCheck = await verifyCronOrAdminHeaders(request.headers);
  if (!authCheck.authorized) {
    return buildUnauthorizedResponse(authCheck);
  }

  const result = await handleCronTask('gemini-prewarm');
  return new Response(JSON.stringify(result), {
    status: result.success ? 200 : 500,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, max-age=0',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
