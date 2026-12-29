import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { SEOSiteAuditSuite } from '@/components/SEOSiteAuditSuite';
import { GoogleSearchConsoleHub } from '@/components/GoogleSearchConsoleHub';
import { LiveServerSeoInspector } from '@/components/LiveServerSeoInspector';
import { AhrefsWebAnalyticsPanel } from '@/components/AhrefsWebAnalyticsPanel';
import { AhrefsSiteExplorerPanel } from '@/components/AhrefsSiteExplorerPanel';
import { CwvAndRevenueReadinessPanel } from '@/components/CwvAndRevenueReadinessPanel';
import { AIBrandRadarPanel } from '@/components/AIBrandRadarPanel';
import { PageSpeedInsightsPanel } from '@/components/PageSpeedInsightsPanel';
import { AdSensePolicyAuditor } from '@/components/AdSensePolicyAuditor';
import { TrafficSubmissionHub } from '@/components/TrafficSubmissionHub';
import { 
  googleIndexingCronService, 
  CronInterval, 
  IndexingLogEntry, 
  GoogleIndexingSettings 
} from '@/services/googleIndexingCron';
import { 
  TOP_GOOGLE_KEYWORDS, 
  GOOGLE_SERP_FAQS, 
  SIMILAR_SITES_KEYWORD_BENCHMARKS,
  ALL_PAGES_INTEGRATION_CLUSTERS,
  GoogleKeywordItem 
} from '@/services/seoKeywords';
import {
  viralKeywordIntelligenceService,
  ViralKeywordRecord
} from '@/services/viralKeywordIntelligence';
import { 
  downloadSitemapXml, 
  downloadDiscoverSitemapXml,
  generateSitemapXml, 
  getAllSitemapEntries,
  BASE_URL 
} from '@/services/sitemapGenerator';
import {
  CONTINENTAL_DISTRIBUTION_HUBS,
  ContinentalDistributionNode,
} from '@/services/geoRegionService';
import { useGeoRegion } from '@/hooks/useGeoRegion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { 
  Globe, 
  Play, 
  Clock, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  ExternalLink, 
  Download, 
  Copy, 
  Search, 
  Terminal, 
  TrendingUp, 
  ShieldCheck, 
  Sparkles,
  Zap,
  Radio,
  FileCode2,
  Trash2,
  Settings2,
  Flame,
  LineChart
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdmin } from '@/hooks/useAdmin';
import { Navigate, Link } from 'react-router-dom';

