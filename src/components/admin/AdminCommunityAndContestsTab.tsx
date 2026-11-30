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
  Trophy,
  MessageSquare,
  RefreshCw,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  UserPlus,
  Award,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';

interface TipRow {
  id: string;
  user_id: string;
  match: string;
  prediction: string;
  reasoning: string;
  odds: number | null;
  likes: number | null;
  dislikes: number | null;
  result: string | null;
  created_at: string | null;
  authorName: string;
  authorEmail: string;
}

interface ContestRow {
  id: string;
  name: string;
  description: string | null;
  entry_fee: number;
  prize_pool: number;
  start_date: string;
  end_date: string;
  status: string | null;
  created_at: string;
  entriesCount: number;
}

interface ContestEntryRow {
  id: string;
  contest_id: string;
  user_id: string;
  score: number;
  created_at: string;
  contestName: string;
  userName: string;
  userEmail: string;
}

interface ReferralRow {
  id: string;
  referrer_id: string;
  referred_id: string;
  referral_code: string;
  coins_earned: number | null;
  status: string | null;
  created_at: string;
  referrerName: string;
  referredName: string;
}

export function AdminCommunityAndContestsTab() {
  const { user } = useAuth();
  const [section, setSection] = useState<'tips' | 'contests' | 'referrals'>('tips');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tipStatusFilter, setTipStatusFilter] = useState<'all' | 'pending' | 'won' | 'lost'>('all');

  const [tips, setTips] = useState<TipRow[]>([]);
  const [contests, setContests] = useState<ContestRow[]>([]);
  const [contestEntries, setContestEntries] = useState<ContestEntryRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);

  const [createContestOpen, setCreateContestOpen] = useState(false);
  const [creatingContest, setCreatingContest] = useState(false);
  const [contestForm, setContestForm] = useState({
    name: '',
    description: '',
    entry_fee: 50,
    prize_pool: 2500,
    start_date: new Date().toISOString().slice(0, 16),
    end_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
    status: 'active',
  });

  const [scoreEditEntry, setScoreEditEntry] = useState<ContestEntryRow | null>(null);
  const [newScore, setNewScore] = useState<number>(0);

  const actorName = user?.user_metadata?.full_name || PRIMARY_ADMIN_NAME;
  const actorEmail = user?.email || PRIMARY_ADMIN_EMAIL;

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [profilesRes, tipsRes, contestsRes, entriesRes, referralsRes] = await Promise.all([
        supabase.from('profiles').select('id, full_name, email').limit(500),
        supabase
          .from('community_tips')
          .select('id, user_id, match, prediction, reasoning, odds, likes, dislikes, result, created_at')
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('contests')
          .select('id, name, description, entry_fee, prize_pool, start_date, end_date, status, created_at')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('contest_entries')
          .select('id, contest_id, user_id, score, created_at')
          .order('score', { ascending: false })
          .limit(200),
        supabase
          .from('referrals')
          .select('id, referrer_id, referred_id, referral_code, coins_earned, status, created_at')
          .order('created_at', { ascending: false })
          .limit(200),
      ]);

      const profileMap = new Map<string, { full_name: string | null; email: string }>();
      (profilesRes.data || []).forEach((p) => {
        profileMap.set(p.id, { full_name: p.full_name, email: p.email });
      });

      const entryCountMap = new Map<string, number>();
      (entriesRes.data || []).forEach((e) => {
        entryCountMap.set(e.contest_id, (entryCountMap.get(e.contest_id) || 0) + 1);
      });

      const contestNameMap = new Map<string, string>();
      const mappedContests: ContestRow[] = (contestsRes.data || []).map((c) => {
        contestNameMap.set(c.id, c.name);
        return {
          ...c,
          entriesCount: entryCountMap.get(c.id) || 0,
        };
      });

      const mappedTips: TipRow[] = (tipsRes.data || []).map((t) => {
        const author = profileMap.get(t.user_id);
        return {
          ...t,
          authorName: author?.full_name?.trim() || author?.email?.split('@')[0] || 'Member',
          authorEmail: author?.email || t.user_id.slice(0, 8),
        };
      });

      const mappedEntries: ContestEntryRow[] = (entriesRes.data || []).map((e) => {
        const member = profileMap.get(e.user_id);
        return {
          ...e,
          contestName: contestNameMap.get(e.contest_id) || 'Contest',
          userName: member?.full_name?.trim() || member?.email?.split('@')[0] || 'Participant',
          userEmail: member?.email || e.user_id.slice(0, 8),
        };
      });

      const mappedReferrals: ReferralRow[] = (referralsRes.data || []).map((r) => {
        const ref1 = profileMap.get(r.referrer_id);
        const ref2 = profileMap.get(r.referred_id);
        return {
          ...r,
          referrerName: ref1?.full_name?.trim() || ref1?.email || r.referrer_id.slice(0, 8),
          referredName: ref2?.full_name?.trim() || ref2?.email || r.referred_id.slice(0, 8),
        };
      });

      setTips(mappedTips);
      setContests(mappedContests);
      setContestEntries(mappedEntries);
      setReferrals(mappedReferrals);
    } catch (err) {
      toast.error('Failed to load community & contest records: ' + String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSettleTip = async (tip: TipRow, nextResult: 'won' | 'lost' | 'pending') => {
    try {
      const dbValue = nextResult === 'pending' ? null : nextResult;
      const { error } = await supabase
        .from('community_tips')
        .update({ result: dbValue })
        .eq('id', tip.id);
      if (error) throw error;

      setTips((prev) => prev.map((t) => (t.id === tip.id ? { ...t, result: dbValue } : t)));
      logAdminAction({
        actorName,
        actorEmail,
        category: 'settlement',
        action: `Settled Community Tip (${nextResult.toUpperCase()})`,
        details: `${tip.match} · Pick "${tip.prediction}" by ${tip.authorEmail}`,
        severity: 'info',
        targetId: tip.id,
      });
      toast.success(`Community tip marked as ${nextResult.toUpperCase()}`);
    } catch (err) {
      toast.error('Could not update community tip: ' + String(err));
    }
  };

  const handleDeleteTip = async (tip: TipRow) => {
    try {
      const { error } = await supabase.from('community_tips').delete().eq('id', tip.id);
      if (error) throw error;

      setTips((prev) => prev.filter((t) => t.id !== tip.id));
      logAdminAction({
        actorName,
        actorEmail,
        category: 'users',
        action: 'Removed Community Tip',
        details: `Deleted tip "${tip.match} — ${tip.prediction}" by ${tip.authorEmail}`,
        severity: 'warning',
        targetId: tip.id,
      });
      toast.success('Community tip deleted');
    } catch (err) {
      toast.error('Could not delete tip: ' + String(err));
    }
  };

  const handleCreateContest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contestForm.name.trim()) {
      toast.error('Contest name is required');
      return;
    }

    setCreatingContest(true);
    try {
      const { data, error } = await supabase
        .from('contests')
        .insert({
          name: contestForm.name.trim(),
          description: contestForm.description.trim() || null,
          entry_fee: Number(contestForm.entry_fee) || 0,
          prize_pool: Number(contestForm.prize_pool) || 0,
          start_date: new Date(contestForm.start_date).toISOString(),
          end_date: new Date(contestForm.end_date).toISOString(),
          status: contestForm.status,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setContests((prev) => [{ ...data, entriesCount: 0 }, ...prev]);
      } else {
        loadAll();
      }
      logAdminAction({
        actorName,
        actorEmail,
        category: 'config',
        action: 'Created Prediction Contest',
        details: `${contestForm.name} (Entry: ${contestForm.entry_fee} coins, Prize Pool: ${contestForm.prize_pool} coins)`,
        severity: 'info',
      });
      toast.success(`Contest "${contestForm.name}" created`);
      setCreateContestOpen(false);
      setContestForm({
        name: '',
        description: '',
        entry_fee: 50,
        prize_pool: 2500,
        start_date: new Date().toISOString().slice(0, 16),
        end_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
        status: 'active',
      });
    } catch (err) {
      toast.error('Failed to create contest: ' + String(err));
    } finally {
      setCreatingContest(false);
    }
  };

  const handleUpdateContestStatus = async (contest: ContestRow, nextStatus: string) => {
    try {
      const { error } = await supabase
        .from('contests')
        .update({ status: nextStatus })
        .eq('id', contest.id);
      if (error) throw error;

      setContests((prev) =>
        prev.map((c) => (c.id === contest.id ? { ...c, status: nextStatus } : c))
      );
      toast.success(`Contest "${contest.name}" set to ${nextStatus}`);
    } catch (err) {
      toast.error('Could not update contest status: ' + String(err));
    }
  };

  const handleSaveEntryScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoreEditEntry) return;
    try {
      const cleanScore = Math.max(0, Number(newScore) || 0);
      const { error } = await supabase
        .from('contest_entries')
        .update({ score: cleanScore })
        .eq('id', scoreEditEntry.id);
      if (error) throw error;

      setContestEntries((prev) =>
        prev.map((row) => (row.id === scoreEditEntry.id ? { ...row, score: cleanScore } : row))
      );
      logAdminAction({
        actorName,
        actorEmail,
        category: 'settlement',
        action: 'Adjusted Contest Score',
        details: `Set score to ${cleanScore} pts for ${scoreEditEntry.userEmail} in ${scoreEditEntry.contestName}`,
        severity: 'info',
        targetId: scoreEditEntry.id,
      });
      toast.success('Contest participant score updated');
      setScoreEditEntry(null);
    } catch (err) {
      toast.error('Could not update entry score: ' + String(err));
    }
  };

  const handleUpdateReferralStatus = async (ref: ReferralRow, nextStatus: string) => {
    try {
      const { error } = await supabase
        .from('referrals')
        .update({ status: nextStatus })
        .eq('id', ref.id);
      if (error) throw error;

      setReferrals((prev) =>
        prev.map((r) => (r.id === ref.id ? { ...r, status: nextStatus } : r))
      );
      logAdminAction({
        actorName,
        actorEmail,
        category: 'users',
        action: `Updated Referral Status (${nextStatus})`,
        details: `Code ${ref.referral_code} · ${ref.referrerName} → ${ref.referredName}`,
        severity: 'info',
        targetId: ref.id,
      });
      toast.success(`Referral marked as ${nextStatus}`);
    } catch (err) {
      toast.error('Could not update referral: ' + String(err));
    }
  };

  const filteredTips = useMemo(() => {
    return tips.filter((t) => {
      const normRes = (t.result || 'pending').toLowerCase();
      if (tipStatusFilter === 'pending' && normRes !== 'pending' && normRes !== '') return false;
      if (tipStatusFilter === 'won' && normRes !== 'won' && normRes !== 'win') return false;
      if (tipStatusFilter === 'lost' && normRes !== 'lost' && normRes !== 'loss') return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        t.match.toLowerCase().includes(q) ||
        t.prediction.toLowerCase().includes(q) ||
        t.authorName.toLowerCase().includes(q) ||
        t.authorEmail.toLowerCase().includes(q)
      );
    });
  }, [tips, tipStatusFilter, searchQuery]);

  const tipSummary = useMemo(() => {
    const pending = tips.filter((t) => !t.result || t.result.toLowerCase() === 'pending').length;
    const won = tips.filter((t) => ['won', 'win'].includes((t.result || '').toLowerCase())).length;
    const lost = tips.filter((t) => ['lost', 'loss'].includes((t.result || '').toLowerCase())).length;
    return { pending, won, lost };
  }, [tips]);

  const handleExportSectionCSV = () => {
    if (section === 'tips') {
      const headers = ['ID', 'Author', 'Match', 'Pick', 'Odds', 'Likes', 'Result', 'Created At'];
      const rows = filteredTips.map((t) => [
        `"${t.id}"`,
        `"${t.authorEmail}"`,
        `"${t.match.replace(/"/g, '""')}"`,
        `"${t.prediction.replace(/"/g, '""')}"`,
        t.odds ?? '',
        t.likes ?? 0,
        `"${t.result || 'pending'}"`,
        `"${t.created_at || ''}"`,
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `predictpro_community_tips_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${filteredTips.length} community tips`);
      return;
    }

    const headers = ['ID', 'Referrer', 'Referred', 'Code', 'Coins Earned', 'Status', 'Created At'];
    const rows = referrals.map((r) => [
      `"${r.id}"`,
      `"${r.referrerName.replace(/"/g, '""')}"`,
      `"${r.referredName.replace(/"/g, '""')}"`,
      `"${r.referral_code}"`,
      r.coins_earned ?? 0,
      `"${r.status || 'pending'}"`,
      `"${r.created_at}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `predictpro_referrals_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${referrals.length} referral records`);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Community Tips</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{tips.length}</p>
              <p className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                {tipSummary.pending} pending · {tipSummary.won}W / {tipSummary.lost}L
              </p>
            </div>
            <MessageSquare className="h-5 w-5 text-primary shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Contests Hosted</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{contests.length}</p>
              <p className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                {contests.filter((c) => c.status === 'active').length} active now
              </p>
            </div>
            <Trophy className="h-5 w-5 text-amber-500 shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Contest Entries</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">
                {contestEntries.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Feeds verified leaderboard
              </p>
            </div>
            <Award className="h-5 w-5 text-emerald-500 shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Tracked Referrals</p>
              <p className="text-2xl font-bold font-mono tabular-nums mt-1">{referrals.length}</p>
              <p className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                {referrals.reduce((s, r) => s + (r.coins_earned || 0), 0).toLocaleString()} coins awarded
              </p>
            </div>
            <UserPlus className="h-5 w-5 text-sky-500 shrink-0" />
          </CardContent>
        </Card>
      </div>

      {/* Main Workspace */}
      <Card className="border-border/80">
        <CardHeader className="pb-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base font-bold">
                Community Moderation, Contests &amp; Referral Operations
              </CardTitle>
              <CardDescription className="text-xs">
                Settle tipster picks, manage contest standings, and audit member referrals in Supabase. Settled tips and contest scores directly update the public Leaderboard.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                <button
                  type="button"
                  onClick={() => setSection('tips')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === 'tips'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Community Tips ({tips.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSection('contests')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === 'contests'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Contests &amp; Entries ({contests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSection('referrals')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    section === 'referrals'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Referrals ({referrals.length})
                </button>
              </div>

              {section !== 'contests' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportSectionCSV}
                  className="h-8 text-xs gap-1.5 whitespace-nowrap"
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
                className="h-8 text-xs gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>

              <Button
                size="sm"
                onClick={() => setCreateContestOpen(true)}
                className="h-8 text-xs gap-1.5 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                New Contest
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {section === 'tips' && (
            <>
              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tips by match, pick, or author..."
                    className="pl-9 h-9 text-xs"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-muted rounded-lg w-fit">
                  {(['all', 'pending', 'won', 'lost'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setTipStatusFilter(status)}
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                        tipStatusFilter === status
                          ? 'bg-background text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                    <tr>
                      <th className="py-2.5 px-4">Match &amp; Reasoning</th>
                      <th className="py-2.5 px-3">Tipster</th>
                      <th className="py-2.5 px-3">Pick &amp; Odds</th>
                      <th className="py-2.5 px-3 text-right">Votes</th>
                      <th className="py-2.5 px-3">Outcome</th>
                      <th className="py-2.5 px-4 text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                          Loading community tips...
                        </td>
                      </tr>
                    ) : filteredTips.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-muted-foreground">
                          No community tips match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredTips.map((tip) => {
                        const statusNorm = (tip.result || 'pending').toLowerCase();
                        return (
                          <tr key={tip.id} className="hover:bg-muted/20 transition-colors">
                            <td className="py-3 px-4 max-w-xs">
                              <div className="font-semibold text-foreground">{tip.match}</div>
                              <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                                {tip.reasoning}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-medium text-foreground">{tip.authorName}</div>
                              <div className="text-[11px] text-muted-foreground font-mono">
                                {tip.authorEmail}
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums">
                              <div className="font-semibold text-foreground">{tip.prediction}</div>
                              <div className="text-[11px] text-muted-foreground">
                                {tip.odds ? `@ ${Number(tip.odds).toFixed(2)}` : 'No odds'}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-muted-foreground">
                              +{tip.likes ?? 0} / -{tip.dislikes ?? 0}
                            </td>
                            <td className="py-3 px-3 font-mono uppercase">
                              {statusNorm === 'won' || statusNorm === 'win' ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  Won
                                </span>
                              ) : statusNorm === 'lost' || statusNorm === 'loss' ? (
                                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                                  Lost
                                </span>
                              ) : (
                                <span className="text-amber-600 dark:text-amber-400">Pending</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleSettleTip(tip, 'won')}
                                  className="h-7 px-2 text-[11px] text-emerald-600 dark:text-emerald-400"
                                  title="Mark tip won"
                                >
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Won
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleSettleTip(tip, 'lost')}
                                  className="h-7 px-2 text-[11px] text-rose-600 dark:text-rose-400"
                                  title="Mark tip lost"
                                >
                                  <XCircle className="h-3 w-3 mr-1" />
                                  Lost
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleSettleTip(tip, 'pending')}
                                  className="h-7 px-2 text-[11px]"
                                  title="Reset to pending"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteTip(tip)}
                                  className="h-7 px-2 text-[11px] text-rose-500"
                                  title="Delete community tip"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {section === 'contests' && (
            <div className="space-y-6">
              <div className="rounded-lg border overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                    <tr>
                      <th className="py-2.5 px-4">Contest</th>
                      <th className="py-2.5 px-3 text-right">Entry Fee</th>
                      <th className="py-2.5 px-3 text-right">Prize Pool</th>
                      <th className="py-2.5 px-3 text-right">Entries</th>
                      <th className="py-2.5 px-3">Window</th>
                      <th className="py-2.5 px-4 text-right">Status Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {contests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-muted-foreground">
                          <p className="font-medium text-foreground">No prediction contests created yet</p>
                          <p className="text-xs mt-1 mb-3">
                            Create a contest to award leaderboard points and coin prize pools.
                          </p>
                          <Button size="sm" onClick={() => setCreateContestOpen(true)} className="text-xs">
                            Create First Contest
                          </Button>
                        </td>
                      </tr>
                    ) : (
                      contests.map((c) => (
                        <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-foreground">{c.name}</div>
                            {c.description && (
                              <div className="text-[11px] text-muted-foreground line-clamp-1">
                                {c.description}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {c.entry_fee.toLocaleString()} coins
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                            {c.prize_pool.toLocaleString()} coins
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {c.entriesCount}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-muted-foreground">
                            {new Date(c.start_date).toLocaleDateString()} –{' '}
                            {new Date(c.end_date).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Select
                              value={c.status || 'active'}
                              onValueChange={(val) => handleUpdateContestStatus(c, val)}
                            >
                              <SelectTrigger className="w-32 h-7 text-xs ml-auto">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="upcoming">Upcoming</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">Participant Contest Leaderboard Scores</h4>
                <div className="rounded-lg border overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                      <tr>
                        <th className="py-2.5 px-4">Participant</th>
                        <th className="py-2.5 px-3">Contest</th>
                        <th className="py-2.5 px-3 text-right">Score</th>
                        <th className="py-2.5 px-3">Joined</th>
                        <th className="py-2.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {contestEntries.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-muted-foreground">
                            No contest entries submitted yet.
                          </td>
                        </tr>
                      ) : (
                        contestEntries.map((entry) => (
                          <tr key={entry.id} className="hover:bg-muted/20 transition-colors">
                            <td className="py-2.5 px-4">
                              <div className="font-medium text-foreground">{entry.userName}</div>
                              <div className="text-[11px] text-muted-foreground font-mono">
                                {entry.userEmail}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-muted-foreground">
                              {entry.contestName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                              {entry.score.toLocaleString()} pts
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-muted-foreground">
                              {new Date(entry.created_at).toLocaleDateString()}
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px]"
                                onClick={() => {
                                  setScoreEditEntry(entry);
                                  setNewScore(entry.score);
                                }}
                              >
                                Update Score
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === 'referrals' && (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 border-b text-muted-foreground font-medium">
                  <tr>
                    <th className="py-2.5 px-4">Referrer</th>
                    <th className="py-2.5 px-3">Referred Member</th>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3 text-right">Reward</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {referrals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground">
                        No member referrals tracked yet.
                      </td>
                    </tr>
                  ) : (
                    referrals.map((r) => (
                      <tr key={r.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4 font-medium text-foreground">{r.referrerName}</td>
                        <td className="py-3 px-3 text-muted-foreground">{r.referredName}</td>
                        <td className="py-3 px-3 font-mono">{r.referral_code}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                          {(r.coins_earned ?? 0).toLocaleString()} coins
                        </td>
                        <td className="py-3 px-3 capitalize font-mono">
                          <span
                            className={
                              r.status === 'completed' || r.status === 'rewarded'
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-amber-600 dark:text-amber-400'
                            }
                          >
                            {r.status || 'pending'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[11px]"
                              onClick={() => handleUpdateReferralStatus(r, 'completed')}
                            >
                              Approve Reward
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-[11px] text-rose-500"
                              onClick={() => handleUpdateReferralStatus(r, 'rejected')}
                            >
                              Reject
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

      {/* Create Contest Dialog */}
      <Dialog open={createContestOpen} onOpenChange={setCreateContestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Create Prediction Contest</DialogTitle>
            <DialogDescription className="text-xs">
              Publish a new competition to Supabase contests. Active contests appear in member contest lobbies.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateContest} className="space-y-3 py-1">
            <div className="space-y-1">
              <Label className="text-xs">Contest Name</Label>
              <Input
                required
                placeholder="Weekend Premier League Jackpot Challenge"
                value={contestForm.name}
                onChange={(e) => setContestForm({ ...contestForm, name: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Input
                placeholder="Top 10 predictors share the weekend coin prize pool"
                value={contestForm.description}
                onChange={(e) => setContestForm({ ...contestForm, description: e.target.value })}
                className="h-8 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Entry Fee (Coins)</Label>
                <Input
                  type="number"
                  min={0}
                  value={contestForm.entry_fee}
                  onChange={(e) =>
                    setContestForm({ ...contestForm, entry_fee: Number(e.target.value) })
                  }
                  className="h-8 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Prize Pool (Coins)</Label>
                <Input
                  type="number"
                  min={0}
                  value={contestForm.prize_pool}
                  onChange={(e) =>
                    setContestForm({ ...contestForm, prize_pool: Number(e.target.value) })
                  }
                  className="h-8 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Start Date</Label>
                <Input
                  type="datetime-local"
                  value={contestForm.start_date}
                  onChange={(e) => setContestForm({ ...contestForm, start_date: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">End Date</Label>
                <Input
                  type="datetime-local"
                  value={contestForm.end_date}
                  onChange={(e) => setContestForm({ ...contestForm, end_date: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateContestOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={creatingContest}>
                {creatingContest ? 'Creating...' : 'Create Contest'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Entry Score Dialog */}
      <Dialog open={!!scoreEditEntry} onOpenChange={(open) => !open && setScoreEditEntry(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Update Contest Score</DialogTitle>
            <DialogDescription className="text-xs">
              Adjust score for {scoreEditEntry?.userName} in {scoreEditEntry?.contestName}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEntryScore} className="space-y-3 py-1">
            <div className="space-y-1">
              <Label className="text-xs">Score (Points)</Label>
              <Input
                type="number"
                min={0}
                value={newScore}
                onChange={(e) => setNewScore(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setScoreEditEntry(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Score
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
