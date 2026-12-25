import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  EDUCATIONAL_CATEGORIES,
  EDITORIAL_ARTICLES,
  BEYOND_THE_SCORELINE_EPISODES,
  EDUCATIONAL_SHARE_TEMPLATES,
  getPublishedEditorialArticles,
  getEditorialArticleBySlug,
} from '@/data/editorialLibrary';
import {
  PRIVACY_ANALYTICS_EVENT_TYPES,
  isValidPrivacyEventType,
  recordPrivacyAnalyticsEvent,
  getPrivacyAnalyticsSummary,
} from '@/server/privacyAnalyticsStore';
import { resolveRouteSeoPayload } from '@/server/seoPrerenderService';
import { verifyCronOrAdminHeaders, SOLE_ADMIN_EMAIL_LOWER } from '@/server/cronAuthGuard';
import { handlePageSpeedInsightsRequest } from '@/server/pagespeedHandler';

describe('Phase 5 Global Launch, SEO, PWA, Editorial & Security Readiness', () => {
  it('filters draft editorial articles out of published feeds and covers all 7 educational categories', () => {
    const published = getPublishedEditorialArticles();
    expect(published).toHaveLength(8);
    expect(published.some((a) => a.status !== 'published')).toBe(false);
    expect(
      EDITORIAL_ARTICLES.some(
        (a) => a.slug === 'internal-draft-seasonal-transfer-window-tracking' && a.status === 'draft'
      )
    ).toBe(true);
    expect(
      getEditorialArticleBySlug('internal-draft-seasonal-transfer-window-tracking')
    ).toBeNull();
    expect(
      getEditorialArticleBySlug('understanding-expected-goals-xg-and-shot-quality')
    ).not.toBeNull();

    const coveredCategories = new Set(published.map((a) => a.category));
    expect(EDUCATIONAL_CATEGORIES).toHaveLength(7);
    for (const cat of EDUCATIONAL_CATEGORIES) {
      expect(coveredCategories.has(cat)).toBe(true);
    }

    expect(BEYOND_THE_SCORELINE_EPISODES).toHaveLength(5);
    for (const ep of BEYOND_THE_SCORELINE_EPISODES) {
      expect(ep.durationIso).toMatch(/^PT\d+M\d+S$/);
      expect(ep.chapters.length).toBeGreaterThanOrEqual(3);
      expect(ep.keyTakeaways.length).toBeGreaterThanOrEqual(3);
    }

    expect(EDUCATIONAL_SHARE_TEMPLATES).toHaveLength(5);
    for (const tpl of EDUCATIONAL_SHARE_TEMPLATES) {
      expect(tpl.templateText.toLowerCase()).not.toContain('bet');
      expect(tpl.templateText.toLowerCase()).not.toContain('bookmaker');
      expect(tpl.templateText.toLowerCase()).not.toContain('wager');
    }
  });

  it('provides a compliant Web App Manifest with separate any and maskable icons and non-gambling copy', () => {
    const manifestPath = path.resolve(process.cwd(), 'public', 'manifest.json');
    const raw = fs.readFileSync(manifestPath, 'utf-8');
    const manifest = JSON.parse(raw);

    expect(manifest.name).toBe('PredictPro Intelligence');
    expect(manifest.short_name).toBe('PredictPro');
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons)).toBe(true);

    const has192Any = manifest.icons.some(
      (i: any) => i.sizes === '192x192' && i.purpose === 'any'
    );
    const has192Maskable = manifest.icons.some(
      (i: any) => i.sizes === '192x192' && i.purpose === 'maskable'
    );
    const has512Any = manifest.icons.some(
      (i: any) => i.sizes === '512x512' && i.purpose === 'any'
    );
    const has512Maskable = manifest.icons.some(
      (i: any) => i.sizes === '512x512' && i.purpose === 'maskable'
    );

    expect(has192Any).toBe(true);
    expect(has192Maskable).toBe(true);
    expect(has512Any).toBe(true);
    expect(has512Maskable).toBe(true);

    const combinedText = `${manifest.description} ${JSON.stringify(manifest.shortcuts)}`.toLowerCase();
    expect(combinedText).not.toContain('betting');
    expect(combinedText).not.toContain('gambling');
    expect(combinedText).not.toContain('bookmaker');
  });

  it('validates privacy analytics allowlist, strips PII, and blocks prototype pollution keys', () => {
    expect(PRIVACY_ANALYTICS_EVENT_TYPES).toHaveLength(16);
    expect(isValidPrivacyEventType('homepage_view')).toBe(true);
    expect(isValidPrivacyEventType('beyond_scoreline_view')).toBe(true);
    expect(isValidPrivacyEventType('ad_viewable')).toBe(true);
    expect(isValidPrivacyEventType('arbitrary_unknown_event')).toBe(false);

    const res = recordPrivacyAnalyticsEvent('article_view', {
      category: '__proto__',
      email: 'private-user@example.com',
      ip: '192.0.2.1',
      userId: 'user-123',
    });
    expect(res.recorded).toBe(true);

    recordPrivacyAnalyticsEvent('article_view', {
      category: 'constructor',
    });
    recordPrivacyAnalyticsEvent('article_view', {
      category: 'xg_research_test',
    });

    const summary = getPrivacyAnalyticsSummary();
    expect(summary.totalEvents).toBeGreaterThanOrEqual(3);
    expect(Object.prototype.hasOwnProperty.call(summary.topCategories, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(summary.topCategories, '__proto__')).toBe(false);
    expect(summary.topCategories['xg_research_test']).toBeGreaterThanOrEqual(1);
    expect(Object.keys(summary.topCategories).length).toBeLessThanOrEqual(100);
    expect(JSON.stringify(summary)).not.toContain('private-user@example.com');
  });

  it('resolves route-level SEO titles, canonicals, and non-gambling descriptions accurately', async () => {
    const routes = [
      '/',
      '/beyond-the-scoreline/01-the-xg-detective',
      '/editorial-policy',
      '/match-centre',
    ];

    for (const route of routes) {
      const payload = await resolveRouteSeoPayload(route, 'https://www.predictpro.guru');
      expect(payload.title.length).toBeGreaterThan(10);
      expect(payload.title.length).toBeLessThanOrEqual(70);
      expect(payload.description.length).toBeGreaterThan(30);
      expect(payload.description.length).toBeLessThanOrEqual(160);
      expect(payload.canonicalUrl.startsWith('https://www.predictpro.guru')).toBe(true);
      expect(payload.jsonLdSchemas.length).toBeGreaterThanOrEqual(1);
      const lowered = `${payload.title} ${payload.description}`.toLowerCase();
      expect(lowered).not.toContain('sportsbook');
      expect(lowered).not.toContain('gambling');
    }

    const homePayload = await resolveRouteSeoPayload('/', 'https://www.predictpro.guru');
    expect(homePayload.title).toBe('PredictPro Intelligence | Global Football Statistics & Analytics');
  });

  it('rejects unauthenticated admin/cron requests cleanly and normalizes untrusted PageSpeed URLs', async () => {
    const authRes = await verifyCronOrAdminHeaders({});
    expect(authRes.authorized).toBe(false);
    expect(authRes.status).toBe(401);
    expect(authRes.reason || '').not.toContain(SOLE_ADMIN_EMAIL_LOWER);

    const psiRes = await handlePageSpeedInsightsRequest({
      url: 'https://untrusted-domain.example/redirect-test',
      strategy: 'mobile',
      force: true,
    });
    expect(psiRes.success).toBe(true);
    expect(psiRes.targetUrl).toBe('https://predictpro.guru');
    expect(psiRes.mobile.analyzedUrl).toBe('https://predictpro.guru');
  });
});
