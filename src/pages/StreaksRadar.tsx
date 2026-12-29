import React, { useState, useMemo, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DutchingCalculatorModal } from '@/components/DutchingCalculatorModal';
import { TEAM_STREAKS_DATA } from '@/data/teamStreaksData';
import { fetchRealtimeUpcomingFixtures } from '@/services/realtimeFootball';
import { TeamStreak, StreakCategory } from '@/types/streak';
import { useBetSlip } from '@/hooks/useBetSlip';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { toast } from 'sonner';
import {
  Flame,
  TrendingUp,
  ShieldCheck,
  Zap,
  Layers,
  Sparkles,
  Calculator,
  Search,
  PlusCircle,
  Check,
  Share2,
  Calendar,
  AlertTriangle,
  BarChart3,
  SlidersHorizontal,
  ChevronRight,
} from 'lucide-react';

export default function StreaksRadar() {
  const { addSelection, addSelections, selections, setIsOpen } = useBetSlip();
  const { formatOdds, isProbabilitiesMode } = useUserPreferences();

  const [selectedCategory, setSelectedCategory] = useState<StreakCategory>('all');
  const [selectedLeague, setSelectedLeague] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minSustainability, setMinSustainability] = useState<number>(0);

  // Dutching modal state
  const [dutchingOpen, setDutchingOpen] = useState(false);
  const [dutchingInitial, setDutchingInitial] = useState<{ name: string; odds: number }[] | undefined>();
  const [liveStreaks, setLiveStreaks] = useState<TeamStreak[]>(TEAM_STREAKS_DATA);

  useEffect(() => {
    let mounted = true;
    fetchRealtimeUpcomingFixtures()
      .then((fixtures) => {
        if (!mounted || !fixtures || fixtures.length === 0) return;
        const updated = TEAM_STREAKS_DATA.map((streak) => {
          const teamLower = streak.team.toLowerCase();
          const match = fixtures.find(
            (f) =>
              f.home_team.toLowerCase().includes(teamLower) ||
              teamLower.includes(f.home_team.toLowerCase()) ||
              f.away_team.toLowerCase().includes(teamLower) ||
              teamLower.includes(f.away_team.toLowerCase())
          );
          if (!match) {
            return {
              ...streak,
              hasRealNextMatch: false,
              nextMatch: {
                ...streak.nextMatch,
                opponent: 'Awaiting Real Fixture',
                date: 'No upcoming match scheduled',
              },
            };
          }
          const isHome =
            match.home_team.toLowerCase().includes(teamLower) ||
            teamLower.includes(match.home_team.toLowerCase());
          const opponent = isHome ? match.away_team : match.home_team;
          const dt = new Date(match.match_date);
          const dateLabel = !isNaN(dt.getTime())
            ? dt.toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'UTC',
              }) + ' UTC'
            : streak.nextMatch.date;

          return {
            ...streak,
            hasRealNextMatch: true,
            nextMatch: {
              ...streak.nextMatch,
              opponent,
              isHome,
              date: dateLabel,
            },
          };
        });
        setLiveStreaks(updated);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Available leagues
  const leagues = useMemo(() => {
    const set = new Set(liveStreaks.map(s => s.league));
    return ['all', ...Array.from(set)];
  }, [liveStreaks]);

  // Filtered streaks
  const filteredStreaks = useMemo(() => {
    return liveStreaks.filter(streak => {
      // Category filter
      if (selectedCategory !== 'all' && streak.category !== selectedCategory) {
        return false;
      }
      // League filter
      if (selectedLeague !== 'all' && streak.league !== selectedLeague) {
        return false;
      }
      // Sustainability filter
      if (streak.sustainability.score < minSustainability) {
        return false;
      }
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTeam = streak.team.toLowerCase().includes(query);
        const matchesLeague = streak.league.toLowerCase().includes(query);
        const matchesOpp = streak.nextMatch.opponent.toLowerCase().includes(query);
        const matchesTitle = streak.title.toLowerCase().includes(query);
        if (!matchesTeam && !matchesLeague && !matchesOpp && !matchesTitle) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => b.sustainability.score - a.sustainability.score);
  }, [liveStreaks, selectedCategory, selectedLeague, searchQuery, minSustainability]);

  // High confidence banker streaks (only streaks matched to real upcoming fixtures)
  const topBankerStreaks = useMemo(() => {
    return liveStreaks.filter(s => s.hasRealNextMatch && s.sustainability.score >= 80).slice(0, 4);
  }, [liveStreaks]);

  const combinedBankerOdds = useMemo(() => {
    return topBankerStreaks.reduce((acc, s) => acc * s.nextMatch.odds, 1);
  }, [topBankerStreaks]);

  // Dynamic summary KPIs from liveStreaks
  const summaryStats = useMemo(() => {
    const matchedCount = liveStreaks.filter((s) => s.hasRealNextMatch).length;
    const longest = [...liveStreaks].sort((a, b) => b.streakCount - a.streakCount)[0];
    const highestRate = [...liveStreaks].sort((a, b) => b.sustainability.score - a.sustainability.score)[0];
    const avgHit =
      liveStreaks.length > 0
        ? (liveStreaks.reduce((sum, s) => sum + s.hitRateLast10, 0) / liveStreaks.length).toFixed(1)
        : '0.0';
    return { matchedCount, longest, highestRate, avgHit };
  }, [liveStreaks]);

  // Check if a streak selection is already in betslip
  const isSelectionInSlip = (streak: TeamStreak) => {
    if (!streak.hasRealNextMatch) return false;
    return selections.some(
      sel =>
        sel.homeTeam === (streak.nextMatch.isHome ? streak.team : streak.nextMatch.opponent) &&
        sel.market === streak.nextMatch.marketName
    );
  };

  // Add individual streak to slip
  const handleAddToSlip = (streak: TeamStreak) => {
    if (!streak.hasRealNextMatch) {
      toast.info(`No upcoming official fixture found yet for ${streak.team}.`);
      return;
    }
    const homeTeam = streak.nextMatch.isHome ? streak.team : streak.nextMatch.opponent;
    const awayTeam = streak.nextMatch.isHome ? streak.nextMatch.opponent : streak.team;

    addSelection({
      match: `${homeTeam} vs ${awayTeam}`,
      homeTeam,
      awayTeam,
      league: streak.league,
      matchDate: streak.nextMatch.date,
      market: streak.nextMatch.marketName,
      odds: streak.nextMatch.odds,
      confidence: streak.sustainability.score,
    });

    toast.success(`Added ${streak.team} streak bet to slip!`);
  };

  // Batch add top banker accumulator
  const handleBuildBankerAcca = () => {
    if (topBankerStreaks.length === 0) {
      toast.info('No synced upcoming fixtures currently match high-confidence streaks.');
      return;
    }
    const newItems = topBankerStreaks.map(streak => {
      const homeTeam = streak.nextMatch.isHome ? streak.team : streak.nextMatch.opponent;
      const awayTeam = streak.nextMatch.isHome ? streak.nextMatch.opponent : streak.team;
      return {
        match: `${homeTeam} vs ${awayTeam}`,
        homeTeam,
        awayTeam,
        league: streak.league,
        matchDate: streak.nextMatch.date,
        market: streak.nextMatch.marketName,
        odds: streak.nextMatch.odds,
        confidence: streak.sustainability.score,
      };
    });

    addSelections(newItems);
    setIsOpen(true);
    toast.success(`Generated ${newItems.length}-Leg High Sustainability Streak Acca!`);
  };

  // Launch Dutching with streak matchup
  const handleLaunchDutching = (streak: TeamStreak) => {
    const homeTeam = streak.nextMatch.isHome ? streak.team : streak.nextMatch.opponent;
    const awayTeam = streak.nextMatch.isHome ? streak.nextMatch.opponent : streak.team;

    setDutchingInitial([
      { name: `${streak.team} (${streak.nextMatch.marketName})`, odds: streak.nextMatch.odds },
      { name: `Fade/Hedge (${awayTeam} / Alternate)`, odds: 2.50 },
    ]);
    setDutchingOpen(true);
  };

  // Copy shareable summary
  const handleShareStreak = (streak: TeamStreak) => {
    const shareText = `🔥 Active Football Streak: ${streak.team} (${streak.league})\n` +
      `📊 Trend: ${streak.title} (${streak.streakCount} games straight)\n` +
      `🤖 AI Sustainability: ${streak.sustainability.score}% (${streak.sustainability.verdict})\n` +
      `⚽ Next Game: vs ${streak.nextMatch.opponent} | Market: ${streak.nextMatch.marketName} @ ${streak.nextMatch.odds}\n` +
      `👉 Track on PredictPro: https://www.predictpro.guru/streaks`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText);
      toast.success('Streak analysis copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Football Team Winning Streaks & Goal Trends Radar"
        description="Scan active winning streaks, Over 2.5 goals runs, BTTS streaks, and clean sheets across top football leagues with AI Sustainability ratings."
      />
      <Navbar />

      <main className="flex-1 max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-28 md:pb-16 space-y-6">
        {/* Dark Broadcast Header Banner */}
        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="max-w-2xl space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Active Club Form Runs · Statistical Trend &amp; Regression Tracker
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Team Streaks &amp; Form Trends
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                Track active unbeaten runs, Over 2.5 goal sequences, BTTS streaks, and clean-sheet form across major leagues, weighted by opponent xGA and regression risk.
              </p>
            </div>

            {/* Quick action buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                onClick={handleBuildBankerAcca}
                disabled={topBankerStreaks.length === 0}
                size="sm"
                className="gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5" />
                {topBankerStreaks.length > 0
                  ? `Load Top Streak Acca (${formatOdds(combinedBankerOdds)})`
                  : 'Awaiting Synced Fixtures'}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDutchingInitial(undefined);
                  setDutchingOpen(true);
                }}
                className="gap-2 bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white text-xs"
              >
                <Calculator className="h-3.5 w-3.5 text-emerald-400" />
                Dutching Calculator
              </Button>
            </div>
          </div>

          {/* Quick Metrics Strip inside Dark Header */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
            <div className="bg-slate-800/70 border border-slate-700/70 rounded-lg p-3">
              <span className="text-[11px] text-slate-400 block font-medium">Monitored Club Streaks</span>
              <span className="text-xl font-extrabold font-mono text-white">{liveStreaks.length}</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">{summaryStats.matchedCount} matched to live schedule</span>
            </div>

            <div className="bg-slate-800/70 border border-slate-700/70 rounded-lg p-3">
              <span className="text-[11px] text-slate-400 block font-medium">Longest Tracked Run</span>
              <span className="text-xl font-extrabold font-mono text-amber-400">
                {summaryStats.longest?.streakCount ?? 0} <span className="text-xs font-sans font-normal text-slate-300">Matches</span>
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {summaryStats.longest ? `${summaryStats.longest.team} (${summaryStats.longest.league})` : '—'}
              </span>
            </div>

            <div className="bg-slate-800/70 border border-slate-700/70 rounded-lg p-3">
              <span className="text-[11px] text-slate-400 block font-medium">Top Sustainability Index</span>
              <span className="text-xl font-extrabold font-mono text-emerald-400">{summaryStats.highestRate?.sustainability.score ?? 0}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {summaryStats.highestRate ? `${summaryStats.highestRate.team} (${summaryStats.highestRate.title})` : '—'}
              </span>
            </div>

            <div className="bg-slate-800/70 border border-slate-700/70 rounded-lg p-3">
              <span className="text-[11px] text-slate-400 block font-medium">Avg L10 Hit Rate</span>
              <span className="text-xl font-extrabold font-mono text-white">{summaryStats.avgHit}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Synced against ESPN fixtures</span>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 bg-card border border-border/70 rounded-2xl space-y-4 shadow-sm">
          {/* Top Row: Search & Sustainability filter */}
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search team, league or opponent..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end overflow-x-auto pb-1 md:pb-0">
              <span className="text-xs text-muted-foreground flex-shrink-0 flex items-center gap-1">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Confidence:
              </span>
              <div className="flex gap-1.5 flex-shrink-0">
                {[
                  { label: 'All Streaks', val: 0 },
                  { label: 'Moderate (70%+)', val: 70 },
                  { label: 'Strong Back (80%+)', val: 80 },
                ].map(item => (
                  <Button
                    key={item.val}
                    size="sm"
                    variant={minSustainability === item.val ? 'default' : 'outline'}
                    className="h-7 text-xs px-2.5 rounded-lg"
                    onClick={() => setMinSustainability(item.val)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="overflow-x-auto pb-1">
            <Tabs
              value={selectedCategory}
              onValueChange={v => setSelectedCategory(v as StreakCategory)}
              className="w-full"
            >
              <TabsList className="h-9 p-1 bg-muted/70 w-full sm:w-auto justify-start inline-flex">
                <TabsTrigger value="all" className="text-xs px-3 gap-1.5">
                  <Layers className="h-3.5 w-3.5" /> All ({TEAM_STREAKS_DATA.length})
                </TabsTrigger>
                <TabsTrigger value="goals" className="text-xs px-3 gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-orange-500" /> Over 2.5 Goals
                </TabsTrigger>
                <TabsTrigger value="btts" className="text-xs px-3 gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> BTTS (GG)
                </TabsTrigger>
                <TabsTrigger value="results" className="text-xs px-3 gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-blue-500" /> Wins / Unbeaten
                </TabsTrigger>
                <TabsTrigger value="defense" className="text-xs px-3 gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" /> Clean Sheets
                </TabsTrigger>
                <TabsTrigger value="halves" className="text-xs px-3 gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" /> 1st Half Goals
                </TabsTrigger>
                <TabsTrigger value="corners" className="text-xs px-3 gap-1.5">
                  <BarChart3 className="h-3.5 w-3.5 text-purple-500" /> Corners
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* League Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-muted-foreground mr-1 flex-shrink-0 font-medium">League:</span>
            {leagues.map(l => (
              <Button
                key={l}
                size="sm"
                variant={selectedLeague === l ? 'secondary' : 'ghost'}
                className="h-6 px-2 text-[11px] rounded-md capitalize flex-shrink-0"
                onClick={() => setSelectedLeague(l)}
              >
                {l === 'all' ? 'All Leagues' : l}
              </Button>
            ))}
          </div>
        </div>

        {/* Streaks Cards Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing <strong>{filteredStreaks.length}</strong> active streaks
            </span>
            <span>Sorted by AI Sustainability Index</span>
          </div>

          {filteredStreaks.length === 0 ? (
            <Card className="p-12 text-center border-dashed">
              <Flame className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <h3 className="font-bold text-base">No active streaks match your filter</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Try resetting the league or category filter to view all available statistical streaks.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 text-xs"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedLeague('all');
                  setMinSustainability(0);
                  setSearchQuery('');
                }}
              >
                Reset Filters
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredStreaks.map(streak => {
                const inSlip = isSelectionInSlip(streak);
                const isHighConfidence = streak.sustainability.score >= 80;

                return (
                  <Card
                    key={streak.id}
                    className="overflow-hidden border-border/70 hover:border-primary/40 transition-all duration-200 bg-card/90 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      {/* Card Top: Team, League & Streak Count */}
                      <CardHeader className="p-4 pb-3 flex flex-row items-start justify-between gap-2 border-b border-border/40 bg-muted/20">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <Badge variant="outline" className="text-[10px] font-medium py-0 px-2">
                              {streak.league}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-semibold uppercase tracking-wider py-0 px-2 bg-primary/10 text-primary border-primary/20"
                            >
                              {streak.category}
                            </Badge>
                          </div>
                          <CardTitle className="text-lg font-bold flex items-center gap-2">
                            {streak.team}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground font-medium mt-0.5">
                            {streak.streakDescription}
                          </p>
                        </div>

                        {/* Streak Badge */}
                        <div className="text-right flex-shrink-0">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400 font-black text-sm">
                            <Flame className="h-4 w-4 fill-orange-500" />
                            <span>{streak.streakCount} Games</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block mt-1 font-mono">
                            Hit: {streak.hitRateLast10}% L10
                          </span>
                        </div>
                      </CardHeader>

                      <CardContent className="p-4 space-y-4 text-xs">
                        {/* Next Match Target Market Box */}
                        <div className="p-3 bg-muted/40 border border-border/60 rounded-xl space-y-2">
                          <div className="flex items-center justify-between text-muted-foreground">
                            <span className="flex items-center gap-1 text-[11px] font-medium">
                              <Calendar className="h-3.5 w-3.5 text-primary" />
                              {streak.hasRealNextMatch
                                ? `Next: vs ${streak.nextMatch.opponent} (${streak.nextMatch.isHome ? 'Home' : 'Away'})`
                                : 'Next Fixture: Awaiting Official Matchday Schedule'}
                            </span>
                            <span className="text-[11px] font-mono">
                              {streak.hasRealNextMatch ? streak.nextMatch.date : 'Schedule Pending'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <div>
                              <span className="text-[10px] text-muted-foreground block">{isProbabilitiesMode ? 'Recommended Market:' : 'Target Market:'}</span>
                              <span className="font-bold text-sm text-foreground">{streak.nextMatch.marketName}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] text-muted-foreground block font-mono">
                                {streak.hasRealNextMatch ? 'Market Confidence' : 'Est. Market Rate'}
                              </span>
                              <Badge className="font-mono text-xs font-bold px-2 py-0.5 bg-primary text-primary-foreground">
                                {isProbabilitiesMode ? `${Math.round((1 / streak.nextMatch.odds) * 100)}% Prob` : `@ ${formatOdds(streak.nextMatch.odds)}`}
                              </Badge>
                            </div>
                          </div>
                        </div>

                        {/* AI Sustainability Rating */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold flex items-center gap-1.5 text-xs">
                              <Sparkles className="h-3.5 w-3.5 text-primary" />
                              AI Sustainability Index:
                            </span>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-bold ${
                                  isHighConfidence
                                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                                    : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                                }`}
                              >
                                {streak.sustainability.verdict}
                              </Badge>
                              <span className="font-mono font-bold text-sm text-foreground">
                                {streak.sustainability.score}%
                              </span>
                            </div>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isHighConfidence ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${streak.sustainability.score}%` }}
                            />
                          </div>

                          <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                            <strong className="text-foreground">Tactical Edge:</strong> {streak.sustainability.tacticalInsight}
                          </p>

                          <div className="flex items-start gap-1.5 pt-0.5 text-[10px] text-amber-700 dark:text-amber-400">
                            <AlertTriangle className="h-3 w-3 flex-shrink-0 mt-0.5" />
                            <span><strong>Risk Watch:</strong> {streak.sustainability.keyRiskFactor}</span>
                          </div>
                        </div>

                        {/* Recent 5-game Timeline */}
                        <div className="space-y-1 pt-1">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                            Recent Match Sequence (Last 5)
                          </span>
                          <div className="grid grid-cols-5 gap-1.5 pt-1">
                            {streak.recentMatches.map((m, idx) => (
                              <div
                                key={idx}
                                className="p-1.5 rounded-lg bg-card border border-border/50 text-center text-[10px] overflow-hidden"
                                title={`vs ${m.opponent} (${m.score}) - ${m.statValue}`}
                              >
                                <span
                                  className={`inline-block w-4 h-4 rounded-full font-bold text-[9px] leading-4 text-white mb-0.5 ${
                                    m.result === 'W' ? 'bg-emerald-600' : m.result === 'D' ? 'bg-amber-600' : 'bg-rose-600'
                                  }`}
                                >
                                  {m.result}
                                </span>
                                <span className="block font-mono font-semibold truncate text-[9px]">{m.score}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </div>

                    {/* Card Actions Footer */}
                    <div className="p-4 pt-2 border-t border-border/40 flex items-center justify-between gap-2 bg-muted/10">
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-[11px] px-2 text-muted-foreground hover:text-foreground"
                          onClick={() => handleLaunchDutching(streak)}
                          title="Hedge or Split Stakes"
                        >
                          <Calculator className="h-3.5 w-3.5 mr-1 text-primary" />
                          Hedge
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                          onClick={() => handleShareStreak(streak)}
                          title="Share Streak Analysis"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => handleAddToSlip(streak)}
                        disabled={inSlip || !streak.hasRealNextMatch}
                        className={`h-8 text-xs font-semibold px-3 gap-1.5 ${
                          inSlip ? 'bg-emerald-600/20 text-emerald-600 hover:bg-emerald-600/30' : ''
                        }`}
                      >
                        {!streak.hasRealNextMatch ? (
                          <span>Awaiting Fixture</span>
                        ) : inSlip ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" /> In Slip
                          </>
                        ) : (
                          <>
                            <PlusCircle className="h-3.5 w-3.5" /> {isProbabilitiesMode ? `Track Streak (${Math.round((1 / streak.nextMatch.odds) * 100)}% Prob)` : `Back Streak @ ${formatOdds(streak.nextMatch.odds)}`}
                          </>
                        )}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Educational / Methodology Info Card */}
        <Card className="p-6 bg-muted/20 border-border/60 rounded-2xl space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-base">How PredictPro Quantifies Streak Sustainability</h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Blindly backing active winning runs or goal trends is a classic gambler's fallacy. PredictPro's AI Sustainability Index analyzes three specific predictive indicators:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
            <div className="p-3 bg-card border border-border/50 rounded-xl space-y-1">
              <span className="font-bold text-foreground block">1. Opponent xGA Mismatch</span>
              <span className="text-muted-foreground">
                Compares the streak team’s expected chance creation rate against the upcoming opponent’s defensive line depth and set-piece vulnerability.
              </span>
            </div>
            <div className="p-3 bg-card border border-border/50 rounded-xl space-y-1">
              <span className="font-bold text-foreground block">2. Home / Away Disparity</span>
              <span className="text-muted-foreground">
                Evaluates tactical adjustments when transitioning between home and away environments, adjusting for travel fatigue and pitch width.
              </span>
            </div>
            <div className="p-3 bg-card border border-border/50 rounded-xl space-y-1">
              <span className="font-bold text-foreground block">3. Regression to the Mean</span>
              <span className="text-muted-foreground">
                Flags unsustainable finishing variance when shot conversion rates exceed 2.2 standard deviations above historical norms.
              </span>
            </div>
          </div>
        </Card>
        <AdBannerCardFooter className="mt-6 rounded-xl border border-border/60" />
      </main>

      {/* Dutching Calculator Modal */}
      <DutchingCalculatorModal
        open={dutchingOpen}
        onOpenChange={setDutchingOpen}
        initialSelections={dutchingInitial}
      />

      <Footer />
    </div>
  );
}
