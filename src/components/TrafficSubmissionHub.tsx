import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Newspaper,
  Send,
  Smartphone,
  Trophy,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BASE_DOMAIN = 'https://www.predictpro.guru';
const CHECKLIST_STORAGE_KEY = 'predictpro_submission_checklist_v1';

interface FeedEndpoint {
  label: string;
  path: string;
  purpose: string;
}

interface SubmissionPortal {
  id: string;
  name: string;
  category: 'search' | 'news' | 'directories' | 'pwa';
  submitUrl: string;
  assetToSubmit: string;
  note: string;
}

interface EnginePingResult {
  id: string;
  name: string;
  endpoint: string;
  status: string;
  ok: boolean;
}

const LIVE_FEED_ENDPOINTS: FeedEndpoint[] = [
  {
    label: 'Master Sitemap Index',
    path: '/sitemap-index.xml',
    purpose: 'Primary sitemap index for Bing, Yandex, Naver, Seznam, and Brave.',
  },
  {
    label: 'Discover & News Sitemap',
    path: '/sitemap-discover-news.xml',
    purpose: 'Dedicated news feed URL for Google Publisher Center.',
  },
  {
    label: 'Yandex Clean Sitemap',
    path: '/sitemap-yandex.xml',
    purpose: 'Single-namespace XML tailored for Yandex Webmaster.',
  },
  {
    label: 'Main Atom / XML Feed',
    path: '/feed.xml',
    purpose: 'General feed for Flipboard, Feedly, and Bing News PubHub.',
  },
  {
    label: 'Predictions Feed',
    path: '/feed-predictions.xml',
    purpose: 'Matchday prediction entries for recurring RSS readers.',
  },
  {
    label: 'RSS 2.0 Feed',
    path: '/rss.xml',
    purpose: 'Classic RSS 2.0 endpoint for syndication and aggregators.',
  },
  {
    label: 'AI Discovery Summary',
    path: '/llms.txt',
    purpose: 'Structured domain guide for AI answer engines.',
  },
  {
    label: 'Web App Manifest',
    path: '/manifest.json',
    purpose: 'Installable PWA manifest for PWABuilder and app stores.',
  },
  {
    label: 'IndexNow Key File',
    path: '/f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt',
    purpose: 'Hosted verification key used by IndexNow, Bing, Yandex, and Seznam.',
  },
];

