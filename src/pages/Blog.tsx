import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { LeagueNavigationStrip } from '@/components/LeagueNavigationStrip';
import {
  EducationalShareTemplatesPanel,
  MetricDefinitionsGlossary,
} from '@/components/MetricDefinitionsGlossary';
import { supabase } from '@/integrations/supabase/client';
import {
  EDUCATIONAL_CATEGORIES,
  formatEditorialDate,
  getPublishedEditorialArticles,
  type EducationalCategory,
} from '@/data/editorialLibrary';
import { usePinnedFavorites } from '@/hooks/usePinnedFavorites';
import { AdBannerCardFooter, AdBannerInFeed } from '@/components/AdBanner';
import { buildCanonicalShareUrl } from '@/utils/referralLinks';
import {
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Filter,
  Search,
  Share2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

interface DbPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  read_time: string;
  published_at: string;
  status?: string | null;
}

interface UnifiedArticleCard {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  readTime: string;
  featuredImage: string;
  tags: string[];
}

function mapCategoryToEducational(rawCategory?: string): EducationalCategory {
  const c = (rawCategory || '').toLowerCase();
  if (c.includes('xg') || c.includes('expected goals')) return 'Expected Goals (xG) & Chance Quality';
  if (c.includes('player')) return 'Player Performance Analytics';
  if (c.includes('beyond') || c.includes('video')) return 'Beyond the Scoreline Companion';
  if (c.includes('match') || c.includes('preview')) return 'Match Centre Research Guides';
  if (c.includes('league') || c.includes('premier') || c.includes('champions') || c.includes('kpl') || c.includes('us soccer')) {
    return 'Competitions & League Structure';
  }
  if (c.includes('tactical') || c.includes('form')) return 'Tactical & Form Analysis';
  return 'Statistical Methodology';
}

