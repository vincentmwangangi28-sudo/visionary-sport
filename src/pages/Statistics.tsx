import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { fetchRealtimeUpcomingFixtures } from '@/services/realtimeFootball';
import { getConfidence, getPrediction } from '@/types/prediction';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Target, Globe, BarChart3, RefreshCw, ShieldAlert } from 'lucide-react';

const COLORS = ['#6d28d9','#0ea5e9','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#84cc16'];

export default function Statistics() {
  const [leagueStats, setLeagueStats] = useState<{league: string; count: number; avgConf: number}[]>([]);
  const [outcomeStats, setOutcomeStats] = useState<{name: string; value: number}[]>([]);
  const [confDistribution, setConfDistribution] = useState<{range: string; count: number}[]>([]);
  const [totals, setTotals] = useState({ predictions: 0, avgConfidence: 0, highConf: 0, leagues: 0 });
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const loadStatistics = useCallback(async () => {
    setLoading(true);
    setHasError(false);
    let data: any[] = [];
    let providerErrored = false;

    try {
      const liveFixtures = await fetchRealtimeUpcomingFixtures();
      if (Array.isArray(liveFixtures) && liveFixtures.length > 0) {
        data = liveFixtures.map(f => ({
          league: f.league || 'Global League',
          prediction: getPrediction(f),
          predicted_outcome: getPrediction(f),
          confidence: getConfidence(f),
          confidence_score: getConfidence(f),
        }));
      }
    } catch (e) {
      providerErrored = true;
      console.warn('Realtime stats fetch error:', e);
    }

    if (data.length === 0) {
      try {
        const { data: dbData, error } = await supabase.from('predictions').select('league, prediction, confidence');
        if (error) providerErrored = true;
        if (Array.isArray(dbData) && dbData.length > 0) {
          data = dbData;
        }
      } catch (e) {
        providerErrored = true;
        console.warn('DB stats query error:', e);
      }
    }

    if (!data?.length) {
      setLeagueStats([]);
      setOutcomeStats([]);
      setConfDistribution([]);
      setTotals({ predictions: 0, avgConfidence: 0, highConf: 0, leagues: 0 });
      setHasError(providerErrored);
      setLoading(false);
      return;
    }

    // League breakdown
    const lm: Record<string, { count: number; sum: number }> = {};
    data.forEach(p => {
      const leagueName = String(p?.league || 'Global League');
      if (!lm[leagueName]) lm[leagueName] = { count: 0, sum: 0 };
      lm[leagueName].count++;
      lm[leagueName].sum += p.confidence_score ?? p.confidence ?? 70;
    });
    setLeagueStats(
      Object.entries(lm)
        .map(([league, { count, sum }]) => ({
          league: league.length > 14 ? league.slice(0, 14) + '…' : league,
          count,
          avgConf: Math.round(sum / count),
        }))
        .sort((a, b) => b.count - a.count)
    );

    // Outcome distribution
    const om: Record<string, number> = {};
    data.forEach(p => {
      const o = p.predicted_outcome ?? p.prediction ?? 'Home Win';
      om[o] = (om[o] ?? 0) + 1;
    });
    setOutcomeStats(Object.entries(om).map(([name, value]) => ({ name, value })));

    // Confidence distribution
    const ranges = [
      { range: '40-50%', min: 40, max: 50 }, { range: '51-60%', min: 51, max: 60 },
      { range: '61-70%', min: 61, max: 70 }, { range: '71-80%', min: 71, max: 80 },
      { range: '81-90%', min: 81, max: 90 }, { range: '91-100%', min: 91, max: 100 },
    ];
    setConfDistribution(
      ranges.map(r => ({
        range: r.range,
        count: data.filter(p => {
          const c = p.confidence_score ?? p.confidence ?? 70;
          return c >= r.min && c <= r.max;
        }).length,
      }))
    );

    const allConf = data.map(p => p.confidence_score ?? p.confidence ?? 70);
    setTotals({
      predictions: data.length,
      avgConfidence: Math.round(allConf.reduce((s, c) => s + c, 0) / data.length),
      highConf: data.filter(p => (p.confidence_score ?? p.confidence ?? 70) >= 75).length,
      leagues: Object.keys(lm).length,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  const StatCard = ({ icon: Icon, label, value, sub }: { icon: typeof Target; label: string; value: string | number; sub?: string }) => (
    <Card><CardContent className="p-5">
      <div className="flex items-center gap-3">
        <div className="rounded-full bg-primary/10 p-3"><Icon className="h-5 w-5 text-primary" /></div>
        <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-bold">{value}</p>{sub && <p className="text-xs text-muted-foreground">{sub}</p>}</div>
      </div>
    </CardContent></Card>
  );

  const hasChartData = totals.predictions > 0 && leagueStats.length > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Football Team & League Expected Goals (xG) Statistics"
        description="Explore real-time football intelligence, league coverage, outcome distributions, and model probability telemetry across global competitions."
        canonical="/statistics"
        keywords="football expected goals statistics, xG football analytics, competition statistics, football model telemetry"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'Global Statistics', item: '/statistics' },
        ]}
        structuredData={{
          '@type': 'Dataset',
          name: 'PredictPro Global Football Probability & League Telemetry',
          url: 'https://www.predictpro.guru/statistics',
        }}
      />
      <Navbar />
      <main id="main-content" className="flex-1 container mx-auto px-4 py-10 pb-20 md:pb-12 max-w-6xl">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3"><BarChart3 className="h-8 w-8 text-primary" />Global Football Statistics</h1>
            <p className="text-muted-foreground mt-1">Real-time statistical model distributions across competitions worldwide.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadStatistics}
            disabled={loading}
            className="gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Target} label="Fixtures Analyzed" value={loading ? '…' : totals.predictions} />
          <StatCard icon={TrendingUp} label="Avg Model Probability" value={loading ? '…' : `${totals.avgConfidence}%`} />
          <StatCard icon={BarChart3} label="High-Probability Slate" value={loading ? '…' : totals.highConf} sub="≥75% projected share" />
          <StatCard icon={Globe} label="Competitions Covered" value={loading ? '…' : totals.leagues} sub="Worldwide" />
        </div>

        {loading ? (
          <div className="space-y-6" role="status" aria-live="polite">
            <div className="grid lg:grid-cols-2 gap-6">
              <Skeleton className="h-[300px] w-full rounded-xl" />
              <Skeleton className="h-[300px] w-full rounded-xl" />
            </div>
            <Skeleton className="h-[240px] w-full rounded-xl" />
          </div>
        ) : !hasChartData ? (
          <Card>
            <CardContent className="p-8 text-center space-y-4">
              <ShieldAlert className="h-10 w-10 mx-auto text-amber-500" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">
                  {hasError ? 'Live Statistics Feed Temporarily Unavailable' : 'No Active Fixture Telemetry Available'}
                </h2>
                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                  {hasError
                    ? 'The football statistics provider is temporarily unreachable. Retry below or explore league tables, methodology, and analytical calculators.'
                    : 'No active upcoming fixtures are currently queued in the statistics feed. Retry shortly or review verified league standings and xG guides.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button type="button" size="sm" variant="outline" onClick={loadStatistics} className="gap-1.5 text-xs">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Telemetry Load
                </Button>
                <Link to="/standings">
                  <Button type="button" size="sm" variant="secondary" className="text-xs">League Standings</Button>
                </Link>
                <Link to="/methodology">
                  <Button type="button" size="sm" variant="secondary" className="text-xs">xG Methodology</Button>
                </Link>
                <Link to="/poisson-calculator">
                  <Button type="button" size="sm" variant="secondary" className="text-xs">Poisson Calculator</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid lg:grid-cols-2 gap-6 mb-6">
              <Card>
                <CardHeader><CardTitle className="text-base">Fixtures Analyzed by Competition</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={leagueStats} layout="vertical">
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="league" tick={{ fontSize: 10 }} width={90} />
                      <Tooltip formatter={(v: number) => [v, 'Fixtures']} />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Outcome Distribution</CardTitle></CardHeader>
                <CardContent className="flex items-center justify-center">
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={outcomeStats} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {outcomeStats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card className="overflow-hidden">
              <CardHeader><CardTitle className="text-base">Model Probability Distribution</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={confDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => [v, 'Fixtures']} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <div className="pt-4 mt-4 border-t border-border flex flex-wrap items-center gap-3 text-xs font-semibold text-primary">
                  <Link to="/standings" className="hover:underline">League Standings</Link>
                  <Link to="/xpts-standings" className="hover:underline">Expected Points (xPTS)</Link>
                  <Link to="/match-centre" className="hover:underline">Match Centre</Link>
                  <Link to="/poisson-calculator" className="hover:underline">Poisson Calculator</Link>
                </div>
              </CardContent>
              <AdBannerCardFooter />
            </Card>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
