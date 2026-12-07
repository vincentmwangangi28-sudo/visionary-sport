import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { ELITE_PLAYER_DATABASE, formatPlayerProfileSlug, type PlayerProfile } from '@/data/elitePlayers';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { Button } from '@/components/ui/button';

interface PlayerPropComparatorProps {
  initialPlayerIdA?: number;
  initialPlayerIdB?: number;
  title?: string;
}

export interface ComputedPlayerPropProfile {
  player: PlayerProfile;
  sotPer90: number;
  anytimeScorerProb: number;
  goalOrAssistProb: number;
  cardRiskPct: number;
}

export function computePlayerPropProfile(player: PlayerProfile): ComputedPlayerPropProfile {
  const lambdaG = Math.max(0.05, player.xgPer90 * 0.92);
  const lambdaGA = Math.max(0.08, (player.xgPer90 + player.xaPer90 * 0.85) * 0.92);
  const anytimeScorerProb = Math.min(72, Math.max(6, Math.round((1 - Math.exp(-lambdaG)) * 100)));
  const goalOrAssistProb = Math.min(82, Math.max(10, Math.round((1 - Math.exp(-lambdaGA)) * 100)));
  const sotPer90 = Number(Math.max(0.2, player.xgPer90 * 2.35).toFixed(1));
  const cardRiskPct = Math.min(48, Math.max(4, Math.round((player.yellowCardsPer90 ?? 0.14) * 100)));

  return {
    player,
    sotPer90,
    anytimeScorerProb,
    goalOrAssistProb,
    cardRiskPct,
  };
}

export const PlayerPropComparator: React.FC<PlayerPropComparatorProps> = ({
  initialPlayerIdA = 1100,
  initialPlayerIdB = 278,
  title = 'Head-to-Head Player Statistical Comparison',
}) => {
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

  const rows: Array<{
    label: string;
    valA: string;
    valB: string;
    rawA: number;
    rawB: number;
    lowerIsBetter?: boolean;
  }> = [
    {
      label: 'PredictPro Performance Index (0.0–10.0)',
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
      label: 'Projected Shots on Target / 90',
      valA: statsA.sotPer90.toFixed(1),
      valB: statsB.sotPer90.toFixed(1),
      rawA: statsA.sotPer90,
      rawB: statsB.sotPer90,
    },
    {
      label: 'Poisson Scoring Probability / Match',
      valA: `${statsA.anytimeScorerProb}%`,
      valB: `${statsB.anytimeScorerProb}%`,
      rawA: statsA.anytimeScorerProb,
      rawB: statsB.anytimeScorerProb,
    },
    {
      label: 'Goal Involvement (G+A) Probability',
      valA: `${statsA.goalOrAssistProb}%`,
      valB: `${statsB.goalOrAssistProb}%`,
      rawA: statsA.goalOrAssistProb,
      rawB: statsB.goalOrAssistProb,
    },
    {
      label: 'Progressive Carries / 90',
      valA: statsA.player.progressiveCarriesPer90.toFixed(1),
      valB: statsB.player.progressiveCarriesPer90.toFixed(1),
      rawA: statsA.player.progressiveCarriesPer90,
      rawB: statsB.player.progressiveCarriesPer90,
    },
  ];

  return (
    <section
      aria-label={title}
      data-testid="player-prop-comparator"
      className="rounded-xl border border-white/10 bg-[#141E27] text-white overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#101820]">
        <div>
          <h2 className="text-sm font-extrabold text-white">{title}</h2>
          <p className="text-[11px] text-[#A7B2BE]">
            Compare xG/90, xA/90, Shot Conversion, and Poisson scoring rates across {ELITE_PLAYER_DATABASE.length} indexed players
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleSwap}
          className="h-8 text-xs font-semibold gap-1.5 border-white/15 bg-[#141E27] text-white hover:border-[#16C784]"
        >
          <ArrowLeftRight className="h-3.5 w-3.5 text-[#16C784]" aria-hidden="true" />
          <span>Swap Sides</span>
        </Button>
      </div>

      {/* Player Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10 border-b border-white/10">
        {[
          { label: 'Player A', id: playerIdA, onChange: setPlayerIdA, stats: statsA },
          { label: 'Player B', id: playerIdB, onChange: setPlayerIdB, stats: statsB },
        ].map((slot) => (
          <div key={slot.label} className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`select-${slot.label.replace(/\s+/g, '-')}`} className="text-[11px] font-mono uppercase tracking-wider text-[#A7B2BE] font-semibold">
                {slot.label}
              </label>
              <Link
                to={`/players/${formatPlayerProfileSlug(slot.stats.player.name)}`}
                className="text-[11px] font-semibold text-[#16C784] hover:underline inline-flex items-center gap-0.5"
              >
                <span>Full Profile</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <select
              id={`select-${slot.label.replace(/\s+/g, '-')}`}
              value={slot.id}
              onChange={(e) => slot.onChange(Number(e.target.value))}
              className="w-full h-9 rounded-lg border border-white/15 bg-[#101820] px-3 text-xs font-semibold text-white"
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
                  <div className="text-sm font-bold text-white truncate">{slot.stats.player.name}</div>
                  <div className="text-[11px] text-[#A7B2BE] truncate flex items-center gap-1.5">
                    <TeamLogo team={slot.stats.player.team} league={slot.stats.player.league} size="xs" />
                    <span className="truncate">{slot.stats.player.team}</span>
                    <span aria-hidden="true">·</span>
                    <CompetitionLogo league={slot.stats.player.league} size="xs" />
                    <span className="truncate">{slot.stats.player.roleTag}</span>
                  </div>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-md bg-[#16C784]/15 text-[#16C784] font-mono text-xs font-bold shrink-0">
                {slot.stats.player.goals}G / {slot.stats.player.assists}A
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Side-by-Side Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-white/10 bg-[#101820] text-[#A7B2BE]">
              <th className="text-left py-2.5 px-4 font-semibold">Statistical Metric</th>
              <th className="text-right py-2.5 px-4 font-bold text-white">{playerA.name}</th>
              <th className="text-right py-2.5 px-4 font-bold text-white">{playerB.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 font-mono tabular-nums">
            {rows.map((r) => {
              const aWins = r.lowerIsBetter ? r.rawA < r.rawB : r.rawA > r.rawB;
              const bWins = r.lowerIsBetter ? r.rawB < r.rawA : r.rawB > r.rawA;
              return (
                <tr key={r.label} className="hover:bg-white/5">
                  <td className="py-2.5 px-4 font-sans text-[#A7B2BE] font-medium">{r.label}</td>
                  <td className={`py-2.5 px-4 text-right font-bold ${aWins ? 'text-[#16C784]' : 'text-white'}`}>
                    {r.valA}
                  </td>
                  <td className={`py-2.5 px-4 text-right font-bold ${bWins ? 'text-[#F5B942]' : 'text-white'}`}>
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
