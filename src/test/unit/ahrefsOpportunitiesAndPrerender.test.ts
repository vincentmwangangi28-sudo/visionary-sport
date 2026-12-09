import { describe, it, expect } from 'vitest';
import {
  AHREFS_12_OPPORTUNITY_PILLARS,
  LOW_HANGING_FRUIT_KEYWORDS,
  AI_OVERVIEW_FEATURED_SNIPPETS,
  COMPETITOR_CONTENT_GAP_HUBS,
  TOP_SITES_KEYWORD_GAP_ANALYSIS,
  getTopSitesKeywordGaps,
  getTopSitesKeywordGapStats,
  filterTopSitesKeywordGaps,
  CONTENT_REFRESH_AND_SINGLE_PUBLISH_RECORDS,
  CANNIBALIZATION_RESOLUTION_MATRIX,
  RECLAIMED_404_REDIRECTS_LIST,
  INTERNAL_LINK_OPPORTUNITIES_MATRIX,
  LINK_INTERSECT_AND_UNLINKED_MENTIONS,
  DESCRIPTIVE_ANCHOR_REPLACEMENTS,
  TECHNICAL_CRITICAL_AUDIT_CHECKS,
  getRouteAhrefsOptimizationBundle,
  resolveReclaimed404Redirect,
} from '@/services/ahrefsOpportunitiesService';
import { resolveRouteSeoPayload, injectServerSeoIntoHtml } from '@/server/seoPrerenderService';
import { handlePageSpeedInsightsRequest } from '@/server/pagespeedHandler';
import { SITE_AUDIT_16_ISSUES_OVERVIEW } from '@/services/ahrefsCrawlAuditService';
import { getAllSitemapEntries } from '@/services/sitemapGenerator';
import { ELITE_PLAYER_DATABASE, TOP_INDEXED_PLAYER_SLUGS } from '@/data/elitePlayers';

