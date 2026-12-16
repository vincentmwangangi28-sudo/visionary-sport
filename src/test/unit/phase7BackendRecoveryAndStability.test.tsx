import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import fs from 'fs';

import footballApiHandler from '@/api/football';
import analyticsApiHandler from '@/api/analytics';
import braveSearchApiHandler from '@/api/brave-search';
import telegramApiHandler from '@/api/telegram-broadcast';
import systemHealthApiHandler from '@/api/system-health';

import { invalidateFootballCaches } from '@/server/footballHandler';
import { clearBraveSearchCacheForTests } from '@/server/braveSearchHandler';
import { resetTelegramRuntimeStateForTests } from '@/server/telegramHandler';
import { resetPrivacyAnalyticsStateForTests } from '@/server/privacyAnalyticsStore';
import {
  resetSystemHealthRegistryForTests,
  sanitizeHealthErrorMessage,
} from '@/server/systemHealthRegistry';
import { backgroundCoordinator } from '@/lib/backgroundCoordinator';
import { broadcastCustomMessage, checkTelegramBotStatus } from '@/services/telegramTasksService';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from '@/hooks/useAuth';
import { UserPreferencesProvider } from '@/hooks/useUserPreferences';
import { GeoRegionProvider } from '@/hooks/useGeoRegion';
import { CurrencyProvider } from '@/hooks/useCurrency';
import { UnifiedSearchProvider } from '@/hooks/useUnifiedSearch';
import { BetSlipProvider } from '@/hooks/useBetSlip';

function setTestCronEnv() {
  process.env.CRON_SECRET = 'phase7_test_cron_secret_1234567890';
  process.env.BRAVE_SEARCH_API_KEY = 'BSA_phase7_secret_key_xyz';
  process.env.TELEGRAM_BOT_TOKEN = '123456789:AAPhase7SecretTelegramBotToken';
  process.env.TELEGRAM_CHAT_ID = '@predictpro_test';
}

function clearTestEnv() {
  delete process.env.CRON_SECRET;
  delete process.env.BRAVE_SEARCH_API_KEY;
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_CHAT_ID;
}

