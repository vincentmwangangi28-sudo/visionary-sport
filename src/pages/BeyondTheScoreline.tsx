import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent } from '@/components/ui/card';
import { EpisodeThumbnail } from '@/components/EpisodeThumbnail';
import { TeamLogo } from '@/components/TeamLogo';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { CURRENT_SEASON_STANDINGS } from '@/data/standingsData';
import {
  Film,
  PlayCircle,
  Clock,
  BookOpen,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Sliders,
} from 'lucide-react';

interface EpisodeSpec {
  number: string;
  title: string;
  subtitle: string;
  duration: string;
  focusConcept: string;
  summary: string;
  chapters: Array<{ time: string; label: string; detail: string }>;
  keyTakeaways: string[];
  recommendedRoute: { to: string; label: string };
}

const EPISODES: EpisodeSpec[] = [
  {
    number: '01',
    title: 'THE xG DETECTIVE',
    subtitle: 'Why 1–0 Wins Can Hide Dominant or Fragile Attacking Process',
    duration: '08:40',
    focusConcept: 'Expected Goals (xG) & Shot Quality',
    summary:
      'Learn how Expected Goals (xG) evaluates shot distance, angle, assist type, and defensive pressure to distinguish sustainable attacking creation from one-off deflection variance.',
    chapters: [
      {
        time: '00:00',
        label: 'Beyond the Final Whistle',
        detail: 'Why 25 low-angle speculative shots generate less danger than 4 central six-yard chances.',
      },
      {
        time: '03:15',
        label: 'Overperformance vs Regression',
        detail: 'How elite finishers sustain modest +xG edges while team-wide streaks cool toward baseline.',
      },
      {
        time: '06:05',
        label: 'Reading Match Centre Charts',
        detail: 'Interpreting xG alongside xGA (Expected Goals Against) in PredictPro Match Centre.',
      },
    ],
    keyTakeaways: [
      'A single 0.45 xG penalty kick outweighs six 0.04 xG long-range strikes.',
      'Rolling 5-match and 10-match xG trends are steadier indicators than single-week scorelines.',
      'When xG feeds are unavailable for a competition, PredictPro labels the field Unavailable.',
    ],
    recommendedRoute: { to: '/match-centre', label: 'Inspect Match Centre xG' },
  },
  {
    number: '02',
    title: 'FORM VS REPUTATION',
    subtitle: 'Separating Current Matchday Telemetry from Legacy Club Names',
    duration: '09:15',
    focusConcept: 'Rolling 5/10 Match Splits & Home/Away Splits',
    summary:
      'Evaluate recent 5-match and 10-match points, goal difference, and defensive metrics against historical club stature across the Premier League, Champions League, CAF, and Kenyan Premier League.',
    chapters: [
      {
        time: '00:00',
        label: 'The Reputation Anchor',
        detail: 'Why marquee badges often receive inflated expectations during tactical transitions or injuries.',
      },
      {
        time: '03:50',
        label: 'Venue Splits Matter',
        detail: 'Breaking down home fortress teams versus sides struggling on the road.',
      },
      {
        time: '07:10',
        label: 'Cross-League Benchmarking',
        detail: 'Comparing goals-per-match tempos across global and African domestic tables.',
      },
    ],
    keyTakeaways: [
      'Recent 5-match form exposes sudden defensive drops before seasonal averages adjust.',
      'Home and away splits prevent misreading fixture difficulty.',
      'Always examine sample sizes before drawing seasonal conclusions.',
    ],
    recommendedRoute: { to: '/teams', label: 'Explore Team Profiles' },
  },
  {
    number: '03',
    title: 'RIVALRY REWIND',
    subtitle: 'Tempo, Pressing Traps & How Tactical Style Shapes Derby Matches',
    duration: '07:55',
    focusConcept: 'PPDA Pressing Intensity & Matchups',
    summary:
      'Examine how high-pressing units, midblock counters, and historical head-to-head patterns compress or expand scoring tempo in rivalry fixtures.',
    chapters: [
      {
        time: '00:00',
        label: 'What PPDA Measures',
        detail: 'Passes Allowed Per Defensive Action explains how aggressively a side disrupts build-up.',
      },
      {
        time: '03:00',
        label: 'Transition Chaos vs Control',
        detail: 'Why two vertical transition teams produce end-to-end shots while dual low-blocks stall.',
      },
      {
        time: '05:40',
        label: 'Derby Emotional Variance',
        detail: 'Understanding why red cards and early fouls skew pre-match models in local derbies.',
      },
    ],
    keyTakeaways: [
      'Lower PPDA values signal intense high-pressing pressure in the opposition half.',
      'Historical H2H logs capture tactical stylistic friction, though squads evolve across seasons.',
      'No model eliminates red-card and early-set-piece shocks.',
    ],
    recommendedRoute: { to: '/football-explorer', label: 'Browse Competition Explorer' },
  },
  {
    number: '04',
    title: 'INSIDE THE NUMBERS',
    subtitle: 'Decoding Player xG/90, Expected Assists (xA) & Progression',
    duration: '10:10',
    focusConcept: 'Per-90 Standardization & Tactical Roles',
    summary:
      'Compare attackers and midfielders fairly using per-90-minute rates, progressive ball carries, shot conversion rates, and pressing percentiles.',
    chapters: [
      {
        time: '00:00',
        label: 'Why Per-90 Standardization Exists',
        detail: 'Raw seasonal totals favor players with more minutes; per-90 normalizes contribution rate.',
      },
      {
        time: '04:05',
        label: 'xA vs Assist Totals',
        detail: 'Measuring pass quality before a teammate finishes—or misses—the chance.',
      },
      {
        time: '07:45',
        label: '5-Axis Percentile Radars',
        detail: 'Visualizing role trade-offs between poachers, creative wingers, and deep pivots.',
      },
    ],
    keyTakeaways: [
      'High xA/90 reveals elite creators even during a teammate finishing drought.',
      'Progressive carries quantify ball advancement rather than passive lateral passing.',
      'Compare players within matching positional roles for fair percentile context.',
    ],
    recommendedRoute: { to: '/player-centre', label: 'Open Player Intelligence' },
  },
  {
    number: '05',
    title: 'THE PREDICTPRO MATCH LAB',
    subtitle: 'Putting Poisson Probability Distributions & Uncertainty Together',
    duration: '11:05',
    focusConcept: 'Bivariate Poisson, Brier Calibration & Limits',
    summary:
      'Walk step-by-step through how PredictPro derives goal expectancy distributions, tests probability calibration with Brier Score, and communicates real uncertainty.',
    chapters: [
      {
        time: '00:00',
        label: 'From Attack/Defense Rates to Goals',
        detail: 'Constructing joint goal probability grids using Bivariate Poisson expectations.',
      },
      {
        time: '04:30',
        label: 'Why 65% Means 35% Variance',
        detail: 'Calibrating expectations honestly so rare upsets are understood as statistical inevitability.',
      },
      {
        time: '08:20',
        label: 'Missing Data Discipline',
        detail: 'Inspecting how PredictPro reports Unavailable telemetry without guessing.',
      },
    ],
    keyTakeaways: [
      'Probabilities summarize likelihood distributions, never guaranteed outcomes.',
      'Brier Score rewards calibrated honesty across hundreds of settled fixtures.',
      'Combine quantitative probabilities with verified team sheets and contextual analysis.',
    ],
    recommendedRoute: { to: '/model-transparency', label: 'Inspect Model Transparency' },
  },
];

