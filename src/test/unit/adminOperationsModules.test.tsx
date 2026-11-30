import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockUpdate = vi.fn();
const mockInsert = vi.fn();
const mockDelete = vi.fn();

const { tableData } = vi.hoisted(() => ({
  tableData: {
    profiles: [
      {
        id: 'u-1',
        email: 'tipster@predictpro.guru',
        full_name: 'Samuel Kiprop',
        coins: 420,
        created_at: '2026-11-20T10:00:00Z',
        updated_at: '2026-11-27T10:00:00Z',
      },
      {
        id: 'u-2',
        email: 'member@predictpro.guru',
        full_name: 'Grace Wanjiku',
        coins: 120,
        created_at: '2026-11-21T10:00:00Z',
        updated_at: '2026-11-27T09:00:00Z',
      },
    ],
    community_tips: [
      {
        id: 'tip-1',
        user_id: 'u-1',
        match: 'Arsenal vs Liverpool',
        prediction: 'Over 2.5 Goals',
        reasoning: 'High expected goals from both front lines.',
        odds: 1.85,
        likes: 12,
        dislikes: 1,
        result: 'pending',
        created_at: '2026-11-27T08:00:00Z',
      },
    ],
    contests: [
      {
        id: 'contest-1',
        name: 'Weekend EPL Cup',
        description: 'Top accuracy wins KES 5,000',
        entry_fee: 50,
        prize_pool: 5000,
        start_date: '2026-11-27T00:00:00Z',
        end_date: '2026-11-30T23:59:59Z',
        status: 'active',
        created_at: '2026-11-26T12:00:00Z',
      },
    ],
    contest_entries: [
      {
        id: 'entry-1',
        contest_id: 'contest-1',
        user_id: 'u-1',
        score: 88,
        created_at: '2026-11-27T09:00:00Z',
      },
    ],
    referrals: [
      {
        id: 'ref-1',
        referrer_id: 'u-1',
        referred_id: 'u-2',
        referral_code: 'SAMUEL88',
        coins_earned: 100,
        status: 'pending',
        created_at: '2026-11-27T07:00:00Z',
      },
    ],
    transactions: [
      {
        id: 'tx-1',
        user_id: 'u-1',
        amount: 750,
        type: 'vip_subscription',
        payment_method: 'M-Pesa',
        status: 'completed',
        created_at: '2026-11-27T08:30:00Z',
      },
    ],
    subscriptions: [
      {
        id: 'sub-1',
        user_id: 'u-1',
        plan: 'vip_monthly',
        price_kes: 750,
        status: 'active',
        starts_at: '2026-11-01T00:00:00Z',
        expires_at: '2026-12-01T00:00:00Z',
        created_at: '2026-11-01T00:00:00Z',
      },
    ],
    coin_packages: [
      {
        id: 'pkg-1',
        name: 'Starter Pack',
        coins: 250,
        bonus_coins: 50,
        price_kes: 300,
        description: 'Best value starter coin pack',
        is_active: true,
        is_popular: false,
      },
    ],
    predictions: [
      {
        id: 'pred-1',
        home_team: 'Real Madrid',
        away_team: 'Barcelona',
        league: 'La Liga',
        match_date: '2026-11-28T20:00:00Z',
        prediction: 'BTTS Yes',
        confidence: 84,
        reasoning: 'Both sides score consistently in El Clasico.',
        is_premium: false,
        result: 'pending',
        ai_model: 'Gemini 2.5 Pro',
      },
    ],
    error_logs: [],
    user_roles: [],
    user_telemetry_sessions: [],
  } as Record<string, any[]>,
}));

