import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { EpisodeThumbnail } from '@/components/EpisodeThumbnail';
import { TeamLogo } from '@/components/TeamLogo';
import { EducationalShareTemplatesPanel } from '@/components/MetricDefinitionsGlossary';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { CURRENT_SEASON_STANDINGS } from '@/data/standingsData';
import {
  BEYOND_THE_SCORELINE_EPISODES,
  formatEditorialDate,
  getBeyondScorelineEpisode,
} from '@/data/editorialLibrary';
import {
  Film,
  PlayCircle,
  Clock,
  BookOpen,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Sliders,
  Share2,
} from 'lucide-react';
import { toast } from 'sonner';

export default function BeyondTheScoreline() {
  const { episodeSlug } = useParams<{ episodeSlug?: string }>();
  const activeEpisode = useMemo(
    () => getBeyondScorelineEpisode(episodeSlug),
    [episodeSlug]
  );

  const canonicalPath = episodeSlug
    ? `/beyond-the-scoreline/${activeEpisode.episodeSlug}`
    : '/beyond-the-scoreline';

  const absoluteEpisodeUrl = `https://www.predictpro.guru/beyond-the-scoreline/${activeEpisode.episodeSlug}`;
  const absoluteThumbUrl = activeEpisode.thumbnailUrl.startsWith('http')
    ? activeEpisode.thumbnailUrl
    : `https://www.predictpro.guru${activeEpisode.thumbnailUrl}`;

  const labExamples = useMemo(() => {
    const topClubs = [...FEATURED_CLUB_PROFILES]
      .sort((a, b) => b.xgFor90 - a.xgFor90)
      .slice(0, 4);

    const eplRows = CURRENT_SEASON_STANDINGS[39] || [];
    const kplRows = CURRENT_SEASON_STANDINGS[276] || [];

    return {
      topClubs,
      eplLeader: eplRows[0] || null,
      kplLeader: kplRows[0] || null,
    };
  }, []);

  const handleCopyEpisode = async () => {
    const shareText = `${activeEpisode.title} — ${absoluteEpisodeUrl}`;
    try {
      await navigator.clipboard.writeText(shareText);
      toast.success('Episode link copied to clipboard.');
    } catch {
      toast.info(absoluteEpisodeUrl);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title={
          episodeSlug
            ? `${activeEpisode.shortTitle} | Beyond the Scoreline | PredictPro`
            : 'Beyond the Scoreline — Football Analytics Series | PredictPro'
        }
        description={activeEpisode.summary}
        canonical={canonicalPath}
        image={absoluteThumbUrl}
        video={{
          name: activeEpisode.title,
          description: activeEpisode.summary,
          thumbnailUrl: absoluteThumbUrl,
          uploadDate: `${activeEpisode.publishedAt}T08:00:00Z`,
          duration: activeEpisode.durationIso,
          contentUrl: absoluteEpisodeUrl,
          embedUrl: absoluteEpisodeUrl,
        }}
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Beyond the Scoreline', item: '/beyond-the-scoreline' },
          ...(episodeSlug
            ? [{ name: activeEpisode.shortTitle, item: canonicalPath }]
            : []),
        ]}
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-6xl px-4 py-8 pb-20 space-y-8">
        <Breadcrumbs currentTitle={episodeSlug ? activeEpisode.shortTitle : 'Beyond the Scoreline'} />

        {/* Header */}
        <div className="border-b border-border pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>Beyond the Scoreline · Editorial Media Centre</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Understand Football Beyond the Scoreline
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              A five-part football analytics educational curriculum pairing interactive broadcast storyboards with real verified datasets on PredictPro.
            </p>
          </div>
          <Link
            to="/football-assistant"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-colors shrink-0 self-start md:self-auto"
          >
            <span>Ask the AI Football Analyst</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Interactive Broadcast Stage + Episode Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 8 Cols: Active Broadcast Storyboard Stage */}
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-2xl border border-white/10 bg-[#080D12] text-white overflow-hidden shadow-lg">
              <div className="p-4 sm:p-5 pb-0 bg-[#101820]">
                <EpisodeThumbnail
                  episodeNumber={String(activeEpisode.episodeNumber).padStart(2, '0')}
                  title={activeEpisode.shortTitle}
                  focusConcept={activeEpisode.focusConcept}
                  duration={activeEpisode.duration}
                  variant="hero"
                  isActive
                />
              </div>

              <div className="p-6 sm:p-8 broadcast-hero-bg border-b border-white/10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-[#16C784] font-bold">
                    Episode {String(activeEpisode.episodeNumber).padStart(2, '0')} of 05 · Published {formatEditorialDate(activeEpisode.publishedAt)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#A7B2BE]">
                    <Clock className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
                    <span>{activeEpisode.duration} Interactive Module</span>
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#F5B942]">
                    {activeEpisode.focusConcept}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    {activeEpisode.title}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
                    {activeEpisode.subtitle}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-[#A7B2BE] leading-relaxed max-w-2xl">
                  {activeEpisode.summary}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to={activeEpisode.recommendedRoute}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#16C784] text-[#080D12] font-extrabold text-xs hover:brightness-110 transition-all"
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{activeEpisode.recommendedLabel}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleCopyEpisode}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share Episode Link</span>
                  </button>
                </div>
              </div>

              {/* Episode Chapters Timeline */}
              <div className="p-6 space-y-4 bg-[#12161C]">
                <h3 className="text-xs font-bold tracking-wider text-slate-300 flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
                  <span>Episode Breakdown &amp; Chapters</span>
                </h3>
                <div className="space-y-3">
                  {activeEpisode.chapters.map((ch) => (
                    <div
                      key={ch.timestamp}
                      className="p-3.5 rounded-xl bg-black/35 border border-white/10 flex items-start gap-3"
                    >
                      <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[11px] font-bold text-[#F5B942] shrink-0">
                        {ch.timestamp}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white">{ch.title}</p>
                        <p className="text-xs text-slate-300 leading-relaxed">{ch.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Key Statistical Takeaways */}
            <Card className="border-border bg-card">
              <CardContent className="p-5 space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Core Takeaways — {activeEpisode.shortTitle}</span>
                </h3>
                <ul className="space-y-2">
                  {activeEpisode.keyTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right 4 Cols: All 5 Episodes Playlist + Real Data Reference */}
          <div className="lg:col-span-4 space-y-5">
            <Card className="border-border bg-card">
              <CardContent className="p-4 space-y-2.5">
                <h3 className="text-xs font-bold text-muted-foreground px-1">
                  Series Playlist (5 Episodes)
                </h3>
                <nav aria-label="Beyond the Scoreline Episodes" className="space-y-2.5">
                  {BEYOND_THE_SCORELINE_EPISODES.map((ep) => {
                    const isActive = ep.episodeSlug === activeEpisode.episodeSlug;
                    return (
                      <Link
                        key={ep.episodeSlug}
                        to={`/beyond-the-scoreline/${ep.episodeSlug}`}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block w-full text-left p-2.5 rounded-xl border transition-all space-y-2 min-h-[44px] ${
                          isActive
                            ? 'border-[#16C784] bg-[#16C784]/10'
                            : 'border-border/70 bg-background hover:bg-muted/40'
                        }`}
                      >
                        <EpisodeThumbnail
                          episodeNumber={String(ep.episodeNumber).padStart(2, '0')}
                          title={ep.shortTitle}
                          duration={ep.duration}
                          variant="compact"
                          isActive={isActive}
                        />
                        <p className="text-[11px] text-muted-foreground line-clamp-2 px-1">
                          {ep.subtitle}
                        </p>
                      </Link>
                    );
                  })}
                </nav>
              </CardContent>
            </Card>

            {/* Live Dataset Companion Box */}
            <Card className="border-border bg-card">
              <CardContent className="p-4 space-y-3">
                <h3 className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Verified Companion Telemetry</span>
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Explore real indexed figures referenced across Beyond the Scoreline:
                </p>
                <div className="space-y-2 text-xs">
                  {labExamples.topClubs.map((club) => (
                    <Link
                      key={club.slug}
                      to={`/teams/${club.slug}`}
                      className="flex items-center justify-between min-h-[44px] p-2 rounded-lg bg-muted/30 border border-border/50 hover:border-[#16C784]/50 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 font-semibold truncate pr-2">
                        <TeamLogo team={club.name} league={club.league} size="xs" />
                        <span className="truncate">{club.name}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#16C784] shrink-0">
                        {club.xgFor90.toFixed(2)} xGF/90 · {club.ppda} PPDA
                      </span>
                    </Link>
                  ))}
                </div>
                {(labExamples.eplLeader || labExamples.kplLeader) && (
                  <div className="pt-2 border-t border-border/60 space-y-1 text-[11px] text-muted-foreground">
                    {labExamples.eplLeader && (
                      <p>
                        Premier League Leader: <strong className="text-foreground">{labExamples.eplLeader.team}</strong> ({labExamples.eplLeader.points} pts, {labExamples.eplLeader.gf} GF)
                      </p>
                    )}
                    {labExamples.kplLeader && (
                      <p>
                        Kenyan Premier League Leader: <strong className="text-foreground">{labExamples.kplLeader.team}</strong> ({labExamples.kplLeader.points} pts, {labExamples.kplLeader.ga} GA)
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <EducationalShareTemplatesPanel />
        <AdBannerCardFooter />
      </main>

      <Footer />
    </div>
  );
}
