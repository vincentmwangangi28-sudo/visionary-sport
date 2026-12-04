import { handleDailyBriefing, evaluateSharpAlertsSnapshot } from '../src/server/dailyBriefingHandler';
import { handleFootballRequest } from '../src/server/footballHandler';

export default async function handler(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  const url = new URL(request.url || '/api/daily-briefing', 'https://www.predictpro.guru');
  const queryType = url.searchParams.get('type');

  if (request.method === 'GET' && queryType === 'alerts') {
    try {
      const upcomingData: any = await handleFootballRequest({ type: 'upcoming' });
      const fixtures = Array.isArray(upcomingData?.fixtures)
        ? upcomingData.fixtures
        : Array.isArray(upcomingData?.matches)
          ? upcomingData.matches
          : [];
      const snapshot = evaluateSharpAlertsSnapshot(fixtures);
      return new Response(JSON.stringify({ success: true, ...snapshot }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    } catch (err: any) {
      return new Response(
        JSON.stringify({ success: false, error: err?.message || 'Failed to evaluate sharp alerts' }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }
  }

  let body: any = {};
  if (request.method === 'POST') {
    try {
      body = await request.json();
    } catch {
      body = {};
    }
  } else if (request.method === 'GET') {
    body = {
      mode: url.searchParams.get('mode') === 'evening' ? 'evening' : 'morning',
      forceRefresh: url.searchParams.get('force') === '1' || url.searchParams.get('forceRefresh') === 'true',
    };
  } else {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const { status, body: responseBody } = await handleDailyBriefing(body);
  return new Response(JSON.stringify(responseBody), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