function buildQueryBuilder(table: string) {
  const rows = tableData[table] ?? [];
  const state = {
    rows,
    isHeadCount: false,
  };

  const builder: any = {
    select(_cols?: string, opts?: { count?: string; head?: boolean }) {
      if (opts?.head) {
        state.isHeadCount = true;
      }
      return builder;
    },
    order() {
      return builder;
    },
    limit() {
      return builder;
    },
    eq() {
      return builder;
    },
    gte() {
      return builder;
    },
    single() {
      return Promise.resolve({ data: rows[0] ?? null, error: null });
    },
    update(payload: Record<string, any>) {
      mockUpdate(table, payload);
      return {
        eq: (col: string, val: any) => {
          mockUpdate(`${table}:eq`, { col, val, payload });
          return Promise.resolve({ data: [payload], error: null });
        },
      };
    },
    insert(payload: Record<string, any>) {
      mockInsert(table, payload);
      const inserted = { id: `${table}-new-1`, created_at: new Date().toISOString(), ...payload };
      return {
        select: () => ({
          single: () => Promise.resolve({ data: inserted, error: null }),
        }),
        then: (resolve: (val: any) => void) => resolve({ data: [inserted], error: null }),
      };
    },
    delete() {
      mockDelete(table);
      return {
        eq: (col: string, val: any) => {
          mockDelete(`${table}:eq`, { col, val });
          return Promise.resolve({ error: null });
        },
      };
    },
    then(resolve: (val: any) => void) {
      if (state.isHeadCount) {
        return resolve({ count: rows.length, data: null, error: null });
      }
      return resolve({ data: rows, count: rows.length, error: null });
    },
  };

  return builder;
}

vi.mock('@/integrations/supabase/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/integrations/supabase/client')>();
  return {
    ...actual,
    supabase: {
      from: vi.fn((table: string) => buildQueryBuilder(table)),
      auth: {
        getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      },
      channel: vi.fn(() => ({
        on: vi.fn().mockReturnThis(),
        subscribe: vi.fn().mockReturnThis(),
        unsubscribe: vi.fn(),
        track: vi.fn(),
        presenceState: vi.fn(() => ({})),
      })),
      removeChannel: vi.fn(),
    },
  };
});

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 'root-vincent-primary',
      email: 'vincentmwangangi28@gmail.com',
      user_metadata: { full_name: 'Vincent Mwangangi' },
    },
    loading: false,
    signOut: vi.fn(),
    activateImmediateMemberSession: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/hooks/useAdmin', () => ({
  PRIMARY_ADMIN_EMAIL: 'vincentmwangangi28@gmail.com',
  PRIMARY_ADMIN_NAME: 'Vincent Mwangangi',
  isPrimaryAdmin: () => true,
  useAdmin: () => ({
    isAdmin: true,
    isPrimaryAdmin: true,
    designatedAdminName: 'Vincent Mwangangi',
    designatedAdminEmail: 'vincentmwangangi28@gmail.com',
    checking: false,
  }),
}));

vi.mock('@/components/Navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('@/components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer" />,
}));

import { AdminCommunityAndContestsTab } from '@/components/admin/AdminCommunityAndContestsTab';
import { AdminPaymentsAndStoreTab } from '@/components/admin/AdminPaymentsAndStoreTab';
import { AdminPredictionsTab } from '@/components/admin/AdminPredictionsTab';
import { AdminDatabaseTab } from '@/components/admin/AdminDatabaseTab';
import AdminDashboard from '@/pages/AdminDashboard';

