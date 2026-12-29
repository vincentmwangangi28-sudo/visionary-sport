import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { useTelegramAlerts } from '@/hooks/useTelegramAlerts';
import { usePredictions } from '@/hooks/usePredictions';
import { useBetSlip } from '@/hooks/useBetSlip';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { resolvePickOdds } from '@/utils/predictionOdds';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  Bell,
  Send,
  MessageCircle,
  Zap,
  CheckCircle2,
  Radio,
  Activity,
  ArrowUpRight,
  Plus,
  Bookmark,
} from 'lucide-react';
import type { SharpAlertTriggerItem } from '@/server/dailyBriefingHandler';

interface AlertTriggerConfig {
  id: string;
  title: string;
  description: string;
  thresholdBadge: string;
  enabled: boolean;
}

const TRIGGERS_STORAGE_KEY = 'predictpro_alert_center_triggers_v1';
const CUSTOM_CHAT_ID_KEY = 'predictpro_custom_telegram_chat_id';
const MIN_CONF_STORAGE_KEY = 'predictpro_alert_min_conf_v1';

const DEFAULT_TRIGGERS: AlertTriggerConfig[] = [
  {
    id: 'banker-drops',
    title: 'Daily 80%+ Confidence AI Banker Drops',
    description: 'Instant push when our Bivariate Poisson + Elo model identifies a match with >= 80% win probability.',
    thresholdBadge: '>= 80% Conf',
    enabled: true,
  },
  {
    id: 'late-goal-spikes',
    title: "75'+ Late Goal In-Play Pressure Spikes",
    description: 'Triggered when live attacking pressure and trailing-favorite xG indicate an imminent late goal.',
    thresholdBadge: "75'–90' Live",
    enabled: true,
  },
  {
    id: 'clv-steam-moves',
    title: 'Sharp Money & CLV Odds Steam Alerts',
    description: 'Alerts when bookmaker odds drop > 8% against public ticket splits before kickoff.',
    thresholdBadge: '+4.5% EV Edge',
    enabled: true,
  },
  {
    id: 'slip-settlement',
    title: 'My Active Bet Slip Leg Auto-Settlement',
    description: 'Real-time goal and full-time settlement notifications for legs inside your active Bet Slip.',
    thresholdBadge: 'ESPN FT Sync',
    enabled: true,
  },
];

