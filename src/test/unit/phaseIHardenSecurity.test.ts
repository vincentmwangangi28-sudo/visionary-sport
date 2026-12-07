import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { verifyCronOrAdminHeaders, SOLE_ADMIN_EMAIL_LOWER } from '@/server/cronAuthGuard';
import { getCustomApiKey, saveCustomApiKey } from '@/services/realtimeFootball';
import { getSportmonksApiKey, saveSportmonksApiKey } from '@/services/sportmonksFootball';
import { getFreeFootballApiKey, saveFreeFootballApiKey } from '@/services/freeFootballApi';
import { getSportscoreApiKey, saveSportscoreApiKey } from '@/services/sportscoreFootball';
import { getApiFootballApiKey, saveApiFootballApiKey } from '@/services/apiFootballHighlights';
import { checkSportmonksEnvDiagnostic } from '@/hooks/useFootballData';
import settleHandler from '../../../api/settle-results-cron';
import weeklyCalibrationHandler from '../../../api/weekly-calibration-cron';
import syncFixturesHandler from '../../../api/sync-live-fixtures-cron';
import telegramBroadcastHandler from '../../../api/telegram-broadcast';

describe('Phase I Security Hardening & Query Correctness', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    localStorage.clear();
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('rejects anonymous requests and accepts valid CRON_SECRET on verifyCronOrAdminHeaders', async () => {
    process.env.CRON_SECRET = 'phase-i-test-secret';

    const anonResult = await verifyCronOrAdminHeaders({});
    expect(anonResult.authorized).toBe(false);
    expect(anonResult.status).toBe(401);

    const wrongSecretResult = await verifyCronOrAdminHeaders({ 'x-cron-secret': 'wrong-secret' });
    expect(wrongSecretResult.authorized).toBe(false);
    expect(wrongSecretResult.status).toBe(401);

    const headerSecretResult = await verifyCronOrAdminHeaders({ 'x-cron-secret': 'phase-i-test-secret' });
    expect(headerSecretResult.authorized).toBe(true);
    expect(headerSecretResult.actor).toBe('cron_secret');
    expect(headerSecretResult.status).toBe(200);

    const bearerSecretResult = await verifyCronOrAdminHeaders({
      authorization: 'Bearer phase-i-test-secret',
    });
    expect(bearerSecretResult.authorized).toBe(true);
    expect(bearerSecretResult.status).toBe(200);
  });

  it('allows only the sole administrator email when verifying Supabase JWTs', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.VITE_SUPABASE_ANON_KEY = 'anon-public-key';

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ email: 'other-user@example.com' }), { status: 200 })
    );
    const nonAdmin = await verifyCronOrAdminHeaders({ authorization: 'Bearer user-jwt' });
    expect(nonAdmin.authorized).toBe(false);
    expect(nonAdmin.status).toBe(403);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ email: SOLE_ADMIN_EMAIL_LOWER }), { status: 200 })
    );
    const soleAdmin = await verifyCronOrAdminHeaders({ authorization: 'Bearer admin-jwt' });
    expect(soleAdmin.authorized).toBe(true);
    expect(soleAdmin.status).toBe(200);
    expect(soleAdmin.actor).toBe(SOLE_ADMIN_EMAIL_LOWER);
  });

  it('blocks unauthenticated invocation of cron and telegram API handlers (401)', async () => {
    process.env.CRON_SECRET = 'phase-i-test-secret';

    const resSettle = await settleHandler(new Request('https://predictpro.guru/api/settle-results-cron'));
    expect(resSettle.status).toBe(401);

    const resCalibration = await weeklyCalibrationHandler(new Request('https://predictpro.guru/api/weekly-calibration-cron'));
    expect(resCalibration.status).toBe(401);

    const resSync = await syncFixturesHandler(new Request('https://predictpro.guru/api/sync-live-fixtures-cron'));
    expect(resSync.status).toBe(401);

    const resTelegram = await telegramBroadcastHandler(
      new Request('https://predictpro.guru/api/telegram-broadcast', { method: 'POST', body: JSON.stringify({}) })
    );
    expect(resTelegram.status).toBe(401);
  });

  it('allows authenticated CRON_SECRET calls to settle-results-cron', async () => {
    process.env.CRON_SECRET = 'phase-i-test-secret';
    const res = await settleHandler(
      new Request('https://predictpro.guru/api/settle-results-cron', {
        headers: { 'x-cron-secret': 'phase-i-test-secret' },
      })
    );
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.success).toBe(true);
  });

  it('never exposes or stores external football provider API keys client-side', () => {
    saveCustomApiKey('api_football', 'secret-1');
    saveCustomApiKey('football_data', 'secret-2');
    saveCustomApiKey('rapidapi', 'secret-3');
    saveSportmonksApiKey('secret-4');
    saveFreeFootballApiKey('secret-5');
    saveSportscoreApiKey('secret-6');
    saveApiFootballApiKey('secret-7');

    expect(getCustomApiKey('api_football')).toBeNull();
    expect(getCustomApiKey('football_data')).toBeNull();
    expect(getCustomApiKey('rapidapi')).toBeNull();
    expect(getSportmonksApiKey()).toBeNull();
    expect(getFreeFootballApiKey()).toBe('');
    expect(getSportscoreApiKey()).toBe('');
    expect(getApiFootballApiKey()).toBe('');

    expect(localStorage.getItem('predictpro_api_football_key')).toBeNull();
    expect(localStorage.getItem('predictpro_football_data_key')).toBeNull();
    expect(localStorage.getItem('predictpro_rapidapi_key')).toBeNull();
    expect(localStorage.getItem('predictpro_sportmonks_key')).toBeNull();
    expect(localStorage.getItem('predictpro_free_football_key')).toBeNull();
    expect(localStorage.getItem('predictpro_sportscore_key')).toBeNull();

    const diag = checkSportmonksEnvDiagnostic();
    expect(diag.isConfigured).toBe(false);
    expect(diag.source).toBe('none');
    expect(diag.keyLength).toBe(0);
  });
});