export default function Blog() {
  const [dbPosts, setDbPosts] = useState<DbPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { isArticleSaved, toggleSavedArticle } = usePinnedFavorites();

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from('blog_posts')
          .select('slug, title, description, category, read_time, published_at')
          .order('published_at', { ascending: false })
          .limit(100);
        setDbPosts(Array.isArray(data) ? (data as DbPost[]) : []);
      } catch (err) {
        console.warn('Error fetching dynamic editorial guides:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const allArticles = useMemo<UnifiedArticleCard[]>(() => {
    const publishedStatic = getPublishedEditorialArticles();
    const seen = new Set<string>();
    const list: UnifiedArticleCard[] = [];

    for (const article of publishedStatic) {
      seen.add(article.slug);
      list.push({
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        category: article.category,
        author: article.author,
        publishedAt: article.publishedAt,
        updatedAt: article.updatedAt,
        readTime: article.readTime,
        featuredImage: article.featuredImage,
        tags: article.tags,
      });
    }

    for (const p of dbPosts) {
      if (!p || !p.slug || seen.has(p.slug)) continue;
      if (p.status && p.status !== 'published') continue;
      const text = `${p.title || ''} ${p.description || ''}`.toLowerCase();
      if (/jackpot|bookmaker|sportpesa|betika|bet9ja|1xbet|m-pesa|bankroll/i.test(text)) {
        continue;
      }
      seen.add(p.slug);
      list.push({
        slug: p.slug,
        title: p.title || 'Match Tactical Analysis',
        excerpt: p.description || '',
        category: mapCategoryToEducational(p.category),
        author: 'PredictPro Quantitative Research Desk',
        publishedAt: p.published_at || '2026-12-01',
        updatedAt: p.published_at || '2026-12-01',
        readTime: p.read_time || '5 min',
        featuredImage: `/api/og?title=${encodeURIComponent(p.title || 'Match Analysis')}&league=Research`,
        tags: ['Match Analysis', 'Verified Data'],
      });
    }

    return list;
  }, [dbPosts]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allArticles.filter((article) => {
      if (selectedCategory !== 'all' && article.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [allArticles, selectedCategory, searchQuery]);

  const featured = filteredArticles[0] || allArticles[0] || null;
  const gridArticles =
    selectedCategory === 'all' && !searchQuery.trim() && featured
      ? filteredArticles.filter((a) => a.slug !== featured.slug)
      : filteredArticles;

  const handleToggleSave = (article: UnifiedArticleCard) => {
    const savedNow = toggleSavedArticle({
      slug: article.slug,
      title: article.title,
      category: article.category,
    });
    toast.success(
      savedNow
        ? `Saved "${article.title}" to your research library.`
        : `Removed "${article.title}" from saved articles.`
    );
  };

  const handleShareArticle = async (article: UnifiedArticleCard) => {
    const shareUrl = buildCanonicalShareUrl(`/blog/${article.slug}`);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.excerpt,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Research article link copied to clipboard.');
    } catch {
      toast.info(shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO
        title="Football Analytics Articles & Research Guides | PredictPro"
        description="Read football analytics research on Expected Goals (xG), team form, player Per-90 profiles, league scoring trends, and Bivariate Poisson modeling."
        canonical="/blog"
        keywords="football analytics articles, expected goals xg guide, team form methodology, player per 90 analysis, football statistics research"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Football Analytics Research', item: '/blog' },
        ]}
        structuredData={{
          '@type': 'CollectionPage',
          name: 'PredictPro Football Analytics Articles & Research Guides',
          url: 'https://www.predictpro.guru/blog',
          numberOfItems: allArticles.length,
        }}
      />
      <Navbar />

      <main id="main-content" className="container mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 pb-20 space-y-6">
        <Breadcrumbs currentTitle="Football Analytics Research" />

        <div className="space-y-4 border-b border-border pb-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                <span className="text-primary font-semibold">Editorial &amp; Quantitative Library</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{allArticles.length} Published Guides</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Football Research Articles, xG Methodology &amp; Match Guides
              </h1>
              <p className="text-muted-foreground text-xs sm:text-sm max-w-2xl">
                Explore evidence-based football education covering Expected Goals (xG), Expected Points (xPTS), tactical form evaluation, and league comparisons.
              </p>
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" aria-hidden="true" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, xG, PPDA..."
                aria-label="Search educational football articles"
                className="pl-9 h-11 text-xs"
              />
            </div>
          </div>

          {/* 7-Category Educational Filter Bar */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar"
            role="group"
            aria-label="Filter research guides by category"
          >
            <span className="text-xs font-semibold text-muted-foreground shrink-0 flex items-center gap-1 mr-1">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" /> Topic:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              aria-pressed={selectedCategory === 'all'}
              className={`min-h-[44px] text-xs px-3 py-1.5 rounded-lg border transition-colors shrink-0 font-semibold whitespace-nowrap cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card border-border hover:bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              All Topics ({allArticles.length})
            </button>
            {EDUCATIONAL_CATEGORIES.map((cat) => {
              const count = allArticles.filter((a) => a.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={selectedCategory === cat}
                  className={`min-h-[44px] text-xs px-3 py-1.5 rounded-lg border transition-colors shrink-0 font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card border-border hover:bg-muted/60 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="text-[11px] opacity-80 font-mono">({count})</span>
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-1.5 flex-wrap text-[11px]"
            aria-label="Popular AI research search topics"
          >
            <span className="text-muted-foreground font-medium mr-0.5">Quick tags:</span>
            {['xG', 'Poisson', 'BTTS', 'Asian Handicap', 'xPTS', 'Per-90', 'Form', 'HT/FT'].map((tag) => {
              const active = searchQuery.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery(active ? '' : tag);
                  }}
                  aria-pressed={active}
                  className={`px-2 py-0.5 rounded-md border font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-muted/40 border-border/70 text-muted-foreground hover:text-foreground hover:border-primary/40'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Guide */}
        {selectedCategory === 'all' && !searchQuery.trim() && featured && (
          <Card className="overflow-hidden border-border hover:border-primary/40 transition-colors bg-card">
            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-5 bg-gradient-to-br from-[#0B1218] via-[#101B24] to-[#132924] flex items-center justify-center p-4">
                <img
                  src={featured.featuredImage}
                  alt={featured.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-48 md:h-full object-cover rounded-lg border border-white/10"
                />
              </div>
              <CardContent className="md:col-span-7 p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-primary">Featured Study</span>
                    <span aria-hidden="true">·</span>
                    <span>{featured.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featured.readTime} read</span>
                  </div>
                  <Link to={`/blog/${featured.slug}`} className="block group">
                    <h2 className="text-xl sm:text-2xl font-extrabold leading-snug group-hover:text-primary transition-colors">
                      {featured.title}
                    </h2>
                  </Link>
                  <p className="text-sm text-muted-foreground leading-relaxed">{featured.excerpt}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/60 text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      {featured.author}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {formatEditorialDate(featured.updatedAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleShareArticle(featured)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg border border-border hover:border-primary/50 text-xs font-semibold cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSave(featured)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg border border-border hover:border-primary/50 text-xs font-semibold cursor-pointer"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isArticleSaved(featured.slug) ? 'fill-primary text-primary' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isArticleSaved(featured.slug) ? 'Saved' : 'Save'}</span>
                    </button>
                    <Link
                      to={`/blog/${featured.slug}`}
                      className="inline-flex items-center gap-1 min-h-[44px] px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
                    >
                      <span>Read Article</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </CardContent>
            </div>
            <AdBannerCardFooter />
          </Card>
        )}

        {/* Article Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-xl" />
            ))}
          </div>
        ) : gridArticles.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
            <p className="text-base font-bold">No published articles match your filter.</p>
            <p className="text-xs text-muted-foreground">
              Clear your topic filter or search query to inspect all available football research guides.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              Reset Article Filters
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gridArticles.map((post, idx) => {
              const saved = isArticleSaved(post.slug);
              return (
                <React.Fragment key={post.slug}>
                  <Card
                    className="h-full border-border hover:border-primary/40 transition-colors bg-card flex flex-col justify-between overflow-hidden"
                  >
                    <div className="aspect-[16/9] bg-gradient-to-br from-[#0B1218] to-[#132924] overflow-hidden border-b border-border/50">
                      <Link to={`/blog/${post.slug}`} className="block w-full h-full">
                        <img
                          src={post.featuredImage}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </Link>
                    </div>
                    <CardContent className="p-5 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="font-semibold text-primary truncate">{post.category}</span>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {post.readTime}
                          </span>
                        </div>
                        <Link to={`/blog/${post.slug}`} className="block group">
                          <h2 className="font-bold text-base leading-snug group-hover:text-primary transition-colors line-clamp-2">
                            {post.title}
                          </h2>
                        </Link>
                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {post.excerpt}
                        </p>
                        <p className="text-[11px] text-muted-foreground pt-1 truncate">
                          {post.tags.slice(0, 3).join(' · ')}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border/50 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{formatEditorialDate(post.updatedAt)}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSave(post)}
                            aria-label={saved ? `Remove ${post.title} from saved articles` : `Save ${post.title}`}
                            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2 rounded-lg border border-border hover:border-primary/50 cursor-pointer"
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${saved ? 'fill-primary text-primary' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                          <Link
                            to={`/blog/${post.slug}`}
                            className="text-primary font-semibold inline-flex items-center gap-1 min-h-[44px] px-2 hover:underline"
                          >
                            <span>Read</span>
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  {idx === 2 && gridArticles.length > 3 && (
                    <AdBannerInFeed feedStyle="card" className="sm:col-span-2 lg:col-span-3" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}

        <MetricDefinitionsGlossary compact />
        <EducationalShareTemplatesPanel />

        {/* Complete Directory */}
        <section className="pt-4 border-t border-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Complete Educational Research Index</span>
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-primary">
              <Link to="/beyond-the-scoreline" className="hover:underline">Beyond the Scoreline</Link>
              <Link to="/methodology" className="hover:underline">Methodology</Link>
              <Link to="/match-centre" className="hover:underline">Match Centre</Link>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {allArticles.map((article) => (
              <Link
                key={`idx-${article.slug}`}
                to={`/blog/${article.slug}`}
                className="text-xs text-muted-foreground hover:text-primary hover:underline min-h-[44px] px-3 py-2 rounded-md bg-muted/20 hover:bg-muted/40 border border-border/40 flex items-center justify-between gap-2 transition-colors"
              >
                <span className="truncate">{article.title}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <LeagueNavigationStrip className="mt-8" />
      </main>
      <Footer />
    </div>
  );
}