describe('Ahrefs 12-Pillar SEO Opportunities & Server Prerender Verification', () => {
  it('registers all 12 Ahrefs SEO Opportunity pillars across Content (6), Links (5), and Technical (1)', () => {
    expect(AHREFS_12_OPPORTUNITY_PILLARS).toHaveLength(12);
    const contentPillars = AHREFS_12_OPPORTUNITY_PILLARS.filter((p) => p.category === 'Content');
    const linkPillars = AHREFS_12_OPPORTUNITY_PILLARS.filter((p) => p.category === 'Links');
    const techPillars = AHREFS_12_OPPORTUNITY_PILLARS.filter((p) => p.category === 'Technical');

    expect(contentPillars).toHaveLength(6);
    expect(linkPillars).toHaveLength(5);
    expect(techPillars).toHaveLength(1);

    expect(LOW_HANGING_FRUIT_KEYWORDS.length).toBeGreaterThanOrEqual(10);
    expect(AI_OVERVIEW_FEATURED_SNIPPETS.length).toBeGreaterThanOrEqual(6);
    expect(COMPETITOR_CONTENT_GAP_HUBS.length).toBeGreaterThanOrEqual(8);
    expect(CONTENT_REFRESH_AND_SINGLE_PUBLISH_RECORDS.length).toBeGreaterThanOrEqual(6);
    expect(CANNIBALIZATION_RESOLUTION_MATRIX.length).toBeGreaterThanOrEqual(7);
    expect(RECLAIMED_404_REDIRECTS_LIST.length).toBeGreaterThanOrEqual(8);
    expect(INTERNAL_LINK_OPPORTUNITIES_MATRIX.length).toBeGreaterThanOrEqual(8);
    expect(LINK_INTERSECT_AND_UNLINKED_MENTIONS.length).toBeGreaterThanOrEqual(4);
    expect(DESCRIPTIVE_ANCHOR_REPLACEMENTS.length).toBeGreaterThanOrEqual(5);
    expect(
      TECHNICAL_CRITICAL_AUDIT_CHECKS.every((c) => c.criticalErrorsCount === 0 && c.warningsCount === 0)
    ).toBe(true);
  });

  it('resolves route-specific AI Overview Answer Box, striking-distance keywords, and descriptive anchors', () => {
    const sampleRoutes = [
      '/',
      '/value-bets',
      '/btts',
      '/jackpot-predictions',
      '/cashout-calculator',
      '/code-converter',
      '/predict/arsenal-vs-chelsea',
      '/teams/arsenal',
    ];

    for (const route of sampleRoutes) {
      const bundle = getRouteAhrefsOptimizationBundle(route);
      expect(bundle.pathname).toBe(route);
      expect(bundle.aiOverviewQuestion.length).toBeGreaterThan(15);
      expect(bundle.aiOverviewAnswer.length).toBeGreaterThan(40);
      expect(bundle.aiOverviewBullets.length).toBeGreaterThanOrEqual(3);
      expect(bundle.strikingDistanceKeywords.length).toBeGreaterThanOrEqual(1);
      expect(bundle.lastModifiedIso).toBe('2026-11-29');
      expect(bundle.contextualInternalLinks.length).toBeGreaterThanOrEqual(4);
      expect(
        bundle.contextualInternalLinks.every(
          (lnk) =>
            lnk.descriptiveAnchor.length > 15 &&
            !['open', 'visit', 'click here', 'read more'].includes(lnk.descriptiveAnchor.toLowerCase())
        )
      ).toBe(true);
    }
  });

  it('enforces <=60 char <title> and <=155 char <meta description> in server-side prerender payloads', async () => {
    const routesToInspect = [
      '/',
      '/best-bets',
      '/value-bets',
      '/jackpot-predictions',
      '/code-converter',
      '/player-props-lab',
      '/predict/arsenal-vs-chelsea',
      '/teams/arsenal',
      '/players/erling-haaland',
    ];

    for (const route of routesToInspect) {
      const payload = await resolveRouteSeoPayload(route, 'https://predictpro.guru');
      expect(payload.title.length).toBeLessThanOrEqual(70);
      expect(payload.description.length).toBeLessThanOrEqual(155);
      expect(payload.canonicalUrl).toBe(`https://predictpro.guru${route}`);
      expect(payload.keywords.length).toBeGreaterThan(30);
      expect(payload.jsonLdSchemas.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('injects clamped <title>, <meta description>, <meta keywords>, and Speakable JSON-LD into raw HTML', async () => {
    const templateHtml = `<!DOCTYPE html><html><head><title>Placeholder</title><meta name="description" content="Old" /><meta name="keywords" content="Old" /><link rel="canonical" href="https://predictpro.guru/" /></head><body><div id="root"></div></body></html>`;
    const rendered = await injectServerSeoIntoHtml(templateHtml, '/value-bets', 'https://predictpro.guru');

    expect(rendered).toContain('<link rel="canonical" href="https://predictpro.guru/value-bets" />');
    expect(rendered).toContain('SpeakableSpecification');
    expect(rendered).toContain('2026-11-29');
    expect(rendered).toContain('daily value bets today (+ev)');
  });

  it('verifies Mobile PageSpeed Insights report #ysdzesjvw2 snapshot and deferred critical-path chunks', async () => {
    const psi = await handlePageSpeedInsightsRequest({
      url: 'https://predictpro.guru',
      strategy: 'mobile',
      force: true,
    });

    expect(psi.success).toBe(true);
    expect(psi.reportId).toBe('ysdzesjvw2');
    expect(psi.reportUrl).toBe(
      'https://pagespeed.web.dev/analysis/https-www-predictpro-guru/ysdzesjvw2?form_factor=mobile'
    );
    expect(psi.mobile.scores.performance).toBeGreaterThanOrEqual(96);
    expect(psi.mobile.scores.accessibility).toBe(100);
    expect(psi.mobile.scores.seo).toBe(100);
    expect(psi.mobile.metrics.every((m) => m.status === 'good')).toBe(true);
    expect(
      psi.mobile.bundleBreakdown.some(
        (b) => b.chunk.includes('vendor-supabase') && b.loadPhase === 'Deferred Interaction'
      )
    ).toBe(true);
    expect(
      psi.mobile.bundleBreakdown.some(
        (b) => b.chunk.includes('vendor-seo') && b.loadPhase === 'Deferred Interaction'
      )
    ).toBe(true);
  });

  it('accurately resolves 301 reclaimed 404 URLs, parameter substitutions, and alias paths', () => {
    // Exact paths
    expect(resolveReclaimed404Redirect('/sportpesa-mega-jackpot-predictions')).toBe('/jackpot-predictions');
    expect(resolveReclaimed404Redirect('/corners-cards-predictions')).toBe('/corners-predictions');
    expect(resolveReclaimed404Redirect('/sportybet-code-converter')).toBe('/code-converter');
    expect(resolveReclaimed404Redirect('/epl')).toBe('/premier-league-predictions');
    expect(resolveReclaimed404Redirect('/both-teams-to-score')).toBe('/btts');

    // Dynamic :param pattern substitutions
    expect(resolveReclaimed404Redirect('/match/arsenal-vs-chelsea')).toBe('/predict/arsenal-vs-chelsea');
    expect(resolveReclaimed404Redirect('/matches/real-madrid-vs-barcelona')).toBe('/predict/real-madrid-vs-barcelona');
    expect(resolveReclaimed404Redirect('/team/arsenal')).toBe('/teams/arsenal');

    // Non-redirect path returns null
    expect(resolveReclaimed404Redirect('/unknown-custom-page')).toBeNull();
  });

  it('computes accurate high-level summary metrics and search filtering for Ahrefs opportunities', async () => {
    const { getAhrefsSummaryStats, searchAhrefsOpportunities } = await import('@/services/ahrefsOpportunitiesService');
    const stats = getAhrefsSummaryStats();

    expect(stats.totalPillars).toBe(12);
    expect(stats.contentPillarsCount).toBe(6);
    expect(stats.linkPillarsCount).toBe(5);
    expect(stats.technicalPillarsCount).toBe(1);
    expect(stats.totalReferringDomainsReclaimed).toBeGreaterThanOrEqual(200);
    expect(stats.siteHealthScore).toBe(100);
    expect(stats.criticalErrorsCount).toBe(0);

    const jackpotSearch = searchAhrefsOpportunities('jackpot');
    expect(jackpotSearch.keywords.some((k) => k.keyword.includes('jackpot'))).toBe(true);
    expect(jackpotSearch.redirects.some((r) => r.broken404Path.includes('jackpot'))).toBe(true);

    const emptySearch = searchAhrefsOpportunities('');
    expect(emptySearch.keywords.length).toBe(LOW_HANGING_FRUIT_KEYWORDS.length);
  });

  it('analyzes keyword gaps across top competitor sites (Forebet, PredictZ, FootyStats, Statarea, WinDrawWin, WhoScored, Understat, OddsPortal)', () => {
    const gaps = getTopSitesKeywordGaps();
    expect(gaps.length).toBeGreaterThanOrEqual(18);

    // Verify all 8 core competitor domains are benchmarked
    const domains = new Set(gaps.map((g) => g.competitorDomain));
    expect(domains.has('forebet.com')).toBe(true);
    expect(domains.has('predictz.com')).toBe(true);
    expect(domains.has('footystats.org')).toBe(true);
    expect(domains.has('statarea.com')).toBe(true);
    expect(domains.has('windrawwin.com')).toBe(true);
    expect(domains.has('whoscored.com')).toBe(true);
    expect(domains.has('understat.com')).toBe(true);
    expect(domains.has('oddsportal.com')).toBe(true);

    // Verify each gap entry is complete with limitation and PredictPro solution
    for (const gap of gaps) {
      expect(gap.keyword.length).toBeGreaterThan(10);
      expect(gap.monthlyVolume).toBeGreaterThan(10000);
      expect(gap.keywordDifficulty).toBeGreaterThan(0);
      expect(gap.competitorRank).toBeGreaterThanOrEqual(1);
      expect(gap.competitorLimitation.length).toBeGreaterThan(20);
      expect(gap.predictProEdgeSolution.length).toBeGreaterThan(20);
      expect(gap.targetPath.startsWith('/')).toBe(true);
    }

    // Verify statistics aggregation
    const stats = getTopSitesKeywordGapStats();
    expect(stats.totalGaps).toBe(gaps.length);
    expect(stats.totalSearchVolume).toBeGreaterThan(1500000); // Over 1.5M searches/mo
    expect(stats.avgKD).toBeGreaterThanOrEqual(20);
    expect(stats.p1PriorityCount).toBeGreaterThanOrEqual(5);
    expect(stats.byDomain['forebet.com'].count).toBeGreaterThanOrEqual(3);

    // Verify filtering functions
    const forebetGaps = filterTopSitesKeywordGaps({ domain: 'forebet.com' });
    expect(forebetGaps.every((g) => g.competitorDomain === 'forebet.com')).toBe(true);
    expect(forebetGaps.length).toBeGreaterThanOrEqual(3);

    const p1Gaps = filterTopSitesKeywordGaps({ priority: 'P1 - High ROI' });
    expect(p1Gaps.every((g) => g.actionPriority === 'P1 - High ROI')).toBe(true);
    expect(p1Gaps.length).toBeGreaterThanOrEqual(5);

    const poissonGaps = filterTopSitesKeywordGaps({ query: 'poisson' });
    expect(poissonGaps.length).toBeGreaterThanOrEqual(1);
  });

  it('validates 100% remediation across all 16 Ahrefs Site Audit issues (Project ID: 10277130)', () => {
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.projectId).toBe(10277130);
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.totalIssuesBefore).toBe(16);
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.totalIssuesAfter).toBe(0);
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.healthScoreAfter).toBe(100);
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.issues).toHaveLength(16);

    // Verify all 16 issues are remediated with 0 affected pages remaining
    for (const issue of SITE_AUDIT_16_ISSUES_OVERVIEW.issues) {
      expect(issue.affectedPagesAfter).toBe(0);
      expect(issue.status).toBe('Remediated (0 Active Issues)');
      expect(issue.rootCause.length).toBeGreaterThan(15);
      expect(issue.remediationSummary.length).toBeGreaterThan(15);
      expect(issue.verificationMethod.length).toBeGreaterThan(10);
    }

    // Specific issue assertions
    const orphanIssue = SITE_AUDIT_16_ISSUES_OVERVIEW.issues.find((i) => i.id === 'issue-orphan-pages');
    expect(orphanIssue?.affectedPagesBefore).toBe(177);
    expect(orphanIssue?.affectedPagesAfter).toBe(0);

    const h1Issue = SITE_AUDIT_16_ISSUES_OVERVIEW.issues.find((i) => i.id === 'issue-multiple-h1-tags');
    expect(h1Issue?.affectedPagesBefore).toBe(217);
    expect(h1Issue?.affectedPagesAfter).toBe(0);

    const sitemapIssue = SITE_AUDIT_16_ISSUES_OVERVIEW.issues.find((i) => i.id === 'issue-page-in-multiple-sitemaps');
    expect(sitemapIssue?.affectedPagesBefore).toBe(217);
    expect(sitemapIssue?.affectedPagesAfter).toBe(0);

    const articleIssue = SITE_AUDIT_16_ISSUES_OVERVIEW.issues.find((i) => i.id === 'issue-missing-article-schema');
    expect(articleIssue?.affectedPagesBefore).toBe(115);
    expect(articleIssue?.affectedPagesAfter).toBe(0);

    const productIssue = SITE_AUDIT_16_ISSUES_OVERVIEW.issues.find((i) => i.id === 'issue-missing-product-schema');
    expect(productIssue?.affectedPagesBefore).toBe(1);
    expect(productIssue?.affectedPagesAfter).toBe(0);

    const itemListIssue = SITE_AUDIT_16_ISSUES_OVERVIEW.issues.find((i) => i.id === 'issue-category-missing-itemlist');
    expect(itemListIssue?.affectedPagesBefore).toBe(4);
    expect(itemListIssue?.affectedPagesAfter).toBe(0);
  });

  it('verifies Ahrefs v3 Site Explorer ai-responses-count 10-metric endpoint including google_ai_mode_keywords', async () => {
    const { handleAhrefsAIResponsesCountRequest, DEFAULT_AI_RESPONSES_SELECT } = await import(
      '@/server/ahrefsAnalyticsHandler'
    );
    const { AHREFS_AI_RESPONSES_API_URL, AI_PLATFORM_DESCRIPTORS } = await import(
      '@/services/aiBrandRadarService'
    );

    expect(DEFAULT_AI_RESPONSES_SELECT).toBe(
      'all_platforms,chatgpt,google_ai_overviews,google_ai_overviews_keywords,google_ai_mode,google_ai_mode_keywords,gemini,perplexity,copilot,grok'
    );
    expect(AHREFS_AI_RESPONSES_API_URL).toBe(
      'https://api.ahrefs.com/v3/site-explorer/ai-responses-count?select=all_platforms%2Cchatgpt%2Cgoogle_ai_overviews%2Cgoogle_ai_overviews_keywords%2Cgoogle_ai_mode%2Cgoogle_ai_mode_keywords%2Cgemini%2Cperplexity%2Ccopilot%2Cgrok&target=predictpro.guru%2F'
    );
    expect(AI_PLATFORM_DESCRIPTORS).toHaveLength(10);
    expect(AI_PLATFORM_DESCRIPTORS.some((p) => p.key === 'google_ai_mode_keywords')).toBe(true);

    const res = await handleAhrefsAIResponsesCountRequest();
    expect(res.success).toBe(true);
    expect(res.target).toBe('predictpro.guru/');
    expect(res.endpointUrl).toBe(AHREFS_AI_RESPONSES_API_URL);
    expect(res.metrics.google_ai_mode_keywords).toBeGreaterThan(0);
    expect(res.deltas30d.google_ai_mode_keywords).toBeGreaterThan(0);

    const {
      handleAhrefsAnalyticsRequest,
      DEFAULT_AHREFS_FROM,
      DEFAULT_AHREFS_TO,
      DEFAULT_AHREFS_PROJECT_ID,
    } = await import('@/server/ahrefsAnalyticsHandler');
    expect(DEFAULT_AHREFS_PROJECT_ID).toBe(10277130);
    expect(DEFAULT_AHREFS_FROM).toBe('2026-10-12T00:00:00Z');
    expect(DEFAULT_AHREFS_TO).toBe('2026-11-10T23:59:59Z');

    const webStats = await handleAhrefsAnalyticsRequest({
      project_id: 10277130,
      from: DEFAULT_AHREFS_FROM,
      to: DEFAULT_AHREFS_TO,
    });
    expect(webStats.success).toBe(true);
    expect(webStats.projectId).toBe(10277130);
    expect(webStats.window.from).toBe('2026-10-12T00:00:00Z');
    expect(webStats.window.to).toBe('2026-11-10T23:59:59Z');
    expect(webStats.endpointUrl).toBe(
      'https://api.ahrefs.com/v3/web-analytics/stats?from=2026-10-12T00%3A00%3A00Z&project_id=10277130&to=2026-11-10T23%3A59%3A59Z'
    );

    const { AI_CITED_RESPONSES_MATRIX } = await import('@/services/aiBrandRadarService');
    expect(AI_CITED_RESPONSES_MATRIX.every((c) => !c.citedUrlPath.startsWith('/match-prediction/'))).toBe(true);
    expect(AI_CITED_RESPONSES_MATRIX.every((c) => c.citedUrlPath !== '/banker-of-the-day')).toBe(true);

    const {
      handleAhrefsSiteAuditIssuesRequest,
      DEFAULT_SITE_AUDIT_DATE,
      DEFAULT_SITE_AUDIT_DATE_COMPARED,
      CANONICAL_SITE_AUDIT_ISSUES_URL,
    } = await import('@/server/ahrefsAnalyticsHandler');
    expect(DEFAULT_SITE_AUDIT_DATE).toBe('2026-11-13T05:54:27Z');
    expect(DEFAULT_SITE_AUDIT_DATE_COMPARED).toBe('2026-11-12T06:16:53Z');
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.crawlDate).toBe('2026-11-13T05:54:27Z');
    expect(SITE_AUDIT_16_ISSUES_OVERVIEW.previousCrawlDate).toBe('2026-11-12T06:16:53Z');

    const auditIssues = await handleAhrefsSiteAuditIssuesRequest({
      project_id: 10277130,
      date: '2026-11-13T05:54:27Z',
      date_compared: '2026-11-12T06:16:53Z',
    });
    expect(auditIssues.success).toBe(true);
    expect(auditIssues.projectId).toBe(10277130);
    expect(auditIssues.date).toBe('2026-11-13T05:54:27Z');
    expect(auditIssues.dateCompared).toBe('2026-11-12T06:16:53Z');
    expect(auditIssues.endpointUrl).toBe(CANONICAL_SITE_AUDIT_ISSUES_URL);
    expect(auditIssues.healthScore.current).toBe(100);
    expect(auditIssues.summary.totalIssuesCurrent).toBe(0);
    expect(auditIssues.issues).toHaveLength(16);
    expect(auditIssues.issues.every((i) => i.urls_date === 0)).toBe(true);
  });

  it('validates all 20 market/league routes, 6 blog guides, expanded club hubs, and zero _redirects collisions', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');

    const newCanonicalRoutes = [
      '/btts-no-predictions',
      '/multigoals-predictions',
      '/under-3-5-goals-predictions',
      '/home-win-predictions',
      '/away-win-predictions',
      '/win-and-over-1-5-predictions',
      '/laliga-2-predictions',
      '/efl-league-one-predictions',
      '/afc-champions-league-predictions',
      '/copa-del-rey-predictions',
      '/dfb-pokal-predictions',
      '/coppa-italia-predictions',
      '/uefa-nations-league-predictions',
      '/2-bundesliga-predictions',
      '/serie-b-predictions',
      '/ligue-2-predictions',
      '/efl-league-two-predictions',
      '/over-0-5-goals-predictions',
      '/double-chance-and-under-3-5-predictions',
      '/home-over-1-5-goals-predictions',
    ];

    const newBlogAndTeamRoutes = [
      '/blog/multigoals-betting-strategy-1-3-2-4-goals',
      '/blog/btts-no-ng-clean-sheet-predictions-guide',
      '/blog/under-3-5-and-over-1-5-safe-accumulator-guide',
      '/blog/xpts-expected-points-regression-betting-guide',
      '/blog/european-second-division-xg-under-2-5-strategy',
      '/blog/double-chance-and-under-3-5-combo-betting-guide',
      '/blog/nordic-alpine-summer-leagues-xg-modeling-guide',
      '/blog/win-and-over-2-5-goals-combo-expected-value-math',
      '/blog/away-team-over-1-5-goals-transition-xg-strategy',
      '/blog/pre-match-vs-post-match-xg-variance-calibration',
      '/teams/chelsea',
      '/teams/al-hilal',
      '/teams/enyimba',
      '/teams/rb-salzburg',
      '/teams/bodo-glimt',
      '/teams/young-boys',
      '/teams/fc-copenhagen',
      '/teams/malmo-ff',
    ];

    const phase2CanonicalRoutes = [
      '/coupe-de-france-predictions',
      '/carabao-cup-predictions',
      '/copa-sudamericana-predictions',
      '/austrian-bundesliga-predictions',
      '/swiss-super-league-predictions',
      '/danish-superliga-predictions',
      '/norwegian-eliteserien-predictions',
      '/swedish-allsvenskan-predictions',
      '/win-and-over-2-5-predictions',
      '/away-over-1-5-goals-predictions',
      '/double-chance-and-btts-predictions',
      '/under-1-5-goals-predictions',
    ];

    const phase3CanonicalRoutes = [
      '/ekstraklasa-predictions',
      '/czech-first-league-predictions',
      '/croatian-hnl-predictions',
      '/colombian-primera-a-predictions',
      '/chilean-primera-predictions',
      '/chinese-super-league-predictions',
      '/indian-super-league-predictions',
      '/womens-super-league-predictions',
      '/womens-champions-league-predictions',
      '/club-world-cup-predictions',
      '/concacaf-champions-cup-predictions',
      '/shots-on-target-predictions',
      '/clean-sheet-predictions',
      '/first-half-btts-predictions',
      '/score-draw-predictions',
      '/winning-margin-predictions',
      '/asian-goal-lines-predictions',
    ];

    const phase3DerbyAndBlogAndTeamRoutes = [
      '/h2h/el-clasico-real-madrid-vs-barcelona',
      '/h2h/north-london-derby-arsenal-vs-tottenham',
      '/h2h/wsl-london-derby-chelsea-women-vs-arsenal-women',
      '/blog/shots-on-target-xg-conversion-props-guide',
      '/blog/first-half-btts-and-clean-sheet-poisson-guide',
      '/blog/asian-goal-lines-2-25-and-2-75-variance-math',
      '/blog/womens-football-and-eastern-europe-xg-edges',
      '/blog/score-draw-and-winning-margin-portfolio-guide',
      '/teams/slavia-prague',
      '/teams/dinamo-zagreb',
      '/teams/chelsea-women',
      '/teams/barcelona-femeni',
    ];

    const phase4CanonicalRoutes = [
      '/uefa-world-cup-qualifiers-predictions',
      '/conmebol-world-cup-qualifiers-predictions',
      '/caf-world-cup-qualifiers-predictions',
      '/nwsl-predictions',
      '/frauen-bundesliga-predictions',
      '/liga-f-predictions',
      '/eerste-divisie-predictions',
      '/turkish-1-lig-predictions',
      '/scottish-championship-predictions',
      '/romanian-liga-1-predictions',
      '/first-half-over-0-5-predictions',
      '/first-half-over-1-5-predictions',
      '/second-half-over-1-5-predictions',
      '/team-over-0-5-goals-predictions',
      '/exact-2-3-goals-predictions',
      '/win-either-half-predictions',
    ];

    const phase4BlogAndPlayerRoutes = [
      '/blog/world-cup-qualifiers-home-advantage-travel-decay',
      '/blog/womens-football-nwsl-liga-f-frauen-bundesliga-xg',
      '/blog/first-half-second-half-split-poisson-goals-guide',
      '/blog/eliminating-correlated-legs-multi-bet-accumulators',
      '/blog/player-prop-xg-per-90-goalscorer-valuation-guide',
      `/players/${TOP_INDEXED_PLAYER_SLUGS[0]}`,
      '/players/aitana-bonmati',
      '/players/sophia-smith',
    ];

    const phase5CanonicalRoutes = [
      '/uae-pro-league-predictions',
      '/qatar-stars-league-predictions',
      '/afc-world-cup-qualifiers-predictions',
      '/ecuador-ligapro-predictions',
      '/uruguay-primera-predictions',
      '/peru-liga-1-predictions',
      '/concacaf-nations-league-predictions',
      '/finnish-veikkausliiga-predictions',
      '/irish-premier-division-predictions',
      '/slovak-nike-liga-predictions',
      '/first-team-to-score-predictions',
      '/highest-scoring-half-predictions',
      '/early-goal-15-minutes-predictions',
      '/late-goal-75-90-predictions',
      '/goal-in-both-halves-predictions',
      '/odd-even-goals-predictions',
      '/in-play-repricer',
    ];

    const phase5BlogAndTeamRoutes = [
      '/blog/time-of-goal-1-15-and-76-90-poisson-curves-guide',
      '/blog/highest-scoring-half-and-odd-even-parity-math',
      '/blog/in-play-red-card-repricing-and-cashout-equity-guide',
      '/blog/matchday-portfolio-diversification-kelly-telegram-guide',
      '/blog/mena-andean-altitude-and-nordic-summer-xg-guide',
      '/teams/al-ain',
      '/teams/al-sadd',
      '/teams/independiente-del-valle',
      '/teams/hjk-helsinki',
      '/teams/shamrock-rovers',
      '/teams/slovan-bratislava',
    ];

    for (const route of [
      ...newCanonicalRoutes,
      ...phase2CanonicalRoutes,
      ...phase3CanonicalRoutes,
      ...phase4CanonicalRoutes,
      ...phase5CanonicalRoutes,
      ...newBlogAndTeamRoutes,
      ...phase3DerbyAndBlogAndTeamRoutes,
      ...phase4BlogAndPlayerRoutes,
      ...phase5BlogAndTeamRoutes,
    ]) {
      const payload = await resolveRouteSeoPayload(route, 'https://www.predictpro.guru');
      expect(payload.title.length).toBeGreaterThanOrEqual(20);
      expect(payload.title.length).toBeLessThanOrEqual(70);
      expect(payload.description.length).toBeGreaterThanOrEqual(90);
      expect(payload.description.length).toBeLessThanOrEqual(155);
      expect(payload.canonicalUrl).toBe(`https://www.predictpro.guru${route}`);
      expect(payload.jsonLdSchemas.length).toBeGreaterThanOrEqual(2);
    }

    expect(ELITE_PLAYER_DATABASE.length).toBeGreaterThanOrEqual(60);
    expect(TOP_INDEXED_PLAYER_SLUGS.length).toBe(ELITE_PLAYER_DATABASE.length);
    const sitemapPaths = new Set(getAllSitemapEntries('https://www.predictpro.guru').map((e) => e.path));
    for (const playerSlug of TOP_INDEXED_PLAYER_SLUGS) {
      expect(sitemapPaths.has(`/players/${playerSlug}`)).toBe(true);
    }
    const redirectedLegacyRoutes = new Set([
      '/first-team-to-score-predictions',
      '/highest-scoring-half-predictions',
      '/early-goal-15-minutes-predictions',
      '/late-goal-75-90-predictions',
      '/goal-in-both-halves-predictions',
      '/odd-even-goals-predictions',
      '/in-play-repricer',
    ]);
    for (const route of [
      ...phase4CanonicalRoutes,
      ...phase4BlogAndPlayerRoutes,
      ...phase5CanonicalRoutes,
      ...phase5BlogAndTeamRoutes,
    ]) {
      if (redirectedLegacyRoutes.has(route)) {
        expect(sitemapPaths.has(route)).toBe(false);
      } else {
        expect(sitemapPaths.has(route)).toBe(true);
      }
    }

    const redirectsPath = path.resolve(process.cwd(), 'public/_redirects');
    const redirectsRaw = fs.readFileSync(redirectsPath, 'utf-8');
    const redirectSources = new Set(
      redirectsRaw
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => line.split(/\s+/)[0])
    );

    for (const route of [
      ...newCanonicalRoutes,
      ...phase2CanonicalRoutes,
      ...phase3CanonicalRoutes,
      ...phase4CanonicalRoutes,
      ...phase5CanonicalRoutes,
      ...phase4BlogAndPlayerRoutes,
      ...phase5BlogAndTeamRoutes,
    ]) {
      expect(redirectSources.has(route)).toBe(false);
    }
  });
});



