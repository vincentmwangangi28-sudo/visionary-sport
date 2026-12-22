import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import {
  AD_TELEMETRY_STORAGE_KEY,
  recordAdSlotEvent,
  getAdTelemetrySnapshot,
  resetAdTelemetry,
} from '@/services/adsterraService';
import fs from 'node:fs';
import path from 'node:path';
import {
  GUEST_PREVIEW_LIMIT_SECONDS,
  SOFT_PROMPT_VIEW_THRESHOLD,
  STORAGE_GATE_LOCKED_KEY,
  STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY,
  isStoredGateLocked,
  isSoftPromptDismissed,
  dismissSoftPrompt,
  readSoftPromptViews,
  recordSoftPromptView,
} from '@/components/FirstVisitSignupModal';

vi.mock('@/components/Navbar', () => ({ Navbar: () => null }));
vi.mock('@/components/Footer', () => ({ Footer: () => null }));

import NotFound from '@/pages/NotFound';

describe('Ad Telemetry, Free Unlimited Browsing & 404 Recovery', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetAdTelemetry();
  });

  it('tracks per-format ad requests, fills, fallbacks, and MRC viewability accurately', () => {
    const empty = getAdTelemetrySnapshot();
    expect(empty.slots).toHaveLength(0);
    expect(empty.totals.requested).toBe(0);
    expect(empty.totals.fillRatePct).toBe(0);
    expect(empty.totals.viewabilityPct).toBe(0);

    recordAdSlotEvent('sidebar_300x250', 'requested');
    recordAdSlotEvent('sidebar_300x250', 'requested');
    recordAdSlotEvent('sidebar_300x250', 'filled');
    recordAdSlotEvent('sidebar_300x250', 'unfilled');
    recordAdSlotEvent('sidebar_300x250', 'fallbackShown');
    recordAdSlotEvent('sidebar_300x250', 'viewable');

    recordAdSlotEvent('card_footer_728x90', 'requested');
    recordAdSlotEvent('card_footer_728x90', 'filled');

    const snapshot = getAdTelemetrySnapshot();
    expect(snapshot.slots).toHaveLength(2);
    expect(snapshot.slots[0].slotKey).toBe('sidebar_300x250');
    expect(snapshot.totals.requested).toBe(3);
    expect(snapshot.totals.filled).toBe(2);
    expect(snapshot.totals.unfilled).toBe(1);
    expect(snapshot.totals.fallbackShown).toBe(1);
    expect(snapshot.totals.viewable).toBe(1);
    expect(snapshot.totals.fillRatePct).toBeCloseTo(66.7, 1);
    expect(snapshot.totals.viewabilityPct).toBeCloseTo(50.0, 1);

    resetAdTelemetry();
    expect(window.localStorage.getItem(AD_TELEMETRY_STORAGE_KEY)).toBeNull();
    expect(getAdTelemetrySnapshot().totals.requested).toBe(0);
  });

  it('never hard-locks visitors, removes the 1-minute limit, and never auto-opens signup popups', () => {
    expect(GUEST_PREVIEW_LIMIT_SECONDS).toBe(0);

    window.localStorage.setItem(STORAGE_GATE_LOCKED_KEY, 'true');
    expect(isStoredGateLocked()).toBe(false);
    expect(window.localStorage.getItem(STORAGE_GATE_LOCKED_KEY)).toBeNull();

    // Compatibility helpers remain intact
    expect(readSoftPromptViews()).toBe(0);
    expect(recordSoftPromptView('/')).toBe(1);
    expect(recordSoftPromptView('/')).toBe(1);
    expect(recordSoftPromptView('/live')).toBe(2);
    expect(recordSoftPromptView('/match-centre')).toBe(3);
    expect(readSoftPromptViews()).toBe(SOFT_PROMPT_VIEW_THRESHOLD);

    expect(isSoftPromptDismissed()).toBe(false);
    dismissSoftPrompt(72);
    expect(isSoftPromptDismissed()).toBe(true);

    window.localStorage.setItem(
      STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY,
      String(Date.now() - 5000)
    );
    expect(isSoftPromptDismissed()).toBe(false);
    expect(window.localStorage.getItem(STORAGE_SOFT_PROMPT_DISMISSED_AT_KEY)).toBeNull();

    // Verify no automatic popup timer or 3-view auto-open effect remains
    const modalSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/FirstVisitSignupModal.tsx'),
      'utf-8'
    );
    expect(modalSource).not.toMatch(/setTimeout\([\s\S]*?setOpen\(true\)/);
    expect(modalSource).not.toMatch(/const views = recordSoftPromptView/);
    expect(modalSource).toContain("window.addEventListener('open-first-visit-signup'");
    expect(modalSource).toContain("window.addEventListener('predictpro:open-account-invite'");

    const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
    expect(appSource).not.toContain('remainingTimerMs = 60_000');
    expect(appSource).not.toContain('setItem(startKey');

    const authSource = fs.readFileSync(path.resolve(process.cwd(), 'src/hooks/useAuth.tsx'), 'utf-8');
    expect(authSource).not.toContain('setItem(GUEST_PREVIEW_START_AT_KEY');
  });

  it('renders smart 404 search recovery and canonical hub links', () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/non-existent-sample-path-xyz']}>
          <NotFound />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByRole('searchbox', { name: /search teams, leagues, or fixtures/i })).toBeInTheDocument();
    const matchCentreLinks = screen.getAllByRole('link', { name: /Match Centre/i });
    expect(matchCentreLinks.length).toBeGreaterThanOrEqual(1);
    matchCentreLinks.forEach((el) => expect(el).toHaveAttribute('href', '/match-centre'));
    expect(screen.getByRole('link', { name: /Upcoming Fixtures/i })).toHaveAttribute('href', '/upcoming');
    expect(screen.getByRole('link', { name: /Alert Center/i })).toHaveAttribute('href', '/alert-center');
  });
});