export default function BeyondTheScoreline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeEpisode = EPISODES[activeIndex];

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

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Beyond the Scoreline — Football Analytics Series | PredictPro"
        description="Explore PredictPro's five-episode Beyond the Scoreline educational series covering Expected Goals (xG), form vs reputation, tactical pressing, and Poisson modeling."
        canonical="/beyond-the-scoreline"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-6xl px-4 py-8 space-y-8">
        {/* Header */}
        <div className="border-b border-border pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 transition-colors shrink-0 self-start md:self-auto"
          >
            <span>Ask the AI Football Analyst</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Interactive Broadcast Stage + Episode Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 8 Cols: Active Broadcast Storyboard Stage */}
          <div className="lg:col-span-8 space-y-5">
            <section className="rounded-2xl border border-white/10 bg-[#080D12] text-white overflow-hidden shadow-lg">
              {/* Episode Visual Hero Artwork */}
              <div className="p-4 sm:p-5 pb-0 bg-[#101820]">
                <EpisodeThumbnail
                  episodeNumber={activeEpisode.number}
                  title={activeEpisode.title}
                  focusConcept={activeEpisode.focusConcept}
                  duration={activeEpisode.duration}
                  variant="hero"
                  isActive
                />
              </div>

              {/* Studio Banner Stage */}
              <div className="p-6 sm:p-8 broadcast-hero-bg border-b border-white/10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded bg-[#16C784]/15 text-[#16C784] border border-[#16C784]/30 font-bold">
                    EPISODE {activeEpisode.number} OF 05
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#A7B2BE]">
                    <Clock className="h-3.5 w-3.5 text-[#F5B942]" />
                    <span>{activeEpisode.duration} Interactive Module</span>
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#F5B942]">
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
                    to={activeEpisode.recommendedRoute.to}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16C784] text-[#080D12] font-extrabold text-xs hover:brightness-110 transition-all"
                  >
                    <PlayCircle className="h-4 w-4" />
                    <span>{activeEpisode.recommendedRoute.label}</span>
                  </Link>
                  <span className="text-[11px] text-[#A7B2BE]">
                    Interactive storyboard &amp; structured breakdown (video stream integration pending)
                  </span>
                </div>
              </div>

              {/* Episode Chapters Timeline */}
              <div className="p-6 space-y-4 bg-[#12161C]">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-[#16C784]" />
                  Episode Breakdown &amp; Chapters
                </h3>
                <div className="space-y-3">
                  {activeEpisode.chapters.map((ch) => (
                    <div
                      key={ch.time}
                      className="p-3.5 rounded-xl bg-black/35 border border-white/10 flex items-start gap-3"
                    >
                      <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[11px] font-bold text-[#F5B942] shrink-0">
                        {ch.time}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white">{ch.label}</p>
                        <p className="text-xs text-slate-300 leading-relaxed">{ch.detail}</p>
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
                  <BookOpen className="h-4 w-4 text-primary" />
                  Core Takeaways — {activeEpisode.title}
                </h3>
                <ul className="space-y-2">
                  {activeEpisode.keyTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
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
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground px-1">
                  Series Playlist (5 Episodes)
                </h3>
                <div className="space-y-2.5">
                  {EPISODES.map((ep, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={ep.number}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`group w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                          isActive
                            ? 'border-[#16C784] bg-[#16C784]/10'
                            : 'border-border/70 bg-background hover:bg-muted/40'
                        }`}
                      >
                        <EpisodeThumbnail
                          episodeNumber={ep.number}
                          title={ep.title}
                          duration={ep.duration}
                          variant="compact"
                          isActive={isActive}
                        />
                        <p className="text-[11px] text-muted-foreground line-clamp-2 px-1">
                          {ep.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Live Dataset Companion Box */}
            <Card className="border-border bg-card">
              <CardContent className="p-4 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5 text-primary" />
                  Verified Companion Telemetry
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Explore real indexed figures referenced across Beyond the Scoreline:
                </p>
                <div className="space-y-2 text-xs">
                  {labExamples.topClubs.map((club) => (
                    <Link
                      key={club.slug}
                      to={`/teams/${club.slug}`}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/50 hover:border-[#16C784]/50 transition-colors"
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
      </main>

      <Footer />
    </div>
  );
}
