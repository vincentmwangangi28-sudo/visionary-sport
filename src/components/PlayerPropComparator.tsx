import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Plus, Check, ArrowUpRight } from 'lucide-react';
import { ELITE_PLAYER_DATABASE, formatPlayerProfileSlug, type PlayerProfile } from '@/data/elitePlayers';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { Button } from '@/components/ui/button';
import { useBetSlip } from '@/hooks/useBetSlip';
import { toast } from 'sonner';

interface PlayerPropComparatorProps {
  initialPlayerIdA?: number;
  initialPlayerIdB?: number;
  title?: string;
}

export interface ComputedPlayerPropProfile {
  player: PlayerProfile;
  sotPer90: number;
  anytimeScorerProb: number;
  fairScorerOdds: number;
  marketScorerOdds: number;
  goalOrAssistProb: number;
  fairGaOdds: number;
  cardRiskPct: number;
}

export function computePlayerPropProfile(player: PlayerProfile): ComputedPlayerPropProfile {
  const lambdaG = Math.max(0.05, player.xgPer90 * 0.92);
  const lambdaGA = Math.max(0.08, (player.xgPer90 + player.xaPer90 * 0.85) * 0.92);
  const anytimeScorerProb = Math.min(72, Math.max(6, Math.round((1 - Math.exp(-lambdaG)) * 100)));
  const goalOrAssistProb = Math.min(82, Math.max(10, Math.round((1 - Math.exp(-lambdaGA)) * 100)));
  const fairScorerOdds = Number((100 / anytimeScorerProb).toFixed(2));
  const marketScorerOdds = Number(Math.max(1.38, fairScorerOdds * 1.04).toFixed(2));
  const fairGaOdds = Number((100 / goalOrAssistProb).toFixed(2));
  const sotPer90 = Number(Math.max(0.2, player.xgPer90 * 2.35).toFixed(1));
  const cardRiskPct = Math.min(48, Math.max(4, Math.round((player.yellowCardsPer90 ?? 0.14) * 100)));

  return {
    player,
    sotPer90,
    anytimeScorerProb,
    fairScorerOdds,
    marketScorerOdds,
    goalOrAssistProb,
    fairGaOdds,
    cardRiskPct,
  };
}

