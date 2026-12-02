import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  CANONICAL_ORIGIN,
  REFERRED_BY_STORAGE_KEY,
  REF_CODE_STORAGE_KEY,
  buildCanonicalShareUrl,
  getOrCreateReferralCode,
  getStoredReferredBy,
  resolveLeagueHub,
} from '@/utils/referralLinks';

describe('Traffic Growth, Viral Referral Attribution & Canonical Share Links', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('builds canonical https://www.predictpro.guru share URLs with auto-attached ?ref= code', () => {
    window.localStorage.setItem(REF_CODE_STORAGE_KEY, 'PP-TEST88');
    const url = buildCanonicalShareUrl('/predict/arsenal-vs-chelsea', { slip: 'abc123' });
    expect(url.startsWith(`${CANONICAL_ORIGIN}/predict/arsenal-vs-chelsea?`)).toBe(true);
    expect(url).toContain('slip=abc123');
    expect(url).toContain('ref=PP-TEST88');
  });

  it('persists a generated personal referral code when none exists yet', () => {
    const code = getOrCreateReferralCode();
    expect(code).toMatch(/^PP-[A-Z0-9]{4,}/);
    expect(window.localStorage.getItem(REF_CODE_STORAGE_KEY)).toBe(code);
  });

  it('reads stored ?ref= referrer attribution cleanly and forwards it in FirstVisitSignupModal and Auth', () => {
    window.localStorage.setItem(REFERRED_BY_STORAGE_KEY, ' pp-friend1 ');
    expect(getStoredReferredBy()).toBe('PP-FRIEND1');

    const modalSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/FirstVisitSignupModal.tsx'),
      'utf-8'
    );
    expect(modalSrc).toContain('getStoredReferredBy()');
    expect(modalSrc).toContain('referral_code: referredBy');

    const authSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/Auth.tsx'),
      'utf-8'
    );
    expect(authSrc).toContain('getStoredReferredBy()');
  });

  it('maps match competitions to dedicated SEO league prediction hubs', () => {
    expect(resolveLeagueHub('Premier League').path).toBe('/premier-league-predictions');
    expect(resolveLeagueHub('UEFA Champions League').path).toBe('/champions-league-predictions');
    expect(resolveLeagueHub('Kenya Premier League').path).toBe('/kpl-predictions');
    expect(resolveLeagueHub('Unknown Friendly Cup').path).toBe('/best-bets');
  });

  it('ensures viral share components do not hardcode non-canonical https://predictpro.guru URLs', () => {
    const files = [
      'src/components/SharePrediction.tsx',
      'src/components/ViralSlipShareCard.tsx',
      'src/components/ReferralCard.tsx',
      'src/components/AccaOptimizerPanel.tsx',
      'src/pages/ViralReferralHubPage.tsx',
      'src/pages/BestBets.tsx',
      'src/pages/MatchPrediction.tsx',
    ];
    for (const rel of files) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf-8');
      expect(content).not.toMatch(/https:\/\/predictpro\.guru\b/);
    }
  });
});
