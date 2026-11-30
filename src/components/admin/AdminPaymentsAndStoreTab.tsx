import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { PRIMARY_ADMIN_EMAIL, PRIMARY_ADMIN_NAME } from '@/hooks/useAdmin';
import { logAdminAction } from '@/services/adminAuditService';
import {
  CreditCard,
  Crown,
  Coins,
  RefreshCw,
  Search,
  Plus,
  Download,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface TransactionRow {
  id: string;
  user_id: string;
  amount: number;
  type: string;
  payment_method: string | null;
  status: string | null;
  created_at: string;
  userEmail: string;
  userName: string;
}

interface SubscriptionRow {
  id: string;
  user_id: string;
  plan: string;
  price_kes: number;
  status: string;
  starts_at: string;
  expires_at: string;
  created_at: string;
  userEmail: string;
  userName: string;
}

interface CoinPackageRow {
  id: string;
  name: string;
  coins: number;
  bonus_coins: number | null;
  price_kes: number;
  description: string | null;
  is_active: boolean | null;
  is_popular: boolean | null;
}

interface ProfileLite {
  id: string;
  email: string;
  full_name: string | null;
}

export function AdminPaymentsAndStoreTab() {
  const { user } = useAuth();
  const [section, setSection] = useState<'transactions' | 'subscriptions' | 'catalog'>('transactions');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>('all');

  const [profiles, setProfiles] = useState<ProfileLite[]>([]);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [packages, setPackages] = useState<CoinPackageRow[]>([]);

  const [grantSubOpen, setGrantSubOpen] = useState(false);
  const [submittingSub, setSubmittingSub] = useState(false);
  const [subForm, setSubForm] = useState({
    user_id: '',
    plan: 'vip_monthly',
    price_kes: 750,
    days: 30,
  });

  const [addPkgOpen, setAddPkgOpen] = useState(false);
  const [submittingPkg, setSubmittingPkg] = useState(false);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    coins: 250,
    bonus_coins: 50,
    price_kes: 300,
    description: '',
    is_popular: false,
  });

  const actorName = user?.user_metadata?.full_name || PRIMARY_ADMIN_NAME;
  const actorEmail = user?.email || PRIMARY_ADMIN_EMAIL;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [profilesRes, txRes, subsRes, pkgRes] = await Promise.all([
        supabase.from('profiles').select('id, email, full_name').order('created_at', { ascending: false }).limit(500),
        supabase
          .from('transactions')
          .select('id, user_id, amount, type, payment_method, status, created_at')
          .order('created_at', { ascending: false })
          .limit(300),
        supabase
          .from('subscriptions')
          .select('id, user_id, plan, price_kes, status, starts_at, expires_at, created_at')
          .order('created_at', { ascending: false })
          .limit(300),
        supabase
          .from('coin_packages')
          .select('id, name, coins, bonus_coins, price_kes, description, is_active, is_popular')
          .order('price_kes', { ascending: true }),
      ]);

      const profileList = (profilesRes.data || []) as ProfileLite[];
      setProfiles(profileList);
      const profileMap = new Map<string, ProfileLite>();
      profileList.forEach((p) => profileMap.set(p.id, p));

      setTransactions(
        (txRes.data || []).map((t) => {
          const p = profileMap.get(t.user_id);
          return {
            ...t,
            userEmail: p?.email || t.user_id.slice(0, 8),
            userName: p?.full_name?.trim() || p?.email?.split('@')[0] || 'Member',
          };
        })
      );

      setSubscriptions(
        (subsRes.data || []).map((s) => {
          const p = profileMap.get(s.user_id);
          return {
            ...s,
            userEmail: p?.email || s.user_id.slice(0, 8),
            userName: p?.full_name?.trim() || p?.email?.split('@')[0] || 'Subscriber',
          };
        })
      );

      setPackages((pkgRes.data || []) as CoinPackageRow[]);
    } catch (err) {
      toast.error('Failed to load monetization records: ' + String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpdateTransactionStatus = async (tx: TransactionRow, nextStatus: string) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .update({ status: nextStatus })
        .eq('id', tx.id);
      if (error) throw error;

      setTransactions((prev) =>
        prev.map((row) => (row.id === tx.id ? { ...row, status: nextStatus } : row))
      );
      logAdminAction({
        actorName,
        actorEmail,
        category: 'users',
        action: `Reconciled Transaction (${nextStatus.toUpperCase()})`,
        details: `KES ${tx.amount} (${tx.type}) for ${tx.userEmail}`,
        severity: nextStatus === 'failed' ? 'warning' : 'info',
        targetId: tx.id,
      });
      toast.success(`Transaction updated to ${nextStatus}`);
    } catch (err) {
      toast.error('Could not update transaction: ' + String(err));
    }
  };

  const handleGrantSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.user_id) {
      toast.error('Select a user account first');
      return;
    }

    setSubmittingSub(true);
    try {
      const startsAt = new Date();
      const expiresAt = new Date(startsAt.getTime() + Math.max(1, subForm.days) * 86400000);
      const { data, error } = await supabase
        .from('subscriptions')
        .insert({
          user_id: subForm.user_id,
          plan: subForm.plan,
          price_kes: Number(subForm.price_kes) || 0,
          status: 'active',
          starts_at: startsAt.toISOString(),
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      const targetProfile = profiles.find((p) => p.id === subForm.user_id);
      if (data) {
        setSubscriptions((prev) => [
          {
            ...data,
            userEmail: targetProfile?.email || subForm.user_id.slice(0, 8),
            userName: targetProfile?.full_name?.trim() || 'Subscriber',
          },
          ...prev,
        ]);
      } else {
        loadAll();
      }
      logAdminAction({
        actorName,
        actorEmail,
        category: 'users',
        action: 'Granted VIP Subscription',
        details: `Plan ${subForm.plan} (${subForm.days}d) granted to ${targetProfile?.email || subForm.user_id}`,
        severity: 'info',
        targetId: subForm.user_id,
      });
      toast.success('Subscription activated');
      setGrantSubOpen(false);
    } catch (err) {
      toast.error('Failed to grant subscription: ' + String(err));
    } finally {
      setSubmittingSub(false);
    }
  };

  const handleUpdateSubscriptionStatus = async (sub: SubscriptionRow, nextStatus: string) => {
    try {
      const { error } = await supabase
        .from('subscriptions')
        .update({ status: nextStatus })
        .eq('id', sub.id);
      if (error) throw error;

      setSubscriptions((prev) =>
        prev.map((row) => (row.id === sub.id ? { ...row, status: nextStatus } : row))
      );
      logAdminAction({
        actorName,
        actorEmail,
        category: 'users',
        action: `Updated Subscription (${nextStatus.toUpperCase()})`,
        details: `${sub.plan} for ${sub.userEmail}`,
        severity: nextStatus === 'expired' ? 'warning' : 'info',
        targetId: sub.id,
      });
      toast.success(`Subscription marked ${nextStatus}`);
    } catch (err) {
      toast.error('Failed to update subscription: ' + String(err));
    }
  };

  const handleTogglePackageField = async (
    pkg: CoinPackageRow,
    field: 'is_active' | 'is_popular'
  ) => {
    const nextValue = !pkg[field];
    try {
      const { error } = await supabase
        .from('coin_packages')
        .update({ [field]: nextValue })
        .eq('id', pkg.id);
      if (error) throw error;

      setPackages((prev) =>
        prev.map((p) => (p.id === pkg.id ? { ...p, [field]: nextValue } : p))
      );
      toast.success(`Updated ${pkg.name}`);
    } catch (err) {
      toast.error('Could not update package: ' + String(err));
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgForm.name.trim()) {
      toast.error('Package name is required');
      return;
    }
    setSubmittingPkg(true);
    try {
      const { data, error } = await supabase
        .from('coin_packages')
        .insert({
          name: pkgForm.name.trim(),
          coins: Number(pkgForm.coins) || 100,
          bonus_coins: Number(pkgForm.bonus_coins) || 0,
          price_kes: Number(pkgForm.price_kes) || 100,
          description: pkgForm.description.trim() || null,
          is_active: true,
          is_popular: pkgForm.is_popular,
        })
        .select()
        .single();
      if (error) throw error;
      if (data) {
        setPackages((prev) => [...prev, data as CoinPackageRow]);
      } else {
        loadAll();
      }
      toast.success(`Added coin package "${pkgForm.name}"`);
      setAddPkgOpen(false);
      setPkgForm({
        name: '',
        coins: 250,
        bonus_coins: 50,
        price_kes: 300,
        description: '',
        is_popular: false,
      });
    } catch (err) {
      toast.error('Could not create coin package: ' + String(err));
    } finally {
      setSubmittingPkg(false);
    }
  };

  const filteredTx = useMemo(() => {
    return transactions.filter((t) => {
      const s = (t.status || 'pending').toLowerCase();
      if (statusFilter !== 'all' && s !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.userEmail.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        (t.payment_method || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, statusFilter, searchQuery]);

  const metrics = useMemo(() => {
    const completedTx = transactions.filter((t) => t.status === 'completed');
    const completedKes = completedTx.reduce((s, t) => s + (t.amount || 0), 0);
    const pendingTxCount = transactions.filter((t) => !t.status || t.status === 'pending').length;
    const activeSubs = subscriptions.filter((s) => s.status === 'active');
    const activeMrr = activeSubs.reduce((s, sub) => s + (sub.price_kes || 0), 0);
    const activePkgs = packages.filter((p) => p.is_active !== false).length;
    return {
      completedKes,
      pendingTxCount,
      activeSubsCount: activeSubs.length,
      activeMrr,
      activePkgs,
    };
  }, [transactions, subscriptions, packages]);

  const handleExportTransactionsCSV = () => {
    const headers = ['ID', 'User Email', 'Type', 'Method', 'Amount (KES)', 'Status', 'Created At'];
    const rows = filteredTx.map((t) => [
      `"${t.id}"`,
      `"${t.userEmail}"`,
      `"${t.type}"`,
      `"${t.payment_method || 'mpesa'}"`,
      t.amount,
      `"${t.status || 'pending'}"`,
      `"${t.created_at}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `predictpro_transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredTx.length} transactions`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Settled Volume</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                KES {metrics.completedKes.toLocaleString()}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                {metrics.pendingTxCount} pending reconciliation
              </p>
            </div>
            <CreditCard className="h-5 w-5 text-emerald-500 shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Active VIP / Pro Plans</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {metrics.activeSubsCount}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                KES {metrics.activeMrr.toLocaleString()} recurring
              </p>
            </div>
            <Crown className="h-5 w-5 text-amber-500 shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Transactions</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {transactions.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                M-Pesa &amp; checkout ledger
              </p>
            </div>
            <CreditCard className="h-5 w-5 text-sky-500 shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Active Coin Packages</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {metrics.activePkgs}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                {packages.length} total SKUs in store
              </p>
            </div>
            <Coins className="h-5 w-5 text-primary shrink-0" />
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/80">
        <CardHeader className="pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold">
                Payments Ledger, VIP Subscriptions &amp; Coin Store Catalog
              </CardTitle>
              <CardDescription className="text-xs">
                Reconcile M-Pesa checkout statuses, grant or revoke member VIP subscriptions, and manage active coin packages.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                <button
                  type="button"
                  onClick={() => setSection('transactions')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === 'transactions'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Transactions ({transactions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSection('subscriptions')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === 'subscriptions'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Subscriptions ({subscriptions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSection('catalog')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === 'catalog'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Coin Packages ({packages.length})
                </button>
              </div>

              {section === 'transactions' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportTransactionsCSV}
                  className="h-8 text-xs gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={loadAll}
                disabled={loading}
                className="h-8 text-xs gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>

              {section === 'subscriptions' && (
                <Button size="sm" onClick={() => setGrantSubOpen(true)} className="h-8 text-xs gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  Grant Subscription
                </Button>
              )}

              {section === 'catalog' && (
                <Button size="sm" onClick={() => setAddPkgOpen(true)} className="h-8 text-xs gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  New Coin Package
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {section === 'transactions' && (
            <>
              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search email, payment method, or type..."
                    className="pl-9 h-9 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-muted rounded-lg w-fit">
                  {(['all', 'completed', 'pending', 'failed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                        statusFilter === st
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                    <tr>
                      <th className="py-2.5 px-4">Member</th>
                      <th className="py-2.5 px-3">Type &amp; Method</th>
                      <th className="py-2.5 px-3 text-right">Amount (KES)</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-4 text-right">Reconcile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                          Loading transactions ledger...
                        </td>
                      </tr>
                    ) : filteredTx.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                          No transactions recorded in Supabase yet.
                        </td>
                      </tr>
                    ) : (
                      filteredTx.map((tx) => (
                        <tr key={tx.id} className="hover:bg-muted/20 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{tx.userName}</div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {tx.userEmail}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-foreground capitalize">{tx.type}</div>
                            <div className="text-[11px] text-muted-foreground uppercase font-mono">
                              {tx.payment_method || 'mpesa'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                            KES {tx.amount.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-muted-foreground">
                            {new Date(tx.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-3 font-mono capitalize">
                            <span
                              className={
                                tx.status === 'completed'
                                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                  : tx.status === 'failed'
                                  ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {tx.status || 'pending'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] text-emerald-600 dark:text-emerald-400"
                                onClick={() => handleUpdateTransactionStatus(tx, 'completed')}
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[11px] text-rose-500"
                                onClick={() => handleUpdateTransactionStatus(tx, 'failed')}
                              >
                                <XCircle className="h-3 w-3 mr-1" />
                                Failed
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {section === 'subscriptions' && (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                  <tr>
                    <th className="py-2.5 px-4">Subscriber</th>
                    <th className="py-2.5 px-3">Plan</th>
                    <th className="py-2.5 px-3 text-right">Price (KES)</th>
                    <th className="py-2.5 px-3">Expires</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {subscriptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        <p className="font-medium text-foreground">No VIP subscriptions recorded yet</p>
                        <Button size="sm" onClick={() => setGrantSubOpen(true)} className="mt-3 text-xs">
                          Grant First Subscription
                        </Button>
                      </td>
                    </tr>
                  ) : (
                    subscriptions.map((s) => (
                      <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-foreground">{s.userName}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {s.userEmail}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold uppercase">{s.plan}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          KES {s.price_kes.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-muted-foreground">
                          {new Date(s.expires_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-3 font-mono capitalize">
                          <span
                            className={
                              s.status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-muted-foreground'
                            }
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {s.status !== 'active' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px]"
                                onClick={() => handleUpdateSubscriptionStatus(s, 'active')}
                              >
                                Activate
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] text-rose-500"
                                onClick={() => handleUpdateSubscriptionStatus(s, 'expired')}
                              >
                                Revoke
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {section === 'catalog' && (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                  <tr>
                    <th className="py-2.5 px-4">Package</th>
                    <th className="py-2.5 px-3 text-right">Base Coins</th>
                    <th className="py-2.5 px-3 text-right">Bonus Coins</th>
                    <th className="py-2.5 px-3 text-right">Price (KES)</th>
                    <th className="py-2.5 px-3">Store State</th>
                    <th className="py-2.5 px-4 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {packages.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        <p className="font-medium text-foreground">No coin packages configured yet</p>
                        <Button size="sm" onClick={() => setAddPkgOpen(true)} className="mt-3 text-xs">
                          Add Coin Package
                        </Button>
                      </td>
                    </tr>
                  ) : (
                    packages.map((pkg) => (
                      <tr key={pkg.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-foreground">{pkg.name}</div>
                          {pkg.description && (
                            <div className="text-[11px] text-muted-foreground">
                              {pkg.description}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                          {pkg.coins.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{(pkg.bonus_coins ?? 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                          KES {pkg.price_kes.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 font-mono">
                          {pkg.is_active !== false ? 'Active' : 'Hidden'} ·{' '}
                          {pkg.is_popular ? 'Featured' : 'Standard'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => handleTogglePackageField(pkg, 'is_popular')}
                            >
                              {pkg.is_popular ? 'Unfeature' : 'Mark Popular'}
                            </Button>
                            <Button
                              size="sm"
                              variant={pkg.is_active !== false ? 'outline' : 'default'}
                              className="h-7 px-2 text-[11px]"
                              onClick={() => handleTogglePackageField(pkg, 'is_active')}
                            >
                              {pkg.is_active !== false ? 'Disable' : 'Enable'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grant Subscription Dialog */}
      <Dialog open={grantSubOpen} onOpenChange={setGrantSubOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Grant Member Subscription</DialogTitle>
            <DialogDescription className="text-xs">
              Activate a VIP or Pro plan directly on a registered PredictPro profile.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGrantSubscription} className="space-y-3 py-1">
            <div className="space-y-1">
              <Label className="text-xs">Member Account</Label>
              <Select
                value={subForm.user_id}
                onValueChange={(val) => setSubForm({ ...subForm, user_id: val })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Choose registered user..." />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name ? `${p.full_name} (${p.email})` : p.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Plan Tier</Label>
                <Select
                  value={subForm.plan}
                  onValueChange={(val) => setSubForm({ ...subForm, plan: val })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vip_weekly">VIP Weekly</SelectItem>
                    <SelectItem value="vip_monthly">VIP Monthly</SelectItem>
                    <SelectItem value="pro_monthly">Pro Monthly</SelectItem>
                    <SelectItem value="pro_annual">Pro Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Price (KES)</Label>
                <Input
                  type="number"
                  min={0}
                  value={subForm.price_kes}
                  onChange={(e) => setSubForm({ ...subForm, price_kes: Number(e.target.value) })}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Duration (Days)</Label>
                <Input
                  type="number"
                  min={1}
                  value={subForm.days}
                  onChange={(e) => setSubForm({ ...subForm, days: Number(e.target.value) })}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setGrantSubOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingSub}>
                {submittingSub ? 'Activating...' : 'Activate Plan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Coin Package Dialog */}
      <Dialog open={addPkgOpen} onOpenChange={setAddPkgOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Add Coin Store Package</DialogTitle>
            <DialogDescription className="text-xs">
              Publish a new coin bundle into the Supabase coin_packages catalog.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePackage} className="space-y-3 py-1">
            <div className="space-y-1">
              <Label className="text-xs">Package Name</Label>
              <Input
                required
                placeholder="Matchday Pro Pack"
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Coins</Label>
                <Input
                  type="number"
                  min={1}
                  value={pkgForm.coins}
                  onChange={(e) => setPkgForm({ ...pkgForm, coins: Number(e.target.value) })}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Bonus</Label>
                <Input
                  type="number"
                  min={0}
                  value={pkgForm.bonus_coins}
                  onChange={(e) => setPkgForm({ ...pkgForm, bonus_coins: Number(e.target.value) })}
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Price (KES)</Label>
                <Input
                  type="number"
                  min={1}
                  value={pkgForm.price_kes}
                  onChange={(e) => setPkgForm({ ...pkgForm, price_kes: Number(e.target.value) })}
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Input
                placeholder="Includes 50 bonus coins for weekend accumulators"
                value={pkgForm.description}
                onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddPkgOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingPkg}>
                {submittingPkg ? 'Saving...' : 'Create Package'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