function renderWithProviders(ui: React.ReactElement, initialPath = '/admin') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Admin Dashboard Expanded Operations Modules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (!window.ResizeObserver) {
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as any;
    }
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('settles community tips, switches to contests/referrals, and updates referral status', async () => {
    renderWithProviders(<AdminCommunityAndContestsTab />);

    await waitFor(() => {
      expect(screen.getByText('Arsenal vs Liverpool')).toBeTruthy();
    });

    // Settle pending community tip as Won
    const wonBtn = screen.getByTitle('Mark tip won');
    fireEvent.click(wonBtn);

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('community_tips', { result: 'won' });
    });

    // Switch to Contests & Entries
    fireEvent.click(screen.getByRole('button', { name: /Contests & Entries/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Weekend EPL Cup').length).toBeGreaterThanOrEqual(1);
    });

    // Switch to Referrals
    fireEvent.click(screen.getByRole('button', { name: /Referrals/i }));
    await waitFor(() => {
      expect(screen.getByText('SAMUEL88')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('referrals', { status: 'completed' });
    });
  });

  it('displays revenue ledger, VIP subscriptions, and toggles coin package catalog state', async () => {
    renderWithProviders(<AdminPaymentsAndStoreTab />);

    await waitFor(() => {
      expect(screen.getByText('Samuel Kiprop')).toBeTruthy();
    });

    // Switch to Coin Packages catalog section
    fireEvent.click(screen.getByRole('button', { name: /Coin Packages/i }));
    await waitFor(() => {
      expect(screen.getByText('Starter Pack')).toBeTruthy();
    });

    const disableBtn = screen.getByRole('button', { name: /Disable/i });
    fireEvent.click(disableBtn);

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('coin_packages', { is_active: false });
    });

    // Switch to VIP Subscriptions
    fireEvent.click(screen.getByRole('button', { name: /Subscriptions \(/i }));
    await waitFor(() => {
      expect(screen.getByText('vip_monthly')).toBeTruthy();
    });
  });

  it('supports VIP toggle, Edit dialog save, and Delete on predictions catalog', async () => {
    renderWithProviders(<AdminPredictionsTab />);

    await waitFor(() => {
      expect(screen.getByText('Real Madrid')).toBeTruthy();
      expect(screen.getByText('Barcelona')).toBeTruthy();
    });

    // Toggle VIP
    const vipBtn = screen.getByTitle('Promote to VIP');
    fireEvent.click(vipBtn);

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('predictions', { is_premium: true });
    });

    // Open Edit Dialog & save
    const editBtn = screen.getByTitle('Edit prediction');
    fireEvent.click(editBtn);

    await waitFor(() => {
      expect(screen.getByText('Edit Match Prediction')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith(
        'predictions',
        expect.objectContaining({
          league: 'La Liga',
          prediction: 'BTTS Yes',
        })
      );
    });

    // Delete prediction
    const deleteBtn = screen.getByTitle('Delete prediction');
    fireEvent.click(deleteBtn);
    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('predictions');
    });
  });

  it('renders all 12 schema tables and telemetry migration snippet in AdminDatabaseTab', async () => {
    renderWithProviders(<AdminDatabaseTab />);

    await waitFor(() => {
      expect(screen.getAllByText('user_telemetry_sessions').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('community_tips')).toBeTruthy();
      expect(screen.getByText('contests')).toBeTruthy();
      expect(screen.getByText('contest_entries')).toBeTruthy();
      expect(screen.getByText('referrals')).toBeTruthy();
      expect(screen.getByText('coin_packages')).toBeTruthy();
    });
  });

  it('wires new tabs and Cmd/Ctrl+K Quick Jump Command Palette in AdminDashboard', async () => {
    renderWithProviders(<AdminDashboard />);

    await waitFor(() => {
      expect(screen.getByText('Admin Operations & Control')).toBeTruthy();
      expect(screen.getByRole('tab', { name: /Tips & Contests/i })).toBeTruthy();
      expect(screen.getByRole('tab', { name: /Payments & VIP Store/i })).toBeTruthy();
    });

    // Open Quick Jump Command Palette with Ctrl+K
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText(/Jump to any admin console module/i)
      ).toBeTruthy();
    });

    // Select Tips, Contests & Referrals from Command Palette
    const paletteItem = screen.getByText('Tips, Contests & Referrals');
    fireEvent.click(paletteItem);

    await waitFor(() => {
      expect(screen.getByText('Arsenal vs Liverpool')).toBeTruthy();
    });
  });
});
