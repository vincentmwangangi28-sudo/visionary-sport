import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Settings2, ShieldAlert, Cpu, Sparkles, Send, Coins, RotateCcw, 
  Save, AlertTriangle, CheckCircle2, Lock, Flame, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  getSystemConfig, 
  saveSystemConfig, 
  resetSystemConfig, 
  SystemConfig 
} from '@/services/systemConfigService';
import { 
  getAdSenseConfig, 
  saveAdSenseConfig, 
  verifyAdsTxtStatus, 
  AdSenseConfig 
} from '@/services/adsenseService';
import { logAdminAction } from '@/services/adminAuditService';
import { useAuth } from '@/hooks/useAuth';
import {
  resolveActiveMonetagInPageZone,
  getMonetagVignetteSchedule,
} from '@/services/monetagService';
import type { AdsterraApiResult } from '@/server/adsterraApiHandler';

export const AdminSystemConfigTab: React.FC = () => {
  const { session } = useAuth();
  const accessToken = session?.access_token ?? null;
  const [config, setConfig] = useState<SystemConfig>(getSystemConfig());
  const [adConfig, setAdConfig] = useState<AdSenseConfig>(getAdSenseConfig());
  const [adsTxtChecking, setAdsTxtChecking] = useState(false);
  const [adsTxtResult, setAdsTxtResult] = useState<{ valid: boolean; status: number; message: string } | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adsterraLoading, setAdsterraLoading] = useState(false);
  const [adsterraStats, setAdsterraStats] = useState<AdsterraApiResult['payload'] | null>(null);

  const loadAdsterraOverview = useCallback(async (forceRefresh = false) => {
    if (!accessToken) return;
    setAdsterraLoading(true);
    try {
      const qs = new URLSearchParams({ action: 'overview', group_by: 'placement' });
      if (forceRefresh) qs.set('refresh', 'true');
      const res = await fetch(`/api/adsterra-stats?${qs.toString()}`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const json = (await res.json()) as AdsterraApiResult['payload'];
      setAdsterraStats(json);
      if (forceRefresh) {
        if (json.success) {
          toast.success('Synced live Adsterra stats');
        } else {
          toast.info(json.message || 'Adsterra API key not configured on server yet');
        }
      }
    } catch {
      if (forceRefresh) {
        toast.error('Failed to reach /api/adsterra-stats');
      }
    } finally {
      setAdsterraLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    setConfig(getSystemConfig());
    setAdConfig(getAdSenseConfig());
  }, []);

  useEffect(() => {
    if (accessToken) {
      loadAdsterraOverview(false);
    }
  }, [accessToken, loadAdsterraOverview]);

  const handleChange = <K extends keyof SystemConfig>(key: K, value: SystemConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleAdConfigChange = <K extends keyof AdSenseConfig>(key: K, value: AdSenseConfig[K]) => {
    setAdConfig(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleCheckAdsTxt = async () => {
    setAdsTxtChecking(true);
    try {
      const res = await verifyAdsTxtStatus();
      if (res.valid) {
        setAdsTxtResult({
          valid: true,
          status: res.status,
          message: `Verified: ${res.foundEntry}`,
        });
        toast.success('ads.txt confirms Monetag active (AdSense, Adsterra & HilltopAds paused/disconnected)!');
      } else {
        setAdsTxtResult({
          valid: false,
          status: res.status,
          message: res.error || 'Verification failed',
        });
        toast.error('ads.txt verification warning', {
          description: res.error,
        });
      }
    } catch (e: any) {
      toast.error('Failed to verify ads.txt', { description: e?.message });
    } finally {
      setAdsTxtChecking(false);
    }
  };

  const handleSave = () => {
    setSaving(true);
    try {
      saveSystemConfig(config, 'Vincent Mwangangi');
      saveAdSenseConfig(adConfig);

      // Synchronize Telegram credentials with server runtime if provided
      if (config.telegramBotToken || config.telegramChatId) {
        fetch('/api/telegram-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            botToken: config.telegramBotToken?.trim() || undefined,
            channel: config.telegramChatId?.trim() || '@predictproAi',
          }),
        }).catch(() => {});
      }

      logAdminAction({
        actorName: 'Vincent Mwangangi',
        actorEmail: 'vincentmwangangi28@gmail.com',
        category: 'config',
        action: 'Updated Monetag Monetization & Display Intervals',
        details: `Saved live config: VIP=${config.vipGateEnforced ? 'Strict' : 'Off'}, Model=${config.geminiModel}, Ads=${adConfig.enabled ? 'Enabled' : 'Disabled'}, Monetag=${adConfig.monetagEnabled}, Vignettes=${adConfig.monetagVignettesEnabled}, MultiTag=${adConfig.monetagMultitagEnabled}, InPage=${adConfig.monetagInPageEnabled}, DirectTag=${adConfig.monetagDirectTagEnabled}, VignetteDelay=${adConfig.monetagVignetteInitialDelaySec}s/${adConfig.monetagVignetteOrganicDelaySec}s, VignetteCooldown=${adConfig.monetagVignetteCooldownSec}s, InPageRotation=${adConfig.monetagInPageRotationSec}s, Adsterra=${adConfig.adsterraEnabled}, HilltopAds=${adConfig.hilltopAdsEnabled}, HilltopPop=${adConfig.hilltopPopEnabled}`,
        severity: config.maintenanceMode ? 'warning' : 'info',
        ipAddress: '197.237.142.88 (Nairobi, KE)',
      });

      setIsDirty(false);
      toast.success('System & Monetag configuration updated successfully', {
        description: 'Monetag zones and display intervals are active across all public routes.',
      });
    } catch {
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    const reset = resetSystemConfig();
    setConfig(reset);
    setIsDirty(false);
    logAdminAction({
      actorName: 'Vincent Mwangangi',
      actorEmail: 'vincentmwangangi28@gmail.com',
      category: 'config',
      action: 'Reset System Configuration',
      details: 'Restored factory default configuration for PredictPro.',
      severity: 'warning',
      ipAddress: '197.237.142.88 (Nairobi, KE)',
    });
    toast.info('Settings restored to default');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border/80 rounded-2xl p-5 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Settings2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">Platform Feature Flags & Engine Config</h2>
              <Badge variant="outline" className="text-[10px] font-semibold border-primary/30 text-primary">
                Vincent Mwangangi
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live switches for VIP locks, Gemini AI models, auto-dispatch pipelines, and coin economy rates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleReset}
            className="text-xs h-9 gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </Button>

          <Button 
            size="sm" 
            onClick={handleSave} 
            disabled={!isDirty || saving}
            className="text-xs h-9 gap-1.5 font-medium shadow-sm"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : isDirty ? 'Save Changes' : 'Saved'}</span>
          </Button>
        </div>
      </div>

      {/* Emergency / Maintenance Mode Warning (if active) */}
      {config.maintenanceMode && (
        <Card className="border-amber-500/50 bg-amber-500/10 dark:bg-amber-950/20">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-amber-600 dark:text-amber-400">Maintenance Mode Active</div>
                <div className="text-xs text-muted-foreground">{config.maintenanceMessage}</div>
              </div>
            </div>
            <Button 
              size="sm" 
              variant="outline" 
              className="text-xs h-8 border-amber-500/30 text-amber-600 dark:text-amber-400"
              onClick={() => {
                handleChange('maintenanceMode', false);
              }}
            >
              Disable Mode
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: Access Control & VIP Gates */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-violet-500" />
              <CardTitle className="text-sm font-semibold">Access Control & VIP Security</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Govern user gating for premium VIP predictions and guest browsing rules.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Enforce Strict VIP Gate</Label>
                <p className="text-[11px] text-muted-foreground">
                  Lock premium Banker & VIP picks behind active paid subscriptions.
                </p>
              </div>
              <Switch
                checked={config.vipGateEnforced}
                onCheckedChange={(checked) => handleChange('vipGateEnforced', checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Allow Guest Browsing</Label>
                <p className="text-[11px] text-muted-foreground">
                  Non-logged-in users can view public predictions and stats.
                </p>
              </div>
              <Switch
                checked={config.allowGuestPredictionsView}
                onCheckedChange={(checked) => handleChange('allowGuestPredictionsView', checked)}
              />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <Label className="font-medium">Max Daily Free Picks Per Non-VIP</Label>
                <span className="font-semibold text-primary">{config.maxDailyFreePicks} picks</span>
              </div>
              <Input
                type="number"
                min={1}
                max={20}
                value={config.maxDailyFreePicks}
                onChange={(e) => handleChange('maxDailyFreePicks', parseInt(e.target.value) || 5)}
                className="h-9 text-xs"
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Gemini AI & Automation Hub */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-sky-500" />
              <CardTitle className="text-sm font-semibold">Gemini AI Engine & Automation</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Configure underlying AI models and automated dispatch pipelines.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Active Gemini Model Engine</Label>
              <div className="grid grid-cols-3 gap-2">
                {(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-3.8-flash'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleChange('geminiModel', m)}
                    className={`py-2 px-2.5 rounded-lg border text-left transition-all ${
                      config.geminiModel === m 
                        ? 'border-primary bg-primary/10 text-primary font-medium shadow-xs' 
                        : 'border-border/60 hover:bg-muted/50 text-muted-foreground text-xs'
                    }`}
                  >
                    <div className="text-[11px] font-semibold truncate">{m}</div>
                    <div className="text-[9px] text-muted-foreground mt-0.5">
                      {m.includes('3.8') ? 'Next-Gen' : m.includes('pro') ? 'Deep Analysis' : 'High Speed'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Auto-Publish AI Predictions</Label>
                <p className="text-[11px] text-muted-foreground">
                  Directly publish generated predictions to the live feed without manual draft review.
                </p>
              </div>
              <Switch
                checked={config.autoPublishPredictions}
                onCheckedChange={(checked) => handleChange('autoPublishPredictions', checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Telegram Instant Broadcast</Label>
                <p className="text-[11px] text-muted-foreground">
                  Automatically forward VIP Banker picks to the official Telegram channel.
                </p>
              </div>
              <Switch
                checked={config.telegramAutoBroadcast}
                onCheckedChange={(checked) => handleChange('telegramAutoBroadcast', checked)}
              />
            </div>

            {config.telegramAutoBroadcast && (
              <form
                onSubmit={(e) => e.preventDefault()}
                className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3 space-y-3"
              >
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-foreground">Telegram Channel / Chat ID</Label>
                  <Input
                    placeholder="@predictproAi or -100xxxxxxxx"
                    value={config.telegramChatId || ''}
                    onChange={(e) => handleChange('telegramChatId', e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Public channel username (e.g. <code>@predictproAi</code>) or VIP private group ID.
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-foreground">Telegram Bot Token (Optional if set in server env)</Label>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Enter Telegram bot token from @BotFather..."
                    value={config.telegramBotToken || ''}
                    onChange={(e) => handleChange('telegramBotToken', e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Overrides or supplements <code>process.env.TELEGRAM_BOT_TOKEN</code> without needing server rebuilds.
                  </p>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">24/7 Autonomous Background Scheduler</Label>
                <p className="text-[11px] text-muted-foreground">
                  Keep autonomous cron jobs running forever in the background without requiring user page visits.
                </p>
              </div>
              <Switch
                checked={config.cronAutonomousMode}
                onCheckedChange={(checked) => handleChange('cronAutonomousMode', checked)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Economy & Gamification */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-500" />
              <CardTitle className="text-sm font-semibold">Coins Economy & Rewards</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Tune coin incentives, signup grants, and daily wheel spin multipliers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <Label className="font-medium">Daily Wheel Spin Multiplier</Label>
                <Badge variant="outline" className="text-[10px] text-amber-500 border-amber-500/30 font-semibold">
                  {config.spinWheelMultiplier}x Boost
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((multiplier) => (
                  <button
                    key={multiplier}
                    type="button"
                    onClick={() => handleChange('spinWheelMultiplier', multiplier)}
                    className={`py-2 px-3 rounded-lg border text-center transition-all ${
                      config.spinWheelMultiplier === multiplier
                        ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold'
                        : 'border-border/60 hover:bg-muted/50 text-xs text-muted-foreground'
                    }`}
                  >
                    <div className="text-xs font-bold">{multiplier}x Normal</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {multiplier === 1 ? 'Standard' : multiplier === 2 ? 'Weekend 2x' : 'Mega Promo 3x'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <Label className="font-medium">Welcome Signup Bonus Coins</Label>
                <span className="font-semibold text-primary">{config.signupBonusCoins} Coins</span>
              </div>
              <Input
                type="number"
                min={0}
                max={500}
                step={10}
                value={config.signupBonusCoins}
                onChange={(e) => handleChange('signupBonusCoins', parseInt(e.target.value) || 0)}
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Credited automatically into new user wallets upon email verification.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <Label className="font-medium">Min Banker Confidence Level</Label>
                <span className="font-semibold text-emerald-500">{config.minBankerConfidence}%</span>
              </div>
              <Input
                type="number"
                min={70}
                max={99}
                value={config.minBankerConfidence}
                onChange={(e) => handleChange('minBankerConfidence', parseInt(e.target.value) || 85)}
                className="h-9 text-xs"
              />
            </div>
          </CardContent>
        </Card>

        {/* Section 4: Maintenance & Emergency Switch */}
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-500" />
              <CardTitle className="text-sm font-semibold">Maintenance Mode & Resilience</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Gracefully throttle platform interactions during database upgrades.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer text-rose-500 font-semibold">
                  Enable Maintenance Mode
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Displays maintenance notice to public visitors while allowing Vincent Mwangangi admin access.
                </p>
              </div>
              <Switch
                checked={config.maintenanceMode}
                onCheckedChange={(checked) => handleChange('maintenanceMode', checked)}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Public Maintenance Message</Label>
              <Input
                value={config.maintenanceMessage}
                onChange={(e) => handleChange('maintenanceMessage', e.target.value)}
                placeholder="Message shown to users during upgrades..."
                className="h-9 text-xs"
              />
            </div>

            <div className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center justify-between">
                <span>Last Updated:</span>
                <span className="font-mono text-[11px]">{new Date(config.updatedAt).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Authorized Modifier:</span>
                <span className="font-medium text-foreground">{config.updatedBy}</span>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Section 5: Display & Native Ad Monetization Architecture */}
        <Card className="border-border/80 lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <CardTitle className="text-sm font-semibold">Monetag Monetization &amp; Display Intervals</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  AdSense Disconnected
                </Badge>
                <Badge variant={adConfig.enabled ? 'default' : 'secondary'} className="text-[10px]">
                  {adConfig.enabled
                    ? adConfig.adsterraEnabled || adConfig.hilltopAdsEnabled
                      ? 'Multi-Network Active'
                      : 'Monetag Only'
                    : 'Ads Disabled'}
                </Badge>
              </div>
            </div>
            <CardDescription className="text-xs">
              Active partner: Monetag (MultiTag #325033, In-Page #12512790 / #12557959, Push #12557967, Vignettes #12557973 / #12557974 / #12557975, SW #12512698). Adsterra and HilltopAds are paused by default and can be toggled back on anytime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">Enable Live Ads Globally</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Renders active Monetag placements on every public page for non-VIP guests. VIP users remain ad-free.
                  </p>
                </div>
                <Switch
                  checked={adConfig.enabled}
                  onCheckedChange={(checked) => handleAdConfigChange('enabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">Test / Preview Mode</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Displays styled placeholder slots without triggering live ad scripts.
                  </p>
                </div>
                <Switch
                  checked={adConfig.testMode}
                  onCheckedChange={(checked) => handleAdConfigChange('testMode', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">Adsterra Structured Placements (6285777)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Sidebars (300x250, 160x600, 160x300), footers (728x90/468x60/320x50), Native (#32898854), and Social Bar.
                  </p>
                </div>
                <Switch
                  checked={adConfig.adsterraEnabled}
                  onCheckedChange={(checked) => handleAdConfigChange('adsterraEnabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">Monetag Live Suite (MultiTag 325033, Vignettes 12557973–75 &amp; SW 12512698)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Default active network across public routes with link/navigation hijack guard enabled. In-Page &amp; Direct tags stay paused below unless manually enabled.
                  </p>
                </div>
                <Switch
                  checked={adConfig.monetagEnabled}
                  onCheckedChange={(checked) => handleAdConfigChange('monetagEnabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">HilltopAds Zones &amp; Direct Link (juvenilechoice.com)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Connects all 4 juvenilechoice.com zone scripts plus the troubled-entertainment.com partner link.
                  </p>
                </div>
                <Switch
                  checked={adConfig.hilltopAdsEnabled}
                  onCheckedChange={(checked) => handleAdConfigChange('hilltopAdsEnabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/30">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">HilltopAds Anti-AdBlock Runtime (periodic-teacher.com)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    New-tab non-disruptive mode (<code className="font-mono">newTab: true, onlyClickable: true</code>) protecting app navigation.
                  </p>
                </div>
                <Switch
                  checked={adConfig.hilltopPopEnabled}
                  onCheckedChange={(checked) => handleAdConfigChange('hilltopPopEnabled', checked)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/20">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Monetag Vignette Ads (Zones 12557973, 12557974 &amp; 12557975 · n6wxm.com)</Label>
                <p className="text-[11px] text-muted-foreground">
                  Full-screen overlay vignette layer controlled independently so you can disable it without pausing your main Monetag tags.
                </p>
              </div>
              <Switch
                checked={adConfig.monetagVignettesEnabled}
                onCheckedChange={(checked) => handleAdConfigChange('monetagVignettesEnabled', checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/20">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Between-Pages Interstitial Modal (Adsterra / HilltopAds only)</Label>
                <p className="text-[11px] text-muted-foreground">
                  Automatically paused in Monetag-only mode so native Monetag vignettes run without double-modal overlap. Activates on route transitions only if Adsterra or HilltopAds is enabled.
                </p>
              </div>
              <Switch
                checked={adConfig.interstitialEnabled}
                onCheckedChange={(checked) => handleAdConfigChange('interstitialEnabled', checked)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/20">
              <div className="space-y-0.5 pr-2">
                <Label className="text-xs font-medium cursor-pointer">Monetag MultiTag (Zone 325033 · quge5.com)</Label>
                <p className="text-[11px] text-muted-foreground">
                  Top earner — smart all-in-one tag active across all public routes (child zone #12512694 earned $1.158 CPM / 52.5% of profit).
                </p>
              </div>
              <Switch
                checked={adConfig.monetagMultitagEnabled}
                onCheckedChange={(checked) => handleAdConfigChange('monetagMultitagEnabled', checked)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/20">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">In-Page Tags (12512790 &amp; 12557959 · nap5k.com)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Paused by default: 4,631 impressions earned $0.011 ($0.002 CPM). Re-enable anytime to re-test.
                  </p>
                </div>
                <Switch
                  checked={adConfig.monetagInPageEnabled}
                  onCheckedChange={(checked) => handleAdConfigChange('monetagInPageEnabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-muted/20">
                <div className="space-y-0.5 pr-2">
                  <Label className="text-xs font-medium cursor-pointer">Direct Tag (12557967 · 5gvci.com)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Paused by default: recorded 0 impressions / $0.000 in Monetag stats. Re-enable anytime to re-test.
                  </p>
                </div>
                <Switch
                  checked={adConfig.monetagDirectTagEnabled}
                  onCheckedChange={(checked) => handleAdConfigChange('monetagDirectTagEnabled', checked)}
                />
              </div>
            </div>

            {/* Editable Monetag Display Interval Controls */}
            <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-xs font-semibold">Monetag Display &amp; Rotation Intervals (seconds)</p>
                  <p className="text-[11px] text-muted-foreground">
                    Controls pacing so paired zones rotate smoothly without overlapping or frustrating visitors.
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Live Rotation Active
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="monetag-vig-initial" className="text-[11px] font-medium">
                    Vignette Delay (Direct)
                  </Label>
                  <Input
                    id="monetag-vig-initial"
                    type="number"
                    min={0}
                    max={300}
                    value={adConfig.monetagVignetteInitialDelaySec}
                    onChange={(e) =>
                      handleAdConfigChange(
                        'monetagVignetteInitialDelaySec',
                        Math.min(300, Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className="h-8 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">Default: 5s (0–300)</p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="monetag-vig-organic" className="text-[11px] font-medium">
                    Vignette Delay (Search 1st View)
                  </Label>
                  <Input
                    id="monetag-vig-organic"
                    type="number"
                    min={0}
                    max={300}
                    value={adConfig.monetagVignetteOrganicDelaySec}
                    onChange={(e) =>
                      handleAdConfigChange(
                        'monetagVignetteOrganicDelaySec',
                        Math.min(300, Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className="h-8 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">Default: 8s (0–300)</p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="monetag-vig-cooldown" className="text-[11px] font-medium">
                    Vignette Cooldown
                  </Label>
                  <Input
                    id="monetag-vig-cooldown"
                    type="number"
                    min={30}
                    max={900}
                    value={adConfig.monetagVignetteCooldownSec}
                    onChange={(e) =>
                      handleAdConfigChange(
                        'monetagVignetteCooldownSec',
                        Math.min(900, Math.max(30, Number(e.target.value) || 30))
                      )
                    }
                    className="h-8 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">Default: 60s (30–900)</p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="monetag-inpage-rot" className="text-[11px] font-medium">
                    In-Page Tag Rotation
                  </Label>
                  <Input
                    id="monetag-inpage-rot"
                    type="number"
                    min={15}
                    max={600}
                    value={adConfig.monetagInPageRotationSec}
                    onChange={(e) =>
                      handleAdConfigChange(
                        'monetagInPageRotationSec',
                        Math.min(600, Math.max(15, Number(e.target.value) || 15))
                      )
                    }
                    className="h-8 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">Default: 60s (15–600)</p>
                </div>
              </div>

              {/* Connected Monetag Zones & Live Rotation Preview */}
              {(() => {
                const activeInPage = resolveActiveMonetagInPageZone(
                  false,
                  Date.now(),
                  adConfig.monetagInPageRotationSec * 1000
                );
                const nextVignette = getMonetagVignetteSchedule({
                  isOrganicFirstView: false,
                  initialDelayMs: adConfig.monetagVignetteInitialDelaySec * 1000,
                  organicDelayMs: adConfig.monetagVignetteOrganicDelaySec * 1000,
                  cooldownMs: adConfig.monetagVignetteCooldownSec * 1000,
                });
                const liveGlobal = adConfig.enabled && adConfig.monetagEnabled && !adConfig.testMode && !adConfig.adsenseReviewMode;
                const zones = [
                  { id: '325033', role: '#1 MultiTag ($1.16 top)', domain: 'quge5.com', active: liveGlobal && adConfig.monetagMultitagEnabled, current: false },
                  { id: '12557974', role: '#2 Vignette · 50% ($0.57)', domain: 'n6wxm.com', active: liveGlobal && adConfig.monetagVignettesEnabled, current: nextVignette.zoneId === '12557974' },
                  { id: '12557975', role: '#3 Vignette · 25% ($0.37)', domain: 'n6wxm.com', active: liveGlobal && adConfig.monetagVignettesEnabled, current: nextVignette.zoneId === '12557975' },
                  { id: '12557973', role: '#4 Vignette · 25% ($0.25)', domain: 'n6wxm.com', active: liveGlobal && adConfig.monetagVignettesEnabled, current: nextVignette.zoneId === '12557973' },
                  { id: '12512698', role: 'Service Worker', domain: '/sw.js', active: liveGlobal, current: false },
                  { id: '12512790', role: 'In-Page ($0.004)', domain: 'nap5k.com', active: liveGlobal && adConfig.monetagInPageEnabled, current: adConfig.monetagInPageEnabled && activeInPage === '12512790' },
                  { id: '12557959', role: 'In-Page ($0.000)', domain: 'nap5k.com', active: liveGlobal && adConfig.monetagInPageEnabled, current: adConfig.monetagInPageEnabled && activeInPage === '12557959' },
                  { id: '12557967', role: 'Direct Tag (0 impr)', domain: '5gvci.com', active: liveGlobal && adConfig.monetagDirectTagEnabled, current: false },
                ];
                return (
                  <div className="pt-3 mt-1 border-t border-border/70 space-y-2" data-testid="admin-monetag-zones-status">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-foreground">
                        Connected Zones (8)
                      </span>
                      <span className="text-muted-foreground font-mono tabular-nums">
                        Current Tag: {activeInPage} · Next Vignette: {nextVignette.zoneId}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                      {zones.map((z) => (
                        <div
                          key={z.id}
                          className="rounded-lg border border-border/60 bg-background/80 px-2.5 py-2 flex items-center justify-between gap-2 min-w-0"
                        >
                          <div className="min-w-0">
                            <p className="font-mono tabular-nums font-semibold text-foreground truncate">
                              #{z.id}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {z.role} · {z.domain}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-semibold shrink-0 ${
                              z.active
                                ? z.current
                                  ? 'text-primary'
                                  : 'text-emerald-600 dark:text-emerald-400'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {!z.active ? 'Paused' : z.current ? 'Next' : 'Active'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Live Adsterra Publisher API v3 Stats */}
            <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">Adsterra Publisher API Telemetry (Last 7 Days)</span>
                  {adsterraStats?.success ? (
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                      Connected • Site {adsterraStats.domainId}
                    </Badge>
                  ) : adsterraStats?.status === 'missing_credentials' ? (
                    <Badge variant="outline" className="text-[10px] text-amber-600 dark:text-amber-400 border-amber-500/40">
                      Server Key Required
                    </Badge>
                  ) : adsterraStats ? (
                    <Badge variant="destructive" className="text-[10px]">
                      {adsterraStats.status.replace(/_/g, ' ')}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      Standby
                    </Badge>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => loadAdsterraOverview(true)}
                  disabled={adsterraLoading || !accessToken}
                  className="h-8 text-xs gap-1.5"
                >
                  <RefreshCw className={`h-3 w-3 ${adsterraLoading ? 'animate-spin' : ''}`} />
                  {adsterraLoading ? 'Syncing...' : 'Sync Adsterra Stats'}
                </Button>
              </div>

              {adsterraStats?.success && adsterraStats.totals ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                      <p className="text-[10px] text-muted-foreground uppercase">Impressions</p>
                      <p className="text-sm font-bold font-mono">{adsterraStats.totals.impressions.toLocaleString()}</p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                      <p className="text-[10px] text-muted-foreground uppercase">Clicks</p>
                      <p className="text-sm font-bold font-mono">{adsterraStats.totals.clicks.toLocaleString()}</p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                      <p className="text-[10px] text-muted-foreground uppercase">CTR</p>
                      <p className="text-sm font-bold font-mono">{adsterraStats.totals.ctr.toFixed(2)}%</p>
                    </div>
                    <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                      <p className="text-[10px] text-muted-foreground uppercase">CPM</p>
                      <p className="text-sm font-bold font-mono">${adsterraStats.totals.cpm.toFixed(3)}</p>
                    </div>
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5">
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-semibold">Revenue</p>
                      <p className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-300">
                        ${adsterraStats.totals.revenue.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {Array.isArray(adsterraStats.rows) && adsterraStats.rows.length > 0 && (
                    <div className="rounded-lg border border-border/60 divide-y divide-border/50 text-xs">
                      {adsterraStats.rows.map((row, idx) => {
                        const placementName =
                          adsterraStats.placements?.find((p) => p.id === row.placementId)?.title ||
                          `Placement ${row.placementId || idx + 1}`;
                        return (
                          <div
                            key={`${row.placementId || idx}`}
                            className="flex items-center justify-between px-3 py-2 gap-2"
                          >
                            <span className="font-medium truncate">{placementName}</span>
                            <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                              {row.impressions.toLocaleString()} impr · {row.clicks} clicks · ${row.revenue.toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {adsterraStats?.message ||
                    'Set ADSTERRA_API_KEY in your server environment variables (e.g. Vercel Project Settings -> Environment Variables) to stream live impressions, CPM, and revenue via /api/adsterra-stats.'}
                </p>
              )}
            </div>

            {/* Ads.txt Live Health Check */}
            <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">Ads.txt Dual-Network Declaration Check</span>
                  {adsTxtResult ? (
                    adsTxtResult.valid ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                        HTTP {adsTxtResult.status} • Valid &amp; Verified
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[10px]">
                        HTTP {adsTxtResult.status} • Discrepancy
                      </Badge>
                    )
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      Not Checked Yet
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCheckAdsTxt}
                    disabled={adsTxtChecking}
                    className="h-8 text-xs gap-1.5"
                  >
                    <RefreshCw className={`h-3 w-3 ${adsTxtChecking ? 'animate-spin' : ''}`} />
                    {adsTxtChecking ? 'Verifying...' : 'Verify /ads.txt'}
                  </Button>
                  <a
                    href="/ads.txt"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary hover:underline font-semibold"
                  >
                    Open /ads.txt
                  </a>
                </div>
              </div>

              {adsTxtResult && (
                <p className={`text-[11px] font-mono p-2 rounded-md ${
                  adsTxtResult.valid ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-destructive/10 text-destructive'
                }`}>
                  {adsTxtResult.message}
                </p>
              )}

              <p className="text-[11px] text-muted-foreground">
                <code className="text-foreground font-mono">/ads.txt</code> &amp; <code className="text-foreground font-mono">/app-ads.txt</code> declare Monetag (all 7 zones including 325033) as active with Adsterra (6285777), HilltopAds, and Google AdSense paused/disconnected.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