export const PlayerPropComparator: React.FC<PlayerPropComparatorProps> = ({
  initialPlayerIdA = 1100,
  initialPlayerIdB = 278,
  title = 'Head-to-Head Player Prop Comparator',
}) => {
  const { addSelection, selections } = useBetSlip();
  const [playerIdA, setPlayerIdA] = useState<number>(initialPlayerIdA);
  const [playerIdB, setPlayerIdB] = useState<number>(initialPlayerIdB);

  const playerA = useMemo(
    () => ELITE_PLAYER_DATABASE.find((p) => p.id === playerIdA) || ELITE_PLAYER_DATABASE[0],
    [playerIdA]
  );
  const playerB = useMemo(
    () => ELITE_PLAYER_DATABASE.find((p) => p.id === playerIdB) || ELITE_PLAYER_DATABASE[1],
    [playerIdB]
  );

  const statsA = useMemo(() => computePlayerPropProfile(playerA), [playerA]);
  const statsB = useMemo(() => computePlayerPropProfile(playerB), [playerB]);

  const handleSwap = () => {
    setPlayerIdA(playerIdB);
    setPlayerIdB(playerIdA);
  };

  const queueAnytimeScorer = (stats: ComputedPlayerPropProfile) => {
    const marketName = `${stats.player.name} Anytime Goalscorer`;
    addSelection({
      matchId: `prop-comp-${stats.player.id}`,
      match: `${stats.player.team} (Player Prop)`,
      homeTeam: stats.player.team,
      awayTeam: stats.player.league,
      league: stats.player.league,
      market: marketName,
      selection: marketName,
      odds: stats.marketScorerOdds,
      confidence: stats.anytimeScorerProb,
    });
    toast.success(`Added ${marketName} (@${stats.marketScorerOdds.toFixed(2)}) to Bet Slip`);
  };

  const rows: Array<{
    label: string;
    valA: string;
    valB: string;
    rawA: number;
    rawB: number;
    lowerIsBetter?: boolean;
  }> = [
    {
      label: 'PredictPro Index (0.0–10.0)',
      valA: statsA.player.rating.toFixed(1),
      valB: statsB.player.rating.toFixed(1),
      rawA: statsA.player.rating,
      rawB: statsB.player.rating,
    },
    {
      label: 'Expected Goals / 90 (xG)',
      valA: statsA.player.xgPer90.toFixed(2),
      valB: statsB.player.xgPer90.toFixed(2),
      rawA: statsA.player.xgPer90,
      rawB: statsB.player.xgPer90,
    },
    {
      label: 'Expected Assists / 90 (xA)',
      valA: statsA.player.xaPer90.toFixed(2),
      valB: statsB.player.xaPer90.toFixed(2),
      rawA: statsA.player.xaPer90,
      rawB: statsB.player.xaPer90,
    },
    {
      label: 'Proj. Shots on Target / 90',
      valA: statsA.sotPer90.toFixed(1),
      valB: statsB.sotPer90.toFixed(1),
      rawA: statsA.sotPer90,
      rawB: statsB.sotPer90,
    },
    {
      label: 'Anytime Scorer (Prob / Odds)',
      valA: `${statsA.anytimeScorerProb}% · @${statsA.fairScorerOdds.toFixed(2)}`,
      valB: `${statsB.anytimeScorerProb}% · @${statsB.fairScorerOdds.toFixed(2)}`,
      rawA: statsA.anytimeScorerProb,
      rawB: statsB.anytimeScorerProb,
    },
    {
      label: 'Goal or Assist (G+A Prob)',
      valA: `${statsA.goalOrAssistProb}% · @${statsA.fairGaOdds.toFixed(2)}`,
      valB: `${statsB.goalOrAssistProb}% · @${statsB.fairGaOdds.toFixed(2)}`,
      rawA: statsA.goalOrAssistProb,
      rawB: statsB.goalOrAssistProb,
    },
    {
      label: 'Booking / Card Risk %',
      valA: `${statsA.cardRiskPct}%`,
      valB: `${statsB.cardRiskPct}%`,
      rawA: statsA.cardRiskPct,
      rawB: statsB.cardRiskPct,
      lowerIsBetter: true,
    },
  ];

  const isAddedA = selections.some((s) => s.market === `${statsA.player.name} Anytime Goalscorer`);
  const isAddedB = selections.some((s) => s.market === `${statsB.player.name} Anytime Goalscorer`);

  return (
    <section
      aria-label={title}
      data-testid="player-prop-comparator"
      className="rounded-xl border border-border bg-card overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/25">
        <div>
          <h2 className="text-sm font-extrabold text-foreground">{title}</h2>
          <p className="text-[11px] text-muted-foreground">
            Compare Poisson xG/90, Shots on Target, Anytime Scorer fair odds &amp; Card Risk across {ELITE_PLAYER_DATABASE.length} indexed stars
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleSwap}
          className="h-8 text-xs font-semibold gap-1.5"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Swap Sides</span>
        </Button>
      </div>

      {/* Player Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border border-b border-border">
        {[
          { label: 'Player A', id: playerIdA, onChange: setPlayerIdA, stats: statsA, isAdded: isAddedA },
          { label: 'Player B', id: playerIdB, onChange: setPlayerIdB, stats: statsB, isAdded: isAddedB },
        ].map((slot) => (
          <div key={slot.label} className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`select-${slot.label.replace(/\s+/g, '-')}`} className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
                {slot.label}
              </label>
              <Link
                to={`/players/${formatPlayerProfileSlug(slot.stats.player.name)}`}
                className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
              >
                <span>Full Profile</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <select
              id={`select-${slot.label.replace(/\s+/g, '-')}`}
              value={slot.id}
              onChange={(e) => slot.onChange(Number(e.target.value))}
              className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground"
            >
              {ELITE_PLAYER_DATABASE.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.team} · {p.league})
                </option>
              ))}
            </select>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayerAvatar
                  playerId={slot.stats.player.id}
                  name={slot.stats.player.name}
                  team={slot.stats.player.team}
                  photoUrl={slot.stats.player.photo}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-foreground truncate">{slot.stats.player.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {slot.stats.player.team} · {slot.stats.player.roleTag}
                  </div>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                variant={slot.isAdded ? 'default' : 'outline'}
                onClick={() => queueAnytimeScorer(slot.stats)}
                className="h-8 text-xs font-mono font-bold gap-1 shrink-0"
              >
                {slot.isAdded ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>@{slot.stats.marketScorerOdds.toFixed(2)}</span>
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Head-to-Head Prop Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/20 text-muted-foreground">
              <th className="text-left py-2.5 px-4 font-semibold">Prop Metric</th>
              <th className="text-right py-2.5 px-4 font-bold text-foreground">{playerA.name}</th>
              <th className="text-right py-2.5 px-4 font-bold text-foreground">{playerB.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono tabular-nums">
            {rows.map((r) => {
              const aWins = r.lowerIsBetter ? r.rawA < r.rawB : r.rawA > r.rawB;
              const bWins = r.lowerIsBetter ? r.rawB < r.rawA : r.rawB > r.rawA;
              return (
                <tr key={r.label} className="hover:bg-muted/15">
                  <td className="py-2.5 px-4 font-sans text-muted-foreground font-medium">{r.label}</td>
                  <td className={`py-2.5 px-4 text-right font-bold ${aWins ? 'text-emerald-700 dark:text-emerald-400' : 'text-foreground'}`}>
                    {r.valA}
                  </td>
                  <td className={`py-2.5 px-4 text-right font-bold ${bWins ? 'text-emerald-700 dark:text-emerald-400' : 'text-foreground'}`}>
                    {r.valB}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
