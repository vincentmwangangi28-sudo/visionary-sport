import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { TeamLogo } from '@/components/TeamLogo';
import { CompetitionLogo } from '@/components/CompetitionLogo';
import { useEngineLiveMatches } from '@/hooks/useFootballEngine';
import type { CanonicalMatch } from '@/lib/footballEngineTypes';
import { Activity, Flame, RefreshCw, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

interface LiveRadarEntry {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo: string | null;
  awayLogo: string | null;
  minute: string;
  homeScore: number;
  awayScore: number;
  league: string;
  homePossession: number | null;
  awayPossession: number | null;
  homeShots: number | null;
  awayShots: number | null;
  homeXg: number | null;
  awayXg: number | null;
  projectedOutcome: string;
  topOutcomePct: number;
  isLateWindow: boolean;
  summaryText: string;
}

function mapCanonicalToRadar(m: CanonicalMatch): LiveRadarEntry {
  const minRaw = String(m.minute ?? '').replace(/\D/g, '');
  const minNum = parseInt(minRaw, 10);
  const minuteLabel =
    m.status === 'halftime'
      ? 'HT'
      : Number.isFinite(minNum) && minNum > 0
      ? `${minNum}'`
      : 'LIVE';
  const isLateWindow = Number.isFinite(minNum) && minNum >= 68;

  const hShots = m.stats?.homeShots ?? null;
  const aShots = m.stats?.awayShots ?? null;
  const hXg = m.stats?.homeXg ?? null;
  const aXg = m.stats?.awayXg ?? null;

  let summaryText = `${m.probabilities.projectedOutcome} baseline (${Math.max(
    m.probabilities.homeWinPct,
    m.probabilities.drawPct,
    m.probabilities.awayWinPct
  )}%)`;

  if (hShots !== null && aShots !== null) {
    summaryText = isLateWindow
      ? `Late-match window (${minuteLabel}) · Shots ${hShots}–${aShots}`
      : `Live telemetry · Shots ${hShots}–${aShots}${
          hXg !== null && aXg !== null ? ` · xG ${hXg.toFixed(2)}–${aXg.toFixed(2)}` : ''
        }`;
  } else if (m.events.length > 0) {
    const latest = m.events[m.events.length - 1];
    summaryText = `${latest.minute} ${latest.text}`;
  }

  return {
    id: m.id,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    homeLogo: m.homeLogo,
    awayLogo: m.awayLogo,
    minute: minuteLabel,
    homeScore: m.homeScore ?? 0,
    awayScore: m.awayScore ?? 0,
    league: m.league,
    homePossession: m.stats?.homePossession ?? null,
    awayPossession: m.stats?.awayPossession ?? null,
    homeShots: hShots,
    awayShots: aShots,
    homeXg: hXg,
    awayXg: aXg,
    projectedOutcome: m.probabilities.projectedOutcome,
    topOutcomePct: Math.max(
      m.probabilities.homeWinPct,
      m.probabilities.drawPct,
      m.probabilities.awayWinPct
    ),
    isLateWindow,
    summaryText,
  };
}

export const LiveMomentumRadar: React.FC = () => {
  const { data: liveResp, isFetching, refetch } = useEngineLiveMatches(undefined, 20_000);
  const [lateWindowOnly, setLateWindowOnly] = useState(false);

  const liveMatches = useMemo(() => {
    const rows = liveResp?.data ?? [];
    return rows
      .filter((m) => m.status === 'live' || m.status === 'halftime')
      .map(mapCanonicalToRadar);
  }, [liveResp?.data]);

  const displayedMatches = useMemo(() => {
    if (!lateWindowOnly) return liveMatches;
    return liveMatches.filter((m) => m.isLateWindow);
  }, [liveMatches, lateWindowOnly]);

  const handleRefreshRadar = async () => {
    await refetch();
    toast.success('Refreshed live telemetry radar from Central Football Data Engine.');
  };

  if (liveMatches.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3" data-testid="live-momentum-radar">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#101820] text-white p-4 rounded-xl border border-slate-800/90">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#16C784]/15 text-[#16C784]">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs text-[#A7B2BE]">
              <span className="font-bold text-white text-sm sm:text-base">
                Live In-Play Telemetry Radar
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-semibold text-[#16C784]">
                {liveMatches.length} ACTIVE
              </span>
            </div>
            <p className="text-xs text-[#A7B2BE]">
              Real-time scores, match clocks, and verified boxscore pressure metrics from active matches.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant={lateWindowOnly ? 'default' : 'outline'}
            onClick={() => setLateWindowOnly((v) => !v)}
            className={`h-8 text-xs font-bold gap-1.5 whitespace-nowrap shrink-0 ${
              lateWindowOnly
                ? 'bg-[#F5B942] text-slate-950 hover:bg-[#F5B942]/90'
                : 'bg-[#141E27] border-slate-700 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            68&apos;+ Late Phase
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isFetching}
            onClick={handleRefreshRadar}
            className="h-8 text-xs bg-[#141E27] border-slate-700 text-slate-200 hover:bg-slate-800 gap-1 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {displayedMatches.length === 0 ? (
        <div className="p-4 rounded-xl border border-slate-800 bg-[#141E27] text-xs text-[#A7B2BE]">
          No live matches are currently in the 68&apos;+ late-phase window. Switch off the filter to view all {liveMatches.length} active fixtures.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {displayedMatches.slice(0, 3).map((m) => (
            <Card key={m.id} className="border-slate-800 bg-[#141E27] text-white hover:border-[#16C784]/50 transition-colors">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="flex items-center gap-1.5 text-[#A7B2BE] truncate">
                    <CompetitionLogo league={m.league} size="xs" />
                    <span className="truncate">{m.league}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-rose-400 font-bold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping inline-block" />
                    {m.minute}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1 gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <TeamLogo team={m.homeTeam} logoUrl={m.homeLogo || undefined} size="sm" />
                    <span className="font-bold text-xs truncate">{m.homeTeam}</span>
                  </div>
                  <div className="px-2.5 py-1 bg-[#080D12] border border-slate-800 rounded-lg font-mono tabular-nums font-black text-sm shrink-0">
                    {m.homeScore} – {m.awayScore}
                  </div>
                  <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                    <span className="font-bold text-xs truncate text-right">{m.awayTeam}</span>
                    <TeamLogo team={m.awayTeam} logoUrl={m.awayLogo || undefined} size="sm" />
                  </div>
                </div>

                {m.homePossession !== null && m.awayPossession !== null ? (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono tabular-nums text-[#A7B2BE]">
                      <span>Possession {m.homePossession}%</span>
                      <span>{m.awayPossession}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#080D12] rounded-full overflow-hidden flex">
                      <div className="bg-[#16C784]" style={{ width: `${m.homePossession}%` }} />
                      <div className="bg-[#F5B942]" style={{ width: `${m.awayPossession}%` }} />
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] font-mono text-[#A7B2BE] py-1 border-y border-slate-800/80">
                    Boxscore possession telemetry pending from provider
                  </div>
                )}

                <p className="text-xs text-[#A7B2BE] leading-snug truncate">{m.summaryText}</p>

                <Button
                  asChild
                  size="sm"
                  className="w-full gap-1.5 text-xs font-bold bg-[#16C784] hover:bg-[#16C784]/90 text-[#080D12]"
                >
                  <Link to={`/match-centre?id=${encodeURIComponent(m.id)}`}>
                    <span>Open Match Analysis</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