const SUBMISSION_PORTALS: SubmissionPortal[] = [
  {
    id: 'bing-webmaster',
    name: 'Bing Webmaster Tools',
    category: 'search',
    submitUrl: 'https://www.bing.com/webmasters',
    assetToSubmit: `${BASE_DOMAIN}/sitemap-index.xml`,
    note: 'Covers Bing, DuckDuckGo, Yahoo, Ecosia, and Copilot. Import directly from Google Search Console.',
  },
  {
    id: 'yandex-webmaster',
    name: 'Yandex Webmaster',
    category: 'search',
    submitUrl: 'https://webmaster.yandex.com',
    assetToSubmit: `${BASE_DOMAIN}/sitemap-yandex.xml`,
    note: 'Verification HTML files are already hosted on your root domain.',
  },
  {
    id: 'brave-search',
    name: 'Brave Search',
    category: 'search',
    submitUrl: 'https://search.brave.com/submit-url',
    assetToSubmit: `${BASE_DOMAIN}/`,
    note: 'Submit your homepage for independent Brave index discovery.',
  },
  {
    id: 'naver-advisor',
    name: 'Naver Search Advisor',
    category: 'search',
    submitUrl: 'https://searchadvisor.naver.com',
    assetToSubmit: `${BASE_DOMAIN}/sitemap-index.xml`,
    note: 'Useful for Asian and K-League football fixture traffic.',
  },
  {
    id: 'seznam-webmaster',
    name: 'Seznam Reporter',
    category: 'search',
    submitUrl: 'https://reporter.seznam.cz/wm',
    assetToSubmit: `${BASE_DOMAIN}/sitemap-index.xml`,
    note: 'Central European search traffic with native IndexNow support.',
  },
  {
    id: 'google-publisher',
    name: 'Google Publisher Center',
    category: 'news',
    submitUrl: 'https://publishercenter.google.com',
    assetToSubmit: `${BASE_DOMAIN}/sitemap-discover-news.xml`,
    note: 'Add feed.xml or sitemap-discover-news.xml for Google News and Discover.',
  },
  {
    id: 'bing-news-pubhub',
    name: 'Bing News PubHub',
    category: 'news',
    submitUrl: 'https://www.bing.com/webmasters/pubhub',
    assetToSubmit: `${BASE_DOMAIN}/rss.xml`,
    note: 'Submit your RSS feed to appear in Bing and MSN Sports surfaces.',
  },
  {
    id: 'flipboard',
    name: 'Flipboard Creator / RSS',
    category: 'news',
    submitUrl: 'https://about.flipboard.com/creators/',
    assetToSubmit: `${BASE_DOMAIN}/feed.xml`,
    note: 'Connect your matchday feed to build recurring sports readers.',
  },
  {
    id: 'feedly',
    name: 'Feedly Source',
    category: 'news',
    submitUrl: 'https://feedly.com/i/discover',
    assetToSubmit: `${BASE_DOMAIN}/feed-predictions.xml`,
    note: 'Paste your predictions feed URL to verify instant RSS parsing.',
  },
  {
    id: 'inoreader',
    name: 'Inoreader Directory',
    category: 'news',
    submitUrl: 'https://www.inoreader.com',
    assetToSubmit: `${BASE_DOMAIN}/rss.xml`,
    note: 'Add your RSS feed so analysts can subscribe to daily match previews.',
  },
  {
    id: 'alternativeto',
    name: 'AlternativeTo',
    category: 'directories',
    submitUrl: 'https://alternativeto.net/manage/new/',
    assetToSubmit: `${BASE_DOMAIN}/`,
    note: 'List PredictPro as a football stats and analytics web app alternative.',
  },
  {
    id: 'saashub',
    name: 'SaaSHub',
    category: 'directories',
    submitUrl: 'https://www.saashub.com/submit',
    assetToSubmit: `${BASE_DOMAIN}/`,
    note: 'Free listing highlighting live scores, calculators, and track record tools.',
  },
  {
    id: 'product-hunt',
    name: 'Product Hunt',
    category: 'directories',
    submitUrl: 'https://www.producthunt.com/posts/new',
    assetToSubmit: `${BASE_DOMAIN}/`,
    note: 'Launch major analytics features to earn referral traffic and clean links.',
  },
  {
    id: 'pwabuilder',
    name: 'PWABuilder / App Stores',
    category: 'pwa',
    submitUrl: 'https://www.pwabuilder.com',
    assetToSubmit: `${BASE_DOMAIN}/manifest.json`,
    note: 'Package your existing manifest for Microsoft Store and Galaxy Store listings.',
  },
];

type PortalCategory = 'all' | 'search' | 'news' | 'directories' | 'pwa';

