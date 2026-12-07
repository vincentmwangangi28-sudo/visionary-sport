import React, { useEffect, useState } from 'react';
import { RealMatchSummary } from '@/types/prediction';
import { fetchDeepMatchSummary } from '@/services/autoSettlementService';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { Users, MessageSquareText, ShieldCheck, Activity, MapPin } from 'lucide-react';

interface MatchDeepSummaryPanelProps {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
  prediction?: string;
  homeOdds?: number;
  drawOdds?: number;
  awayOdds?: number;
  homeOddsOpen?: number;
  drawOddsOpen?: number;
  awayOddsOpen?: number;
  clvEdgePct?: number;
  venue?: string;
}

export const MatchDeepSummaryPanel: React.FC<MatchDeepSummaryPanelProps> = ({
  matchId,
  homeTeam,
  awayTeam,
  league,
  status,
  homeScore,
  awayScore,
  prediction,
  venue,
}) => {
  const [activeTab, setActiveTab] = useState<'lineups' | 'commentary' | 'dossier'>('lineups');
  const [summary, setSummary] = useState<RealMatchSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchDeepMatchSummary(matchId, league)
      .then((res) => {
        if (mounted) {
          setSummary(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [matchId, league]);

  const isFinished = status === 'finished' && homeScore !== null && awayScore !== null;

  return (
    <div className="p-3.5 rounded-xl bg-[#101820] border border-slate-800 space-y-3 text-white">
      {/* Top Bar: Segmented Controls + Official Match Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D12] border border-slate-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('lineups')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'lineups'
                ? 'bg-[#141E27] text-white'
                : 'text-[#A7B2BE] hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[#16C784]" />
            <span>Starting XIs &amp; Formations</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('commentary')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'commentary'
                ? 'bg-[#141E27] text-white'
                : 'text-[#A7B2BE] hover:text-white'
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 text-[#16C784]" />
            <span>Commentary &amp; H2H</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dossier')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'dossier'
                ? 'bg-[#141E27] text-white'
                : 'text-[#A7B2BE] hover:text-white'
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-[#F5B942]" />
            <span>Venue &amp; Officials</span>
          </button>
        </div>

        {/* Official Referee / Attendance Header Meta */}
        <div className="flex items-center gap-2 text-[11px] text-[#A7B2BE] font-mono tabular-nums flex-wrap">
          {summary?.referee && (
            <>
              <span>Ref: {summary.referee}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {summary?.attendance && (
            <>
              <span>Att: {summary.attendance.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {isFinished && (
            <span className="inline-flex items-center gap-1 font-bold text-[#16C784]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Full-Time Official ({homeScore}–{awayScore})</span>
            </span>
          )}
        </div>
      </div>

      {/* Tab 1: Starting XIs & Tactical Formations */}
      {activeTab === 'lineups' && (
        <div>
          {loading ? (
            <div className="py-6 text-center text-xs text-[#A7B2BE] flex items-center justify-center gap-2">
              <Activity className="h-4 w-4 animate-spin text-[#16C784]" />
              <span>Checking official matchday starting lineups...</span>
            </div>
          ) : summary?.homeRoster?.starters?.length || summary?.awayRoster?.starters?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[summary.homeRoster, summary.awayRoster].map((roster, rIdx) => {
                if (!roster) return null;
                return (
                  <div key={rIdx} className="space-y-2 border border-slate-800 rounded-lg p-3 bg-[#141E27]">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="font-bold text-xs text-white">{roster.teamName}</span>
                      <span className="font-mono text-[11px] text-[#16C784] font-semibold">
                        {roster.formation || 'Formation Pending'}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-semibold text-[#A7B2BE]">Starting XI</p>
                      <div className="grid grid-cols-1 gap-1 font-mono tabular-nums text-[11px]">
                        {roster.starters.slice(0, 11).map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between py-0.5 px-1.5 rounded hover:bg-[#080D12]/60"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <PlayerAvatar
                                name={p.name}
                                team={roster.teamName}
                                photoUrl={p.photoUrl}
                                jerseyNumber={Number(p.jersey) || undefined}
                                size="xs"
                                showClubBadge={false}
                              />
                              <span className="w-5 text-[#A7B2BE] font-bold">#{p.jersey}</span>
                              <span className="font-sans font-medium text-white truncate">
                                {p.name}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#A7B2BE]">{p.position}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {roster.substitutes.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-800">
                        <p className="text-[10px] text-[#A7B2BE] mb-1.5">
                          Substitutes ({roster.substitutes.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {roster.substitutes.slice(0, 7).map((s) => (
                            <span
                              key={s.id}
                              className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-[#080D12] border border-slate-800 text-[10px] text-slate-200"
                            >
                              <PlayerAvatar
                                name={s.name}
                                team={roster.teamName}
                                photoUrl={s.photoUrl}
                                jerseyNumber={Number(s.jersey) || undefined}
                                size="xs"
                                showClubBadge={false}
                              />
                              <span className="font-mono text-[#A7B2BE]">#{s.jersey}</span>
                              <span className="truncate max-w-[90px]">{s.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-[#141E27] border border-slate-800 text-xs text-[#A7B2BE] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Official starting XIs for <strong className="text-white">{homeTeam} vs {awayTeam}</strong> are published by match data feeds ~60 minutes prior to kickoff.
              </span>
              <span className="font-mono text-[11px] text-[#F5B942] shrink-0">
                {venue || summary?.venue || 'Venue Pending'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Live Commentary & Head-to-Head */}
      {activeTab === 'commentary' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-2">
            <p className="text-[11px] font-bold text-white">
              Official Play-by-Play Commentary Feed
            </p>
            {summary?.commentary && summary.commentary.length > 0 ? (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {summary.commentary.slice(0, 12).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 text-[11px] py-1.5 border-b border-slate-800/80 last:border-b-0"
                  >
                    <span className="font-mono tabular-nums font-bold text-[#16C784] w-10 shrink-0">
                      {item.minute || 'Live'}
                    </span>
                    <span className="text-slate-200 leading-relaxed">{item.text}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#A7B2BE] py-3">
                Play-by-play text commentary is not available for this fixture yet.
              </p>
            )}
          </div>

          <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-800 pt-2 md:pt-0 md:pl-3">
            <p className="text-[11px] font-bold text-white">Recent Head-to-Head</p>
            {summary?.headToHead && summary.headToHead.length > 0 ? (
              <div className="space-y-1.5 font-mono tabular-nums text-[11px]">
                {summary.headToHead.map((g, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded bg-[#141E27] border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 font-sans">
                      <p className="font-semibold text-white truncate">
                        {g.homeTeam} vs {g.awayTeam}
                      </p>
                      <p className="text-[10px] text-[#A7B2BE]">{g.date} · {g.competition}</p>
                    </div>
                    <span className="font-bold text-[#16C784] shrink-0">
                      {g.homeScore}–{g.awayScore}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#A7B2BE]">
                No recent head-to-head meetings returned in this feed.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Venue, Officials & Analytical Baseline */}
      {activeTab === 'dossier' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-lg bg-[#141E27] border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#A7B2BE]">Stadium / Venue</span>
            <p className="font-semibold text-white">
              {summary?.venue || venue || 'Unavailable in provider feed'}
            </p>
            {summary?.city && <p className="text-[11px] text-[#A7B2BE]">{summary.city}</p>}
          </div>
          <div className="p-3 rounded-lg bg-[#141E27] border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#A7B2BE]">Match Official</span>
            <p className="font-semibold text-white">
              {summary?.referee || 'Not announced by provider'}
            </p>
            {summary?.attendance && (
              <p className="text-[11px] font-mono tabular-nums text-[#A7B2BE]">
                Attendance: {summary.attendance.toLocaleString()}
              </p>
            )}
          </div>
          <div className="p-3 rounded-lg bg-[#141E27] border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-[#A7B2BE]">Statistical Baseline</span>
            <p className="font-semibold text-[#16C784]">
              {prediction || 'Bivariate Poisson Model'}
            </p>
            <p className="text-[11px] text-[#A7B2BE]">
              Non-gambling tactical probability estimate
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
