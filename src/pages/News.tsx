import { Fragment, useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AdBannerInFeed, AdBannerCardFooter } from '@/components/AdBanner';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TeamNewsInjuryUpdates } from '@/components/TeamNewsInjuryUpdates';
import { DailyMatchdayBriefingCard } from '@/components/DailyMatchdayBriefingCard';
import {
  sportsNewsService,
  SportsArticle,
} from '@/services/sportsNewsService';
import { usePredictions } from '@/hooks/usePredictions';
import { formatMatchSlug } from '@/services/sitemapGenerator';
import {
  ExternalLink,
  Clock,
  Newspaper,
  RefreshCw,
  Sparkles,
  Search,
  Zap,
  TrendingUp,
  SlidersHorizontal,
  ArrowRight,
  Crosshair,
} from 'lucide-react';
import { toast } from 'sonner';

export interface LineupTransferWireItem {
  id: string;
  desk: 'Spain (Marca / MD)' | 'UK (Sky / BBC)' | 'Europe (Kicker / Gazzetta / L\'Équipe)' | 'Africa (CAF / KPL)';
  tag: string;
  fixture: string;
  starPlayer: string;
  club: string;
  headline: string;
  xgDelta: string;
  probShift: string;
  matchSlug: string;
  updatedAgo: string;
}

