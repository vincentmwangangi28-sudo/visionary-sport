import { handleCronTask } from '../src/server/cronApiHandler';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../src/server/cronAuthGuard';

export default async function handler(req: any, res?: any) {
  const isWebRequest = typeof Request !== 'undefined' && req instanceof Request;

  if (isWebRequest) {
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cron-secret',
        },
      });
    }

    const authCheck = await verifyCronOrAdminHeaders(req.headers);
    if (!authCheck.authorized) {
      return buildUnauthorizedResponse(authCheck);
    }

    const result = await handleCronTask('weekly-calibration');
    return new Response(JSON.stringify(result), {
      status: result.success ? 200 : 500,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, max-age=0',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-cron-secret');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const authCheck = await verifyCronOrAdminHeaders(req.headers || {});
    if (!authCheck.authorized) {
      return res.status(authCheck.status).json({
        success: false,
        error: authCheck.reason || 'Unauthorized request',
      });
    }

    const result = await handleCronTask('weekly-calibration');
    return res.status(result.success ? 200 : 500).json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      job: 'weekly-calibration',
      error: error instanceof Error ? error.message : 'Unexpected Vercel weekly calibration cron failure',
    });
  }
}