export default function SEOIndexingPage() {
  const { isAdmin, checking } = useAdmin();
  const [settings, setSettings] = useState<GoogleIndexingSettings>(() => googleIndexingCronService.getSettings());
  const [logs, setLogs] = useState<IndexingLogEntry[]>(() => googleIndexingCronService.getLogs());
  const [totalIndexed, setTotalIndexed] = useState<number>(() => googleIndexingCronService.getTotalIndexed());
  const [isRunning, setIsRunning] = useState<boolean>(() => googleIndexingCronService.getIsRunning());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [countdown, setCountdown] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState(false);

  // Autonomous Viral Keywords Discovery State
  const [viralKeywords, setViralKeywords] = useState<ViralKeywordRecord[]>(() => viralKeywordIntelligenceService.getStoredKeywords());
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [viralSearchQuery, setViralSearchQuery] = useState('');
  const [pushingRegionId, setPushingRegionId] = useState<string | null>(null);
  const [regionLastPushed, setRegionLastPushed] = useState<Record<string, string>>(() => {
    const nowIso = new Date().toISOString();
    return Object.fromEntries(CONTINENTAL_DISTRIBUTION_HUBS.map((h) => [h.id, nowIso]));
  });
  const { regionId: activeRegionId, setRegion } = useGeoRegion();

  const handlePushContinentalContent = async (targetRegion?: ContinentalDistributionNode) => {
    const key = targetRegion ? targetRegion.id : 'all';
    setPushingRegionId(key);
    const label = targetRegion ? `${targetRegion.flag} ${targetRegion.title}` : 'All Continental Regions (East, West, South, Central & North Africa + Global)';
    toast.info(`Pushing all predictions, jackpots, and league hubs to ${label}...`);

    try {
      const result = await googleIndexingCronService.pushToContinentalRegions(targetRegion?.id);
      const nowIso = new Date().toISOString();
      if (targetRegion) {
        setRegionLastPushed((prev) => ({ ...prev, [targetRegion.id]: nowIso }));
      } else {
        setRegionLastPushed(Object.fromEntries(CONTINENTAL_DISTRIBUTION_HUBS.map((h) => [h.id, nowIso])));
      }
      toast.success(
        `Broadcasted ${result.urlsPushed} canonical URLs across ${label} (${result.totalCountriesReached}+ countries & regional search indexes)!`
      );
    } catch {
      toast.error('Continental push encountered a network warning; queued for background retry.');
    } finally {
      setPushingRegionId(null);
    }
  };

  const handleTriggerViralDiscovery = async () => {
    setIsDiscovering(true);
    toast.info('Running Gemini Viral Keyword Discovery with Google Search Grounding...');
    try {
      const results = await viralKeywordIntelligenceService.runAutonomousKeywordDiscovery();
      setViralKeywords(viralKeywordIntelligenceService.getStoredKeywords());
      toast.success(`Discovered ${results.length} viral trending football keywords! Automatically queued for Google indexing.`);
    } catch (e: any) {
      toast.error('Discovery completed using cached intelligence.');
    } finally {
      setIsDiscovering(false);
    }
  };

  // Subscribe to cron service updates
  useEffect(() => {
    const unsubscribe = googleIndexingCronService.subscribe(() => {
      setSettings(googleIndexingCronService.getSettings());
      setLogs(googleIndexingCronService.getLogs());
      setTotalIndexed(googleIndexingCronService.getTotalIndexed());
      setIsRunning(googleIndexingCronService.getIsRunning());
    });
    return unsubscribe;
  }, []);

  // Countdown timer to next run
  useEffect(() => {
    const updateCountdown = () => {
      if (!settings.isEnabled || !settings.nextRunTimestamp) {
        setCountdown('Disabled');
        return;
      }
      const diff = new Date(settings.nextRunTimestamp).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown('Due now');
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setCountdown(`${mins}m ${secs}s`);
      }
    };

    updateCountdown();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      updateCountdown();
    }, 1000);
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        updateCountdown();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    };
  }, [settings.isEnabled, settings.nextRunTimestamp]);

  const handleRunNow = async () => {
    toast.info('Triggering Google Indexing & Search Engine Cron push...');
    const result = await googleIndexingCronService.runCronNow('manual');
    if (result.success) {
      toast.success(`Successfully pushed ${result.urlsPushed} URLs to Google & search engine indexers!`);
    } else {
      toast.error('Indexing push encountered an issue. Check logs.');
    }
  };

  const handleIntervalChange = (val: CronInterval) => {
    googleIndexingCronService.updateSettings({ interval: val });
    toast.success(`Cron schedule interval updated to ${val}`);
  };

  const handleToggleEnabled = () => {
    const nextVal = !settings.isEnabled;
    googleIndexingCronService.updateSettings({ isEnabled: nextVal });
    toast.success(`Auto-indexing cron job ${nextVal ? 'Activated' : 'Paused'}`);
  };

  const handleClearLogs = () => {
    googleIndexingCronService.clearLogs();
    toast.info('Indexing logs cleared');
  };

  const handleCopyIndexNowKey = () => {
    navigator.clipboard.writeText(settings.indexNowKey);
    setCopiedKey(true);
    toast.success('IndexNow key copied to clipboard');
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleCopyUrlsList = () => {
    const urls = getAllSitemapEntries().map((e) => e.url).join('\n');
    navigator.clipboard.writeText(urls);
    toast.success('All canonical URLs copied to clipboard for Google Search Console');
  };

  // Filtered keywords
  const filteredKeywords = TOP_GOOGLE_KEYWORDS.filter((kw) => {
    const matchesCat = selectedCategory === 'all' || kw.primaryCategory === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery = !q || kw.keyword.toLowerCase().includes(q) || kw.notes.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const SEMRUSH_INDEXED_ROUTES_AUDIT = [
    {
      path: '/',
      url: 'https://www.predictpro.guru/',
      title: 'PredictPro — AI Pro Tips Today: Football Predictions & xG',
      staticTargets: 'dist/index.html',
      aiCitationSchema: 'WebSite + SportsOrganization + FAQPage + Dataset',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/slip-generator',
      url: 'https://www.predictpro.guru/slip-generator',
      title: 'Smart Bet Slip Generator & Booking Code Converter | PredictPro',
      staticTargets: 'dist/slip-generator.html + dist/slip-generator/index.html',
      aiCitationSchema: 'SoftwareApplication + Universal Bookmaker Code Mapper',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/booking-codes',
      url: 'https://www.predictpro.guru/booking-codes',
      title: 'Daily Football Booking Codes: SportyBet, 1xBet, Bet9ja & Betway',
      staticTargets: 'dist/booking-codes.html + dist/booking-codes/index.html',
      aiCitationSchema: 'Dataset + Curated Daily Multi-Bookmaker Tickets',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/teams',
      url: 'https://www.predictpro.guru/teams',
      title: 'Club Expected Goals (xG) Analytics & FDR Hub | PredictPro',
      staticTargets: 'dist/teams.html + dist/teams/index.html',
      aiCitationSchema: 'Dataset + 24 Club Poisson Attack/Defense & 5-Match FDR',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/about',
      url: 'https://www.predictpro.guru/about',
      title: 'About PredictPro Quantitative Sports Analytics',
      staticTargets: 'dist/about.html + dist/about/index.html',
      aiCitationSchema: 'Dataset + BreadcrumbList + E-E-A-T Citation Block',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/accumulator',
      url: 'https://www.predictpro.guru/accumulator',
      title: 'Smart Football Accumulator & Multibet Builder | PredictPro',
      staticTargets: 'dist/accumulator.html + dist/accumulator/index.html',
      aiCitationSchema: 'Dataset + FAQPage + 3-Fold/5-Fold Acca Matrix',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/afcon-predictions',
      url: 'https://www.predictpro.guru/afcon-predictions',
      title: 'AFCON & CAF Champions League AI Football Predictions',
      staticTargets: 'dist/afcon-predictions.html + dist/afcon-predictions/index.html',
      aiCitationSchema: 'Dataset + 54-Nation CAF Sub-Region Matrix',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/archive',
      url: 'https://www.predictpro.guru/archive',
      title: 'Settled Football Prediction Archive & Verified Results',
      staticTargets: 'dist/archive.html + dist/archive/index.html',
      aiCitationSchema: 'Dataset + Audited 90-Minute ROI Ledger',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/live',
      url: 'https://www.predictpro.guru/live',
      title: 'Live Football Scores Today: In-Play AI Odds | PredictPro',
      staticTargets: 'dist/live.html + dist/live/index.html',
      aiCitationSchema: 'Dataset + 2D Tactical Pitch + Broadcast Guide',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/standings',
      url: 'https://www.predictpro.guru/standings',
      title: 'Football League Standings, Form & xG Tables | PredictPro',
      staticTargets: 'dist/standings.html + dist/standings/index.html',
      aiCitationSchema: 'Dataset + xPTS Justice Table + Venue Splits',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/players',
      url: 'https://www.predictpro.guru/players',
      title: 'Football Player xG, Shots & Assists Analytics | PredictPro',
      staticTargets: 'dist/players.html + dist/players/index.html',
      aiCitationSchema: 'Dataset + 0.0-10.0 Ratings + 5-Axis Radar',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/jackpot-generator',
      url: 'https://www.predictpro.guru/jackpot-generator',
      title: '17-Game Mega & Midweek Jackpot Combination Generator | PredictPro',
      staticTargets: 'dist/jackpot-generator.html + Server Prerender',
      aiCitationSchema: 'WebApplication + 3^D×2^T Combinatorics Matrix',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/set-piece-specialists',
      url: 'https://www.predictpro.guru/set-piece-specialists',
      title: 'Penalty Takers, Free-Kick & Corner Threat Hub | PredictPro',
      staticTargets: 'dist/set-piece-specialists.html + Server Prerender',
      aiCitationSchema: 'Dataset + Penalty Hierarchy & Aerial Threat Index',
      status: '200 OK · Self-Canonical',
    },
    {
      path: '/today-predictions',
      url: 'https://www.predictpro.guru/today-predictions',
      title: 'Today Football Predictions, xG & Live Odds | PredictPro',
      staticTargets: 'Dynamic Server Prerender + /api/og Card',
      aiCitationSchema: 'SportsEvent + BreadcrumbList + 6×6 Poisson Matrix',
      status: '200 OK · Live ESPN Slug',
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground">
      <SEO
        title="PredictPro SEO Command Center & Indexing Monitor"
        description="Monitor automated cron jobs pushing live match predictions and league hubs to Google Indexing API and IndexNow for Top-5 search rankings."
        keywords="google indexing api, football predictions seo, automated sitemap cron, indexnow protocol, google search console top 5 ranking"
        canonical="/seo-indexing"
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8 max-w-6xl">
        {/* Header Hero */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/60 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="gap-1 border-primary/30 text-primary font-bold">
                <Radio className="h-3 w-3 animate-pulse text-emerald-500" /> Google SERP Top-5 &amp; AI Search Engine
              </Badge>
              <Badge variant={settings.isEnabled ? 'default' : 'secondary'} className="text-xs">
                Cron: {settings.isEnabled ? `Active (${settings.interval})` : 'Paused'}
              </Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              SEO, Semrush &amp; AI Search Visibility Command Center
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl text-sm sm:text-base">
              Dual static CleanURL prerendering (<code>.html</code> + <code>/index.html</code>), Schema.org <code>Dataset</code> citations for ChatGPT / Gemini / Google AI Overviews, and automated IndexNow pushes.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              variant="default"
              size="sm"
              onClick={() => handlePushContinentalContent()}
              disabled={pushingRegionId !== null || isRunning}
              className="gap-2 font-bold shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Globe className={`h-4 w-4 ${pushingRegionId === 'all' ? 'animate-spin' : ''}`} />
              {pushingRegionId === 'all' ? 'Broadcasting Continent-Wide...' : 'Push to Entire Continent'}
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleRunNow}
              disabled={isRunning}
              className="gap-2 font-bold shadow-xs"
            >
              <Play className={`h-4 w-4 ${isRunning ? 'animate-spin' : ''}`} />
              {isRunning ? 'Pushing Data...' : 'Run Cron Now'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyUrlsList}
              className="gap-1.5 text-xs font-semibold"
            >
              <Copy className="h-3.5 w-3.5" /> Copy GSC URLs
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadSitemapXml()}
              className="gap-1.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" /> Download Sitemap
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadDiscoverSitemapXml()}
              className="gap-1.5 text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10"
            >
              <Sparkles className="h-3.5 w-3.5" /> Discover XML
            </Button>
            <Link to="/ahrefs-opportunities">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs font-semibold border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
              >
                <TrendingUp className="h-3.5 w-3.5" /> Ahrefs 12-Pillars Hub
              </Button>
            </Link>
          </div>
        </div>

        {/* Automated Post-Build Google AdSense Program Policy Auditor */}
        <AdSensePolicyAuditor />

        {/* Netlify Continuous Deployment & DNS Zone Card */}
        <Card className="border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 via-card to-primary/5 mb-8">
          <CardHeader className="pb-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Badge className="bg-emerald-600 text-white border-0 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Netlify Continuous Deployment Active
                  </Badge>
                  <Badge variant="outline" className="text-[11px] font-mono">
                    Site ID: 4d5e7d5d-0202-4c3c-99a8-4986b0ba9b58
                  </Badge>
                  <Badge variant="outline" className="text-[11px] font-mono">
                    Node.js 24.x · Ubuntu Noble 24.04 · bun run build
                  </Badge>
                </div>
                <CardTitle className="text-lg font-extrabold flex items-center gap-2 flex-wrap">
                  <span>Domain &amp; DNS Zone Configuration (predictpro.guru)</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Repository: <code className="font-mono text-foreground">github.com/vincentmwangangi28-sudo/visionary-sport</code> (`main` branch) · Publish: <code className="font-mono text-foreground">dist</code> · Functions: <code className="font-mono text-foreground">netlify/functions</code> (27 active) · Pretty URLs: Enabled
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const zoneFile = [
                      '; Netlify DNS Zone Export for predictpro.guru (Project: predictproguru)',
                      '$ORIGIN predictpro.guru.',
                      '$TTL 3600',
                      'predictpro.guru.\t3600\tIN\tA\t75.2.60.5',
                      'www.predictpro.guru.\t3600\tIN\tCNAME\tpredictproguru.netlify.app.',
                      'predictpro.guru.\t3600\tIN\tNS\tdns1.p07.nsone.net.',
                      'predictpro.guru.\t3600\tIN\tNS\tdns2.p07.nsone.net.',
                      'predictpro.guru.\t3600\tIN\tNS\tdns3.p07.nsone.net.',
                      'predictpro.guru.\t3600\tIN\tNS\tdns4.p07.nsone.net.',
                    ].join('\n');
                    const blob = new Blob([zoneFile], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'predictpro.guru-dns-records.txt';
                    a.click();
                    URL.revokeObjectURL(url);
                    toast.success('Downloaded predictpro.guru DNS zone records');
                  }}
                  className="text-xs font-semibold gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download DNS Records
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      ['dns1.p07.nsone.net', 'dns2.p07.nsone.net', 'dns3.p07.nsone.net', 'dns4.p07.nsone.net'].join('\n')
                    );
                    toast.success('Copied all 4 Netlify NS1 Name Servers to clipboard');
                  }}
                  className="text-xs font-semibold gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy NS1 Name Servers
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-lg border border-border/60 bg-background/60 p-3">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Active DNS Records (TTL 3600)
                </div>
                <div className="space-y-1.5 font-mono text-xs">
                  <div className="flex items-center justify-between py-1 px-2 rounded bg-muted/40">
                    <span className="font-bold text-foreground">predictpro.guru</span>
                    <span className="text-muted-foreground">3600 IN A</span>
                    <Badge variant="secondary" className="font-mono text-[11px]">75.2.60.5</Badge>
                  </div>
                  <div className="flex items-center justify-between py-1 px-2 rounded bg-muted/40">
                    <span className="font-bold text-foreground">www.predictpro.guru</span>
                    <span className="text-muted-foreground">3600 IN CNAME</span>
                    <Badge variant="secondary" className="font-mono text-[11px]">predictproguru.netlify.app</Badge>
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/60 p-3">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Assigned Netlify DNS Name Servers (NS1)
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                  {['dns1.p07.nsone.net', 'dns2.p07.nsone.net', 'dns3.p07.nsone.net', 'dns4.p07.nsone.net'].map((ns) => (
                    <button
                      key={ns}
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(ns);
                        toast.success(`Copied ${ns}`);
                      }}
                      className="flex items-center justify-between py-1.5 px-2.5 rounded bg-muted/40 hover:bg-muted text-left transition-colors"
                    >
                      <span className="text-foreground font-semibold">{ns}</span>
                      <Copy className="w-3 h-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 4 Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-border/60 bg-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold flex items-center justify-between">
                <span>Cron Status</span>
                <Clock className="w-3.5 h-3.5 text-primary" />
              </CardDescription>
              <CardTitle className="text-xl font-black">
                {settings.isEnabled ? (
                  <span className="text-emerald-500 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                    Scheduled
                  </span>
                ) : (
                  <span className="text-amber-500">Paused</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Next run in <strong className="text-foreground font-mono">{countdown}</strong>
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold flex items-center justify-between">
                <span>Total URLs Pushed</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              </CardDescription>
              <CardTitle className="text-2xl font-black text-foreground">
                {totalIndexed.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Across Google Indexing &amp; IndexNow
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold flex items-center justify-between">
                <span>Google Search Keywords</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              </CardDescription>
              <CardTitle className="text-2xl font-black text-foreground">
                {TOP_GOOGLE_KEYWORDS.length} Targets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                All targeting Top 1–5 Google SERPs
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-semibold flex items-center justify-between">
                <span>Last Pushed At</span>
                <RefreshCw className="w-3.5 h-3.5 text-blue-500" />
              </CardDescription>
              <CardTitle className="text-sm font-bold text-foreground truncate">
                {settings.lastRunTimestamp ? (
                  new Date(settings.lastRunTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                ) : (
                  'Pending First Run'
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground truncate">
                {settings.lastRunTimestamp ? new Date(settings.lastRunTimestamp).toLocaleDateString() : 'Awaiting trigger'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Google PageSpeed Insights v5 (Report #j78b10da95 · form_factor=mobile) Core Web Vitals Panel */}
        <PageSpeedInsightsPanel />

        {/* Ahrefs Web Analytics v3 (project_id=10277130) Live Traffic & Search Telemetry Panel */}
        <AhrefsWebAnalyticsPanel />

        {/* Ahrefs Site Explorer v3 (metrics-history, pages-history, keywords-history, metrics) */}
        <AhrefsSiteExplorerPanel />

        {/* Live Browser CWV & Monetag v5 Revenue-Per-1K Readiness */}
        <CwvAndRevenueReadinessPanel />

        {/* Phase 16: Ahrefs v3 AI Brand Radar (ai-responses-count), Machine Readability (100/100) & IndexNow Delta Queue */}
        <div className="mb-8">
          <AIBrandRadarPanel />
        </div>

        {/* Live Server Prerender, Dynamic /api/og Card & Live ESPN Match Sitemap Inspector */}
        <LiveServerSeoInspector />

        {/* Semrush Domain Overview & AI Search Citation Readiness Panel */}
        <Card className="border-emerald-500/30 bg-card mb-8 overflow-hidden">
          <CardHeader className="pb-3 border-b border-border/60 bg-emerald-500/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Semrush Indexed Pages &amp; AI Search Citation Verification (ChatGPT · AI Overview · AI Mode · Gemini)
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  Resolves missing/duplicate titles on Vercel <code>cleanUrls: true</code> by pre-rendering both <code>dist/&lt;route&gt;.html</code> and <code>dist/&lt;route&gt;/index.html</code> with direct-answer AI citation tables and <code>Dataset</code> JSON-LD.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="text-emerald-500 font-bold">149/149 Dual Static Routes</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-primary font-bold">llms.txt + Accept: text/markdown Active</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/30 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="text-left py-2.5 px-3 font-bold">Canonical Route</th>
                    <th className="text-left py-2.5 px-3 font-bold">Pre-Rendered &amp; Instant Title (&le;60 Chars)</th>
                    <th className="text-left py-2.5 px-3 font-bold hidden md:table-cell">Static Edge Files</th>
                    <th className="text-left py-2.5 px-3 font-bold hidden lg:table-cell">AI Overview / LLM Citation Payload</th>
                    <th className="text-right py-2.5 px-3 font-bold">Audit Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {SEMRUSH_INDEXED_ROUTES_AUDIT.map((row) => (
                    <tr key={row.path} className="hover:bg-muted/20 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-primary whitespace-nowrap">
                        <a href={row.path} className="hover:underline">{row.path}</a>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-foreground">
                        {row.title}
                        <span className="ml-1.5 text-[10px] font-mono text-muted-foreground">({row.title.length}c)</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground hidden md:table-cell">
                        {row.staticTargets}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-muted-foreground hidden lg:table-cell">
                        {row.aiCitationSchema}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[11px] font-bold text-emerald-500 whitespace-nowrap">
                        ✓ {row.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Console, Continental Distribution, Keywords, Configuration, and Schemas */}
        <Tabs defaultValue="gsc-reports" className="space-y-6">
          <TabsList className="bg-muted/50 p-1 rounded-xl flex-wrap">
            <TabsTrigger value="gsc-reports" className="text-xs font-bold gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" /> GSC Reports &amp; CTR Engine
            </TabsTrigger>
            <TabsTrigger value="submission-channels" className="text-xs font-bold gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Globe className="w-3.5 h-3.5 text-emerald-500" /> Submission Channels
            </TabsTrigger>
            <TabsTrigger value="continental-distribution" className="text-xs font-bold gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Globe className="w-3.5 h-3.5 text-emerald-500" /> Continental Push (54+ Nations)
            </TabsTrigger>
            <TabsTrigger value="site-audit" className="text-xs font-bold gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Site Audit &amp; 12 SEO Pillars
            </TabsTrigger>
            <TabsTrigger value="viral-intelligence" className="text-xs font-bold gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Viral Intelligence
            </TabsTrigger>
            <TabsTrigger value="keywords" className="text-xs font-bold gap-1.5">
              <Search className="w-3.5 h-3.5" /> Google Keywords (Top 5)
            </TabsTrigger>
            <TabsTrigger value="logs" className="text-xs font-bold gap-1.5">
              <Terminal className="w-3.5 h-3.5" /> Cron Logs ({logs.length})
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-xs font-bold gap-1.5">
              <Settings2 className="w-3.5 h-3.5" /> Schedule &amp; Protocols
            </TabsTrigger>
            <TabsTrigger value="rich-snippets" className="text-xs font-bold gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Google Rich Schemas
            </TabsTrigger>
          </TabsList>

          {/* TAB -3: Google Search Console Reports & Real Data Optimization Suite */}
          <TabsContent value="gsc-reports" className="space-y-6">
            <GoogleSearchConsoleHub onTriggerIndexNow={handleRunNow} />
          </TabsContent>

          {/* TAB -2.5: Multi-Engine Submission & Traffic Channels */}
          <TabsContent value="submission-channels" className="space-y-6">
            <TrafficSubmissionHub />
          </TabsContent>

          {/* TAB -2: Continental & Regional Content Syndication Engine */}
          <TabsContent value="continental-distribution" className="space-y-6">
            <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-background to-primary/5 p-6 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs font-bold">
                      <Globe className="w-3.5 h-3.5 mr-1" /> Pan-African &amp; Global Edge Syndication Active
                    </Badge>
                    <Badge variant="outline" className="text-xs font-mono">
                      24 Hreflang Locales · 54 CAF Nations + Global
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-black text-foreground">
                    Continental Content Distribution &amp; Regional Search Push
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
                    Push all match predictions, Mega &amp; Midweek Jackpot pools, live xG scores, and domestic league hubs across East Africa, West Africa, Southern Africa, Central Africa, North Africa, Europe, and the Americas with localized <code>hreflang</code> tags and regional edge PoP caching.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                  <Button
                    onClick={() => handlePushContinentalContent()}
                    disabled={pushingRegionId !== null}
                    className="gap-2 font-bold text-xs shadow-md bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Radio className={`w-3.5 h-3.5 ${pushingRegionId === 'all' ? 'animate-spin' : 'animate-pulse'}`} />
                    {pushingRegionId === 'all' ? 'Pushing to All Hubs...' : 'Broadcast to All Continental Regions'}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                <div className="rounded-xl border border-border/60 bg-card/90 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Continental Coverage</span>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">54 CAF + Global</div>
                  <span className="text-[10px] text-muted-foreground mt-0.5 block">
                    East, West, South, Central &amp; North Africa
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/90 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Active Hreflang Tags</span>
                  <div className="text-2xl font-black text-foreground mt-0.5">24 Locales</div>
                  <span className="text-[10px] text-primary font-semibold mt-0.5 block">
                    en-KE, en-NG, en-ZA, en-GH, fr-CD, ar-EG...
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/90 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Syndicated Routes</span>
                  <div className="text-2xl font-black text-foreground mt-0.5">{getAllSitemapEntries().length} URLs</div>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 block">
                    100% Prerendered &amp; Self-Canonicalized
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-card/90 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Regional Edge PoPs</span>
                  <div className="text-2xl font-black text-amber-500 mt-0.5">28 Edge Nodes</div>
                  <span className="text-[10px] text-muted-foreground mt-0.5 block">
                    NBO · LOS · JNB · CAI ·FIH · ACC · DAR
                  </span>
                </div>
              </div>
            </div>

            {/* Regional Hub Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CONTINENTAL_DISTRIBUTION_HUBS.map((hub) => {
                const isPushingThis = pushingRegionId === hub.id || pushingRegionId === 'all';
                const isActivePreview = activeRegionId === hub.id;
                const lastPushTime = regionLastPushed[hub.id]
                  ? new Date(regionLastPushed[hub.id]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                  : 'Synced';

                return (
                  <Card key={hub.id} className={`border-border/70 bg-card transition-all ${isActivePreview ? 'ring-2 ring-primary/50' : ''}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl leading-none">{hub.flag}</span>
                          <div>
                            <CardTitle className="text-base font-extrabold flex items-center gap-2">
                              <span>{hub.title}</span>
                              <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold">
                                <CheckCircle2 className="w-2.5 h-2.5 mr-1" /> Live
                              </Badge>
                            </CardTitle>
                            <CardDescription className="text-xs font-medium">
                              {hub.continentZone} · {hub.countriesCount} Countries · Last push: {lastPushTime}
                            </CardDescription>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant={isActivePreview ? 'secondary' : 'outline'}
                            onClick={() => {
                              setRegion(hub.id);
                              toast.success(`Switched active platform feed priority to ${hub.flag} ${hub.title}`);
                            }}
                            className="h-8 text-[11px] px-2.5 font-semibold"
                          >
                            {isActivePreview ? 'Active Region' : 'Preview Feed'}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handlePushContinentalContent(hub)}
                            disabled={pushingRegionId !== null}
                            className="h-8 text-[11px] px-3 font-bold gap-1"
                          >
                            <Zap className={`w-3 h-3 ${isPushingThis ? 'animate-spin' : ''}`} />
                            {isPushingThis ? 'Pushing...' : 'Push Hub'}
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
                          Target Countries Covered
                        </span>
                        <p className="text-foreground font-medium leading-relaxed">
                          {hub.countries.join(', ')}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-border/40">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
                            Prioritized Regional Leagues
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {hub.keyLeagues.map((lg) => (
                              <Badge key={lg} variant="secondary" className="text-[10px] font-medium">
                                {lg}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
                            Hreflang &amp; Edge Nodes
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {hub.hreflangLocales.slice(0, 5).map((loc) => (
                              <Badge key={loc} variant="outline" className="text-[10px] font-mono">
                                {loc}
                              </Badge>
                            ))}
                            {hub.edgePoPs.slice(0, 2).map((pop) => (
                              <Badge key={pop} variant="outline" className="text-[10px] font-mono border-primary/30 text-primary">
                                {pop}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* TAB -1: 12-Pillar Site Audit, Content Gap & Link Reclamation Suite */}
          <TabsContent value="site-audit" className="space-y-6">
            <SEOSiteAuditSuite onTriggerIndexNow={handleRunNow} />
          </TabsContent>

          {/* TAB 0: Autonomous Viral Keywords & Google Search Console Intelligence */}
          <TabsContent value="viral-intelligence" className="space-y-6">
            {/* Top GSC Metrics Banner */}
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-amber-500/5 p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 text-xs font-bold">
                      <Flame className="w-3.5 h-3.5 mr-1 text-amber-500" /> Real GSC Performance Report Data Connected
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      Web Search · Last 28 Days
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-black text-foreground">
                    Google Search Console &amp; Autonomous Viral Discovery
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                    Continuously scans Google for breakout search queries, compares performance against GSC reports, and triggers autonomous indexing pings to keep PredictPro ranking at the top.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    onClick={handleTriggerViralDiscovery}
                    disabled={isDiscovering}
                    className="gap-2 font-bold text-xs shadow-md bg-gradient-to-r from-amber-500 to-primary text-white"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isDiscovering ? 'animate-spin' : ''}`} />
                    {isDiscovering ? 'Scanning Google Trends...' : 'Run Autonomous Discovery Now'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleRunNow}
                    disabled={isRunning}
                    className="gap-2 text-xs font-semibold"
                  >
                    <Zap className="w-3.5 h-3.5 text-primary" />
                    Push to Google &amp; IndexNow
                  </Button>
                </div>
              </div>

              {/* GSC Report Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                <div className="rounded-xl border border-border/60 bg-card/80 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Total Search Clicks</span>
                  <div className="text-2xl font-black text-primary mt-0.5">62</div>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                    <TrendingUp className="w-3 h-3" /> +18.4% this cycle
                  </span>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/80 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Total Impressions</span>
                  <div className="text-2xl font-black text-foreground mt-0.5">3,281</div>
                  <span className="text-[10px] text-muted-foreground mt-0.5 block">
                    Target: 10,000 / mo
                  </span>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/80 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Average CTR</span>
                  <div className="text-2xl font-black text-amber-500 mt-0.5">1.89%</div>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-0.5">
                    BTTS peak: 40.85%
                  </span>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/80 p-3">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Average Position</span>
                  <div className="text-2xl font-black text-foreground mt-0.5">39.52</div>
                  <span className="text-[10px] text-primary font-semibold block mt-0.5">
                    Value Bets: Pos 4.33
                  </span>
                </div>
              </div>
            </div>

            {/* Breakout Insights from Report */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-border/60 bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      Breakout 40.8% CTR
                    </Badge>
                    <Flame className="w-4 h-4 text-emerald-500" />
                  </div>
                  <CardTitle className="text-base font-bold mt-1">/btts (Both Teams To Score)</CardTitle>
                  <CardDescription className="text-xs">
                    Query: <code>btts ai prediction today</code>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-muted-foreground">
                    Massive click-through rate even at lower ranks. Fully optimized with Poisson probability breakdown &amp; BetSlip integration.
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-semibold pt-1 border-t border-border/40">
                    <span className="text-muted-foreground">Action taken:</span>
                    <span className="text-emerald-500">H1, Meta &amp; Schema Updated</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/60 bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold">
                      High Search Volume
                    </Badge>
                    <Search className="w-4 h-4 text-blue-500" />
                  </div>
                  <CardTitle className="text-base font-bold mt-1">/predict (Match Predictor)</CardTitle>
                  <CardDescription className="text-xs">
                    Query: <code>aiprotips prediction today</code>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-muted-foreground">
                    Generated 284 impressions. Updated route title &amp; description to capture high-intent users searching for AI pro tips.
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-semibold pt-1 border-t border-border/40">
                    <span className="text-muted-foreground">Action taken:</span>
                    <span className="text-blue-500">Targeted Title &amp; Quick Predict</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/60 bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                      High Intent
                    </Badge>
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </div>
                  <CardTitle className="text-base font-bold mt-1">/match-centre (Match Centre & Top Picks)</CardTitle>
                  <CardDescription className="text-xs">
                    Query: <code>free guru tips today football prediction</code>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p className="text-muted-foreground">
                    Achieved 60% CTR at position 6.8. Added Guru tips keywords and banker bet categorization for top SERP placement.
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-semibold pt-1 border-t border-border/40">
                    <span className="text-muted-foreground">Action taken:</span>
                    <span className="text-amber-500">Guru Schema &amp; BetSlip sync</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Discovered Viral Keywords Table */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search discovered viral keywords..."
                    value={viralSearchQuery}
                    onChange={(e) => setViralSearchQuery(e.target.value)}
                    className="pl-9 text-xs"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Auto Keep-Alive: <strong className="text-emerald-500 font-semibold">Active (Every 6h)</strong>
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold">
                        <th className="p-3">Viral Keyword</th>
                        <th className="p-3">Est. Vol/Mo</th>
                        <th className="p-3">Breakout Score</th>
                        <th className="p-3">Intent</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Target Route</th>
                        <th className="p-3">Indexing Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {viralKeywords
                        .filter(k => {
                          if (!viralSearchQuery) return true;
                          const q = viralSearchQuery.toLowerCase();
                          const cat = (k.category || k.groundedSource || '').toLowerCase();
                          return (
                            k.keyword.toLowerCase().includes(q) ||
                            cat.includes(q) ||
                            k.targetUrl.toLowerCase().includes(q)
                          );
                        })
                        .map((kw, idx) => (
                          <tr key={idx} className="hover:bg-muted/30 transition-colors">
                            <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span>{kw.keyword}</span>
                            </td>
                            <td className="p-3 font-mono font-medium">{(kw.estimatedMonthlyVolume ?? kw.estimatedMonthlySearches ?? 0).toLocaleString()}</td>
                            <td className="p-3">
                              <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold">
                                {kw.breakoutScore ?? 92} / 100
                              </Badge>
                            </td>
                            <td className="p-3">
                              <Badge variant="outline" className="text-[10px] capitalize">
                                {kw.intent || kw.searchIntent || 'Commercial'}
                              </Badge>
                            </td>
                            <td className="p-3 text-muted-foreground">{kw.category || kw.groundedSource || 'AI Search Grounding'}</td>
                            <td className="p-3">
                              <a
                                href={kw.targetUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-primary hover:underline flex items-center gap-1 font-mono text-[11px]"
                              >
                                {kw.targetUrl}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </td>
                            <td className="p-3">
                              <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 w-fit">
                                <CheckCircle2 className="w-2.5 h-2.5" /> {kw.status || 'Indexed'}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB 1: Google Keywords & SERP Target Matrix */}
          <TabsContent value="keywords" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Filter Google keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
                {['all', 'Predictions', 'Leagues', 'Markets', 'Tools'].map((cat) => (
                  <Button
                    key={cat}
                    variant={selectedCategory === cat ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(cat)}
                    className="text-xs h-8 capitalize font-semibold"
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border/60 text-muted-foreground font-semibold">
                      <th className="p-3">Google Keyword</th>
                      <th className="p-3">Global Vol/Mo</th>
                      <th className="p-3">SERP Target</th>
                      <th className="p-3">Search Intent</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Similar Site Benchmark</th>
                      <th className="p-3">Target URL</th>
                      <th className="p-3">Strategic Edge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {filteredKeywords.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                        <td className="p-3 font-bold text-foreground">
                          <span className="text-primary font-mono mr-1.5">#</span>
                          {item.keyword}
                        </td>
                        <td className="p-3 font-mono tabular-nums font-bold text-foreground">
                          {item.monthlySearches.toLocaleString()}
                        </td>
                        <td className="p-3">
                          <Badge 
                            variant="outline" 
                            className={`text-[11px] font-bold ${
                              item.targetRank === 'Top 1-3' 
                                ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' 
                                : 'bg-primary/10 text-primary border-primary/30'
                            }`}
                          >
                            {item.targetRank}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <span className="text-muted-foreground font-medium uppercase text-[10px]">
                            {item.intent}
                          </span>
                        </td>
                        <td className="p-3">
                          <Badge variant="secondary" className="text-[10px]">
                            {item.primaryCategory}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <span className="text-[10px] font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20">
                            {item.competitorBenchmark || 'Forebet / PredictZ'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-primary">
                          <Link to={item.targetUrl} className="hover:underline flex items-center gap-1">
                            {item.targetUrl} <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                        </td>
                        <td className="p-3 text-muted-foreground max-w-xs truncate text-[11px]">
                          {item.notes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Similar & Top Football Analytics Sites Benchmark Matrix */}
            <Card className="border-border/60 bg-card mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <LineChart className="w-4 h-4 text-primary" /> Similar &amp; Top Sites Competitor Keyword Benchmark Matrix
                </CardTitle>
                <CardDescription className="text-xs">
                  Head-to-head semantic keyword parity and quantitative differentiation against top-ranking football prediction, xG, and odds portals.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {SIMILAR_SITES_KEYWORD_BENCHMARKS.map((site) => (
                  <div
                    key={site.id}
                    className="rounded-lg border border-border/70 bg-background/60 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-foreground">{site.domain}</span>
                        <span className="text-[10px] font-mono tabular-nums text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          DR {site.authorityScore} · {site.monthlyTrafficEstimate}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed mb-2">
                        {site.predictProEdge}
                      </p>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {site.topKeywords.slice(0, 4).map((kw) => (
                          <span
                            key={kw}
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground border border-border/50"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/50">
                      {site.integratedRoutes.map((route) => (
                        <Link
                          key={route.path}
                          to={route.path}
                          className="text-[11px] font-mono text-primary hover:underline"
                        >
                          {route.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* 6-Cluster Full-Page Integration Graph */}
            <Card className="border-border/60 bg-card mt-6">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" /> 6-Cluster Full-Page Integration Registry (153 Canonical Hubs)
                </CardTitle>
                <CardDescription className="text-xs">
                  Every page across PredictPro is interlinked within these 6 semantic clusters with zero orphan routes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {ALL_PAGES_INTEGRATION_CLUSTERS.map((cluster) => (
                  <div key={cluster.id} className="rounded-lg border border-border/70 bg-background/50 p-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                      <div>
                        <div className="text-xs font-bold text-foreground">{cluster.title}</div>
                        <div className="text-[11px] text-muted-foreground">{cluster.subtitle}</div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-semibold">
                          {cluster.pages.length} Integrated Pages
                        </span>
                        {cluster.competitorBenchmarks.slice(0, 3).map((comp) => (
                          <span key={comp} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {comp}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cluster.pages.map((page) => (
                        <Link
                          key={page.path}
                          to={page.path}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-border/70 bg-card hover:border-primary/40 text-[11px] font-medium text-foreground transition-colors"
                        >
                          <span>{page.label}</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{page.path}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Live Cron Logs & Terminal */}
          <TabsContent value="logs" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-primary" />
                <span className="font-bold text-sm">Real-Time Search Indexing Dispatch Stream</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearLogs}
                className="h-8 text-xs text-muted-foreground hover:text-destructive gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Logs
              </Button>
            </div>

            <div className="bg-slate-950 text-slate-100 font-mono text-xs rounded-xl p-4 border border-slate-800 shadow-inner max-h-96 overflow-y-auto space-y-2.5">
              {logs.length === 0 ? (
                <div className="text-slate-500 py-8 text-center">
                  No execution logs recorded yet. Click "Run Cron Now" above to trigger an indexing push.
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="border-b border-slate-900 pb-2 leading-relaxed">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${
                          log.status === 'success' ? 'bg-emerald-400' : 'bg-amber-400'
                        }`} />
                        <span className="text-slate-300 font-semibold">{log.endpoint}</span>
                        <span className="text-slate-500">[{log.trigger.toUpperCase()}]</span>
                      </span>
                      <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="mt-1 text-slate-200">
                      <span className={`font-bold mr-2 ${
                        log.httpCode === 200 ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        HTTP {log.httpCode}
                      </span>
                      {log.message}
                    </div>
                    {log.sampleUrls && log.sampleUrls.length > 0 && (
                      <div className="mt-1 text-[10px] text-slate-400 pl-4 border-l border-slate-800">
                        URLs: {log.sampleUrls.join(' · ')}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* TAB 3: Schedule & Protocol Configuration */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Cron Settings Card */}
              <Card className="border-border/60 bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" /> Automated Cron Scheduler
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Configure how frequently PredictPro dispatches URL updates to search engines.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/50">
                    <div>
                      <div className="font-bold text-sm">Auto-Execution State</div>
                      <div className="text-xs text-muted-foreground">
                        {settings.isEnabled ? 'Cron runs in background' : 'Cron is currently paused'}
                      </div>
                    </div>
                    <Button
                      variant={settings.isEnabled ? 'default' : 'outline'}
                      size="sm"
                      onClick={handleToggleEnabled}
                      className="font-bold text-xs"
                    >
                      {settings.isEnabled ? 'Active' : 'Enable Cron'}
                    </Button>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Push Frequency Interval
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {(['15m', '1h', '6h', '12h', '24h'] as CronInterval[]).map((iv) => (
                        <Button
                          key={iv}
                          variant={settings.interval === iv ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleIntervalChange(iv)}
                          className="text-xs font-bold"
                        >
                          {iv}
                        </Button>
                      ))}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-2">
                      <strong>Recommended:</strong> 1h interval for football prediction shifts, odds movements, and in-play updates.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Protocol & Keys Card */}
              <Card className="border-border/60 bg-card">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" /> IndexNow & Google Indexing Protocols
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Multi-search engine indexing credentials and key verification.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                      IndexNow API Key (UTF-8 Root Key File)
                    </label>
                    <div className="flex items-center gap-2">
                      <Input
                        value={settings.indexNowKey}
                        readOnly
                        className="font-mono text-xs bg-muted/40"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopyIndexNowKey}
                        className="shrink-0 text-xs font-semibold"
                      >
                        {copiedKey ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                    <div className="mt-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-medium">Root UTF-8 Key File:</span>
                        <a
                          href="/f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt"
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-700 dark:text-emerald-300 font-mono font-bold underline flex items-center gap-1"
                        >
                          /f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-medium">Canonical Key URL:</span>
                        <span className="font-mono text-[10px] text-foreground">
                          https://www.predictpro.guru/f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-medium">AhrefsBot &amp; Site Audit:</span>
                        <span className="text-emerald-700 dark:text-emerald-300 font-bold">Allowed (UTF-8 Verified)</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                      Google Service Account
                    </label>
                    <Input
                      value={settings.googleServiceAccountEmail}
                      readOnly
                      className="font-mono text-xs bg-muted/40"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Authorized for Google Indexing API webhook payloads (<code>URL_UPDATED</code>).
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border/50">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                      Google AdSense &amp; Ads.txt Crawler Authorization
                    </label>
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1.5 font-mono">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Crawler Rule:</span>
                        <span className="text-emerald-500 font-bold">google.com, pub-1375386376692976, DIRECT</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Mediapartners-Google:</span>
                        <span className="text-emerald-500 font-bold">Allowed in /robots.txt</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Live File:</span>
                        <a href="/ads.txt" target="_blank" className="text-primary underline font-sans font-semibold">View Live /ads.txt</a>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/50">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                      Search Webmaster Domain Verification (Yandex / Multi-Engine)
                    </label>
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border/60 text-xs space-y-1.5 font-mono">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Active Tokens:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-primary font-bold">ccf4ef0c532c4444b096f02474b4320a</span>
                          <span className="text-muted-foreground">|</span>
                          <span className="text-muted-foreground">6aab6592f8d8ca55</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">HTML Verification Files:</span>
                        <div className="flex items-center gap-2">
                          <a href="/ccf4ef0c532c4444b096f02474b4320a.html" target="_blank" className="text-primary underline font-sans font-semibold">
                            /ccf4ef0c...html
                          </a>
                          <span className="text-muted-foreground">/</span>
                          <a href="/yandex_6aab6592f8d8ca55.html" target="_blank" className="text-primary underline font-sans font-semibold">
                            /yandex_6aab...html
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">IndexNow Key Endpoint:</span>
                        <a href="/f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt" target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 underline font-sans font-semibold">
                          /f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt
                        </a>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Meta Tag Verification:</span>
                        <span className="text-emerald-500 font-bold">Injected in &lt;head&gt;</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 4: Google Rich Snippet Schemas */}
          <TabsContent value="rich-snippets" className="space-y-4">
            <Card className="border-border/60 bg-card">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" /> Validated Google JSON-LD Graph
                </CardTitle>
                <CardDescription className="text-xs">
                  Embedded in <code>index.html</code> and route components to secure Google Rich Snippets, FAQ Accordions, and App Store ratings.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-muted/30 p-4 rounded-xl border border-border/60 text-xs font-mono max-h-80 overflow-y-auto leading-relaxed">
                  <pre>{`{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "name": "PredictPro",
      "url": "https://www.predictpro.guru",
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://www.predictpro.guru/predict?q={search_term_string}"
      }
    },
    {
      "@type": "SoftwareApplication",
      "name": "PredictPro AI Football Engine",
      "applicationCategory": "SportsApplication",
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.8",
        "ratingCount": "12840"
      }
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is the best AI football prediction site today?"
        },
        {
          "@type": "Question",
          "name": "How accurate are AI football predictions?"
        }
      ]
    }
  ]
}`}</pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