function loadChecklist(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const TrafficSubmissionHub: React.FC = () => {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => loadChecklist());
  const [category, setCategory] = useState<PortalCategory>('all');
  const [pinging, setPinging] = useState(false);
  const [lastPingMeta, setLastPingMeta] = useState<{
    executedAt: string;
    urlsSubmitted: number;
    engines: EnginePingResult[];
  } | null>(null);
  const [pingError, setPingError] = useState<string | null>(null);

  const completedCount = useMemo(
    () => SUBMISSION_PORTALS.filter((p) => Boolean(checked[p.id])).length,
    [checked]
  );

  const filteredPortals = useMemo(
    () => (category === 'all' ? SUBMISSION_PORTALS : SUBMISSION_PORTALS.filter((p) => p.category === category)),
    [category]
  );

  const togglePortal = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage write failures
      }
      return next;
    });
  };

  const copyValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`Copied ${label}`);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const handleMultiEnginePing = async () => {
    setPinging(true);
    setPingError(null);
    try {
      const res = await fetch('/api/indexing-cron?task=indexing');
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const json = await res.json();
      const engines: EnginePingResult[] = Array.isArray(json?.data?.engineStatuses)
        ? json.data.engineStatuses
        : [];
      setLastPingMeta({
        executedAt: json?.executedAt || new Date().toISOString(),
        urlsSubmitted: Number(json?.data?.urlsSubmitted || 0),
        engines,
      });
      const okCount = engines.filter((e) => e.ok).length;
      if (engines.length > 0 && okCount === 0) {
        toast.info('Ping dispatched, but search engines were unreachable from this environment.');
      } else {
        toast.success(`Multi-engine ping finished (${okCount}/${engines.length || 1} accepted).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach indexing endpoint.';
      setPingError(msg);
      toast.error(msg);
    } finally {
      setPinging(false);
    }
  };

  const categoryTabs: Array<{ id: PortalCategory; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'all', label: `All (${SUBMISSION_PORTALS.length})`, icon: Globe },
    { id: 'search', label: 'Search Engines', icon: Globe },
    { id: 'news', label: 'News & RSS', icon: Newspaper },
    { id: 'directories', label: 'Directories', icon: Trophy },
    { id: 'pwa', label: 'App Stores', icon: Smartphone },
  ];

  return (
    <div className="space-y-6" data-testid="traffic-submission-hub">
      {/* Multi-Engine IndexNow Ping */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">
              Multi-Engine Instant Ping (IndexNow Protocol)
            </h2>
            <p className="text-xs text-muted-foreground max-w-2xl">
              Broadcasts your live match slugs, club hubs, and core pages in parallel to IndexNow Hub, Bing / DuckDuckGo, Yandex, and Seznam using your verified root key.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleMultiEnginePing}
            disabled={pinging}
            data-testid="multi-engine-ping-btn"
            className="min-h-[42px] sm:min-h-[38px] gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {pinging ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {pinging ? 'Pinging 4 Engines...' : 'Ping All 4 Engines'}
          </Button>
        </div>

        {pingError && (
          <p className="text-xs text-destructive" role="alert">
            Last ping error: {pingError}
          </p>
        )}

        {lastPingMeta && (
          <div className="space-y-2.5 pt-2 border-t border-border">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground tabular-nums">
                {lastPingMeta.urlsSubmitted} URLs submitted
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {new Date(lastPingMeta.executedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
            {lastPingMeta.engines.length > 0 && (
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
                data-testid="multi-engine-ping-results"
              >
                {lastPingMeta.engines.map((engine) => (
                  <div
                    key={engine.id}
                    className="rounded-lg border border-border bg-background px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-foreground truncate">{engine.name}</span>
                    <span
                      className={`font-mono tabular-nums font-semibold shrink-0 ${
                        engine.ok
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {engine.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* External Portal Checklist */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">
              Traffic Submission Checklist
            </h2>
            <p className="text-xs text-muted-foreground">
              Track your submissions beyond Google Search Console and Ahrefs. Progress saves locally in this browser.
            </p>
          </div>
          <span
            className="text-xs font-mono tabular-nums font-semibold text-foreground shrink-0"
            data-testid="submission-checklist-progress"
          >
            {completedCount} / {SUBMISSION_PORTALS.length} submitted
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-nowrap pb-1">
          {categoryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
          {filteredPortals.map((portal) => {
            const isDone = Boolean(checked[portal.id]);
            return (
              <div
                key={portal.id}
                className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Mark ${portal.name} as submitted`}
                    onClick={() => togglePortal(portal.id)}
                    className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      isDone
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-border bg-card hover:border-primary'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                  <div className="min-w-0 space-y-0.5">
                    <p
                      className={`text-sm font-semibold ${
                        isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                      }`}
                    >
                      {portal.name}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{portal.note}</p>
                    <p className="text-[11px] font-mono text-foreground/80 truncate pt-0.5">
                      Submit: {portal.assetToSubmit}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-8 md:pl-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyValue(portal.assetToSubmit, `${portal.name} URL`)}
                    className="h-9 text-xs gap-1.5"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy URL
                  </Button>
                  <a
                    href={portal.submitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center h-9 px-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold gap-1.5 whitespace-nowrap"
                  >
                    Open
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ready-to-Submit Live Endpoints */}
      <section className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">
            Hosted Feeds, Sitemaps &amp; Verification Files
          </h2>
          <p className="text-xs text-muted-foreground">
            All endpoints below are configured and exposed in robots.txt for clean crawling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {LIVE_FEED_ENDPOINTS.map((item) => {
            const fullUrl = `${BASE_DOMAIN}${item.path}`;
            return (
              <div
                key={item.path}
                className="rounded-lg border border-border bg-background p-3 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{item.purpose}</p>
                  <p className="text-[11px] font-mono text-primary truncate">{item.path}</p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyValue(fullUrl, item.label)}
                    className="h-8 text-[11px] gap-1 flex-1"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy
                  </Button>
                  <a
                    href={item.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center h-8 px-2.5 rounded-md border border-border hover:bg-muted text-[11px] font-semibold text-foreground gap-1"
                  >
                    View
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default TrafficSubmissionHub;
