import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { analyzeAdPerformanceCsv, compareAdNetworkReports } from '@/utils/adCsvAnalyzer';
import { shouldSoftenIntrusiveAds } from '@/utils/seoTrafficGuard';
import { getAdSenseConfig, saveAdSenseConfig } from '@/services/adsenseService';
import { MonetagMultitag } from '@/components/MonetagMultitag';
import { AdBannerSidebar } from '@/components/AdBanner';
import { unmountMonetagMultitag, MONETAG_TAG_12512790_SCRIPT_ID } from '@/services/monetagService';
import { unmountHilltopAdsTags } from '@/services/hilltopAdsService';
import * as adsterraService from '@/services/adsterraService';
import { unmountAdsterraSocialBar, ADSTERRA_SOCIAL_BAR_SCRIPT_ID } from '@/services/adsterraService';
import {
  getPrivacyAnalyticsSummary,
  recordPrivacyAnalyticsEvent,
  resetPrivacyAnalyticsStateForTests,
} from '@/server/privacyAnalyticsStore';
import { AdminRevenueTab } from '@/components/admin/AdminRevenueTab';

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isAdFree: false,
    isPremium: false,
  }),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'admin-1' },
    session: { access_token: 'mock-admin-token' },
  }),
}));

describe('Ad CSV Analyzer, Review Mode, Sponsor Fallback, Softening & Site-Wide Telemetry', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetPrivacyAnalyticsStateForTests();
    unmountMonetagMultitag();
    unmountHilltopAdsTags();
    unmountAdsterraSocialBar();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    unmountMonetagMultitag();
    unmountHilltopAdsTags();
    unmountAdsterraSocialBar();
    vi.restoreAllMocks();
  });

  it('parses network earnings CSV, calculates weighted eCPM, flags weak slots, and gives recommendations', () => {
    const csv = [
      'Zone,Requests,Impressions,Revenue,Viewability,Clicks',
      '"300x250 Sidebar",10000,8000,$6.40,68%,40',
      '"728x90 Footer",5000,2500,$0.40,35%,2',
      '"KE Mobile Strip",2000,1500,$0.20,60%,1',
    ].join('\n');

    const report = analyzeAdPerformanceCsv(csv);
    expect(report.detectedSource).toBe('network_export');
    expect(report.rows).toHaveLength(3);
    expect(report.totals.impressions).toBe(12000);
    expect(report.totals.revenue).toBeCloseTo(7.0, 2);
    expect(report.totals.weightedEcpm).toBeCloseTo((7 / 12000) * 1000, 2);

    const sidebar = report.rows[0];
    expect(sidebar.flags).toContain('top_earner');
    expect(sidebar.fillRatePct).toBeCloseTo(80, 1);

    const footer = report.rows[1];
    expect(footer.flags).toContain('low_fill');
    expect(footer.flags).toContain('low_viewability');
    expect(footer.flags).toContain('low_ecpm');

    const mobile = report.rows[2];
    expect(mobile.flags).toContain('low_ecpm');

    expect(report.recommendations.some((r) => r.includes('Low fill rate'))).toBe(true);
    expect(report.recommendations.some((r) => r.includes('Low MRC viewability'))).toBe(true);
    expect(report.recommendations.some((r) => r.includes('Low eCPM'))).toBe(true);
    expect(report.recommendations.some((r) => r.includes('Top performer'))).toBe(true);
  });

  it('parses real HilltopAds, Adsterra, and semicolon-delimited Monetag exports without double-counting totals', () => {
    const hilltop = analyzeAdPerformanceCsv(
      'Date,Impressions,"Revenue, USD","CPM, USD"\n2026-12-25,339,0.03,0.0895\nTotal,339,0.03,0.0895'
    );
    expect(hilltop.detectedSource).toBe('hilltopads');
    expect(hilltop.skippedSummaryRows).toBe(1);
    expect(hilltop.rows).toHaveLength(1);
    expect(hilltop.totals.impressions).toBe(339);
    expect(hilltop.totals.revenue).toBeCloseTo(0.03, 4);

    const adsterra = analyzeAdPerformanceCsv(
      [
        'Date,Impressions,Clicks,CTR,CPM,Revenue',
        '2026/12/25,163,0,0%,$0.154,$0.03',
        '2026/12/24,496,2,0.403%,$0.17,$0.08',
      ].join('\n')
    );
    expect(adsterra.detectedSource).toBe('adsterra');
    expect(adsterra.rows).toHaveLength(2);
    expect(adsterra.totals.impressions).toBe(659);
    expect(adsterra.totals.clicks).toBe(2);
    expect(adsterra.totals.revenue).toBeCloseTo(0.11, 3);

    const monetag = analyzeAdPerformanceCsv(
      [
        'Date;Impressions;Profit;CPM',
        '2026-12-25;242;0.075;0.308',
        '2026-12-24;1059;0.268;0.253',
        ';1301;0.343;0.264',
      ].join('\n')
    );
    expect(monetag.detectedSource).toBe('monetag');
    expect(monetag.delimiter).toBe(';');
    expect(monetag.skippedSummaryRows).toBe(1);
    expect(monetag.rows).toHaveLength(2);
    expect(monetag.totals.impressions).toBe(1301);
    expect(monetag.totals.revenue).toBeCloseTo(0.343, 3);
  });

  it('compares multiple ad networks head to head and computes exact CPM multipliers', () => {
    const comparison = compareAdNetworkReports([
      {
        name: 'Monetag',
        report: analyzeAdPerformanceCsv('Date;Impressions;Profit;CPM\n2026-12-25;242;0.075;0.308'),
      },
      {
        name: 'Adsterra',
        report: analyzeAdPerformanceCsv('Date,Impressions,Clicks,CTR,CPM,Revenue\n2026/12/25,163,0,0%,$0.154,$0.03'),
      },
      {
        name: 'HilltopAds',
        report: analyzeAdPerformanceCsv('Date,Impressions,"Revenue, USD","CPM, USD"\n2026-12-25,339,0.03,0.0895\nTotal,339,0.03,0.0895'),
      },
    ]);

    expect(comparison.rows).toHaveLength(3);
    expect(comparison.rows[0].networkName).toBe('Monetag');
    expect(comparison.rows[0].isWinner).toBe(true);
    expect(comparison.rows[0].cpmRatioVsLowest).toBeGreaterThan(3.4);
    expect(comparison.totalImpressions).toBe(744);
    expect(comparison.totalRevenue).toBeCloseTo(0.135, 3);
    expect(comparison.insight).toContain('Monetag led at');
  });

  it('defaults to Monetag + Adsterra + HilltopAds zones/fallback mode with popunders, nap5k In-Page, and Direct Tag paused', () => {
    const defaults = getAdSenseConfig();
    expect(defaults.monetagEnabled).toBe(true);
    expect(defaults.monetagVignettesEnabled).toBe(true);
    expect(defaults.monetagMultitagEnabled).toBe(true);
    expect(defaults.monetagInPageEnabled).toBe(false);
    expect(defaults.monetagDirectTagEnabled).toBe(false);
    expect(defaults.monetagVignetteInitialDelaySec).toBe(3);
    expect(defaults.monetagVignetteOrganicDelaySec).toBe(5);
    expect(defaults.monetagVignetteCooldownSec).toBe(45);
    expect(defaults.monetagInPageRotationSec).toBe(60);
    expect(defaults.adsterraEnabled).toBe(true);
    expect(defaults.hilltopAdsEnabled).toBe(true);
    expect(defaults.hilltopPopEnabled).toBe(false);
    expect(defaults.sponsorFallbackEnabled).toBe(false);
    expect(defaults.geoDeviceSofteningEnabled).toBe(false);
    expect(defaults.interstitialEnabled).toBe(true);
    expect(defaults.interstitialNavInterval).toBe(1);
    expect(defaults.interstitialCooldownSec).toBe(30);

    localStorage.setItem(
      'predictpro_adsense_config_v1',
      JSON.stringify({
        configVersion: 8,
        monetagVignetteInitialDelaySec: -10,
        monetagVignetteOrganicDelaySec: 999,
        monetagVignetteCooldownSec: 5,
        monetagInPageRotationSec: 1200,
        interstitialNavInterval: 0,
        interstitialCooldownSec: 5,
      })
    );
    const clamped = getAdSenseConfig();
    expect(clamped.monetagVignetteInitialDelaySec).toBe(0);
    expect(clamped.monetagVignetteOrganicDelaySec).toBe(300);
    expect(clamped.monetagVignetteCooldownSec).toBe(30);
    expect(clamped.monetagInPageRotationSec).toBe(600);
    expect(clamped.interstitialNavInterval).toBe(1);
    expect(clamped.interstitialCooldownSec).toBe(15);
  });

  it('handles empty or header-only CSV inputs gracefully with warnings', () => {
    const empty = analyzeAdPerformanceCsv('');
    expect(empty.rows).toHaveLength(0);
    expect(empty.warnings.length).toBeGreaterThan(0);

    const headerOnly = analyzeAdPerformanceCsv('Zone,Impressions,Revenue');
    expect(headerOnly.rows).toHaveLength(0);
    expect(headerOnly.warnings[0]).toContain('at least one data row');
  });

  it('pauses all third-party ad tags and banners when AdSense Review Mode is enabled', async () => {
    expect(getAdSenseConfig().adsenseReviewMode).toBe(false);
    saveAdSenseConfig({ adsterraEnabled: true, hilltopAdsEnabled: true, monetagInPageEnabled: true });

    const { rerender } = render(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
        <AdBannerSidebar />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).not.toBeNull();
    });

    saveAdSenseConfig({ adsenseReviewMode: true });
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <MonetagMultitag />
        <AdBannerSidebar />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.getElementById(MONETAG_TAG_12512790_SCRIPT_ID)).toBeNull();
      expect(document.getElementById(ADSTERRA_SOCIAL_BAR_SCRIPT_ID)).toBeNull();
      expect(document.getElementById('predictpro-hilltop-zone-1')).toBeNull();
      expect(document.querySelector('[data-ad-placement="sidebar"]')).toBeNull();
    });
  });

  it('renders house-promo Telegram and Sponsorship fallback on unfilled slots when sponsorFallbackEnabled is on', async () => {
    vi.spyOn(adsterraService, 'mountAdsterraBannerFrame').mockResolvedValue('unfilled');
    saveAdSenseConfig({ adsterraEnabled: true, sponsorFallbackEnabled: true });

    const { container } = render(
      <MemoryRouter>
        <AdBannerSidebar />
      </MemoryRouter>
    );

    await waitFor(() => {
      const card = container.querySelector('[data-ad-network="house-promo"]');
      expect(card).not.toBeNull();
      const telegramLink = card?.querySelector('a[href*="t.me/predictproAi"]');
      expect(telegramLink?.getAttribute('href')).toContain('utm_medium=house_promo');
      const sponsorLink = card?.querySelector('a[href="/contact?subject=Sponsorship"]');
      expect(sponsorLink).not.toBeNull();
    });
  });

  it('applies geo-aware and device-aware softening rules without breaking desktop non-organic defaults', () => {
    expect(shouldSoftenIntrusiveAds({ pageviews: 1, isOrganicSession: false, isMobile: false, isTierOne: false })).toBe(false);
    expect(shouldSoftenIntrusiveAds({ pageviews: 1, isOrganicSession: true })).toBe(true);
    expect(shouldSoftenIntrusiveAds({ pageviews: 2, isOrganicSession: true, isMobile: true })).toBe(true);
    expect(shouldSoftenIntrusiveAds({ pageviews: 1, isOrganicSession: false, isMobile: true, isTierOne: true })).toBe(true);
    expect(
      shouldSoftenIntrusiveAds({
        pageviews: 1,
        isOrganicSession: false,
        isMobile: true,
        isTierOne: true,
        geoDeviceSofteningEnabled: false,
      })
    ).toBe(false);
  });

  it('aggregates zero-PII per-slot ad telemetry counters on the server store', () => {
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const sidebarKey = `sb_${uniqueSuffix}`;
    const nativeKey = `nf_${uniqueSuffix}`;

    recordPrivacyAnalyticsEvent('ad_requested', { category: sidebarKey, email: 'user@example.com' }, 'caller1');
    recordPrivacyAnalyticsEvent('ad_filled', { category: sidebarKey }, 'caller1');
    recordPrivacyAnalyticsEvent('ad_viewable', { category: sidebarKey }, 'caller1');
    recordPrivacyAnalyticsEvent('ad_unfilled', { category: nativeKey }, 'caller1');
    recordPrivacyAnalyticsEvent('ad_fallback', { category: nativeKey }, 'caller1');

    const summary = getPrivacyAnalyticsSummary();
    expect(summary.adSlots[sidebarKey]).toEqual({
      requested: 1,
      filled: 1,
      unfilled: 0,
      fallback: 0,
      viewable: 1,
    });
    expect(summary.adSlots[nativeKey]).toEqual({
      requested: 0,
      filled: 0,
      unfilled: 1,
      fallback: 1,
      viewable: 0,
    });
    expect(JSON.stringify(summary)).not.toContain('user@example.com');
  });

  it('renders AdminRevenueTab ad controls, site-wide telemetry section, and interactive CSV analyzer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          summary: {
            totals: {
              homepage_view: 10,
              match_centre_view: 5,
              team_profile_view: 0,
              player_profile_view: 0,
              competition_view: 0,
              article_view: 0,
              beyond_scoreline_view: 0,
              search_query: 0,
              favourite_add: 0,
              pwa_prompt_shown: 0,
              pwa_install_accepted: 0,
              ad_requested: 20,
              ad_filled: 16,
              ad_unfilled: 4,
              ad_fallback: 2,
              ad_viewable: 12,
            },
            totalEvents: 69,
            dailyCounts: {},
            topCategories: {},
            adSlots: {
              sidebar_300x250: { requested: 20, filled: 16, unfilled: 4, fallback: 2, viewable: 12 },
            },
            lastUpdated: new Date().toISOString(),
          },
        }),
      })
    );

    const { getByLabelText, getByRole, getByTestId, findAllByText } = render(
      <MemoryRouter>
        <AdminRevenueTab
          stats={{ mrr: 0, totalRevenue: 0, activeUsers: 0, totalTransactions: 0 }}
          dailyData={[]}
          planBreakdown={[]}
          fetching={false}
        />
      </MemoryRouter>
    );

    expect(getByTestId('admin-ad-controls-card')).toBeTruthy();
    expect(getByTestId('admin-ad-csv-analyzer')).toBeTruthy();
    expect((await findAllByText('80.0%')).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(getByLabelText('Toggle AdSense Review Mode'));
    expect(getAdSenseConfig().adsenseReviewMode).toBe(true);

    const textarea = getByLabelText('Paste ad network CSV');
    fireEvent.change(textarea, {
      target: {
        value: 'Zone,Impressions,Revenue\nSidebar 300x250,4000,$3.20',
      },
    });
    fireEvent.click(getByRole('button', { name: 'Analyze CSV' }));

    expect((await findAllByText('$0.80')).length).toBeGreaterThanOrEqual(1);
  });
});
