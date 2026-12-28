import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  NEW_VISITOR_POPUP_DELAY_MS,
  NEW_VISITOR_SNOOZE_HOURS,
  NEW_VISITOR_AD_SUPPORT_SNOOZE_HOURS,
  NEW_VISITOR_DISMISSED_UNTIL_KEY,
  NEW_VISITOR_STARTED_AT_KEY,
  NEW_VISITOR_COMPLETED_KEY,
  NewVisitorWelcomeModal,
  isNewVisitorExcludedRoute,
  isNewVisitorPromptSnoozed,
  readNewVisitorElapsedMs,
  snoozeNewVisitorPrompt,
} from '@/components/NewVisitorWelcomeModal';
import {
  MONETAG_VIGNETTE_12557973_SCRIPT_ID,
  MONETAG_VIGNETTE_12557974_SCRIPT_ID,
  MONETAG_VIGNETTE_12557975_SCRIPT_ID,
  MONETAG_MULTITAG_SCRIPT_ID,
  triggerMonetagSupportAd,
  unmountMonetagMultitag,
} from '@/services/monetagService';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: null, loading: false }),
  hasKnownAccountOnDevice: () => false,
}));

vi.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({ isAdFree: false, isPremium: false }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('NewVisitorWelcomeModal (1-minute guest prompt)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    unmountMonetagMultitag();
  });

  afterEach(() => {
    cleanup();
    unmountMonetagMultitag();
    vi.restoreAllMocks();
  });

  it('uses a 1-minute delay, tracks continuous elapsed time, and enforces snooze/completion', () => {
    expect(NEW_VISITOR_POPUP_DELAY_MS).toBe(60_000);
    const t0 = 1_700_000_000_000;
    expect(readNewVisitorElapsedMs(t0)).toBe(0);
    expect(localStorage.getItem(NEW_VISITOR_STARTED_AT_KEY)).toBe(String(t0));
    expect(readNewVisitorElapsedMs(t0 + 45_000)).toBe(45_000);
    expect(readNewVisitorElapsedMs(t0 + 60_000)).toBe(60_000);

    expect(isNewVisitorPromptSnoozed(t0)).toBe(false);
    snoozeNewVisitorPrompt(NEW_VISITOR_SNOOZE_HOURS, t0);
    expect(isNewVisitorPromptSnoozed(t0 + 3_600_000)).toBe(true);
    expect(isNewVisitorPromptSnoozed(t0 + NEW_VISITOR_SNOOZE_HOURS * 3_600_000 + 1)).toBe(false);
    expect(localStorage.getItem(NEW_VISITOR_DISMISSED_UNTIL_KEY)).toBeNull();

    localStorage.setItem(NEW_VISITOR_COMPLETED_KEY, 'true');
    expect(isNewVisitorPromptSnoozed(t0)).toBe(true);
  });

  it('excludes private, auth, admin, and policy pages while covering public routes', () => {
    expect(isNewVisitorExcludedRoute('/admin')).toBe(true);
    expect(isNewVisitorExcludedRoute('/auth')).toBe(true);
    expect(isNewVisitorExcludedRoute('/dashboard')).toBe(true);
    expect(isNewVisitorExcludedRoute('/privacy')).toBe(true);
    expect(isNewVisitorExcludedRoute('/terms')).toBe(true);
    expect(isNewVisitorExcludedRoute('/')).toBe(false);
    expect(isNewVisitorExcludedRoute('/live')).toBe(false);
    expect(isNewVisitorExcludedRoute('/football-explorer')).toBe(false);
    expect(isNewVisitorExcludedRoute('/predict/arsenal-vs-chelsea')).toBe(false);
  });

  it('renders working actions for account creation, Monetag sponsor ad support, and exploration links', () => {
    const signupListener = vi.fn();
    window.addEventListener('open-first-visit-signup', signupListener);

    try {
      const { unmount } = render(
        <MemoryRouter initialEntries={['/']}>
          <NewVisitorWelcomeModal initialOpen />
        </MemoryRouter>
      );

      expect(screen.getByTestId('new-visitor-welcome-modal')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Live Match Centre/i })).toHaveAttribute('href', '/live');
      expect(screen.getByRole('link', { name: /Explore Leagues/i })).toHaveAttribute('href', '/football-explorer');
      expect(screen.getByRole('link', { name: /Telegram Alerts/i })).toHaveAttribute(
        'href',
        expect.stringContaining('https://t.me/predictproAi')
      );

      // Clicking Create Free Account closes welcome modal and opens real signup dialog
      fireEvent.click(screen.getByTestId('welcome-create-account-btn'));
      expect(signupListener).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('new-visitor-welcome-modal')).not.toBeInTheDocument();
      unmount();

      // Re-open and test View Sponsor Ad triggers live Monetag vignette rotation and 24h snooze
      localStorage.clear();
      render(
        <MemoryRouter initialEntries={['/live']}>
          <NewVisitorWelcomeModal initialOpen />
        </MemoryRouter>
      );
      fireEvent.click(screen.getByTestId('welcome-watch-ad-btn'));
      expect(screen.queryByTestId('new-visitor-welcome-modal')).not.toBeInTheDocument();
      const storedUntil = Number(localStorage.getItem(NEW_VISITOR_DISMISSED_UNTIL_KEY));
      expect(storedUntil).toBeGreaterThan(Date.now() + (NEW_VISITOR_AD_SUPPORT_SNOOZE_HOURS - 1) * 3_600_000);
      expect(
        document.getElementById(MONETAG_VIGNETTE_12557973_SCRIPT_ID) ||
          document.getElementById(MONETAG_VIGNETTE_12557974_SCRIPT_ID) ||
          document.getElementById(MONETAG_VIGNETTE_12557975_SCRIPT_ID)
      ).not.toBeNull();
      expect(document.getElementById(MONETAG_MULTITAG_SCRIPT_ID)).not.toBeNull();
    } finally {
      window.removeEventListener('open-first-visit-signup', signupListener);
    }
  });

  it('respects VIP and excluded-route guards in triggerMonetagSupportAd', () => {
    expect(triggerMonetagSupportAd({ pathname: '/admin', isAdFree: false })).toEqual({
      triggered: false,
      zoneId: null,
      reason: 'blocked_context',
    });
    expect(triggerMonetagSupportAd({ pathname: '/', isAdFree: true })).toEqual({
      triggered: false,
      zoneId: null,
      reason: 'blocked_context',
    });
    const ok = triggerMonetagSupportAd({ pathname: '/standings', isAdFree: false });
    expect(ok.triggered).toBe(true);
    expect(['12557973', '12557974', '12557975']).toContain(ok.zoneId);
  });
});
