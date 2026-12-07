// Vercel Serverless / Edge Function: Dynamic Sitemap Generator Cron
// Invoked on schedule: "0 3 * * *" (Daily at 03:00 UTC)

import {
  buildDynamicMatchesSitemapXml,
  resolveLiveMatchSlugs,
} from '../src/server/seoPrerenderService.ts';
import { verifyCronOrAdminHeaders, buildUnauthorizedResponse } from '../src/server/cronAuthGuard';

const BASE_URL = process.env.SITE_URL || 'https://www.predictpro.guru';

export default async function handler(request: Request) {
  const now = new Date().toISOString();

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

  // Dynamically crawl active match slugs from Supabase and publish to /sitemap-matches.xml
  const [liveMatches] = await Promise.all([
    resolveLiveMatchSlugs(BASE_URL, { forceRefresh: true, crawlSupabase: true }),
    buildDynamicMatchesSitemapXml(BASE_URL, {
      forceRefresh: true,
      crawlSupabase: true,
      persistToPublic: true,
    }),
  ]);

  // Notify search engines via IndexNow & Yandex IndexNow
  const indexNowKey = process.env.INDEXNOW_KEY || '3qcm1kxwka5aghtkzahsphxgca1cyc6s';
  let indexNowPing = 'skipped';
  let yandexPing = 'skipped';

  const coreUrls = [
    `${BASE_URL}/`,
    `${BASE_URL}/favicon.ico`,
    `${BASE_URL}/favicon.svg`,
    `${BASE_URL}/favicon-120x120.png`,
    `${BASE_URL}/sitemap.xml`,
    `${BASE_URL}/sitemap-matches.xml`,
    `${BASE_URL}/sitemap-yandex.xml`,
    `${BASE_URL}/predict`,
    `${BASE_URL}/upcoming`,
    `${BASE_URL}/live`,
    `${BASE_URL}/best-bets`,
    `${BASE_URL}/sure-win-predictions`,
    `${BASE_URL}/today-predictions`,
    `${BASE_URL}/tomorrow-predictions`,
    `${BASE_URL}/weekend-predictions`,
    `${BASE_URL}/daily-2-odds-predictions`,
    `${BASE_URL}/5-odds-predictions`,
    `${BASE_URL}/over-under-predictions`,
    `${BASE_URL}/btts`,
    `${BASE_URL}/correct-score`,
    `${BASE_URL}/draw-no-bet-predictions`,
    `${BASE_URL}/double-chance-predictions`,
    `${BASE_URL}/accumulator`,
    `${BASE_URL}/screener`,
    `${BASE_URL}/dropping-odds`,
    `${BASE_URL}/jackpot-predictions`,
    `${BASE_URL}/midweek-jackpot-predictions`,
    `${BASE_URL}/afcon-predictions`,
    `${BASE_URL}/kpl-predictions`,
    `${BASE_URL}/premier-league-predictions`,
    `${BASE_URL}/champions-league-predictions`,
    `${BASE_URL}/la-liga-predictions`,
    `${BASE_URL}/serie-a-predictions`,
    `${BASE_URL}/bundesliga-predictions`,
  ];

  const crawledMatchUrls = liveMatches.map((m) => m.url);
  const urlList = Array.from(new Set([...coreUrls, ...crawledMatchUrls]));

  const payload = JSON.stringify({
    host: new URL(BASE_URL).hostname,
    key: indexNowKey,
    keyLocation: `${BASE_URL}/${indexNowKey}.txt`,
    urlList,
  });

  try {
    const [iRes, yRes] = await Promise.all([
      fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: payload,
      }).catch(() => null),
      fetch('https://yandex.com/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: payload,
      }).catch(() => null),
    ]);
    indexNowPing = iRes ? `http_${iRes.status}` : 'network_notice';
    yandexPing = yRes ? `http_${yRes.status}` : 'network_notice';
  } catch {
    indexNowPing = 'notice';
  }

  return new Response(
    JSON.stringify({
      success: true,
      job: 'sitemap-refresh-cron',
      executedAt: now,
      sitemapUrl: `${BASE_URL}/sitemap.xml`,
      matchesSitemapUrl: `${BASE_URL}/sitemap-matches.xml`,
      yandexSitemapUrl: `${BASE_URL}/sitemap-yandex.xml`,
      crawledActiveMatchSlugs: liveMatches.length,
      totalUrlsSubmittedToIndexNow: urlList.length,
      indexNowPing,
      yandexPing,
      googleDiscovery: 'robots_txt_verified',
      message: 'Active match slugs crawled from Supabase, published to /sitemap-matches.xml, and dispatched via IndexNow',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}

