import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LeaderboardSkeleton } from '@/components/PredictionCardSkeleton';
import { useAuth } from '@/hooks/useAuth';
import { Trophy, Users, RefreshCw, ShieldCheck, ArrowRight } from 'lucide-react';
import {
  fetchVerifiedLeaderboard,
  type VerifiedLeaderboardEntry,
} from '@/services/verifiedLeaderboardService';

export default function Leaderboard() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState<VerifiedLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const entries = await fetchVerifiedLeaderboard(100);
      setLeaders(entries);
    } catch {
      setLeaders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const medalRowClass = (rank: number) =>
    rank === 1
      ? 'bg-yellow-400/15 border-yellow-400/35'
      : rank === 2
      ? 'bg-slate-300/15 border-slate-400/35'
      : rank === 3
      ? 'bg-orange-400/15 border-orange-400/35'
      : '';

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Verified Prediction Accuracy Leaderboard | PredictPro"
        description="Official PredictPro predictor rankings powered by verified settled match picks, win streaks, and contest scores."
        canonical="/leaderboard"
      />
      <Navbar />
      <main className="container mx-auto px-4 py-24 pb-20 md:pb-8 max-w-4xl">
        <div className="text-center mb-8 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Verified Backend Results</span>
          </div>
          <h1 className="text-3xl font-bold flex items-center justify-center gap-3">
            <Trophy className="h-8 w-8 text-yellow-500" />
            Verified Predictor Leaderboard
          </h1>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Rankings calculated directly from settled user match picks, verified prediction history, and official contest scores.
          </p>
        </div>

        {/* Top 3 podium — shown only when 3+ real verified predictors exist */}
        {!loading && leaders.length >= 3 && (
          <div className="flex items-end justify-center gap-4 mb-8">
            {[1, 0, 2].map((i) => {
              const l = leaders[i];
              const heights = ['h-28', 'h-36', 'h-24'];
              return (
                <div
                  key={l.userId}
                  className={`flex flex-col items-center ${
                    i === 0 ? 'order-2' : i === 1 ? 'order-1' : 'order-3'
                  }`}
                >
                  <span className="text-2xl mb-2">{l.badge}</span>
                  <Avatar className="w-12 h-12 mb-2 border-2 border-primary">
                    {l.avatarUrl && <AvatarImage src={l.avatarUrl} alt={l.name} />}
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {l.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <p className="font-semibold text-sm text-center max-w-[110px] truncate">
                    {l.name}
                  </p>
                  <p className="text-xs text-primary font-bold font-mono tabular-nums">
                    {l.settledPicks > 0 ? `${l.accuracy}%` : `${l.contestScore} pts`}
                  </p>
                  <div
                    className={`${
                      heights[i === 0 ? 1 : i === 1 ? 0 : 2]
                    } w-20 mt-2 rounded-t-lg ${
                      l.rank === 1
                        ? 'bg-yellow-400/30 border border-yellow-400/50'
                        : l.rank === 2
                        ? 'bg-gray-300/30 border border-gray-400/40'
                        : 'bg-orange-400/20 border border-orange-400/30'
                    } flex items-center justify-center`}
                  >
                    <span className="font-black text-xl text-muted-foreground font-mono tabular-nums">
                      #{l.rank}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full rankings table or clean empty state */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Verified Rankings ({leaders.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Zero demo placeholders — only predictors with settled picks or official contest scores appear.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadLeaderboard}
              disabled={loading}
              className="h-8 gap-1.5 text-xs shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <LeaderboardSkeleton />
            ) : leaders.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-3 border-t">
                <Trophy className="h-9 w-9 mx-auto text-muted-foreground/50" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    No settled user predictions recorded yet
                  </p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Lock in match picks or publish community tips. As soon as matches settle in Supabase, verified rankings and streaks will populate here automatically.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <Button asChild size="sm" className="gap-1.5 text-xs">
                    <Link to="/predict">
                      Submit a Match Pick
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="text-xs">
                    <Link to="/model-transparency">Model Transparency</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30 text-xs text-muted-foreground">
                      <th className="text-left py-2.5 px-4 w-12">#</th>
                      <th className="text-left py-2.5 px-3">Predictor</th>
                      <th className="text-center py-2.5 px-3 hidden sm:table-cell">Settled</th>
                      <th className="text-center py-2.5 px-3 hidden sm:table-cell">W / L</th>
                      <th className="text-center py-2.5 px-3">Accuracy</th>
                      <th className="text-center py-2.5 px-3 hidden md:table-cell">Streak</th>
                      <th className="text-right py-2.5 px-4 hidden md:table-cell">Contest Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaders.map((l) => {
                      const isCurrentUser = Boolean(user?.id && user.id === l.userId);
                      return (
                        <tr
                          key={l.userId}
                          className={`border-b hover:bg-muted/20 transition-colors ${medalRowClass(
                            l.rank
                          )}`}
                        >
                          <td className="py-3 px-4 font-mono tabular-nums">
                            <span
                              className={`text-base ${
                                l.rank <= 3 ? '' : 'text-muted-foreground font-medium text-xs'
                              }`}
                            >
                              {l.rank <= 3 ? l.badge : `#${l.rank}`}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5">
                              <Avatar className="w-7 h-7 flex-shrink-0">
                                {l.avatarUrl && <AvatarImage src={l.avatarUrl} alt={l.name} />}
                                <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                                  {l.name.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="font-medium truncate flex items-center gap-1.5">
                                  <span>{l.name}</span>
                                  {isCurrentUser && (
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                      You
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-[10px] text-muted-foreground">
                                  {l.sourceLabel}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center hidden sm:table-cell text-muted-foreground font-mono tabular-nums">
                            {l.settledPicks}
                          </td>
                          <td className="py-3 px-3 text-center hidden sm:table-cell font-mono tabular-nums">
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              {l.wins}W
                            </span>
                            <span className="text-muted-foreground"> / </span>
                            <span className="text-rose-500 font-medium">{l.losses}L</span>
                          </td>
                          <td className="py-3 px-3 text-center font-mono tabular-nums">
                            {l.settledPicks > 0 ? (
                              <Badge
                                className={`${
                                  l.accuracy >= 75
                                    ? 'bg-emerald-600'
                                    : l.accuracy >= 60
                                    ? 'bg-blue-600'
                                    : 'bg-muted text-foreground'
                                } text-white font-mono tabular-nums`}
                              >
                                {l.accuracy}%
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center hidden md:table-cell font-mono tabular-nums">
                            {l.streak > 0 ? (
                              <span className="text-orange-500 font-semibold">🔥 {l.streak}</span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right hidden md:table-cell font-mono tabular-nums text-muted-foreground">
                            {l.contestScore > 0 ? l.contestScore.toLocaleString() : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
        <AdBannerCardFooter />
      </main>
      <Footer />
    </div>
  );
}