export function classifyPressDesk(league?: string): LineupTransferWireItem['desk'] {
  const lower = String(league || '').toLowerCase();
  if (lower.includes('caf') || lower.includes('afcon') || lower.includes('kenya') || lower.includes('fkf') || lower.includes('psl') || lower.includes('nigeria') || lower.includes('egypt') || lower.includes('tanzania')) {
    return 'Africa (CAF / KPL)';
  }
  if (lower.includes('premier league') || lower.includes('championship') || lower.includes('fa cup') || lower.includes('efl')) {
    return 'UK (Sky / BBC)';
  }
  if (lower.includes('laliga') || lower.includes('la liga') || lower.includes('copa del rey')) {
    return 'Spain (Marca / MD)';
  }
  return "Europe (Kicker / Gazzetta / L'Équipe)";
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return `${Math.max(1, Math.floor(diff / 60000))}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function News() {
  const { predictions } = usePredictions();
  const [articles, setArticles] = useState<SportsArticle[]>(() =>
    sportsNewsService.getCachedArticles()
  );
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [selectedDesk, setSelectedDesk] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastSync, setLastSync] = useState<string | null>(() =>
    sportsNewsService.getLastSyncTime()
  );

  useEffect(() => {
    const unsubscribe = sportsNewsService.subscribe((fresh) => {
      setArticles(fresh);
      setLastSync(sportsNewsService.getLastSyncTime());
    });

    sportsNewsService
      .fetchAndCacheNews(false)
      .then((res) => {
        if (res && res.length > 0) {
          setArticles(res);
          setLastSync(sportsNewsService.getLastSyncTime());
        }
      })
      .catch(() => {});

    return () => unsubscribe();
  }, []);

  const handleManualRefresh = async () => {
    setLoading(true);
    try {
      const fresh = await sportsNewsService.fetchAndCacheNews(true);
      setArticles(fresh);
      setLastSync(sportsNewsService.getLastSyncTime());
      toast.success('Live news synchronized from Brave Search & ESPN feeds!');
    } catch {
      toast.error('Could not refresh news. Using cached feed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLiveBraveSearch = async (customQuery?: string) => {
    const q = (customQuery ?? searchQuery).trim();
    if (!q) {
      await handleManualRefresh();
      return;
    }
    setLoading(true);
    try {
      const braveItems = await sportsNewsService.fetchBraveNews(`${q} football`, true);
      if (braveItems.length > 0) {
        setArticles((prev) => {
          const seen = new Set<string>();
          return [...braveItems, ...prev].filter((item) => {
            const key = item.title.trim().toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        });
        toast.success(`Found ${braveItems.length} live articles for "${q}" via Brave Search`);
      } else {
        toast.info(`No new live wire items found for "${q}"`);
      }
    } catch {
      toast.error('Failed to query live news wire.');
    } finally {
      setLoading(false);
    }
  };

  const sources = useMemo(() => {
    const list = Array.from(new Set(articles.map((a) => a.source))).filter(Boolean);
    return ['all', ...list];
  }, [articles]);

  const categories = ['all', 'Gemini AI Wire', 'Tactical Wire', 'Matchday', 'Transfers', 'Injury Alert'];

  const dynamicWireItems = useMemo<LineupTransferWireItem[]>(() => {
    return predictions.slice(0, 8).map((p, idx) => {
      const homeXg = Number(p.home_xg ?? p.expected_home_goals ?? 1.45);
      const awayXg = Number(p.away_xg ?? p.expected_away_goals ?? 1.1);
      const pick = p.predicted_outcome || p.prediction || 'Home Win';
      const conf = Number(p.confidence_score ?? p.confidence ?? 75);
      return {
        id: `wire-${p.id || idx}`,
        desk: classifyPressDesk(p.league),
        tag: p.league || 'Upcoming Tactical Projection',
        fixture: `${p.home_team} vs ${p.away_team}`,
        starPlayer: p.home_team,
        club: p.home_team,
        headline:
          p.reasoning ||
          `${p.home_team} (${homeXg.toFixed(2)} xG) vs ${p.away_team} (${awayXg.toFixed(2)} xG) model wire for ${p.league}.`,
        xgDelta: `${homeXg.toFixed(2)} - ${awayXg.toFixed(2)} xG`,
        probShift: `${pick} (${conf}%)`,
        matchSlug: `/predict/${formatMatchSlug(p.home_team, p.away_team, p.match_date)}`,
        updatedAgo: p.match_date
          ? new Date(p.match_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
          : 'Live Sync',
      };
    });
  }, [predictions]);

  const filteredWire = useMemo(() => {
    const base =
      selectedDesk === 'all'
        ? dynamicWireItems
        : dynamicWireItems.filter((item) => item.desk === selectedDesk);
    return base.slice(0, 4);
  }, [dynamicWireItems, selectedDesk]);

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (selectedCategory === 'Gemini AI Wire' && !a.isGeminiCurated) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'Gemini AI Wire') {
        if (a.category?.toLowerCase() !== selectedCategory.toLowerCase()) return false;
      }

      if (selectedSource !== 'all' && a.source !== selectedSource) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = a.title.toLowerCase().includes(q);
        const matchDesc = (a.description || '').toLowerCase().includes(q);
        const matchImpact = (a.bettingImpact || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchImpact) return false;
      }

      return true;
    });
  }, [articles, selectedCategory, selectedSource, searchQuery]);

  const spotlightArticle = useMemo(() => {
    return articles.find((a) => a.isGeminiCurated) || articles[0];
  }, [articles]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Breaking Football Injury News & Lineup Impact | PredictPro"
        description="Breaking football news, confirmed starting XI lineup xG shifts, transfer updates, and injury impact breakdowns across global leagues."
        canonical="/news"
      />
      <Navbar />

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-24 md:pb-12 max-w-6xl flex-1 space-y-6">
        {/* Dark Broadcast Header Bar */}
        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Global Editorial Desks · Confirmed Lineup xG Impact
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-[11px] font-mono text-slate-400">
                {lastSync ? `Synced ${timeAgo(lastSync)}` : 'Instant Cache Active'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Football News, Lineup Wire &amp; Tactical Intelligence
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Multi-source breaking football coverage translated directly into Expected Goals (xG) and probability shifts.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={loading}
              className="text-xs font-semibold gap-1.5 h-8 whitespace-nowrap bg-slate-800 border-slate-700 text-white hover:bg-slate-700"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync News Feed</span>
            </Button>
          </div>
        </div>

        <DailyMatchdayBriefingCard defaultMode="morning" />

        {/* Marca / Kicker / Gazzetta / Sky Sports Confirmed Starting XI & Tactical xG Wire */}
        <section
          aria-label="Confirmed Starting Lineups and Tactical xG Impact Wire"
          className="p-4 rounded-xl border border-border/80 bg-card space-y-3"
          data-testid="news-lineup-xg-wire"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-foreground flex items-center gap-1.5">
                <Crosshair className="h-4 w-4 text-primary" />
                <span>Confirmed Starting XI, Transfer &amp; Tactical xG Impact Wire</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Real-time model adjustments from European and African press desks (Sky, Marca, Kicker, Gazzetta, L&apos;Équipe, CAF).
              </p>
            </div>

            <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/60 overflow-x-auto no-scrollbar">
              {(
                [
                  'all',
                  'UK (Sky / BBC)',
                  'Spain (Marca / MD)',
                  "Europe (Kicker / Gazzetta / L'Équipe)",
                  'Africa (CAF / KPL)',
                ] as const
              ).map((desk) => (
                <button
                  key={desk}
                  type="button"
                  onClick={() => setSelectedDesk(desk)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                    selectedDesk === desk
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {desk === 'all' ? 'All Press Desks' : desk}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredWire.length === 0 ? (
              <div className="col-span-full p-4 rounded-lg border border-border/60 bg-background/60 text-xs text-muted-foreground text-center">
                No upcoming fixtures match this press desk right now. Switch to &quot;All Press Desks&quot; to see live matchday projections.
              </div>
            ) : (
              filteredWire.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg border border-border/70 bg-background/80 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="font-semibold text-primary truncate">{item.tag}</span>
                      <span className="font-mono shrink-0">{item.updatedAgo}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PlayerAvatar
                        name={item.starPlayer}
                        team={item.club}
                        size="xs"
                        showClubBadge={false}
                      />
                      <p className="text-xs font-extrabold text-foreground">{item.fixture}</p>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug line-clamp-3">{item.headline}</p>
                  </div>

                  <div className="pt-2 border-t border-border/50 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{item.xgDelta}</span>
                      <span className="text-foreground font-semibold">{item.probShift}</span>
                    </div>
                    <Link
                      to={item.matchSlug}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                    >
                      <span>Open Match xG Model</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Featured Matches Real-Time Team News & Injury Updates */}
        <div>
          <TeamNewsInjuryUpdates />
        </div>

        {/* Gemini AI Tactical Spotlight Banner */}
        {spotlightArticle && (
          <div className="rounded-xl border border-primary/30 bg-card p-5 sm:p-6 overflow-hidden">
            <div className="flex flex-col md:flex-row gap-5 items-start">
              {spotlightArticle.imageUrl && (
                <div className="w-full md:w-72 h-44 rounded-lg overflow-hidden shrink-0 bg-muted">
                  <img
                    src={spotlightArticle.imageUrl}
                    alt={spotlightArticle.title}
                    width={288}
                    height={176}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    loading="eager"
                    {...({ fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>)}
                    onError={(e) => {
                      (e.target as HTMLImageElement).parentElement!.style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="flex-1 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-bold text-primary flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> Lead Tactical Story
                  </span>
                  <span>·</span>
                  <span>{spotlightArticle.category || 'Tactical Wire'}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1 font-mono">
                    <Clock className="h-3 w-3" /> {timeAgo(spotlightArticle.pubDate)}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold text-foreground leading-snug">
                  {spotlightArticle.title}
                </h2>

                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {spotlightArticle.description}
                </p>

                {spotlightArticle.bettingImpact && (
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 flex items-start gap-2.5">
                    <Zap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <strong className="text-foreground font-bold block mb-0.5">
                        Quantitative Match Impact:
                      </strong>
                      <span className="text-muted-foreground">
                        {spotlightArticle.bettingImpact}
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-1">
                  <a
                    href={spotlightArticle.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                  >
                    Read Full Coverage <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filter Controls & Search */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <Button
                  key={cat}
                  size="sm"
                  variant={selectedCategory === cat ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory(cat)}
                  className="text-xs font-semibold h-8 rounded-lg shrink-0 gap-1 whitespace-nowrap"
                >
                  {cat === 'all' ? 'All Topics' : cat === 'Gemini AI Wire' ? 'Editorial Spotlight' : cat}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 w-full sm:w-80 shrink-0">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  id="news-topic-search-input"
                  name="news-search"
                  placeholder="Search clubs, injuries, or press Enter..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLiveBraveSearch();
                    }
                  }}
                  className="pl-8 text-xs h-8 rounded-lg"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={loading}
                onClick={() => handleLiveBraveSearch()}
                className="h-8 px-2.5 text-xs font-semibold shrink-0"
              >
                Search Wire
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap pt-1 text-xs">
            <span className="text-muted-foreground flex items-center gap-1 mr-1">
              <SlidersHorizontal className="h-3 w-3" /> Source:
            </span>
            {sources.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSelectedSource(src)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  selectedSource === src
                    ? 'bg-foreground text-background font-bold'
                    : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                }`}
              >
                {src === 'all' ? 'All Feeds' : src}
              </button>
            ))}
          </div>
        </div>

        {/* Article Grid */}
        {filteredArticles.length === 0 ? (
          <div className="text-center py-16 bg-card border rounded-xl p-6">
            <Newspaper className="h-12 w-12 mx-auto text-muted-foreground mb-3 opacity-60" />
            <h3 className="font-bold text-base text-foreground mb-1">No articles found</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Try adjusting your filter or search query.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSource('all');
                setSearchQuery('');
              }}
              className="text-xs"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((a, i) => (
              <Fragment key={i}>
              <a
                href={a.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col"
              >
                <Card className="h-full border-border/70 hover:border-primary/40 transition-all flex flex-col justify-between overflow-hidden bg-card">
                  {a.imageUrl && (
                    <div className="h-40 overflow-hidden bg-muted relative">
                      <img
                        src={a.imageUrl}
                        alt={a.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).parentElement!.style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="font-bold text-foreground">{a.source}</span>
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="h-3 w-3" />
                          {timeAgo(a.pubDate)}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {a.title}
                      </h3>

                      {a.description && (
                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {a.description}
                        </p>
                      )}
                    </div>

                    {a.bettingImpact ? (
                      <div className="p-2 rounded-lg bg-primary/5 border border-primary/20 text-[11px] text-muted-foreground flex items-start gap-1.5">
                        <TrendingUp className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="line-clamp-2 font-medium">
                          <strong className="text-foreground font-semibold">Impact: </strong>
                          {a.bettingImpact}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-xs font-semibold text-primary pt-1">
                        <span>Read coverage</span>
                        <ExternalLink className="h-3 w-3" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </a>
              {i === Math.min(2, filteredArticles.length - 1) && filteredArticles.length > 3 && (
                <AdBannerInFeed feedStyle="card" className="sm:col-span-2 lg:col-span-3" />
              )}
              </Fragment>
            ))}
          </div>
        )}
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border overflow-hidden" />
      </main>

      <Footer />
    </div>
  );
}
