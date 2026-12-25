import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { useGeoRegion } from '@/hooks/useGeoRegion';
import { useCurrency } from '@/hooks/useCurrency';
import { useLocaleDetection } from '@/hooks/useLocaleDetection';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '@/services/i18n';
import { POPULAR_TIMEZONES, getDeviceTimezone } from '@/services/timezoneService';
import { SUPPORTED_ODDS_FORMATS, SupportedOddsFormat } from '@/services/oddsConverter';
import { SupportedCurrencyCode } from '@/services/currencyService';
import { Link } from 'react-router-dom';
import {
  Globe,
  Languages,
  Clock,
  Percent,
  Coins,
  MapPin,
  Check,
  RotateCcw,
  Zap,
  SlidersHorizontal,
  Calendar,
  HardDrive,
  Snowflake,
} from 'lucide-react';
import { toast } from 'sonner';
import { useFestiveMood } from '@/hooks/useFestiveMood';

interface GlobalSettingsModalProps {
  children?: React.ReactNode;
  defaultTab?: 'region' | 'language' | 'currency' | 'timezone' | 'odds';
  triggerClassName?: string;
}

export const GlobalSettingsModal: React.FC<GlobalSettingsModalProps> = ({
  children,
  defaultTab = 'region',
  triggerClassName = '',
}) => {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(defaultTab);

  const {
    preferences,
    setLanguage,
    setTimezone,
    setOddsFormat,
    setDisplayMode,
    isProbabilitiesMode,
    setDateFormat,
    setTimeFormat,
    toggleDataSaver,
  } = useUserPreferences();

  const {
    profile,
    applyDetectedSettings,
    formatDate,
    formatTime,
  } = useLocaleDetection();

  const {
    region,
    regionId,
    setRegion,
    allRegions,
    isAutoDetected,
  } = useGeoRegion();

  const {
    currency,
    currencyConfig,
    setCurrency,
    allCurrencies,
  } = useCurrency();

  const { festiveEnabled, setFestiveEnabled } = useFestiveMood();
  const deviceTz = getDeviceTimezone();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ? (
          children
        ) : (
          <Button
            variant="outline"
            size="sm"
            className={`h-8 gap-1.5 px-2.5 text-xs font-semibold border-primary/30 hover:border-primary/60 bg-background/80 ${triggerClassName}`}
            aria-label="Open Global Preferences"
          >
            <span className="text-sm">{region.flag}</span>
            <span className="font-mono font-bold text-foreground">{currencyConfig.code}</span>
            <span className="text-muted-foreground">•</span>
            <span className="uppercase text-[11px] font-bold text-primary">{preferences.language}</span>
            <SlidersHorizontal className="h-3 w-3 text-muted-foreground ml-0.5" />
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="pb-3 border-b">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              Global Personalization Center
            </DialogTitle>
            <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20">
              {region.flag} {region.name}
            </Badge>
          </div>
          <DialogDescription className="text-xs">
            Configure region, language, currency, timezone & odds formats across all algorithms.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full mt-3">
          <TabsList className="grid grid-cols-5 w-full h-10 p-1 bg-muted/60">
            <TabsTrigger value="region" className="text-xs gap-1 data-[state=active]:font-bold">
              <MapPin className="h-3.5 w-3.5 hidden sm:inline" /> Region
            </TabsTrigger>
            <TabsTrigger value="currency" className="text-xs gap-1 data-[state=active]:font-bold">
              <Coins className="h-3.5 w-3.5 hidden sm:inline" /> Currency
            </TabsTrigger>
            <TabsTrigger value="language" className="text-xs gap-1 data-[state=active]:font-bold">
              <Languages className="h-3.5 w-3.5 hidden sm:inline" /> Language
            </TabsTrigger>
            <TabsTrigger value="timezone" className="text-xs gap-1 data-[state=active]:font-bold">
              <Clock className="h-3.5 w-3.5 hidden sm:inline" /> Timezone
            </TabsTrigger>
            <TabsTrigger value="odds" className="text-xs gap-1 data-[state=active]:font-bold">
              <Percent className="h-3.5 w-3.5 hidden sm:inline" /> Metrics
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: GEOGRAPHIC REGION */}
          <TabsContent value="region" className="space-y-4 pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Determines which domestic and continental leagues appear at the top of your feeds.
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setRegion('auto');
                  toast.success('Reset to Auto-Detected Region');
                }}
                className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="h-3 w-3" /> Auto
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {allRegions.map((r) => {
                const isSelected = regionId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRegion(r.id);
                      toast.success(`Region updated to ${r.name}`);
                    }}
                    className={`p-3 rounded-xl border text-left flex items-start justify-between transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary/30 font-bold'
                        : 'border-border hover:border-primary/40 bg-muted/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{r.flag}</span>
                        <span className="text-xs font-bold text-foreground truncate">{r.name}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-tight">
                        {r.description}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {r.topLeagues.slice(0, 3).map((l) => (
                          <span
                            key={l.name}
                            className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium"
                          >
                            {l.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0 ml-1 mt-1" />}
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* TAB 2: MULTI-CURRENCY */}
          <TabsContent value="currency" className="space-y-4 pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Set your staking & bankroll currency for calculators, multi-builders, and subscriptions.
              </p>
              <Badge variant="outline" className="text-xs font-mono font-bold text-primary">
                Current: {currencyConfig.code} ({currencyConfig.symbol})
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {allCurrencies.map((c) => {
                const isSelected = currency === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCurrency(c.code as SupportedCurrencyCode);
                      toast.success(`Currency switched to ${c.code} (${c.name})`);
                    }}
                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                        : 'border-border hover:border-primary/40 bg-muted/10'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xl">{c.flag}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold">{c.code}</span>
                          <span className="text-[11px] text-muted-foreground">({c.symbol})</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">{c.name}</p>
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* TAB 3: LANGUAGE */}
          <TabsContent value="language" className="space-y-4 pt-3">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-primary/5 border border-primary/20 text-xs">
              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <span className="font-semibold text-foreground">Detected Browser Locale: </span>
                  <span className="font-mono text-primary font-bold">{profile.rawLocale}</span>
                  {profile.isLanguageSupported && (
                    <span className="text-muted-foreground ml-1">({profile.supportedLanguage.toUpperCase()})</span>
                  )}
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-6 text-[11px] px-2.5 font-bold border-primary/40 hover:bg-primary/10"
                onClick={() => {
                  applyDetectedSettings();
                  toast.success(`Applied detected language: ${profile.supportedLanguage.toUpperCase()}`);
                }}
              >
                Sync to Device
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Select your preferred language. Includes native translation dictionaries with RTL support.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = preferences.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code as SupportedLanguage);
                      toast.success(`Language set to ${lang.name} (${lang.nativeName})`);
                    }}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                        : 'border-border hover:border-primary/40 bg-muted/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{lang.flag}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{lang.nativeName}</span>
                          <span className="text-xs text-muted-foreground">({lang.name})</span>
                        </div>
                        {lang.direction === 'rtl' && (
                          <span className="text-[10px] text-primary font-medium">RTL Layout</span>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* TAB 4: TIMEZONE & DATE FORMATTING */}
          <TabsContent value="timezone" className="space-y-4 pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                All match kickoff times and in-play clocks convert to this timezone automatically.
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setTimezone('auto');
                  setDateFormat('auto');
                  setTimeFormat('auto');
                  toast.success('Timezone and date formatting reset to Auto-Detect');
                }}
                className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
              >
                <RotateCcw className="h-3 w-3" /> Auto ({deviceTz})
              </Button>
            </div>

            {/* Date & Time Format Sub-controls */}
            <div className="p-3 rounded-xl bg-muted/30 border border-border/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Date & Time Conventions
                </span>
                <span className="text-[11px] font-mono text-muted-foreground bg-background px-2 py-0.5 rounded border">
                  Preview: {formatDate(new Date())} · {formatTime(new Date())}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px] text-muted-foreground mb-1 block">Date Order</Label>
                  <div className="flex rounded-lg border bg-background p-0.5 text-xs">
                    {(['auto', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => {
                          setDateFormat(fmt);
                          toast.success(`Date format set to ${fmt}`);
                        }}
                        className={`flex-1 py-1 px-1.5 text-[10px] font-medium rounded ${
                          preferences.dateFormat === fmt
                            ? 'bg-primary text-primary-foreground font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {fmt === 'auto' ? `Auto (${profile.dateFormat})` : fmt.replace('/YYYY', '')}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-[11px] text-muted-foreground mb-1 block">Clock Display</Label>
                  <div className="flex rounded-lg border bg-background p-0.5 text-xs">
                    {(['auto', '24h', '12h'] as const).map((clk) => (
                      <button
                        key={clk}
                        type="button"
                        onClick={() => {
                          setTimeFormat(clk);
                          toast.success(`Clock display set to ${clk}`);
                        }}
                        className={`flex-1 py-1 px-1.5 text-[10px] font-medium rounded ${
                          preferences.timeFormat === clk
                            ? 'bg-primary text-primary-foreground font-bold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {clk === 'auto' ? `Auto (${profile.timeFormat})` : clk}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => {
                  setTimezone('auto');
                  toast.success('Set to Device Auto-Detect');
                }}
                className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                  preferences.timezone === 'auto'
                    ? 'border-primary bg-primary/10 ring-1 ring-primary/30 font-bold'
                    : 'border-border hover:border-primary/40 bg-muted/10'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold">📍 Auto-Detect Device Time</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{deviceTz}</p>
                </div>
                {preferences.timezone === 'auto' && <Check className="h-4 w-4 text-primary shrink-0" />}
              </button>

              {POPULAR_TIMEZONES.map((tz) => {
                const tzVal = tz.value || tz.iana;
                const isSelected = preferences.timezone === tzVal;
                return (
                  <button
                    key={tzVal}
                    type="button"
                    onClick={() => {
                      setTimezone(tzVal);
                      toast.success(`Timezone updated to ${tz.label}`);
                    }}
                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/10 ring-1 ring-primary/30 font-bold'
                        : 'border-border hover:border-primary/40 bg-muted/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate">{tz.label}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-primary font-mono">{tz.offset}</span>
                        <span className="text-[10px] text-muted-foreground truncate">{tz.region}</span>
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* TAB 5: DISPLAY METRIC MODE & PERFORMANCE */}
          <TabsContent value="odds" className="space-y-4 pt-3">
            <div>
              <p className="text-xs font-bold text-foreground">Primary Metric Display Mode</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Choose how match outcomes and predictions are displayed across all cards, modals, and tables.
              </p>
            </div>

            {/* Dual Mode Switcher */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setDisplayMode('probabilities');
                  toast.success('Display mode set to AI Win Probabilities %');
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isProbabilitiesMode
                    ? 'border-primary bg-primary/10 ring-1 ring-primary/40 shadow-xs'
                    : 'border-border/70 hover:border-primary/40 bg-card'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                    AI Outcome Probabilities %
                  </span>
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-bold">
                    Recommended
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Pure Poisson statistical percentages (e.g. <strong>1: 54% · X: 26% · 2: 20%</strong>). Eliminates commercial betting clutter and complies with ad policies.
                </p>
                {/* Visual Preview */}
                <div className="mt-2.5 pt-2 border-t border-border/50 space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                    <span>1: 54%</span>
                    <span>X: 26%</span>
                    <span>2: 20%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden flex">
                    <div className="bg-emerald-500 w-[54%]" />
                    <div className="bg-amber-500 w-[26%]" />
                    <div className="bg-sky-500 w-[20%]" />
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDisplayMode('odds');
                  toast.info('Display mode set to Commercial Betting Odds');
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  !isProbabilitiesMode
                    ? 'border-primary bg-primary/10 ring-1 ring-primary/40 shadow-xs'
                    : 'border-border/70 hover:border-primary/40 bg-card'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary inline-block" />
                    Commercial Betting Odds
                  </span>
                  {!isProbabilitiesMode && <Check className="h-4 w-4 text-primary shrink-0" />}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Traditional bookmaker decimal or fractional prices (e.g. <strong>1: 1.85 · X: 3.40 · 2: 4.20</strong>) for comparing market liquidity.
                </p>
                <div className="mt-2.5 pt-2 border-t border-border/50 flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono font-bold">1: 1.85</Badge>
                  <Badge variant="outline" className="text-[10px] font-mono font-bold">X: 3.40</Badge>
                  <Badge variant="outline" className="text-[10px] font-mono font-bold">2: 4.20</Badge>
                </div>
              </button>
            </div>

            {/* If Odds Mode, show formats */}
            {!isProbabilitiesMode && (
              <div className="space-y-2 pt-2 animate-in fade-in-50 duration-150">
                <Label className="text-xs font-bold text-foreground">Preferred Odds Number Format:</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUPPORTED_ODDS_FORMATS.map((fmt) => {
                    const isSelected = preferences.oddsFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setOddsFormat(fmt.id as SupportedOddsFormat);
                          toast.success(`Odds format set to ${fmt.name}`);
                        }}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'border-primary bg-primary/10 ring-1 ring-primary/30 font-bold'
                            : 'border-border/70 hover:border-primary/40 bg-card'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold">{fmt.name}</span>
                            <span className="text-xs font-mono text-primary font-black bg-primary/10 px-1.5 py-0.5 rounded">
                              {fmt.example}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{fmt.description}</p>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-primary shrink-0 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Performance & Data Saver */}
            <div className="pt-3 border-t flex items-center justify-between bg-muted/30 p-3 rounded-xl">
              <div>
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <Zap className="h-3.5 w-3.5 text-amber-500" /> Data Saver & Bandwidth Mode
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Reduces polling rate and pauses high-res imagery for faster mobile browsing.
                </p>
              </div>
              <Switch
                checked={preferences.dataSaverMode}
                onCheckedChange={toggleDataSaver}
                aria-label="Toggle data saver mode"
              />
            </div>

            <div className="flex items-center justify-between bg-muted/30 p-3 rounded-xl">
              <div>
                <div className="flex items-center gap-1.5 font-bold text-xs">
                  <Snowflake className="h-3.5 w-3.5 text-rose-500" /> Holiday Snow &amp; Lights
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Show gentle seasonal snowfall, twinkling header lights, and festive accents.
                </p>
              </div>
              <Switch
                checked={festiveEnabled}
                onCheckedChange={setFestiveEnabled}
                aria-label="Toggle holiday snow and lights"
              />
            </div>
          </TabsContent>
        </Tabs>

        <div className="pt-4 mt-2 border-t flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
            <span>Settings persist across your browser session.</span>
            <span>•</span>
            <Link
              to="/preferences"
              onClick={() => setOpen(false)}
              className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
            >
              <HardDrive className="h-3 w-3" /> Storage & Cache
            </Link>
          </div>
          <Button size="sm" onClick={() => setOpen(false)} className="h-8 px-4 text-xs font-bold">
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
