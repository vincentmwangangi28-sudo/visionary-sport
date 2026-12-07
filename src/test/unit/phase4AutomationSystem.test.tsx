import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock layout chrome for UI tests
vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar">Navbar</nav>,
}));
vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));

const mockUseAuth = vi.fn();
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

import {
  AUTOMATION_JOB_DEFINITIONS,
  classifyAutomationError,
  getAutomationEngine,
} from '@/server/automationEngine';
import {
  handleProtectedAutomationApiRequest,
  handleProtectedAutomationCronRequest,
} from '@/server/automationApiHandler';
import { resolveTrustedCorsOrigin, buildTrustedCorsHeaders } from '@/server/automationCors';
import AdminAutomation from '@/pages/AdminAutomation';

describe('PredictPro Phase 4 — Autonomous Operations, Cron Jobs & Admin Automation System', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete process.env.CRON_SECRET;
    delete process.env.GEMINI_API_KEY;
    delete process.env.ESPN_DAILY_BUDGET;
  });

  it('registers all 10 required Phase 4 automation jobs with unique IDs, schedules, and retry policies', () => {
    expect(AUTOMATION_JOB_DEFINITIONS).toHaveLength(10);
    const ids = new Set(AUTOMATION_JOB_DEFINITIONS.map((j) => j.id));
    expect(ids.size).toBe(10);

    for (const job of AUTOMATION_JOB_DEFINITIONS) {
      expect(job.id).toBeTruthy();
      expect(job.schedule).toBeTruthy();
      expect(job.endpoint).toContain('/api/automation-cron?job=');
      expect(job.maxRetries).toBeGreaterThanOrEqual(2);
      expect(job.baseBackoffMs).toBeGreaterThan(0);
    }
  });

  it('classifies auth failures as non-retryable and rate-limit/network failures as retryable', () => {
    const authRes = classifyAutomationError('HTTP 401 Unauthorized: invalid API key');
    expect(authRes.category).toBe('auth');
    expect(authRes.retryable).toBe(false);

    const validationRes = classifyAutomationError('Unknown job validation error');
    expect(validationRes.category).toBe('validation');
    expect(validationRes.retryable).toBe(false);

    const rateRes = classifyAutomationError('HTTP 429 rate limit exceeded');
    expect(rateRes.category).toBe('rate_limit');
    expect(rateRes.retryable).toBe(true);

    const netRes = classifyAutomationError('fetch timeout ECONNRESET');
    expect(netRes.category).toBe('network');
    expect(netRes.retryable).toBe(true);
  });

  it('enforces trusted-origin CORS without returning wildcard * on authenticated admin/cron routes', () => {
    expect(resolveTrustedCorsOrigin('https://www.predictpro.guru')).toBe('https://www.predictpro.guru');
    expect(resolveTrustedCorsOrigin('https://predictpro.onrender.com')).toBe('https://predictpro.onrender.com');
    expect(resolveTrustedCorsOrigin('http://localhost:3000')).toBe('http://localhost:3000');
    expect(resolveTrustedCorsOrigin('https://evil.attacker.example')).toBe('https://www.predictpro.guru');

    const headers = buildTrustedCorsHeaders('https://evil.attacker.example');
    expect(headers['Access-Control-Allow-Origin']).not.toBe('*');
    expect(headers['Access-Control-Allow-Origin']).toBe('https://www.predictpro.guru');
  });

  it('rejects unauthenticated requests to /api/automation and /api/automation-cron and authorizes valid CRON_SECRET', async () => {
    const anonOverview = await handleProtectedAutomationApiRequest({
      method: 'GET',
      headers: {},
      searchParams: new URLSearchParams('action=overview'),
    });
    expect(anonOverview.status).toBe(401);
    expect(anonOverview.body.success).toBe(false);

    const anonCron = await handleProtectedAutomationCronRequest({
      headers: {},
      searchParams: new URLSearchParams('job=system-health-check'),
    });
    expect(anonCron.status).toBe(401);
    expect(anonCron.body.success).toBe(false);

    process.env.CRON_SECRET = 'phase4-cron-test-secret';

    const badSecret = await handleProtectedAutomationCronRequest({
      headers: { 'x-cron-secret': 'wrong-secret' },
      searchParams: new URLSearchParams('job=system-health-check'),
    });
    expect(badSecret.status).toBe(401);

    const validOverview = await handleProtectedAutomationApiRequest({
      method: 'GET',
      headers: { 'x-cron-secret': 'phase4-cron-test-secret' },
      searchParams: new URLSearchParams('action=overview'),
    });
    expect(validOverview.status).toBe(200);
    expect(validOverview.body.success).toBe(true);

    const invalidJob = await handleProtectedAutomationCronRequest({
      headers: { 'x-cron-secret': 'phase4-cron-test-secret' },
      searchParams: new URLSearchParams('job=not-a-real-job'),
    });
    expect(invalidJob.status).toBe(400);
    expect(invalidJob.body.success).toBe(false);
  });

  it('parks Smart Live-Match Scheduler when 0 matches are live and compiles non-destructive audits + safe AI fallback', async () => {
    const engine = getAutomationEngine();

    // Stub fetch cleanly so test stays fast & offline-safe without external ESPN delays
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ events: [] }),
    }) as any;

    const smart = await engine.evaluateSmartLiveWindow();
    expect(smart.mode).toBe('parked_no_live_matches');
    expect(smart.activeLiveCount).toBe(0);
    expect(smart.recommendedPollIntervalMs).toBeGreaterThanOrEqual(15 * 60 * 1000);

    const liveRun = await engine.executeJob('live-match-updates', { trigger: 'scheduler' });
    expect(liveRun.status).toBe('skipped');

    const hb = await engine.recordSystemHeartbeat('unit_test');
    expect(['healthy', 'degraded', 'critical']).toContain(hb.overallStatus);
    expect(hb.backendAvailable).toBe(true);

    const dbAudit = await engine.runNonDestructiveDbAudit();
    expect(dbAudit.mode).toBe('read_only_non_destructive');
    expect(dbAudit.backupPlan.nonDestructivePolicy).toContain('never executes DROP, TRUNCATE, or DELETE');

    const dailyReport = engine.generateDailyAutomationReport();
    expect(dailyReport.reportDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // Without GEMINI_API_KEY, AI operational analysis falls back safely without modifying state
    delete process.env.GEMINI_API_KEY;
    const aiFallback = await engine.runSafeAiOperationalAnalysis('vincentmwangangi28@gmail.com');
    expect(aiFallback.available).toBe(false);
    expect(aiFallback.model).toBe('deterministic-ops-fallback');
    expect(aiFallback.guardrailNotice).toContain('never deletes records');
  });

  it('pauses non-forced jobs cleanly when provider daily budget limit is reached', async () => {
    const engine = getAutomationEngine();
    process.env.ESPN_DAILY_BUDGET = '2';
    engine.recordProviderUsage('espn_scoreboard', 5);

    expect(engine.isProviderBudgetExhausted('espn_scoreboard')).toBe(true);

    const log = await engine.executeJob('upcoming-fixtures', { trigger: 'scheduler', force: false });
    expect(log.status).toBe('paused_budget');
    expect(log.errorCategory).toBe('rate_limit');
  });

  it('blocks anonymous and non-Vincent users from /admin/automation and grants full access to Vincent Mwangangi', async () => {
    // 1. Anonymous user blocked
    mockUseAuth.mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    const qc1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc1}>
          <MemoryRouter>
            <AdminAutomation />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(screen.getByText('Automation Operations Terminal Locked')).toBeInTheDocument();

    // 2. Non-Vincent member blocked
    mockUseAuth.mockReturnValue({
      user: {
        id: 'member-1',
        email: 'member@example.com',
        user_metadata: { full_name: 'Member User' },
      },
      session: { access_token: 'member-token' },
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    const qc2 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc2}>
          <MemoryRouter>
            <AdminAutomation />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(screen.getAllByText('Automation Operations Terminal Locked').length).toBe(2);

    // 3. Sole Admin granted access & renders full overview
    const engine = getAutomationEngine();
    const snapshot = engine.getOverviewSnapshot();

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: snapshot }),
    }) as any;

    mockUseAuth.mockReturnValue({
      user: {
        id: 'vincent-admin',
        email: 'vincentmwangangi28@gmail.com',
        user_metadata: { full_name: 'Vincent Mwangangi' },
      },
      session: {
        access_token: 'vincent-live-jwt',
        user: { id: 'vincent-admin', email: 'vincentmwangangi28@gmail.com' },
      },
      loading: false,
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    });

    const qc3 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc3}>
          <MemoryRouter>
            <AdminAutomation />
          </MemoryRouter>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(await screen.findByText('Autonomous Operations & Cron Monitor')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Upcoming Fixtures Synchronization')).toBeInTheDocument();
    });
    expect(screen.getByText('Smart Live-Match Scheduler')).toBeInTheDocument();
    expect(screen.getByText('API Usage & Daily Cost Guardrails')).toBeInTheDocument();

    // Switch to Reports & Hosting tab and verify Render plan notes
    expect(snapshot.hostingAndScheduler.renderPlanNotice).toContain('Render Free Web Services');
    fireEvent.click(screen.getByRole('button', { name: /Daily Reports/i }));
    expect(await screen.findByText(/Render Plan & Sleep Policy:/i)).toBeInTheDocument();

    // Switch to AI Operations Assistant tab
    fireEvent.click(screen.getByRole('button', { name: /AI Operations Assistant/i }));
    expect(await screen.findByText('Safe Read-Only AI Operational Diagnostics')).toBeInTheDocument();
  });

  it('never intercepts or spoofs /api/automation, cron, or telegram routes on Render production hosts', async () => {
    const { initStaticHostApiBridge, resetStaticHostApiBridgeForTests } = await import(
      '@/lib/staticHostApiBridge'
    );

    const originalLocation = window.location;
    try {
      // Simulate Render production domain www.predictpro.guru
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: new URL('https://www.predictpro.guru/admin/automation'),
      });

      const backendFetch = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: false, error: 'Admin sign-in required' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })
      );
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        writable: true,
        value: backendFetch,
      });

      resetStaticHostApiBridgeForTests();
      initStaticHostApiBridge();

      const res = await window.fetch('/api/automation?action=overview', {
        headers: { Authorization: 'Bearer invalid-token' },
      });
      expect(backendFetch).toHaveBeenCalledTimes(1);
      expect(res.status).toBe(401);

      // Even on a static CDN domain, privileged/cron/telegram routes must bypass static fallback
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: new URL('https://predictpro.pages.dev/admin/automation'),
      });
      backendFetch.mockClear();

      resetStaticHostApiBridgeForTests();
      initStaticHostApiBridge();

      const cronRes = await window.fetch('/api/cron-status');
      const autoRes = await window.fetch('/api/automation?action=overview');
      expect(backendFetch).toHaveBeenCalledTimes(2);
      expect(cronRes.status).toBe(401);
      expect(autoRes.status).toBe(401);
    } finally {
      resetStaticHostApiBridgeForTests();
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        writable: true,
        value: originalFetch,
      });
    }
  });
});
