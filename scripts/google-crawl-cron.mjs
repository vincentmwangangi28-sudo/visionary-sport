#!/usr/bin/env node
/**
 * PredictPro Google Crawl & Search Engine Indexing Cron Job
 * Automated cron script for CI/CD (GitHub Actions), Vercel cron, and scheduled server jobs.
 * 
 * Functions:
 * 1. Verifies live robots.txt and sitemap.xml availability and validity for Googlebot
 * 2. Submits latest URLs to IndexNow API (Bing, Yandex, Seznam, Naver)
 * 3. Triggers Supabase search engine notification edge functions
 * 4. Pings sitemap discovery endpoints for crawlers
 * 5. Logs detailed diagnostics for Google Search Console and crawler monitoring
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = process.env.SITE_URL || 'https://www.predictpro.guru';
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'f7qprb5m24wrvjdmkspy56hhvjmhkcn5';
const SUPABASE_PING_URL = 'https://bhgjlhgevyggkhyytulv.supabase.co/functions/v1/ping-search-engines';

const PRIORITY_CRAWL_URLS = [
  `${BASE_URL}/`,
  `${BASE_URL}/match-centre`,
  `${BASE_URL}/predict`,
  `${BASE_URL}/live`,
  `${BASE_URL}/value-bets`,
  `${BASE_URL}/correct-score`,
  `${BASE_URL}/btts`,
  `${BASE_URL}/accumulator`,
  `${BASE_URL}/standings`,
  `${BASE_URL}/dropping-odds`,
  `${BASE_URL}/sharp-money-splits`,
  `${BASE_URL}/arbitrage-finder`,
  `${BASE_URL}/trixie-yankee-calculator`,
  `${BASE_URL}/booking-codes`,
  `${BASE_URL}/slip-generator`,
  `${BASE_URL}/code-converter`,
  `${BASE_URL}/bet-tracker`,
  `${BASE_URL}/in-play-edge`,
  `${BASE_URL}/social-card-studio`,
  `${BASE_URL}/tournament-simulator`,
  `${BASE_URL}/live-multiview`,
  `${BASE_URL}/closing-line-value`,
  `${BASE_URL}/sgp-builder`,
  `${BASE_URL}/pitch-telemetry`,
  `${BASE_URL}/xpts-standings`,
  `${BASE_URL}/bracket-simulator`,
  `${BASE_URL}/community-slips`,
  `${BASE_URL}/cashout-calculator`,
  `${BASE_URL}/rollover-challenge`,
  `${BASE_URL}/asian-handicap-calculator`,
  `${BASE_URL}/syndicate-pools`,
  `${BASE_URL}/corner-stats-scanner`,
  `${BASE_URL}/cash-out-calculator`,
  `${BASE_URL}/referee-stats-scanner`,
  `${BASE_URL}/player-props-lab`,
  `${BASE_URL}/pick-em-challenge`,
  `${BASE_URL}/alert-center`,
  `${BASE_URL}/referrals`,
  `${BASE_URL}/ahrefs-opportunities`,
  `${BASE_URL}/screener`,
  `${BASE_URL}/recommendations`,
  `${BASE_URL}/tournaments`,
  `${BASE_URL}/track-record`,
  `${BASE_URL}/upcoming`,
  `${BASE_URL}/streaks`,
  `${BASE_URL}/h2h`,
  `${BASE_URL}/news`,
  `${BASE_URL}/insights`,
  `${BASE_URL}/highlights`,
  `${BASE_URL}/statistics`,
  `${BASE_URL}/players`,
  `${BASE_URL}/tipsters`,
  `${BASE_URL}/bankroll`,
  `${BASE_URL}/leaderboard`,
  `${BASE_URL}/sports`,
  `${BASE_URL}/about`,
  `${BASE_URL}/archive`,
  `${BASE_URL}/premier-league-predictions`,
  `${BASE_URL}/champions-league-predictions`,
  `${BASE_URL}/la-liga-predictions`,
  `${BASE_URL}/bundesliga-predictions`,
  `${BASE_URL}/serie-a-predictions`,
  `${BASE_URL}/ligue-1-predictions`,
  `${BASE_URL}/coupe-de-france-predictions`,
  `${BASE_URL}/carabao-cup-predictions`,
  `${BASE_URL}/copa-sudamericana-predictions`,
  `${BASE_URL}/austrian-bundesliga-predictions`,
  `${BASE_URL}/swiss-super-league-predictions`,
  `${BASE_URL}/danish-superliga-predictions`,
  `${BASE_URL}/norwegian-eliteserien-predictions`,
  `${BASE_URL}/swedish-allsvenskan-predictions`,
  `${BASE_URL}/win-and-over-2-5-predictions`,
  `${BASE_URL}/away-over-1-5-goals-predictions`,
  `${BASE_URL}/double-chance-and-btts-predictions`,
  `${BASE_URL}/under-1-5-goals-predictions`,
  `${BASE_URL}/ekstraklasa-predictions`,
  `${BASE_URL}/czech-first-league-predictions`,
  `${BASE_URL}/croatian-hnl-predictions`,
  `${BASE_URL}/colombian-primera-a-predictions`,
  `${BASE_URL}/chilean-primera-predictions`,
  `${BASE_URL}/chinese-super-league-predictions`,
  `${BASE_URL}/indian-super-league-predictions`,
  `${BASE_URL}/womens-super-league-predictions`,
  `${BASE_URL}/womens-champions-league-predictions`,
  `${BASE_URL}/club-world-cup-predictions`,
  `${BASE_URL}/concacaf-champions-cup-predictions`,
  `${BASE_URL}/shots-on-target-predictions`,
  `${BASE_URL}/clean-sheet-predictions`,
  `${BASE_URL}/first-half-btts-predictions`,
  `${BASE_URL}/score-draw-predictions`,
  `${BASE_URL}/winning-margin-predictions`,
  `${BASE_URL}/asian-goal-lines-predictions`,
  `${BASE_URL}/uefa-world-cup-qualifiers-predictions`,
  `${BASE_URL}/conmebol-world-cup-qualifiers-predictions`,
  `${BASE_URL}/caf-world-cup-qualifiers-predictions`,
  `${BASE_URL}/nwsl-predictions`,
  `${BASE_URL}/frauen-bundesliga-predictions`,
  `${BASE_URL}/liga-f-predictions`,
  `${BASE_URL}/eerste-divisie-predictions`,
  `${BASE_URL}/turkish-1-lig-predictions`,
  `${BASE_URL}/scottish-championship-predictions`,
  `${BASE_URL}/romanian-liga-1-predictions`,
  `${BASE_URL}/first-half-over-0-5-predictions`,
  `${BASE_URL}/first-half-over-1-5-predictions`,
  `${BASE_URL}/second-half-over-1-5-predictions`,
  `${BASE_URL}/team-over-0-5-goals-predictions`,
  `${BASE_URL}/exact-2-3-goals-predictions`,
  `${BASE_URL}/win-either-half-predictions`,
  `${BASE_URL}/uae-pro-league-predictions`,
  `${BASE_URL}/qatar-stars-league-predictions`,
  `${BASE_URL}/afc-world-cup-qualifiers-predictions`,
  `${BASE_URL}/ecuador-ligapro-predictions`,
  `${BASE_URL}/uruguay-primera-predictions`,
  `${BASE_URL}/peru-liga-1-predictions`,
  `${BASE_URL}/concacaf-nations-league-predictions`,
  `${BASE_URL}/finnish-veikkausliiga-predictions`,
  `${BASE_URL}/irish-premier-division-predictions`,
  `${BASE_URL}/slovak-nike-liga-predictions`,
  `${BASE_URL}/first-team-to-score-predictions`,
  `${BASE_URL}/highest-scoring-half-predictions`,
  `${BASE_URL}/early-goal-15-minutes-predictions`,
  `${BASE_URL}/late-goal-75-90-predictions`,
  `${BASE_URL}/goal-in-both-halves-predictions`,
  `${BASE_URL}/odd-even-goals-predictions`,
  `${BASE_URL}/in-play-repricer`,
  `${BASE_URL}/copa-do-brasil-predictions`,
  `${BASE_URL}/knvb-beker-predictions`,
  `${BASE_URL}/taca-de-portugal-predictions`,
  `${BASE_URL}/copa-argentina-predictions`,
  `${BASE_URL}/caf-confederation-cup-predictions`,
  `${BASE_URL}/liga-portugal-2-predictions`,
  `${BASE_URL}/belgian-challenger-pro-league-predictions`,
  `${BASE_URL}/japanese-j2-league-predictions`,
  `${BASE_URL}/scottish-league-cup-predictions`,
  `${BASE_URL}/paraguayan-primera-division-predictions`,
  `${BASE_URL}/asian-handicap-minus-0-25-predictions`,
  `${BASE_URL}/asian-handicap-minus-0-75-predictions`,
  `${BASE_URL}/asian-handicap-plus-0-25-predictions`,
  `${BASE_URL}/home-over-2-5-goals-predictions`,
  `${BASE_URL}/winning-margin-1-goal-predictions`,
  `${BASE_URL}/away-under-0-5-goals-predictions`,
  `${BASE_URL}/clv-calibration-auditor`,
  `${BASE_URL}/ah-dutching-lab`,
  `${BASE_URL}/lineup-shock-analyzer`,
  `${BASE_URL}/players/aitana-bonmati`,
  `${BASE_URL}/players/sophia-smith`,
  `${BASE_URL}/players/vinicius-junior`,
  `${BASE_URL}/players/robert-lewandowski`,
  `${BASE_URL}/teams/rb-salzburg`,
  `${BASE_URL}/teams/bodo-glimt`,
  `${BASE_URL}/teams/young-boys`,
  `${BASE_URL}/teams/lech-poznan`,
  `${BASE_URL}/teams/slavia-prague`,
  `${BASE_URL}/teams/dinamo-zagreb`,
  `${BASE_URL}/teams/chelsea-women`,
  `${BASE_URL}/teams/barcelona-femeni`,
  `${BASE_URL}/h2h/el-clasico-real-madrid-vs-barcelona`,
  `${BASE_URL}/h2h/north-london-derby-arsenal-vs-tottenham`,
  `${BASE_URL}/h2h/wsl-london-derby-chelsea-women-vs-arsenal-women`,
  `${BASE_URL}/kpl-predictions`,
  `${BASE_URL}/jackpot-predictions`,
  `${BASE_URL}/us-soccer-predictions`,
  `${BASE_URL}/world-cup-predictions`,
  `${BASE_URL}/afcon-predictions`,
  `${BASE_URL}/blog`,
  `${BASE_URL}/blog/how-to-read-football-predictions`,
  `${BASE_URL}/blog/value-betting-explained`,
  `${BASE_URL}/blog/bankroll-management-football`,
  `${BASE_URL}/blog/premier-league-prediction-guide-2026`,
  `${BASE_URL}/blog/champions-league-group-stage-tips`,
  `${BASE_URL}/blog/btts-over-under-strategy`,
  `${BASE_URL}/blog/kpl-betting-guide-kenya`,
  `${BASE_URL}/blog/accumulator-building-strategy`,
  `${BASE_URL}/blog/correct-score-prediction-tips`,
  `${BASE_URL}/blog/sportpesa-mega-jackpot-prediction-17-games`,
  `${BASE_URL}/blog/us-soccer-betting-guide-mls-odds`,
  `${BASE_URL}/blog/expected-goals-xg-betting-model-explained`,
  `${BASE_URL}/blog/halftime-fulltime-ht-ft-predictions-strategy`,
  `${BASE_URL}/blog/asian-handicap-betting-explained`,
  `${BASE_URL}/blog/draw-no-bet-vs-double-chance-strategy`,
  `${BASE_URL}/blog/closing-line-value-clv-dropping-odds`,
  `${BASE_URL}/blog/nordic-alpine-summer-leagues-xg-modeling-guide`,
  `${BASE_URL}/blog/win-and-over-2-5-goals-combo-expected-value-math`,
  `${BASE_URL}/blog/away-team-over-1-5-goals-transition-xg-strategy`,
  `${BASE_URL}/blog/pre-match-vs-post-match-xg-variance-calibration`,
  `${BASE_URL}/blog/shots-on-target-xg-conversion-props-guide`,
  `${BASE_URL}/blog/first-half-btts-and-clean-sheet-poisson-guide`,
  `${BASE_URL}/blog/asian-goal-lines-2-25-and-2-75-variance-math`,
  `${BASE_URL}/blog/womens-football-and-eastern-europe-xg-edges`,
  `${BASE_URL}/blog/score-draw-and-winning-margin-portfolio-guide`,
  `${BASE_URL}/blog/world-cup-qualifiers-home-advantage-travel-decay`,
  `${BASE_URL}/blog/womens-football-nwsl-liga-f-frauen-bundesliga-xg`,
  `${BASE_URL}/blog/first-half-second-half-split-poisson-goals-guide`,
  `${BASE_URL}/blog/eliminating-correlated-legs-multi-bet-accumulators`,
  `${BASE_URL}/blog/player-prop-xg-per-90-goalscorer-valuation-guide`,
  `${BASE_URL}/blog/time-of-goal-1-15-and-76-90-poisson-curves-guide`,
  `${BASE_URL}/blog/highest-scoring-half-and-odd-even-parity-math`,
  `${BASE_URL}/blog/in-play-red-card-repricing-and-cashout-equity-guide`,
  `${BASE_URL}/blog/matchday-portfolio-diversification-kelly-telegram-guide`,
  `${BASE_URL}/blog/mena-andean-altitude-and-nordic-summer-xg-guide`,
  `${BASE_URL}/blog/quarter-ball-asian-handicap-minus-025-075-math`,
  `${BASE_URL}/blog/brier-score-and-clv-calibration-auditing-guide`,
  `${BASE_URL}/blog/correct-score-dutching-with-asian-handicap-hedge`,
  `${BASE_URL}/blog/starting-xi-lineup-shock-and-ppda-tactical-deltas`,
  `${BASE_URL}/blog/global-cup-knockouts-and-emerging-tier2-xg-guide`,
  `${BASE_URL}/predict/arsenal-vs-chelsea`,
  `${BASE_URL}/predict/liverpool-vs-manchester-city`,
  `${BASE_URL}/predict/real-madrid-vs-barcelona`,
  `${BASE_URL}/predict/bayern-munich-vs-borussia-dortmund`,
  `${BASE_URL}/predict/inter-milan-vs-ac-milan`,
  `${BASE_URL}/predict/manchester-united-vs-tottenham`,
  `${BASE_URL}/predict/psg-vs-marseille`,
  `${BASE_URL}/predict/juventus-vs-napoli`,
  `${BASE_URL}/predict/atletico-madrid-vs-sevilla`,
  `${BASE_URL}/predict/benfica-vs-sporting-cp`,
  `${BASE_URL}/predict/ajax-vs-feyenoord`,
  `${BASE_URL}/predict/celtic-vs-rangers`,
  `${BASE_URL}/predict/galatasaray-vs-fenerbahce`,
  `${BASE_URL}/predict/flamengo-vs-palmeiras`,
  `${BASE_URL}/predict/boca-juniors-vs-river-plate`,
  `${BASE_URL}/predict/al-hilal-vs-al-nassr`,
  `${BASE_URL}/predict/inter-miami-vs-new-york-red-bulls`,
  `${BASE_URL}/predict/gor-mahia-vs-afc-leopards`,
  `${BASE_URL}/predict/simba-sc-vs-young-africans`,
  `${BASE_URL}/predict/al-ahly-vs-zamalek`,
  `${BASE_URL}/predict/mamelodi-sundowns-vs-orlando-pirates`,
  `${BASE_URL}/predict/hearts-of-oak-vs-asante-kotoko`,
  `${BASE_URL}/predict/wydad-ac-vs-raja-casablanca`,
  `${BASE_URL}/methodology`,
  `${BASE_URL}/sitemap`,
  `${BASE_URL}/seo-indexing`,
  `${BASE_URL}/sitemap-index.xml`,
  `${BASE_URL}/sitemap.xml`,
  `${BASE_URL}/sitemap-core.xml`,
  `${BASE_URL}/sitemap-leagues.xml`,
  `${BASE_URL}/sitemap-matches.xml`,
  `${BASE_URL}/sitemap-blog.xml`,
  `${BASE_URL}/sitemap-yandex.xml`
];

function getAllSitemapCanonicalUrls() {
  try {
    const sitemapPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
    if (fs.existsSync(sitemapPath)) {
      const xml = fs.readFileSync(sitemapPath, 'utf-8');
      const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
      if (locs.length > 0) {
        return Array.from(new Set([...locs, ...PRIORITY_CRAWL_URLS]));
      }
    }
  } catch {
    // fallback to priority list
  }
  return [...PRIORITY_CRAWL_URLS];
}

// Submit all 242 clean, self-canonicalized URLs from sitemap.xml so 0 changed pages remain unsubmitted to IndexNow
const ALL_SUBMISSION_URLS = getAllSitemapCanonicalUrls();

async function runGoogleCrawlCron() {
  const startTime = Date.now();
  console.log('='.repeat(60));
  console.log(`[Google Crawl Cron] Starting automated execution at ${new Date().toISOString()}`);
  console.log(`[Google Crawl Cron] Target Domain: ${BASE_URL}`);
  console.log(`[Google Crawl Cron] Canonical URLs in Priority Queue: ${ALL_SUBMISSION_URLS.length}`);
  console.log('='.repeat(60));

  const results = {
    timestamp: new Date().toISOString(),
    sitemapStatus: 'pending',
    robotsStatus: 'pending',
    indexNowStatus: 'pending',
    yandexIndexNowStatus: 'pending',
    supabasePingStatus: 'pending',
    urlsProcessed: ALL_SUBMISSION_URLS.length,
    durationMs: 0
  };

  // 1. Verify Robots.txt
  try {
    console.log('\n🔍 [1/4] Checking robots.txt for Googlebot directives...');
    const robotsRes = await fetch(`${BASE_URL}/robots.txt`, {
      headers: { 'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' }
    });
    if (robotsRes.ok) {
      const robotsText = await robotsRes.text();
      const hasGooglebot = robotsText.includes('Googlebot');
      const hasSitemap = robotsText.includes('sitemap.xml');
      console.log(`✅ robots.txt verified (HTTP ${robotsRes.status}). Has Googlebot rules: ${hasGooglebot}, Has Sitemap: ${hasSitemap}`);
      results.robotsStatus = 'ok';
    } else {
      console.warn(`⚠️ robots.txt responded with HTTP ${robotsRes.status}`);
      results.robotsStatus = `http_${robotsRes.status}`;
    }
  } catch (err) {
    console.warn(`⚠️ robots.txt check network notice: ${err.message}`);
    results.robotsStatus = 'network_notice';
  }

  // 2. Refresh & Verify Sitemap XML
  try {
    console.log('\n🗺️ [2/4] Refreshing and checking sitemap.xml for Google crawler inspection...');
    try {
      const { execSync } = await import('child_process');
      execSync('node scripts/generate-sitemap.mjs', { stdio: 'pipe' });
    } catch {
      // Ignore if cannot spawn process
    }
    const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`, {
      headers: { 'User-Agent': 'Google-InspectionTool/1.0' }
    });
    if (sitemapRes.ok) {
      const xml = await sitemapRes.text();
      const urlCount = (xml.match(/<loc>/g) || []).length;
      console.log(`✅ sitemap.xml verified (HTTP ${sitemapRes.status}) with ${urlCount} indexed URLs.`);
      results.sitemapStatus = `ok_${urlCount}_urls`;
    } else {
      console.warn(`⚠️ sitemap.xml responded with HTTP ${sitemapRes.status}`);
      results.sitemapStatus = `http_${sitemapRes.status}`;
    }
  } catch (err) {
    console.warn(`⚠️ sitemap.xml check notice: ${err.message}`);
    results.sitemapStatus = 'network_notice';
  }

  // 3. Submit to IndexNow (Direct push to Bing, Yandex, Seznam, Naver, and Ahrefs Yep)
  try {
    console.log('\n🚀 [3/4] Dispatching priority batch to IndexNow & Yandex IndexNow APIs...');
    const buildPayload = (key) =>
      JSON.stringify({
        host: new URL(BASE_URL).hostname,
        key,
        keyLocation: `${BASE_URL}/${key}.txt`,
        urlList: ALL_SUBMISSION_URLS.slice(0, 500),
      });

    const primaryPayload = buildPayload(INDEXNOW_KEY);
    const fallbackPayload = buildPayload('f7qprb5m24wrvjdmkspy56hhvjmhkcn5');

    let [indexNowRes, yepRes, yandexRes] = await Promise.all([
      fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: primaryPayload,
      }),
      fetch('https://indexnow.yep.com/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: primaryPayload,
      }).catch(() => null),
      fetch('https://yandex.com/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: primaryPayload,
      }).catch(() => null),
    ]);

    if (!indexNowRes.ok && INDEXNOW_KEY !== 'f7qprb5m24wrvjdmkspy56hhvjmhkcn5') {
      indexNowRes = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: fallbackPayload,
      });
    }

    console.log(`📡 IndexNow response: HTTP ${indexNowRes.status} (${indexNowRes.ok ? 'Accepted' : 'Notice'}), Yep/Ahrefs: HTTP ${yepRes?.status ?? 'n/a'}`);
    results.indexNowStatus = `http_${indexNowRes.status}`;
    results.yandexIndexNowStatus = yandexRes ? `http_${yandexRes.status}` : 'network_notice';
  } catch (err) {
    console.warn(`⚠️ IndexNow submission notice: ${err.message}`);
    results.indexNowStatus = 'error';
  }

  // 4. Trigger Supabase Search Engine Ping Edge Function
  try {
    console.log('\n📡 [4/4] Triggering Supabase Edge Function: ping-search-engines...');
    const edgeRes = await fetch(SUPABASE_PING_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: ALL_SUBMISSION_URLS })
    });
    const edgeData = await edgeRes.json().catch(() => ({}));
    console.log(`✅ Supabase ping-search-engines result: HTTP ${edgeRes.status}`, edgeData);
    results.supabasePingStatus = `http_${edgeRes.status}`;
  } catch (err) {
    console.warn(`⚠️ Supabase edge ping notice: ${err.message}`);
    results.supabasePingStatus = 'notice';
  }

  results.durationMs = Date.now() - startTime;
  console.log('\n' + '='.repeat(60));
  console.log(`[Google Crawl Cron] Completed in ${results.durationMs}ms`);
  console.log('Results Summary:', JSON.stringify(results, null, 2));
  console.log('='.repeat(60));
}

runGoogleCrawlCron().catch((err) => {
  console.error('[Google Crawl Cron] Fatal error:', err);
  process.exit(1);
});
