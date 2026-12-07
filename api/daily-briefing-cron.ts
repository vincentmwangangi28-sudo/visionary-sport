// Vercel Serverless / Edge Function: Automated AI Daily Matchday Briefing & Sharp Alerts Cron
// Invoked on schedule: "30 6 * * *" (Daily at 06:30 UTC)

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

  const result = await handleCronTask('daily-briefing');
  return new Response(JSON.stringify(result), {
    status: result.success ? 200 : 500,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, max-age=0',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
