import { lazy, Suspense, useEffect, useState, useCallback } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { PRIMARY_ADMIN_EMAIL, PRIMARY_ADMIN_NAME, useAdmin } from '@/hooks/useAdmin';
import { Link, useLocation } from 'react-router-dom';
import { 
  DollarSign, Sparkles, LayoutDashboard, Clock, ShieldCheck, 
  Zap, Users, AlertTriangle, LogIn, BarChart3, CheckCircle2, LogOut, Lock,
  Megaphone, Ticket, CheckCheck, Settings2, FileText, Activity, Key, Radio, Globe, Database, ExternalLink,
  Smartphone, Trophy, Flame, Image as ImageIcon, Send, Code2, Languages,
  MessageSquare, CreditCard, Search, Command as CommandIcon, Gauge
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';

const GeminiTelegramAutomationHub = lazy(() => import('@/components/GeminiTelegramAutomationHub').then((m) => ({ default: m.GeminiTelegramAutomationHub })));
const AdminCronJobsManager = lazy(() => import('@/components/AdminCronJobsManager').then((m) => ({ default: m.AdminCronJobsManager })));
const GoogleSearchConsoleHub = lazy(() => import('@/components/GoogleSearchConsoleHub').then((m) => ({ default: m.GoogleSearchConsoleHub })));
const SEOSiteAuditSuite = lazy(() => import('@/components/SEOSiteAuditSuite').then((m) => ({ default: m.SEOSiteAuditSuite })));
const LiveServerSeoInspector = lazy(() => import('@/components/LiveServerSeoInspector').then((m) => ({ default: m.LiveServerSeoInspector })));
const AdSensePolicyAuditor = lazy(() => import('@/components/AdSensePolicyAuditor').then((m) => ({ default: m.AdSensePolicyAuditor })));
const AdminOverviewTab = lazy(() => import('@/components/admin/AdminOverviewTab').then((m) => ({ default: m.AdminOverviewTab })));
const AdminPredictionsTab = lazy(() => import('@/components/admin/AdminPredictionsTab').then((m) => ({ default: m.AdminPredictionsTab })));
const AdminUsersTab = lazy(() => import('@/components/admin/AdminUsersTab').then((m) => ({ default: m.AdminUsersTab })));
const AdminErrorsTab = lazy(() => import('@/components/admin/AdminErrorsTab').then((m) => ({ default: m.AdminErrorsTab })));
const AdminRevenueTab = lazy(() => import('@/components/admin/AdminRevenueTab').then((m) => ({ default: m.AdminRevenueTab })));
const AdminTrendsVisualization = lazy(() => import('@/components/admin/AdminTrendsVisualization').then((m) => ({ default: m.AdminTrendsVisualization })));
const AdminBroadcastBannerManager = lazy(() => import('@/components/admin/AdminBroadcastBannerManager').then((m) => ({ default: m.AdminBroadcastBannerManager })));
const AdminPromoCodesManager = lazy(() => import('@/components/admin/AdminPromoCodesManager').then((m) => ({ default: m.AdminPromoCodesManager })));
const AdminAutoSettlerTab = lazy(() => import('@/components/admin/AdminAutoSettlerTab').then((m) => ({ default: m.AdminAutoSettlerTab })));
const AdminSystemConfigTab = lazy(() => import('@/components/admin/AdminSystemConfigTab').then((m) => ({ default: m.AdminSystemConfigTab })));
const AdminAuditLogTab = lazy(() => import('@/components/admin/AdminAuditLogTab').then((m) => ({ default: m.AdminAuditLogTab })));
const AdminDiagnosticsTab = lazy(() => import('@/components/admin/AdminDiagnosticsTab').then((m) => ({ default: m.AdminDiagnosticsTab })));
const AdminUserRolesManager = lazy(() => import('@/components/admin/AdminUserRolesManager').then((m) => ({ default: m.AdminUserRolesManager })));
const AdminExternalApisTab = lazy(() => import('@/components/admin/AdminExternalApisTab').then((m) => ({ default: m.AdminExternalApisTab })));
const AdminDatabaseTab = lazy(() => import('@/components/admin/AdminDatabaseTab').then((m) => ({ default: m.AdminDatabaseTab })));
const AdminGoogleIndexingSuite = lazy(() => import('@/components/admin/AdminGoogleIndexingSuite').then((m) => ({ default: m.AdminGoogleIndexingSuite })));
const AdminAppStoreStudioTab = lazy(() => import('@/components/admin/AdminAppStoreStudioTab').then((m) => ({ default: m.AdminAppStoreStudioTab })));
const AdminAppStoreMetadataTab = lazy(() => import('@/components/admin/AdminAppStoreMetadataTab').then((m) => ({ default: m.AdminAppStoreMetadataTab })));
const AdminJackpotAndCodesManagerTab = lazy(() => import('@/components/admin/AdminJackpotAndCodesManagerTab').then((m) => ({ default: m.AdminJackpotAndCodesManagerTab })));
const AdminLiveMatchOverrideTab = lazy(() => import('@/components/admin/AdminLiveMatchOverrideTab').then((m) => ({ default: m.AdminLiveMatchOverrideTab })));
const AdminAffiliateManagerTab = lazy(() => import('@/components/admin/AdminAffiliateManagerTab').then((m) => ({ default: m.AdminAffiliateManagerTab })));
const AdminSocialProofStudioTab = lazy(() => import('@/components/admin/AdminSocialProofStudioTab').then((m) => ({ default: m.AdminSocialProofStudioTab })));
const AdminTelegramWebhookTab = lazy(() => import('@/components/admin/AdminTelegramWebhookTab').then((m) => ({ default: m.AdminTelegramWebhookTab })));
const AdminPartnerWidgetStudioTab = lazy(() => import('@/components/admin/AdminPartnerWidgetStudioTab').then((m) => ({ default: m.AdminPartnerWidgetStudioTab })));
const AdminClvAndLocalizationTab = lazy(() => import('@/components/admin/AdminClvAndLocalizationTab').then((m) => ({ default: m.AdminClvAndLocalizationTab })));
const AdminSocialStoryStudioTab = lazy(() => import('@/components/admin/AdminSocialStoryStudioTab').then((m) => ({ default: m.AdminSocialStoryStudioTab })));
const AdminUserAnalysisTab = lazy(() => import('@/components/admin/AdminUserAnalysisTab').then((m) => ({ default: m.AdminUserAnalysisTab })));
const AdminAnalyticsSummary = lazy(() => import('@/components/admin/AdminAnalyticsSummary').then((m) => ({ default: m.AdminAnalyticsSummary })));
const AdminPrivacyAnalyticsCard = lazy(() => import('@/components/admin/AdminPrivacyAnalyticsCard').then((m) => ({ default: m.AdminPrivacyAnalyticsCard })));
const AdminCommunityAndContestsTab = lazy(() => import('@/components/admin/AdminCommunityAndContestsTab').then((m) => ({ default: m.AdminCommunityAndContestsTab })));
const AdminPaymentsAndStoreTab = lazy(() => import('@/components/admin/AdminPaymentsAndStoreTab').then((m) => ({ default: m.AdminPaymentsAndStoreTab })));
const AdminSeoPageSpeedTab = lazy(() => import('@/components/admin/AdminSeoPageSpeedTab').then((m) => ({ default: m.AdminSeoPageSpeedTab })));

interface DailyStat {
  date: string;
  revenue: number;
  transactions: number;
}

export default function AdminDashboard() {
  const location = useLocation();
  const { user, session, loading: authLoading, signOut, signInWithGoogle } = useAuth();
  const { 
    isAdmin, 
    isPrimaryAdmin, 
    designatedAdminName, 
    designatedAdminEmail, 
    checking: adminChecking, 
  } = useAdmin();
  
  const [commandOpen, setCommandOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<string>(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    if (tabParam) return tabParam;
    if (location.pathname.includes('/app-store-metadata')) return 'app-store-metadata';
    if (location.pathname.includes('/user-analysis')) return 'user-analysis';
    if (location.pathname.includes('/community-contests')) return 'community-contests';
    if (location.pathname.includes('/payments-store')) return 'payments-store';
    if (location.pathname.includes('/users')) return 'users';
    if (location.pathname.includes('/pagespeed')) return 'seo-audit';
    if (location.pathname.includes('/seo')) return 'seo';
    if (location.pathname.includes('/roles')) return 'roles';
    if (location.pathname.includes('/apis')) return 'external-apis';
    return 'overview';
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    } else if (location.pathname.includes('/app-store-metadata')) {
      setActiveTab('app-store-metadata');
    } else if (location.pathname.includes('/user-analysis')) {
      setActiveTab('user-analysis');
    } else if (location.pathname.includes('/community-contests')) {
      setActiveTab('community-contests');
    } else if (location.pathname.includes('/payments-store')) {
      setActiveTab('payments-store');
    } else if (location.pathname.includes('/users')) {
      setActiveTab('users');
    } else if (location.pathname.includes('/pagespeed')) {
      setActiveTab('seo-audit');
    } else if (location.pathname.includes('/seo')) {
      setActiveTab('seo');
    } else if (location.pathname.includes('/roles')) {
      setActiveTab('roles');
    }
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isAdmin) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdmin]);

  const jumpToTab = (tabId: string) => {
    setActiveTab(tabId);
    setCommandOpen(false);
    if (window.scrollY > 250) {
      window.scrollTo({ top: 140, behavior: 'smooth' });
    }
  };

  const [stats, setStats] = useState({
    mrr: 0,
    totalRevenue: 0,
    activeUsers: 0,
    totalTransactions: 0,
    totalPredictions: 0,
    errorCount: 0,
  });
  const [dailyData, setDailyData] = useState<DailyStat[]>([]);
  const [planBreakdown, setPlanBreakdown] = useState<{ plan: string; count: number; revenue: number }[]>([]);
  const [fetching, setFetching] = useState(true);

  const loadStats = useCallback(async () => {
    setFetching(true);
    try {
      // 1. Transactions & Revenue
      const { data: txData } = await supabase
        .from('transactions')
        .select('amount, created_at, type')
        .eq('status', 'completed');

      const transactions = txData ?? [];
      const totalRevenue = transactions.reduce((s, t) => s + (t.amount ?? 0), 0);

      // 2. Daily revenue (last 30 days)
      const now = new Date();
      const daily: Record<string, DailyStat> = {};
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        daily[key] = { date: key, revenue: 0, transactions: 0 };
      }
      transactions.forEach(t => {
        const key = t.created_at?.slice(0, 10);
        if (key && daily[key]) {
          daily[key].revenue += t.amount ?? 0;
          daily[key].transactions++;
        }
      });
      setDailyData(Object.values(daily));

      // 3. Subscriptions
      const { data: subs } = await supabase
        .from('subscriptions')
        .select('plan, price_kes')
        .eq('status', 'active');

      const plans: Record<string, { count: number; revenue: number }> = {};
      (subs ?? []).forEach(s => {
        if (!plans[s.plan]) plans[s.plan] = { count: 0, revenue: 0 };
        plans[s.plan].count++;
        plans[s.plan].revenue += s.price_kes ?? 0;
      });
      const mrr = Object.values(plans).reduce((s, p) => s + p.revenue, 0);
      setPlanBreakdown(Object.entries(plans).map(([plan, v]) => ({ plan, ...v })));

      // 4. Profiles
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { count: activeUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('updated_at', thirtyDaysAgo.toISOString());

      // 5. Total Predictions
      const { count: predictionsCount } = await supabase
        .from('predictions')
        .select('*', { count: 'exact', head: true });

      // 6. Captured Errors
      const { count: errorsCount } = await supabase
        .from('error_logs')
        .select('*', { count: 'exact', head: true });

      setStats({
        mrr,
        totalRevenue,
        activeUsers: activeUsers ?? 0,
        totalTransactions: transactions.length,
        totalPredictions: predictionsCount ?? 0,
        errorCount: errorsCount ?? 0,
      });
    } catch {
      // Keep zeroed stats on connection standby
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadStats();
    }
  }, [isAdmin, loadStats]);

  if (authLoading || adminChecking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          <p className="text-xs text-muted-foreground">Authenticating Administrator Privileges...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated or not an admin, show strict security gateway card
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-28 max-w-lg flex flex-col items-center justify-center">
          <Card className="w-full text-center border-rose-500/30 shadow-xl overflow-hidden">
            <div className="h-1.5 bg-rose-500 w-full" />
            <CardContent className="p-8 space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
                <Lock className="h-7 w-7" />
              </div>
              
              <div className="space-y-1.5">
                <Badge variant="outline" className="text-[11px] text-rose-500 border-rose-500/30 bg-rose-500/5 mb-1">
                  Access Restricted
                </Badge>
                <h2 className="text-xl font-bold tracking-tight">Admin Operations Terminal</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  PredictPro operations hub is locked and restricted to designated administrator <strong className="text-foreground">{designatedAdminName}</strong> ({designatedAdminEmail}).
                </p>
              </div>

              {user ? (
                <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-xs text-left space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Current Account:</span>
                    <span className="text-[10px] text-rose-500 font-semibold uppercase tracking-wider">Standard Member</span>
                  </div>
                  <div className="font-semibold text-foreground font-mono truncate">{user.email}</div>
                  <div className="text-[11px] text-muted-foreground">
                    Only {designatedAdminName} ({designatedAdminEmail}) is authorized to access the Admin Dashboard. Sign out and authenticate with the sole admin account to continue.
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-muted/40 text-xs text-muted-foreground border">
                  Authentication required. Sign in as {designatedAdminName} ({designatedAdminEmail}) using your verified password or Google account to continue.
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                {!user ? (
                  <>
                    <Link to="/auth?mode=login" className="block w-full">
                      <Button className="w-full gap-2 text-xs font-bold">
                        <LogIn className="h-4 w-4" />
                        Sign In as {designatedAdminName}
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => signInWithGoogle().catch(() => {})}
                      className="w-full gap-2 text-xs"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Continue with Google ({PRIMARY_ADMIN_EMAIL})
                    </Button>
                  </>
                ) : (
                  <Button 
                    variant="outline"
                    className="w-full gap-2 text-xs border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
                    onClick={async () => {
                      await signOut();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out &amp; Switch Account
                  </Button>
                )}
                
                <Link to="/" className="block w-full">
                  <Button variant="ghost" className="w-full text-xs">
                    Return to Predictions
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="PredictPro Admin & Model Telemetry Console"
        description="PredictPro administrative management console, SEO automation triggers, and system analytics."
        noIndex={true}
      />
      <Navbar />
      <main className="container mx-auto px-4 py-24 pb-20 md:pb-8 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Admin Operations & Control</h1>
              <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 gap-1 bg-emerald-500/5 text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                {designatedAdminName} (Sole Admin)
              </Badge>
              <Badge variant="outline" className="text-sky-500 border-sky-500/30 gap-1 bg-sky-500/5 text-[10px]">
                <CheckCircle2 className="h-3 w-3" />
                Root Administrator
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Administrator terminal: <span className="font-semibold text-foreground">{PRIMARY_ADMIN_NAME} ({user?.email})</span>. Live platform telemetry, Gemini AI automations, match prediction publishing, error monitoring, and sole-administrator access controls.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link to="/admin/system-health">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs px-2.5 border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>System Health</span>
              </Button>
            </Link>
            <Link to="/admin/automation">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs px-2.5 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Automation Ops</span>
              </Button>
            </Link>
            <Link to="/admin/data-control">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs px-2.5 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Data Control Hub</span>
              </Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="h-8 gap-2 text-xs px-2.5 border-border/80 bg-card hover:bg-muted/60"
            >
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Quick Jump</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                <CommandIcon className="h-2.5 w-2.5" />K
              </kbd>
            </Button>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              Admin Session: <strong className="text-foreground">{isPrimaryAdmin ? designatedAdminName : PRIMARY_ADMIN_NAME}</strong>
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <Tabs 
          value={activeTab} 
          onValueChange={(val) => {
            setActiveTab(val);
            if (window.scrollY > 250) {
              window.scrollTo({ top: 140, behavior: 'smooth' });
            }
          }} 
          className="w-full space-y-6"
        >
          <div className="sticky top-14 z-20 bg-background/95 backdrop-blur-md pt-1 pb-2 overflow-x-auto border-b border-border/50">
            <TabsList className="inline-flex h-10 items-center justify-start rounded-xl bg-muted p-1 text-muted-foreground">
              <TabsTrigger value="overview" className="gap-2 text-xs">
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Overview</span>
              </TabsTrigger>

              <TabsTrigger value="user-analysis" className="gap-2 text-xs">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                <span>User Analysis &amp; Cohorts</span>
              </TabsTrigger>

              <TabsTrigger value="app-stores" className="gap-2 text-xs">
                <Smartphone className="h-3.5 w-3.5 text-emerald-500" />
                <span>App Stores &amp; APK</span>
              </TabsTrigger>

              <TabsTrigger value="app-store-metadata" className="gap-2 text-xs">
                <FileText className="h-3.5 w-3.5 text-emerald-500" />
                <span>App Store Metadata</span>
              </TabsTrigger>

              <TabsTrigger value="jackpot-codes" className="gap-2 text-xs">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                <span>Jackpot &amp; Booking Codes</span>
              </TabsTrigger>

              <TabsTrigger value="editorial-overrides" className="gap-2 text-xs">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                <span>MOTD &amp; Overrides</span>
              </TabsTrigger>

              <TabsTrigger value="affiliates" className="gap-2 text-xs">
                <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                <span>Affiliate Links &amp; CPA</span>
              </TabsTrigger>

              <TabsTrigger value="social-studio" className="gap-2 text-xs">
                <ImageIcon className="h-3.5 w-3.5 text-sky-500" />
                <span>Social PNG &amp; Proof Studio</span>
              </TabsTrigger>

              <TabsTrigger value="telegram-webhooks" className="gap-2 text-xs">
                <Send className="h-3.5 w-3.5 text-emerald-500" />
                <span>Auto-Poster &amp; Webhooks</span>
              </TabsTrigger>

              <TabsTrigger value="partner-widgets" className="gap-2 text-xs">
                <Code2 className="h-3.5 w-3.5 text-sky-500" />
                <span>Partner SEO Widgets</span>
              </TabsTrigger>

              <TabsTrigger value="clv-localization" className="gap-2 text-xs">
                <Languages className="h-3.5 w-3.5 text-emerald-500" />
                <span>CLV &amp; 5-Lang Studio</span>
              </TabsTrigger>

              <TabsTrigger value="inplay-social" className="gap-2 text-xs">
                <Activity className="h-3.5 w-3.5 text-rose-500" />
                <span>In-Play &amp; 9:16 Studio</span>
              </TabsTrigger>

              <TabsTrigger value="external-apis" className="gap-2 text-xs">
                <Radio className="h-3.5 w-3.5 text-emerald-500" />
                <span>External APIs &amp; Latency</span>
              </TabsTrigger>

              <TabsTrigger value="trends" className="gap-2 text-xs">
                <BarChart3 className="h-3.5 w-3.5 text-sky-500" />
                <span>Trends & DAU</span>
              </TabsTrigger>

              <TabsTrigger value="predictions" className="gap-2 text-xs">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>Predictions</span>
              </TabsTrigger>

              <TabsTrigger value="community-contests" className="gap-2 text-xs">
                <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
                <span>Tips &amp; Contests</span>
              </TabsTrigger>

              <TabsTrigger value="payments-store" className="gap-2 text-xs">
                <CreditCard className="h-3.5 w-3.5 text-amber-500" />
                <span>Payments &amp; VIP Store</span>
              </TabsTrigger>

              <TabsTrigger value="settler" className="gap-2 text-xs">
                <CheckCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Auto-Settler</span>
              </TabsTrigger>

              <TabsTrigger value="broadcasts" className="gap-2 text-xs">
                <Megaphone className="h-3.5 w-3.5 text-amber-500" />
                <span>Broadcasts</span>
              </TabsTrigger>

              <TabsTrigger value="promos" className="gap-2 text-xs">
                <Ticket className="h-3.5 w-3.5 text-primary" />
                <span>Promo Vouchers</span>
              </TabsTrigger>

              <TabsTrigger value="users" className="gap-2 text-xs">
                <Users className="h-3.5 w-3.5 text-violet-500" />
                <span>Users & Coins</span>
              </TabsTrigger>

              <TabsTrigger value="roles" className="gap-2 text-xs">
                <Key className="h-3.5 w-3.5 text-amber-500" />
                <span>Supabase Admins &amp; Roles</span>
              </TabsTrigger>

              <TabsTrigger value="revenue" className="gap-2 text-xs">
                <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                <span>Revenue</span>
              </TabsTrigger>

              <TabsTrigger value="automation" className="gap-2 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>AI & Telegram</span>
              </TabsTrigger>

              <TabsTrigger value="crons" className="gap-2 text-xs">
                <Clock className="h-3.5 w-3.5 text-emerald-500" />
                <span>Cron Jobs</span>
              </TabsTrigger>

              <TabsTrigger value="config" className="gap-2 text-xs">
                <Settings2 className="h-3.5 w-3.5 text-primary" />
                <span>Feature Flags</span>
              </TabsTrigger>

              <TabsTrigger value="audit" className="gap-2 text-xs">
                <FileText className="h-3.5 w-3.5 text-violet-500" />
                <span>Audit Trail</span>
              </TabsTrigger>

              <TabsTrigger value="diagnostics" className="gap-2 text-xs">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                <span>Diagnostics</span>
              </TabsTrigger>

              <TabsTrigger value="seo" className="gap-2 text-xs">
                <Globe className="h-3.5 w-3.5 text-sky-500" />
                <span>SEO &amp; Indexing</span>
              </TabsTrigger>

              <TabsTrigger value="seo-audit" className="gap-2 text-xs">
                <Gauge className="h-3.5 w-3.5 text-emerald-500" />
                <span>SEO &amp; PageSpeed</span>
              </TabsTrigger>

              <TabsTrigger value="database" className="gap-2 text-xs">
                <Database className="h-3.5 w-3.5 text-teal-500" />
                <span>Database &amp; Supabase</span>
              </TabsTrigger>

              <TabsTrigger value="errors" className="gap-2 text-xs">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                <span>Errors ({stats.errorCount})</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Overview Tab */}
          <Suspense fallback={<div className="p-6 text-xs text-muted-foreground">Loading module...</div>}>
          <TabsContent value="overview" className="space-y-6">
            <AdSensePolicyAuditor />
            <AdminPrivacyAnalyticsCard accessToken={session?.access_token} />
            <AdminOverviewTab 
              stats={stats} 
              onRefresh={loadStats} 
              fetching={fetching} 
              onNavigateTab={setActiveTab} 
            />
          </TabsContent>

          {/* User Analysis & Behavioral Intelligence Tab */}
          <TabsContent value="user-analysis" className="space-y-6">
            <AdminUserAnalysisTab />
          </TabsContent>

          {/* App Store Publishing & Native Packaging Studio Tab */}
          <TabsContent value="app-stores" className="space-y-6">
            <AdminAppStoreStudioTab />
          </TabsContent>

          {/* App Store Metadata & Asset Generator Tab */}
          <TabsContent value="app-store-metadata" className="space-y-6">
            <AdminAppStoreMetadataTab />
          </TabsContent>

          {/* Jackpot Banker Curator & Verified Booking Codes Tab */}
          <TabsContent value="jackpot-codes" className="space-y-6">
            <AdminJackpotAndCodesManagerTab />
          </TabsContent>

          {/* Live Match Editorial Overrides & MOTD Pinning Tab */}
          <TabsContent value="editorial-overrides" className="space-y-6">
            <AdminLiveMatchOverrideTab />
          </TabsContent>

          {/* Geo-Targeted Affiliate Partner Links & CPA Conversions Tab */}
          <TabsContent value="affiliates" className="space-y-6">
            <AdminAffiliateManagerTab />
          </TabsContent>

          {/* 2x Retina Social Story & Square PNG Proof Studio Tab */}
          <TabsContent value="social-studio" className="space-y-6">
            <AdminSocialProofStudioTab />
          </TabsContent>

          {/* Telegram Bot API & WhatsApp/Discord Webhook Auto-Poster Studio Tab */}
          <TabsContent value="telegram-webhooks" className="space-y-6">
            <AdminTelegramWebhookTab />
          </TabsContent>

          {/* Embeddable Partner Widgets & SEO Backlink Generator Tab */}
          <TabsContent value="partner-widgets" className="space-y-6">
            <AdminPartnerWidgetStudioTab />
          </TabsContent>

          {/* 5-Language Broadcasts & CLV Steam Seeder Tab */}
          <TabsContent value="clv-localization" className="space-y-6">
            <AdminClvAndLocalizationTab />
          </TabsContent>

          {/* In-Play Momentum & 9:16 Social Story Studio Tab */}
          <TabsContent value="inplay-social" className="space-y-6">
            <AdminSocialStoryStudioTab />
          </TabsContent>

          {/* External APIs & Latency Monitor Tab */}
          <TabsContent value="external-apis" className="space-y-6">
            <AdminExternalApisTab />
          </TabsContent>

          {/* Trends & Accuracy Tab */}
          <TabsContent value="trends" className="space-y-6">
            <AdminPrivacyAnalyticsCard accessToken={session?.access_token} />
            <AdminAnalyticsSummary onNavigateTab={setActiveTab} />
            <AdminTrendsVisualization onViewPredictions={() => setActiveTab('predictions')} />
          </TabsContent>

          {/* Predictions Tab */}
          <TabsContent value="predictions" className="space-y-6">
            <AdminPredictionsTab />
          </TabsContent>

          {/* Community Tips, Contests & Referrals Operations Tab */}
          <TabsContent value="community-contests" className="space-y-6">
            <AdminCommunityAndContestsTab />
          </TabsContent>

          {/* Payments Ledger, VIP Subscriptions & Coin Store Catalog Tab */}
          <TabsContent value="payments-store" className="space-y-6">
            <AdminPaymentsAndStoreTab />
          </TabsContent>

          {/* Match Auto-Settler Tab */}
          <TabsContent value="settler" className="space-y-6">
            <AdminAutoSettlerTab />
          </TabsContent>

          {/* Broadcasts & Banners Tab */}
          <TabsContent value="broadcasts" className="space-y-6">
            <AdminBroadcastBannerManager />
          </TabsContent>

          {/* Promo Vouchers & Economy Tab */}
          <TabsContent value="promos" className="space-y-6">
            <AdminPromoCodesManager />
          </TabsContent>

          {/* Users & Economy Tab */}
          <TabsContent value="users" className="space-y-6">
            <AdminUsersTab />
          </TabsContent>

          {/* Admin Roles & Privileges Tab */}
          <TabsContent value="roles" className="space-y-6">
            <AdminUserRolesManager />
          </TabsContent>

          {/* Revenue Tab */}
          <TabsContent value="revenue" className="space-y-6">
            <AdminRevenueTab 
              stats={stats} 
              dailyData={dailyData} 
              planBreakdown={planBreakdown} 
              fetching={fetching} 
            />
          </TabsContent>

          {/* AI & Telegram Automation Tab */}
          <TabsContent value="automation" className="space-y-6">
            <GeminiTelegramAutomationHub />
          </TabsContent>

          {/* Cron Jobs Tab */}
          <TabsContent value="crons" className="space-y-6">
            <AdminCronJobsManager />
          </TabsContent>

          {/* Feature Flags & System Config Tab */}
          <TabsContent value="config" className="space-y-6">
            <AdminSystemConfigTab />
          </TabsContent>

          {/* Admin Audit Trail & Ledger Tab */}
          <TabsContent value="audit" className="space-y-6">
            <AdminAuditLogTab />
          </TabsContent>

          {/* System Health & Diagnostics Tab */}
          <TabsContent value="diagnostics" className="space-y-6">
            <AdminDiagnosticsTab />
          </TabsContent>

          {/* SEO & Search Indexing Tab */}
          <TabsContent value="seo" className="space-y-6">
            <Card className="border-sky-500/30 bg-sky-500/5">
              <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-sky-500" />
                    <h3 className="text-sm font-bold text-foreground">
                      SEO Command Center &amp; Search Engine Indexing
                    </h3>
                    <Badge variant="outline" className="text-[10px] text-sky-500 border-sky-500/30">
                      Vincent Mwangangi Private Admin Tool
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Direct access to Google Indexing Cron triggers, continental Africa broadcasts, Google Search Console integration, IndexNow pings, and technical SEO site audit.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 border-sky-500/30 text-sky-600 dark:text-sky-400">
                    <Link to="/ahrefs-opportunities">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Ahrefs 12-Pillar Console
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                    <Link to="/seo-indexing">
                      <ExternalLink className="h-3.5 w-3.5" />
                      IndexNow &amp; Sitemap Console
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveTab('seo-audit')}
                    className="h-8 text-xs gap-1.5 border-primary/40 text-primary"
                  >
                    <Gauge className="h-3.5 w-3.5" />
                    PageSpeed &amp; Vitals
                  </Button>
                </div>
              </CardContent>
            </Card>

            <AdSensePolicyAuditor />
            <LiveServerSeoInspector />
            <AdminGoogleIndexingSuite />
            <GoogleSearchConsoleHub />
            <SEOSiteAuditSuite />
          </TabsContent>

          {/* SEO & PageSpeed Audit Tab */}
          <TabsContent value="seo-audit" className="space-y-6">
            <AdminSeoPageSpeedTab />
          </TabsContent>

          {/* Database & Supabase Tab */}
          <TabsContent value="database" className="space-y-6">
            <AdminDatabaseTab />
          </TabsContent>

          {/* Error Logs Tab */}
          <TabsContent value="errors" className="space-y-6">
            <AdminErrorsTab />
          </TabsContent>
          </Suspense>
        </Tabs>
      </main>

      {/* Admin Command Palette (Cmd/Ctrl + K) */}
      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Jump to any admin console module (e.g. tips, payments, predictions, database)..." />
        <CommandList>
          <CommandEmpty>No matching admin module found.</CommandEmpty>
          <CommandGroup heading="Operations & Analytics">
            <CommandItem onSelect={() => jumpToTab('overview')}>
              <LayoutDashboard className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Overview</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('user-analysis')}>
              <Activity className="mr-2 h-4 w-4 text-emerald-500" />
              <span>User Analysis &amp; Cohorts</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('trends')}>
              <BarChart3 className="mr-2 h-4 w-4 text-sky-500" />
              <span>Trends &amp; DAU</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('revenue')}>
              <DollarSign className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Revenue Analytics</span>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Community, Payments & Content">
            <CommandItem onSelect={() => jumpToTab('community-contests')}>
              <MessageSquare className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Tips, Contests &amp; Referrals</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('payments-store')}>
              <CreditCard className="mr-2 h-4 w-4 text-amber-500" />
              <span>Payments, VIP &amp; Coin Store</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('predictions')}>
              <Zap className="mr-2 h-4 w-4 text-amber-500" />
              <span>Predictions Catalog (VIP, Edit, Delete)</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('settler')}>
              <CheckCheck className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Auto-Settler</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('users')}>
              <Users className="mr-2 h-4 w-4 text-violet-500" />
              <span>Users &amp; Coins</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('jackpot-codes')}>
              <Trophy className="mr-2 h-4 w-4 text-amber-500" />
              <span>Jackpot &amp; Booking Codes</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('editorial-overrides')}>
              <Flame className="mr-2 h-4 w-4 text-orange-500" />
              <span>MOTD &amp; Overrides</span>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Automation, Growth & Distribution">
            <CommandItem onSelect={() => jumpToTab('automation')}>
              <Sparkles className="mr-2 h-4 w-4 text-primary" />
              <span>AI &amp; Telegram</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('telegram-webhooks')}>
              <Send className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Auto-Poster &amp; Webhooks</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('broadcasts')}>
              <Megaphone className="mr-2 h-4 w-4 text-amber-500" />
              <span>Broadcasts &amp; Banners</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('promos')}>
              <Ticket className="mr-2 h-4 w-4 text-primary" />
              <span>Promo Vouchers</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('affiliates')}>
              <DollarSign className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Affiliate Links &amp; CPA</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('seo')}>
              <Globe className="mr-2 h-4 w-4 text-sky-500" />
              <span>SEO &amp; Indexing</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('seo-audit')}>
              <Gauge className="mr-2 h-4 w-4 text-emerald-500" />
              <span>SEO &amp; PageSpeed Audit (Core Web Vitals)</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('app-stores')}>
              <Smartphone className="mr-2 h-4 w-4 text-emerald-500" />
              <span>App Stores &amp; APK</span>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="System, Database & Compliance">
            <CommandItem onSelect={() => { setCommandOpen(false); window.location.assign('/admin/data-control'); }}>
              <Database className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Football Engine Data Control (/admin/data-control)</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('database')}>
              <Database className="mr-2 h-4 w-4 text-teal-500" />
              <span>Database &amp; Supabase (12-Table Health)</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('roles')}>
              <Key className="mr-2 h-4 w-4 text-amber-500" />
              <span>Supabase Admins &amp; Roles</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('crons')}>
              <Clock className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Cron Jobs</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('config')}>
              <Settings2 className="mr-2 h-4 w-4 text-primary" />
              <span>Feature Flags</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('audit')}>
              <FileText className="mr-2 h-4 w-4 text-violet-500" />
              <span>Audit Trail</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('diagnostics')}>
              <Activity className="mr-2 h-4 w-4 text-emerald-500" />
              <span>Diagnostics</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('external-apis')}>
              <Radio className="mr-2 h-4 w-4 text-emerald-500" />
              <span>External APIs &amp; Latency</span>
            </CommandItem>
            <CommandItem onSelect={() => jumpToTab('errors')}>
              <AlertTriangle className="mr-2 h-4 w-4 text-rose-500" />
              <span>Errors ({stats.errorCount})</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <Footer />
    </div>
  );
}
