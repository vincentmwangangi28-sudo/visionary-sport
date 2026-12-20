import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TeamLogo } from '@/components/TeamLogo';
import { extractMatchExpectedGoals, extractNormalized1X2 } from '@/lib/poissonMarketMath';
import { Target, Clock, ShieldAlert } from 'lucide-react';

interface TacticalProps {
  homeTeam: string;
  awayTeam: string;
  league: string;
  homeXg?: number;
  awayXg?: number;
  homeWinProb?: number;
  drawProb?: number;
  awayWinProb?: number;
  homeOdds?: number;
  drawOdds?: number;
  awayOdds?: number;
  refereeName?: string | null;
}

// Football 15-minute goal timing profile (standard league share baseline, sums to 100%)
const LEAGUE_GOAL_TIMING_BASELINE = [
  { period: "0'-15'", homeShare: 12, awayShare: 11 },
  { period: "16'-30'", homeShare: 15, awayShare: 14 },
  { period: "31'-45'+", homeShare: 17, awayShare: 16 },
  { period: "46'-60'", homeShare: 16, awayShare: 17 },
  { period: "61'-75'", homeShare: 18, awayShare: 19 },
  { period: "76'-90'+", homeShare: 22, awayShare: 23 },
];

export const TacticalAnalyticsTab: React.FC<TacticalProps> = ({
  homeTeam,
  awayTeam,
  league,
  homeXg,
  awayXg,
  homeWinProb,
  drawProb,
  awayWinProb,
  homeOdds,
  drawOdds,
  awayOdds,
  refereeName,
}) => {
  const xgPair = extractMatchExpectedGoals({
    expected_home_goals: homeXg,
    expected_away_goals: awayXg,
    home_win_probability: homeWinProb,
    draw_probability: drawProb,
    away_win_probability: awayWinProb,
    home_odds: homeOdds,
    draw_odds: drawOdds,
    away_odds: awayOdds,
  });

  const { homeProb, awayProb } = extractNormalized1X2({
    home_win_probability: homeWinProb,
    draw_probability: drawProb,
    away_win_probability: awayWinProb,
    home_odds: homeOdds,
    draw_odds: drawOdds,
    away_odds: awayOdds,
  });

  const totalXG = xgPair.totalXg;
  const homeXGPct = totalXG > 0 ? Math.round((xgPair.homeXg / totalXG) * 100) : 50;
  const awayXGPct = 100 - homeXGPct;

  // Model-derived set-piece and discipline baselines tied to expected goals & competitiveness
  const parityFactor = 1 - Math.min(0.6, Math.abs(homeProb - awayProb) / 100);
  const cornersExp = Number(Math.max(7.2, Math.min(12.8, 7.6 + totalXG * 0.9)).toFixed(1));
  const cardsExp = Number(Math.max(3.2, Math.min(5.6, 3.2 + parityFactor * 1.9)).toFixed(1));

  const intervals = LEAGUE_GOAL_TIMING_BASELINE.map((b) => ({
    period: b.period,
    homeScored: Math.max(8, Math.round(b.homeShare * (xgPair.homeXg / Math.max(0.9, totalXG * 0.5)) * 0.85)),
    awayScored: Math.max(7, Math.round(b.awayShare * (xgPair.awayXg / Math.max(0.8, totalXG * 0.5)) * 0.85)),
  }));

  const hasConfirmedReferee = Boolean(refereeName && refereeName.trim().length > 0);

  return (
    <div className="space-y-6">
      {/* Expected Goals (xG) Breakdown */}
      <Card className="border-border/60 bg-card/60">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <h3 className="font-bold text-base">Expected Goals (xG) Breakdown</h3>
            </div>
            <Badge variant="outline" className="text-xs">
              {xgPair.hasProviderXg ? 'Provider xG' : 'Derived from 1X2 Model'}
            </Badge>
          </div>

          {/* Head to Head xG bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-end text-sm gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <TeamLogo team={homeTeam} league={league} size="sm" />
                <span className="font-bold truncate">{homeTeam}</span>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-extrabold shrink-0">
                  {xgPair.homeXg.toFixed(2)} xG
                </span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-sky-600 dark:text-sky-400 font-extrabold shrink-0">
                  {xgPair.awayXg.toFixed(2)} xG
                </span>
                <span className="font-bold truncate">{awayTeam}</span>
                <TeamLogo team={awayTeam} league={league} size="sm" />
              </div>
            </div>

            <div className="h-3 w-full bg-muted rounded-full overflow-hidden flex">
              <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${homeXGPct}%` }} />
              <div className="bg-sky-500 transition-all duration-500" style={{ width: `${awayXGPct}%` }} />
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>Share of expected goals: {homeXGPct}%</span>
              <span>Share of expected goals: {awayXGPct}%</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 bg-muted/40 rounded-xl text-center border">
              <p className="text-[11px] text-muted-foreground">Home xG</p>
              <p className="text-lg font-black text-foreground">{xgPair.homeXg.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-muted/40 rounded-xl text-center border">
              <p className="text-[11px] text-muted-foreground">Away xG</p>
              <p className="text-lg font-black text-foreground">{xgPair.awayXg.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-muted/40 rounded-xl text-center border">
              <p className="text-[11px] text-muted-foreground">Est. Corners</p>
              <p className="text-lg font-black text-primary">{cornersExp}</p>
            </div>
            <div className="p-3 bg-muted/40 rounded-xl text-center border">
              <p className="text-[11px] text-muted-foreground">Est. Cards</p>
              <p className="text-lg font-black text-amber-500">{cardsExp}</p>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Corners and cards are model estimates scaled by expected goal tempo and matchup parity, not official bookmaker projections.
          </p>
        </CardContent>
      </Card>

      {/* 15-Minute Goal Timing Distribution Heatmap */}
      <Card className="border-border/60 bg-card/60">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <h3 className="font-bold text-base">15-Minute Goal Timing Profile</h3>
            </div>
            <span className="text-xs text-muted-foreground">League baseline weighted by team xG</span>
          </div>

          <div className="space-y-2.5">
            {intervals.map((int) => (
              <div key={int.period} className="flex items-center gap-3 text-xs">
                <span className="w-16 font-mono font-bold text-muted-foreground shrink-0">{int.period}</span>
                <div className="flex-1 flex items-center gap-2">
                  <div className="w-1/2 flex items-center justify-end gap-1.5">
                    <span className="text-[11px] text-muted-foreground font-medium">{int.homeScored}%</span>
                    <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, int.homeScored * 2.5)}%` }} />
                  </div>
                  <div className="w-[1px] h-3 bg-border" />
                  <div className="w-1/2 flex items-center justify-start gap-1.5">
                    <div className="h-2 rounded-full bg-sky-500" style={{ width: `${Math.min(100, int.awayScored * 2.5)}%` }} />
                    <span className="text-[11px] text-muted-foreground font-medium">{int.awayScored}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center text-xs pt-2 border-t text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> {homeTeam} relative rate</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> {awayTeam} relative rate</span>
          </div>
        </CardContent>
      </Card>

      {/* Official Referee Profile & Card Bias */}
      <Card className="border-border/60 bg-card/60">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-red-500" />
              <h3 className="font-bold text-base">Match Official / Referee</h3>
            </div>
            <Badge variant="outline" className="text-xs">
              {hasConfirmedReferee ? 'Confirmed Official' : 'Pending Appointment'}
            </Badge>
          </div>

          {hasConfirmedReferee ? (
            <div className="p-3 bg-muted/30 rounded-xl border">
              <p className="font-bold text-sm">{refereeName}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Detailed season yellow/red card history is shown on the Referee &amp; Set-Piece tab when provided by the live match feed.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-muted/30 rounded-xl border">
              <p className="font-semibold text-sm text-foreground">Official assignment not yet published in feed</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Card estimates above ({cardsExp} expected cards) use matchup competitiveness as a baseline until the league confirms the match official.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