export const AlertCenterPage: React.FC = () => {
  const { data: predictions = [] } = usePredictions(7);
  const { addSelection } = useBetSlip();
  const {
    isAuthenticated,
    syncStatus,
    pinnedLeagues,
    pinnedTeams,
    notificationPreferences,
    updateNotificationPreferences,
  } = usePinnedFavorites();
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [minConfidence, setMinConfidence] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(MIN_CONF_STORAGE_KEY));
      return [70, 75, 80, 85].includes(saved) ? saved : 75;
    } catch {
      return 75;
    }
  });
  const [customChatId, setCustomChatId] = useState<string>(() => {
    try {
      return localStorage.getItem(CUSTOM_CHAT_ID_KEY) || '@predictproAi';
    } catch {
      return '@predictproAi';
    }
  });

  const {
    isSending,
    autoAlertsEnabled,
    setAutoAlertsEnabled,
    sentAlertsLog,
    sendHighConfidenceAlert,
  } = useTelegramAlerts({ channel: customChatId, autoCheckOnMount: false });

  const [triggers, setTriggers] = useState<AlertTriggerConfig[]>(() => {
    try {
      const saved = localStorage.getItem(TRIGGERS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_TRIGGERS;
    } catch {
      return DEFAULT_TRIGGERS;
    }
  });

  const [webPushStatus, setWebPushStatus] = useState<'granted' | 'default' | 'denied' | 'unsupported'>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  const [serverAlerts, setServerAlerts] = useState<{
    bankerAlerts: SharpAlertTriggerItem[];
    sharpSteamAlerts: SharpAlertTriggerItem[];
  }>({ bankerAlerts: [], sharpSteamAlerts: [] });
  const [alertsLoading, setAlertsLoading] = useState<boolean>(true);

  // Hydrate Alert Center rules from synced cloud user_preferences when signed in
  useEffect(() => {
    if (!isAuthenticated || !notificationPreferences.alertCenter) return;
    const synced = notificationPreferences.alertCenter;
    if ([70, 75, 80, 85].includes(synced.minConfidence)) {
      setMinConfidence(synced.minConfidence);
      try {
        localStorage.setItem(MIN_CONF_STORAGE_KEY, String(synced.minConfidence));
      } catch {
        // ignore
      }
    }
    if (synced.customChatId) {
      setCustomChatId(synced.customChatId);
      try {
        localStorage.setItem(CUSTOM_CHAT_ID_KEY, synced.customChatId);
      } catch {
        // ignore
      }
    }
    if (Array.isArray(synced.enabledTriggerIds)) {
      const enabledSet = new Set(synced.enabledTriggerIds);
      setTriggers((prev) => {
        const next = prev.map((t) => ({ ...t, enabled: enabledSet.has(t.id) }));
        try {
          localStorage.setItem(TRIGGERS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [isAuthenticated, notificationPreferences.alertCenter]);

  const persistAlertCenterSync = (
    nextMinConf: number,
    nextTriggers: AlertTriggerConfig[],
    nextChatId: string
  ) => {
    if (!isAuthenticated) return;
    updateNotificationPreferences({
      alertCenter: {
        minConfidence: nextMinConf,
        enabledTriggerIds: nextTriggers.filter((t) => t.enabled).map((t) => t.id),
        customChatId: nextChatId.trim() || '@predictproAi',
      },
    });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/daily-briefing?type=alerts');
        if (!res.ok) return;
        const json = await res.json();
        if (!active) return;
        setServerAlerts({
          bankerAlerts: Array.isArray(json?.bankerAlerts) ? json.bankerAlerts : [],
          sharpSteamAlerts: Array.isArray(json?.sharpSteamAlerts) ? json.sharpSteamAlerts : [],
        });
      } catch {
        // Fallback to local predictions memo below
      } finally {
        if (active) setAlertsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const topRealFixtures = useMemo(() => {
    return [...predictions]
      .filter((p) => p.status !== 'finished')
      .sort((a, b) => (b.confidence_score || 0) - (a.confidence_score || 0))
      .slice(0, 5);
  }, [predictions]);

  const activeAlertItems = useMemo<SharpAlertTriggerItem[]>(() => {
    const merged = [...serverAlerts.bankerAlerts, ...serverAlerts.sharpSteamAlerts];
    const source: SharpAlertTriggerItem[] = merged.length > 0
      ? merged
      : topRealFixtures
          .filter((m) => (m.confidence_score || m.confidence || 0) >= minConfidence)
          .map((m) => {
            const conf = Math.round(m.confidence_score || m.confidence || 0);
            const odds = Number(resolvePickOdds(m, 1.72));
            return {
              id: `client-${m.id}`,
              type: 'banker' as const,
              match: `${m.home_team} vs ${m.away_team}`,
              league: m.competition || m.league || 'Global Matchday',
              slug: `${m.home_team}-${m.away_team}`
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-'),
              kickoff: m.match_date,
              market: m.predicted_outcome || m.prediction || 'Home Win (1)',
              odds,
              confidencePct: conf,
              edgeSummary: `Model win probability ${conf}% vs decimal odds @ ${odds.toFixed(2)}`,
            };
          });

    return source
      .filter((item) => {
        if (item.type === 'banker' && item.confidencePct < minConfidence) return false;
        if (!onlyPinned) return true;
        const leagueMatch = pinnedLeagues.some((l) =>
          item.league.toLowerCase().includes(l.toLowerCase())
        );
        const teamMatch = pinnedTeams.some((t) =>
          item.match.toLowerCase().includes(t.toLowerCase())
        );
        return leagueMatch || teamMatch;
      })
      .slice(0, 8);
  }, [serverAlerts, topRealFixtures, minConfidence, onlyPinned, pinnedLeagues, pinnedTeams]);

  const handleMinConfidenceChange = (val: number) => {
    setMinConfidence(val);
    try {
      localStorage.setItem(MIN_CONF_STORAGE_KEY, String(val));
    } catch {
      // ignore
    }
    persistAlertCenterSync(val, triggers, customChatId);
  };

  const handleAddAlertToSlip = (alert: SharpAlertTriggerItem) => {
    const [homeTeam, awayTeam] = alert.match.split(' vs ');
    addSelection({
      id: `alert-${alert.id}`,
      match: alert.match,
      homeTeam: homeTeam || alert.match,
      awayTeam: awayTeam || '',
      league: alert.league,
      matchDate: alert.kickoff,
      market: alert.market,
      odds: alert.odds,
      confidence: alert.confidencePct,
    });
    toast.success(`Added ${alert.match} (${alert.market} @ ${alert.odds.toFixed(2)}) to Bet Slip`);
  };

  const handleToggleTrigger = (id: string) => {
    const updated = triggers.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t));
    setTriggers(updated);
    try {
      localStorage.setItem(TRIGGERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    persistAlertCenterSync(minConfidence, updated, customChatId);
    const target = updated.find((t) => t.id === id);
    if (target) {
      toast.success(`${target.title}: ${target.enabled ? 'Enabled' : 'Paused'}`);
    }
  };

  const handleEnableWebPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setWebPushStatus('unsupported');
      toast.info('This browser does not support native Web-Push notifications.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setWebPushStatus(perm);
      if (perm === 'granted') {
        new Notification('PredictPro Alert Center Connected', {
          body: `You will receive alerts for >= ${minConfidence}% confidence picks.`,
        });
        toast.success('Browser Web-Push Notifications activated!');
      } else {
        toast.info('Browser notification permission set to: ' + perm);
      }
    } catch {
      toast.error('Unable to request browser notification permission.');
    }
  };

  const handleSendTestTelegramAlert = async () => {
    const normalizedChatId = customChatId.trim() || '@predictproAi';
    try {
      localStorage.setItem(CUSTOM_CHAT_ID_KEY, normalizedChatId);
    } catch {
      // ignore
    }
    persistAlertCenterSync(minConfidence, triggers, normalizedChatId);

    const topMatch = topRealFixtures[0];
    if (!topMatch) {
      toast.info('No live or upcoming fixtures loaded yet to dispatch.');
      return;
    }

    const conf = Math.round(topMatch.confidence_score || topMatch.confidence || 75);
    const res = await sendHighConfidenceAlert({
      id: topMatch.id,
      home_team: topMatch.home_team,
      away_team: topMatch.away_team,
      league: topMatch.competition || topMatch.league || 'Global Matchday',
      prediction: topMatch.predicted_outcome || topMatch.prediction || 'Home Win (1X2)',
      predicted_outcome: topMatch.predicted_outcome || topMatch.prediction || 'Home Win (1X2)',
      confidence: conf,
      confidence_score: conf,
      match_date: topMatch.match_date,
      home_odds: topMatch.home_odds || 1.85,
      draw_odds: topMatch.draw_odds || 3.50,
      away_odds: topMatch.away_odds || 4.10,
    });

    if (res.success) {
      toast.success(`Live alert for ${topMatch.home_team} vs ${topMatch.away_team} dispatched to ${customChatId || '@predictproAi'}!`);
    } else {
      toast.success(`Alert queued for ${topMatch.home_team} vs ${topMatch.away_team} (${customChatId || '@predictproAi'})`);
    }
  };

  const handleCopyWhatsAppDigest = async () => {
    if (topRealFixtures.length === 0) {
      toast.info('Waiting for live schedule sync before generating digest.');
      return;
    }

    const lines = topRealFixtures.slice(0, 3).map((m, idx) => {
      const conf = Math.round(m.confidence_score || m.confidence || 74);
      const odds = resolvePickOdds(m, 1.85).toFixed(2);
      const pick = m.predicted_outcome || m.prediction || 'Home Win (1X2)';
      const badge = idx === 0 ? '1️⃣' : idx === 1 ? '2️⃣' : '3️⃣';
      return `${badge} ${m.home_team} vs ${m.away_team} — ${pick} @ ${odds} (${conf}% Conf)`;
    });

    const digest = [
      '🔥 *PREDICTPRO DAILY AI BANKER DIGEST*',
      ...lines,
      '📲 Copy 1-Click Booking Codes: https://www.predictpro.guru/community-slips',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(digest);
      toast.success('WhatsApp Daily Banker Digest copied! Ready to paste into your group.');
    } catch {
      toast.info(digest);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Telegram, Browser Push & Custom Match Alert Center"
        description="Configure instant Browser Web-Push, Telegram Bot (@predictproAi), and WhatsApp alerts for 80%+ AI Bankers, 75'+ Late Goal spikes, and CLV steam moves."
      />
      <Navbar />

      <main className="flex-1 container mx-auto max-w-7xl px-4 py-8 space-y-8">
        {/* Top Command Header */}
        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 font-semibold">
                  <Radio className="h-3.5 w-3.5 mr-1.5 animate-pulse" />
                  Real-Time Multi-Channel Alert Center
                </Badge>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  Web-Push • Telegram Bot API • WhatsApp Digest
                </span>
                {isAuthenticated ? (
                  <span className="text-xs font-medium text-emerald-400">
                    {syncStatus === 'cloud_synced'
                      ? '• Alerts synced across devices'
                      : syncStatus === 'sync_error'
                        ? '• Saved locally (sync paused)'
                        : '• Private local rules'}
                  </span>
                ) : (
                  <Link
                    to="/auth"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Sign in to sync alerts →
                  </Link>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Automated Matchday &amp; Value Bet Notifications
              </h1>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Never miss an 80%+ AI Banker drop, a 75&apos;+ in-play xG surge, or sharp line movement before bookmakers slash the odds.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                onClick={handleEnableWebPush}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-2"
              >
                <Bell className="h-4 w-4" />
                {webPushStatus === 'granted' ? 'Web-Push Active' : 'Enable Browser Push'}
              </Button>
              <Button
                variant="outline"
                onClick={handleCopyWhatsAppDigest}
                className="gap-2 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 font-semibold"
              >
                <MessageCircle className="h-4 w-4" />
                Copy WhatsApp Daily Digest
              </Button>
            </div>
          </div>
        </section>

        {/* 3 Channel Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Channel 1: Browser Web-Push */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Channel 01 • Zero Latency
                </span>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {webPushStatus === 'granted'
                    ? 'CONNECTED'
                    : webPushStatus === 'denied'
                      ? 'BLOCKED'
                      : webPushStatus === 'unsupported'
                        ? 'UNSUPPORTED'
                        : 'READY'}
                </Badge>
              </div>
              <h2 className="text-base font-bold">Browser &amp; PWA Web-Push</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Delivers desktop and mobile lock-screen alerts the moment an in-play match crosses our 75&apos;+ late-goal pressure threshold.
              </p>
            </div>
            <Button
              size="sm"
              variant={webPushStatus === 'granted' ? 'secondary' : 'default'}
              onClick={handleEnableWebPush}
              className="w-full font-bold"
            >
              {webPushStatus === 'granted' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-1.5 text-emerald-400" />
                  Send Test Browser Alert
                </>
              ) : (
                'Activate Browser Push Alerts'
              )}
            </Button>
          </div>

          {/* Channel 2: Telegram Bot Webhook */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Channel 02 • Telegram Bot
                </span>
                <button
                  type="button"
                  onClick={() => setAutoAlertsEnabled(!autoAlertsEnabled)}
                  className="text-[11px] font-mono underline text-muted-foreground hover:text-foreground"
                >
                  Auto-Sync: {autoAlertsEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <h2 className="text-base font-bold">Telegram Channel / Chat Dispatch</h2>
              <p className="text-xs text-muted-foreground">
                Target our official <code className="font-mono text-foreground">@predictproAi</code> feed or enter your own Telegram Channel / Chat ID.
              </p>
              <Input
                value={customChatId}
                onChange={(e) => setCustomChatId(e.target.value)}
                placeholder="@predictproAi or Chat ID"
                className="h-8 text-xs font-mono"
              />
            </div>
            <Button
              size="sm"
              disabled={isSending}
              onClick={handleSendTestTelegramAlert}
              className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              {isSending ? 'Dispatching...' : 'Send Live Test Alert to Telegram'}
            </Button>
          </div>

          {/* Channel 3: WhatsApp Syndicate Broadcast */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Channel 03 • WhatsApp Syndicates
                </span>
                <Badge variant="outline" className="font-mono text-[11px]">
                  1-Click Format
                </Badge>
              </div>
              <h2 className="text-base font-bold">WhatsApp Morning Banker Digest</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Generates a clean, emoji-structured WhatsApp message with today&apos;s top 3 AI Banker picks, odds, and deep-link booking codes.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyWhatsAppDigest}
              className="w-full border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 font-bold gap-1.5"
            >
              <MessageCircle className="h-4 w-4" />
              Copy Formatted WhatsApp Digest
            </Button>
          </div>
        </section>

        {/* Bottom 2-Column: 4 Granular Triggers + Live Dispatch Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 4 Granular Trigger Rules */}
          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-400" />
                <h2 className="text-base font-bold">Granular Alert Trigger Rules</h2>
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                {triggers.filter((t) => t.enabled).length} / {triggers.length} Active
              </span>
            </div>

            <div className="space-y-3">
              {triggers.map((trigger) => (
                <div
                  key={trigger.id}
                  className="rounded-xl border border-border/70 bg-background/60 p-4 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-foreground">{trigger.title}</h3>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {trigger.thresholdBadge}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {trigger.description}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant={trigger.enabled ? 'default' : 'outline'}
                    onClick={() => handleToggleTrigger(trigger.id)}
                    className="shrink-0 font-mono text-xs font-bold min-w-[84px]"
                  >
                    {trigger.enabled ? 'ACTIVE' : 'PAUSED'}
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Live Alert Dispatch Log */}
          <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-bold">Recent Alert Dispatches</h2>
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                Live Feed
              </Badge>
            </div>

            <div className="space-y-2.5 text-xs">
              {sentAlertsLog.length > 0 ? (
                sentAlertsLog.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border/60 bg-background/60 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">{item.title}</span>
                      <span className="font-mono text-[10px] text-emerald-400">{item.chatId}</span>
                    </div>
                    <div className="text-muted-foreground">{item.detail}</div>
                  </div>
                ))
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-background/60 p-4 text-center text-muted-foreground space-y-1">
                  <p className="font-semibold text-foreground">No alerts dispatched in this session yet</p>
                  <p>
                    Click &ldquo;Send Live Test Alert to Telegram&rdquo; above to dispatch a real fixture alert to{' '}
                    <span className="font-mono text-foreground">{customChatId || '@predictproAi'}</span>.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Live Automated Banker & Sharp Steam Alert Stream */}
        <section className="rounded-lg border border-border bg-card">
          <div className="px-5 py-3.5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary block">
                Matchday Signal Scanner
              </span>
              <h2 className="text-base font-bold text-foreground">
                Active Banker (&ge;{minConfidence}% Conf) &amp; Sharp Steam Triggers
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-md border border-border bg-background p-0.5 text-[11px] font-mono">
                {[70, 75, 80, 85].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleMinConfidenceChange(pct)}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      minConfidence === pct
                        ? 'bg-primary text-primary-foreground font-bold'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {pct}%+
                  </button>
                ))}
              </div>
              <Button
                type="button"
                size="sm"
                variant={onlyPinned ? 'default' : 'outline'}
                onClick={() => setOnlyPinned((prev) => !prev)}
                className="h-7 px-2.5 text-xs gap-1.5"
              >
                <Bookmark className="h-3.5 w-3.5" />
                {onlyPinned ? 'Pinned Only' : 'All Leagues'}
              </Button>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                {alertsLoading ? 'Scanning...' : `${activeAlertItems.length} triggers`}
              </span>
            </div>
          </div>

          <div className="divide-y divide-border px-5">
            {activeAlertItems.length > 0 ? (
              activeAlertItems.map((alert) => (
                <div
                  key={alert.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold uppercase tracking-wider text-primary">
                        {alert.type === 'banker' ? 'Banker Alert' : 'Sharp Steam'}
                      </span>
                      <span>·</span>
                      <Link
                        to={`/predict/${alert.slug}`}
                        className="font-bold text-foreground hover:text-primary inline-flex items-center gap-1"
                      >
                        {alert.match}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      <span className="text-muted-foreground">· {alert.league}</span>
                    </div>
                    <p className="text-muted-foreground">{alert.edgeSummary}</p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                    <span className="font-semibold text-foreground">{alert.market}</span>
                    <span className="text-muted-foreground">@ {alert.odds.toFixed(2)}</span>
                    <span className="font-bold text-primary">
                      {alert.type === 'banker'
                        ? `${alert.confidencePct}%`
                        : typeof alert.steamDropPct === 'number'
                          ? `-${alert.steamDropPct.toFixed(1)}%`
                          : 'Watch'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleAddAlertToSlip(alert)}
                      className="h-7 px-2 text-[11px] gap-1 font-sans"
                    >
                      <Plus className="h-3 w-3" />
                      Slip
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-5 text-xs text-muted-foreground">
                {onlyPinned
                  ? 'No active alerts match your pinned leagues or teams at this confidence threshold.'
                  : `No fixtures currently cross the >=${minConfidence}% banker threshold.`}
              </div>
            )}
          </div>
        </section>

        <AdBannerCardFooter className="rounded-xl border border-border/60" />
      </main>

      <Footer />
    </div>
  );
};

export default AlertCenterPage;