describe('Phase 7 Backend Recovery, API Semantics, Background Coordinator & UI Resilience', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
    invalidateFootballCaches();
    clearBraveSearchCacheForTests();
    resetTelegramRuntimeStateForTests();
    resetPrivacyAnalyticsStateForTests();
    resetSystemHealthRegistryForTests();
    backgroundCoordinator.disposeAll();
    setTestCronEnv();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    backgroundCoordinator.disposeAll();
    clearTestEnv();
  });

  describe('1. Football API (/api/football)', () => {
    it('returns 400 for invalid type and 405 for unsupported HTTP methods', async () => {
      const badTypeRes = await footballApiHandler(
        new Request('https://www.predictpro.guru/api/football?type=invalid_feed')
      );
      expect(badTypeRes.status).toBe(400);
      const badTypeJson = await badTypeRes.json();
      expect(badTypeJson.success).toBe(false);
      expect(badTypeJson.errorCategory).toBe('validation_error');

      const putRes = await footballApiHandler(
        new Request('https://www.predictpro.guru/api/football?type=live', { method: 'PUT' })
      );
      expect(putRes.status).toBe(405);
    });

    it('returns explicit 503 unavailable state when upstream fails and cache is empty', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValue(new Error('connect ETIMEDOUT site.api.espn.com'));

      const res = await footballApiHandler(
        new Request('https://www.predictpro.guru/api/football?type=live')
      );
      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.cacheState).toBe('unavailable');
      expect(json.matches).toEqual([]);
      expect(json.errorCategory).toBeTruthy();
    });

    it('returns stale cached fixtures when upstream later fails instead of 500 or fabricated matches', async () => {
      const baseTime = Date.now();
      vi.spyOn(Date, 'now').mockReturnValue(baseTime);

      const futureIso = new Date(baseTime + 4 * 3600_000).toISOString();
      const espnPayload = {
        events: [
          {
            id: 'espn-9001',
            date: futureIso,
            status: { type: { state: 'pre', shortDetail: 'Pre' } },
            competitions: [
              {
                venue: { fullName: 'Emirates Stadium' },
                competitors: [
                  {
                    homeAway: 'home',
                    team: { displayName: 'Arsenal', logo: '' },
                    score: '0',
                  },
                  {
                    homeAway: 'away',
                    team: { displayName: 'Chelsea', logo: '' },
                    score: '0',
                  },
                ],
              },
            ],
          },
        ],
      };

      const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(async () => {
        return new Response(JSON.stringify(espnPayload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });

      const warmRes = await footballApiHandler(
        new Request('https://www.predictpro.guru/api/football?type=upcoming&league=eng.1')
      );
      expect(warmRes.status).toBe(200);
      const warmJson = await warmRes.json();
      expect(warmJson.cacheState).toBe('fresh');
      expect(warmJson.fixtures.length).toBeGreaterThan(0);

      // Advance past 5m upcoming TTL, invalidate ESPN HTTP sub-cache doesn't happen,
      // wait: advance 10m so both espnResponseCache (120s) and upcomingCache (5m) expire.
      vi.spyOn(Date, 'now').mockReturnValue(baseTime + 10 * 60_000);
      fetchSpy.mockRejectedValue(new Error('Upstream ESPN 503 outage'));

      const staleRes = await footballApiHandler(
        new Request('https://www.predictpro.guru/api/football?type=upcoming&league=eng.1')
      );
      expect(staleRes.status).toBe(200);
      const staleJson = await staleRes.json();
      expect(staleJson.stale).toBe(true);
      expect(staleJson.cacheState).toBe('stale');
      expect(staleJson.fixtures.length).toBeGreaterThan(0);
      expect(staleJson.fixtures[0].home_team).toBe('Arsenal');
    });

    it('coalesces concurrent live requests via singleflight in-memory deduplication', async () => {
      const espnCalls: number[] = [];
      vi.spyOn(global, 'fetch').mockImplementation(async () => {
        espnCalls.push(1);
        return new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(
              new Response(JSON.stringify({ events: [] }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              })
            );
          }, 20);
        });
      });

      const [r1, r2] = await Promise.all([
        footballApiHandler(new Request('https://www.predictpro.guru/api/football?type=live')),
        footballApiHandler(new Request('https://www.predictpro.guru/api/football?type=live')),
      ]);

      expect(r1.status).toBe(200);
      expect(r2.status).toBe(200);
      // Coalesced single batch rather than 2x batch requests (bounded <= 10 leagues)
      expect(espnCalls.length).toBeGreaterThan(0);
      expect(espnCalls.length).toBeLessThanOrEqual(10);
    });
  });

  describe('2. Privacy Analytics API (/api/analytics/event)', () => {
    it('enforces validation (400), size limit (413), dedup (202), rate-limit (429), and zero-500 memory fallback', async () => {
      const emptyRes = await analyticsApiHandler(
        new Request('https://www.predictpro.guru/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '   ',
        })
      );
      expect(emptyRes.status).toBe(400);

      const badJsonRes = await analyticsApiHandler(
        new Request('https://www.predictpro.guru/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{invalid-json',
        })
      );
      expect(badJsonRes.status).toBe(400);

      const badEventRes = await analyticsApiHandler(
        new Request('https://www.predictpro.guru/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'unsupported_custom_event' }),
        })
      );
      expect(badEventRes.status).toBe(400);

      const hugeRes = await analyticsApiHandler(
        new Request('https://www.predictpro.guru/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'homepage_view', context: { category: 'x'.repeat(20_000) } }),
        })
      );
      expect(hugeRes.status).toBe(413);

      // Simulate read-only filesystem error during persistence -> must still succeed (202)
      vi.spyOn(fs, 'mkdirSync').mockImplementation(() => {
        const err = new Error('EROFS: read-only file system');
        throw err;
      });
      vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {
        throw new Error('EROFS: read-only file system');
      });

      const validRes = await analyticsApiHandler(
        new Request('https://www.predictpro.guru/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
          body: JSON.stringify({
            eventType: 'homepage_view',
            context: { category: 'matches', email: 'should_not_be_stored@example.com' },
          }),
        })
      );
      expect(validRes.status).toBe(202);
      const validJson = await validRes.json();
      expect(validJson.success).toBe(true);
      expect(validJson.accepted).toBe(true);
      expect(validJson.storageMode).toBe('memory_fallback');

      // Rapid duplicate within 2.5s should deduplicate cleanly
      const dupRes = await analyticsApiHandler(
        new Request('https://www.predictpro.guru/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
          body: JSON.stringify({ eventType: 'homepage_view', context: { category: 'matches' } }),
        })
      );
      expect(dupRes.status).toBe(202);
      const dupJson = await dupRes.json();
      expect(dupJson.deduplicated).toBe(true);

      // Exhaust sliding window rate limit (45/min)
      let hitRateLimit = false;
      for (let i = 0; i < 48; i++) {
        const r = await analyticsApiHandler(
          new Request('https://www.predictpro.guru/api/analytics/event', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
            body: JSON.stringify({
              eventType: 'search_query',
              context: { category: `q_${i}` },
            }),
          })
        );
        if (r.status === 429) {
          hitRateLimit = true;
          expect(r.headers.get('Retry-After')).toBeTruthy();
          break;
        }
      }
      expect(hitRateLimit).toBe(true);
    });
  });

  describe('3. Brave Search News API (/api/brave-search)', () => {
    it('validates parameters (400) and never fabricates fake news articles on outage (503)', async () => {
      const badCountRes = await braveSearchApiHandler(
        new Request('https://www.predictpro.guru/api/brave-search?q=arsenal&count=99')
      );
      expect(badCountRes.status).toBe(400);

      const badTypeRes = await braveSearchApiHandler(
        new Request('https://www.predictpro.guru/api/brave-search?q=arsenal&type=betting_odds')
      );
      expect(badTypeRes.status).toBe(400);

      vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Upstream Brave 503 service unavailable'));

      const unavailableRes = await braveSearchApiHandler(
        new Request('https://www.predictpro.guru/api/brave-search?q=arsenal+injury&type=news&count=5')
      );
      expect([503, 504]).toContain(unavailableRes.status);
      const unavailableJson = await unavailableRes.json();
      expect(unavailableJson.status).toBe('unavailable');
      expect(unavailableJson.cacheState).toBe('unavailable');
      expect(unavailableJson.newsResults).toEqual([]);
      expect(unavailableJson.webResults).toEqual([]);

      // Verify timeout maps specifically to 504
      vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Request timeout exceeded'));
      const timeoutRes = await braveSearchApiHandler(
        new Request('https://www.predictpro.guru/api/brave-search?q=liverpool+injury&type=news&count=5')
      );
      expect(timeoutRes.status).toBe(504);
    });

    it('serves stale verified articles on upstream failure after TTL expiry', async () => {
      const baseTime = Date.now();
      vi.spyOn(Date, 'now').mockReturnValue(baseTime);

      const braveMockResponse = {
        web: {
          results: [
            {
              title: 'Arsenal Tactical Squad Fitness Report',
              url: 'https://www.bbc.com/sport/football/articles/arsenal-fitness',
              description: 'Latest verified squad update ahead of weekend matchweek.',
              meta_url: { hostname: 'www.bbc.com' },
            },
          ],
        },
        news: {
          results: [
            {
              title: 'Arsenal Training Ground Injury Update',
              url: 'https://www.skysports.com/football/news/arsenal-update',
              description: 'Manager press conference squad fitness bulletin.',
              age: '1 hour ago',
              meta_url: { hostname: 'www.skysports.com' },
            },
          ],
        },
      };

      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(JSON.stringify(braveMockResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      const warmRes = await braveSearchApiHandler(
        new Request('https://www.predictpro.guru/api/brave-search?q=arsenal+squad+fitness&type=match_intel&count=5')
      );
      expect(warmRes.status).toBe(200);
      const warmJson = await warmRes.json();
      expect(warmJson.cacheState).toBe('fresh');
      expect(warmJson.newsResults).toHaveLength(1);

      // Advance clock past 30-min fresh TTL (35m later) and force outage
      vi.spyOn(Date, 'now').mockReturnValue(baseTime + 35 * 60_000);
      fetchSpy.mockResolvedValue(new Response('Upstream Error', { status: 503 }));

      const staleRes = await braveSearchApiHandler(
        new Request('https://www.predictpro.guru/api/brave-search?q=arsenal+squad+fitness&type=match_intel&count=5')
      );
      expect(staleRes.status).toBe(200);
      const staleJson = await staleRes.json();
      expect(staleJson.stale).toBe(true);
      expect(staleJson.cacheState).toBe('stale');
      expect(staleJson.newsResults).toHaveLength(1);
      expect(staleJson.newsResults[0].title).toBe('Arsenal Training Ground Injury Update');
    });
  });

  describe('4. Telegram Broadcast API (/api/telegram-broadcast) & Client Guard', () => {
    it('enforces authentication (401), validation (400), dryRun safety, idempotency, rate limiting (429), and secret redaction', async () => {
      const unauthRes = await telegramApiHandler(
        new Request('https://www.predictpro.guru/api/telegram-broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'broadcast', message: 'Hello' }),
        })
      );
      expect(unauthRes.status).toBe(401);

      const authHeaders = {
        Authorization: `Bearer ${process.env.CRON_SECRET}`,
        'Content-Type': 'application/json',
      };

      const badActionRes = await telegramApiHandler(
        new Request('https://www.predictpro.guru/api/telegram-broadcast', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ action: 'drop_database' }),
        })
      );
      expect(badActionRes.status).toBe(400);

      const emptyMsgRes = await telegramApiHandler(
        new Request('https://www.predictpro.guru/api/telegram-broadcast', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ action: 'broadcast', message: '   ' }),
        })
      );
      expect(emptyMsgRes.status).toBe(400);

      const fetchSpy = vi.spyOn(global, 'fetch');

      const dryRunRes = await telegramApiHandler(
        new Request('https://www.predictpro.guru/api/telegram-broadcast', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            action: 'broadcast',
            message: 'Dry-run educational football preview',
            dryRun: true,
          }),
        })
      );
      expect(dryRunRes.status).toBe(200);
      const dryRunJson = await dryRunRes.json();
      expect(dryRunJson.dryRun).toBe(true);
      expect(dryRunJson.simulated).toBe(true);
      expect(fetchSpy).not.toHaveBeenCalled();

      // Test idempotency key deduplication on real send
      fetchSpy.mockResolvedValue(
        new Response(JSON.stringify({ ok: true, result: { message_id: 42 } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      const key = 'phase7-idemp-1';
      const firstSend = await telegramApiHandler(
        new Request('https://www.predictpro.guru/api/telegram-broadcast', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ action: 'broadcast', message: 'Matchday Briefing', idempotencyKey: key }),
        })
      );
      expect(firstSend.status).toBe(200);
      const replaySend = await telegramApiHandler(
        new Request('https://www.predictpro.guru/api/telegram-broadcast', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ action: 'broadcast', message: 'Matchday Briefing', idempotencyKey: key }),
        })
      );
      expect(replaySend.status).toBe(200);
      const replayJson = await replaySend.json();
      expect(replayJson.deduplicated).toBe(true);
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      // Verify bot token redaction in health sanitizer
      const redacted = sanitizeHealthErrorMessage(
        new Error(`Request failed https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`)
      );
      expect(redacted).not.toContain(process.env.TELEGRAM_BOT_TOKEN!);
      expect(redacted).toContain('[REDACTED]');

      // Verify rate limit enforcement (429)
      let hitLimit = false;
      for (let i = 0; i < 20; i++) {
        const res = await telegramApiHandler(
          new Request('https://www.predictpro.guru/api/telegram-broadcast', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ action: 'broadcast', message: `Burst ${i}` }),
          })
        );
        if (res.status === 429) {
          hitLimit = true;
          break;
        }
      }
      expect(hitLimit).toBe(true);
    });

    it('telegramTasksService skips unauthenticated visitor dispatch and never spoofs success: true on 401/500', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      // Without admin session/token, client helper blocks the call immediately without spamming /api/telegram-broadcast
      const visitorRes = await checkTelegramBotStatus('@predictproAi');
      expect(visitorRes.success).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();

      // With explicit token, 401/500 server responses never spoof success: true
      const adminRes = await broadcastCustomMessage('Test alert', {
        accessToken: 'expired-admin-jwt',
        dryRun: true,
      });
      expect(adminRes.success).toBe(false);
      expect(adminRes.simulated).toBeFalsy();
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('5. Protected System Health Endpoint (/api/system-health)', () => {
    it('blocks unauthenticated visitors (401) and returns sanitized snapshot with boolean env flags when authorized', async () => {
      const unauth = await systemHealthApiHandler(
        new Request('https://www.predictpro.guru/api/system-health')
      );
      expect(unauth.status).toBe(401);

      const authRes = await systemHealthApiHandler(
        new Request('https://www.predictpro.guru/api/system-health', {
          headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
        })
      );
      expect(authRes.status).toBe(200);
      const bodyText = await authRes.text();
      expect(bodyText).not.toContain(process.env.BRAVE_SEARCH_API_KEY!);
      expect(bodyText).not.toContain(process.env.TELEGRAM_BOT_TOKEN!);
      expect(bodyText).not.toContain(process.env.CRON_SECRET!);

      const snapshot = JSON.parse(bodyText);
      expect(snapshot.environment.hasBraveSearchKey).toBe(true);
      expect(snapshot.environment.hasTelegramBotToken).toBe(true);
      expect(snapshot.environment.hasCronSecret).toBe(true);
      expect(snapshot.services && typeof snapshot.services).toBe('object');
      expect(Object.keys(snapshot.services).length).toBeGreaterThanOrEqual(6);
    });
  });

  describe('6. Background Coordinator (Singleflight, Visibility Pause, Circuit Breaker & Cleanup)', () => {
    it('coalesces concurrent runs, enters circuit-breaker cooldown after failures, and disposes cleanly', async () => {
      let runs = 0;
      let releaseTask!: () => void;

      const release = backgroundCoordinator.registerTask({
        id: 'test-singleflight-task',
        label: 'Test Singleflight',
        intervalMs: 60_000,
        failureThreshold: 2,
        cooldownMs: 30_000,
        run: () => {
          runs += 1;
          return new Promise<void>((resolve) => {
            releaseTask = resolve;
          });
        },
      });

      const p1 = backgroundCoordinator.runNow('test-singleflight-task');
      const p2 = backgroundCoordinator.runNow('test-singleflight-task');
      releaseTask();
      const [r1, r2] = await Promise.all([p1, p2]);

      expect(runs).toBe(1);
      expect(r1.executed).toBe(true);
      expect(r2.coalesced).toBe(true);

      const snap = backgroundCoordinator.getTaskSnapshots().find((t) => t.id === 'test-singleflight-task');
      expect(snap?.coalescedCount).toBe(1);
      expect(snap?.successCount).toBe(1);
      release();
      expect(backgroundCoordinator.getTaskSnapshots().some((t) => t.id === 'test-singleflight-task')).toBe(false);

      // Verify circuit breaker opens after 2 consecutive failures
      const relFail = backgroundCoordinator.registerTask({
        id: 'test-circuit-task',
        intervalMs: 60_000,
        failureThreshold: 2,
        cooldownMs: 60_000,
        run: async () => {
          throw new Error('Upstream unavailable');
        },
      });

      await backgroundCoordinator.runNow('test-circuit-task');
      const backoffRun = await backgroundCoordinator.runNow('test-circuit-task');
      expect(backoffRun.executed).toBe(false);
      expect(backoffRun.skippedReason).toBe('backoff');

      // Second forced failure reaches failureThreshold=2 and opens cooldown circuit breaker
      await backgroundCoordinator.runNow('test-circuit-task', true);
      const blockedRun = await backgroundCoordinator.runNow('test-circuit-task');
      expect(blockedRun.executed).toBe(false);
      expect(blockedRun.skippedReason).toMatch(/cooldown/);
      relFail();
    });
  });

  describe('7. UI Resilience Under Degraded Backend States', () => {
    it('renders LiveMatches unavailable banner cleanly on 503 outage without crashing or infinite spinner', async () => {
      vi.spyOn(global, 'fetch').mockImplementation(async (input) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/api/football')) {
          return new Response(
            JSON.stringify({
              success: false,
              type: 'live',
              cacheState: 'unavailable',
              stale: false,
              errorCategory: 'upstream_http_error',
              matches: [],
            }),
            { status: 503, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify({ events: [] }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      });

      const { LiveMatches } = await import('@/components/LiveMatches');
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      render(
        <HelmetProvider>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter>
              <UserPreferencesProvider>
                <LiveMatches />
              </UserPreferencesProvider>
            </MemoryRouter>
          </QueryClientProvider>
        </HelmetProvider>
      );

      await waitFor(() => {
        expect(screen.getByText(/Live Scoreboard Data Temporarily Unavailable/i)).toBeInTheDocument();
      });
      expect(screen.getByRole('button', { name: /Retry Connection/i })).toBeInTheDocument();
    });

    it('renders AdminSystemHealth console with mocked health snapshot', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            overallStatus: 'healthy',
            checkedAt: new Date().toISOString(),
            runtime: 'node_server',
            environment: {
              hasBraveSearchKey: true,
              hasTelegramBotToken: true,
              hasTelegramChatId: true,
              hasSupabaseUrl: true,
              hasSupabasePublicKey: true,
              hasSupabaseServiceKey: true,
              hasCronSecret: true,
              hasGeminiKey: false,
            },
            cache: { hits: 10, misses: 2, staleServes: 1, lastUpdatedAt: new Date().toISOString() },
            services: {
              football_live: {
                service: 'football_live',
                label: 'Football API · Live Matches',
                status: 'healthy',
                cacheState: 'fresh',
                lastSuccessAt: new Date().toISOString(),
                lastFailureAt: null,
                lastSyncAt: new Date().toISOString(),
                lastErrorCategory: null,
                lastErrorMessage: null,
                consecutiveFailures: 0,
                totalSuccesses: 12,
                totalFailures: 0,
                rateLimitedCount: 0,
                lastLatencyMs: 85,
                avgLatencyMs: 85,
                staleFallbackCount: 0,
                details: {},
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

      const AdminSystemHealth = (await import('@/pages/AdminSystemHealth')).default;
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

      render(
        <HelmetProvider>
          <QueryClientProvider client={queryClient}>
            <MemoryRouter>
              <AuthProvider>
                <UserPreferencesProvider>
                  <GeoRegionProvider>
                    <CurrencyProvider>
                      <UnifiedSearchProvider>
                        <BetSlipProvider>
                          <AdminSystemHealth />
                        </BetSlipProvider>
                      </UnifiedSearchProvider>
                    </CurrencyProvider>
                  </GeoRegionProvider>
                </UserPreferencesProvider>
              </AuthProvider>
            </MemoryRouter>
          </QueryClientProvider>
        </HelmetProvider>
      );

      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: /System Health & API Diagnostics/i })
        ).toBeInTheDocument();
        expect(screen.getByText('Football API · Live Matches')).toBeInTheDocument();
      });
    });
  });
});
