import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { AdBannerCardFooter } from '@/components/AdBanner';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LEAGUES, CURRENT_SEASON_STANDINGS } from '@/data/standingsData';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { useEngineCompetitions, useEngineFixtures } from '@/hooks/useFootballEngine';
import {
  AlertCircle,
  BookOpen,
  Brain,
  Clock,
  Database,
  ExternalLink,
  Info,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface GroundingSource {
  title: string;
  uri: string;
}

interface SupportingMetricItem {
  label: string;
  value: string;
  isModelEstimate?: boolean;
}

interface SupportingMetricCard {
  category: 'Team' | 'Player' | 'Competition' | 'Match';
  title: string;
  subtitle?: string;
  season: string;
  sampleSize: string;
  lastSyncedAt: string;
  source: string;
  metrics: SupportingMetricItem[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  interpretationLabel?: string;
  modelVersion?: string;
  dataTimestamp?: string;
  supportingMetrics?: SupportingMetricCard[];
  unavailableNotes?: string[];
  sources?: GroundingSource[];
  unavailable?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "Explain Arsenal's 2026/2027 season statistical profile and recent form",
  'Compare Gor Mahia and Tusker defensive and scoring records',
  'Why can a team create high xG but score fewer goals? Explain uncertainty',
  'Compare Erling Haaland and Bukayo Saka goal and shot profiles',
  'Which supported leagues currently have the highest average goals per match?',
  'Explain the statistical profile of the next Premier League fixture',
];

export default function FootballAssistant() {
  const { data: competitionsRes } = useEngineCompetitions();
  const { data: fixturesRes } = useEngineFixtures({ status: 'all', limit: 24 });

  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const engineCompetitions = useMemo(() => competitionsRes?.data || [], [competitionsRes]);
  const engineFixtures = useMemo(() => fixturesRes?.data || [], [fixturesRes]);

  const verifiedContextSnapshot = useMemo(() => {
    const leagueAverages = LEAGUES.flatMap((lg) => {
      const rows = CURRENT_SEASON_STANDINGS[lg.id] || [];
      if (rows.length === 0) return [];
      const totalPlayed = rows.reduce((sum, r) => sum + r.played, 0);
      const totalGoals = rows.reduce((sum, r) => sum + r.gf, 0);
      const avgGoalsPerMatch =
        totalPlayed > 0 ? Number(((totalGoals * 2) / totalPlayed).toFixed(2)) : null;
      return [
        {
          league: lg.name,
          season: lg.season,
          avgGoalsPerMatch,
          topTwo: rows
            .slice(0, 2)
            .map((r) => `${r.team} (${r.points} pts, ${r.gf} GF, ${r.ga} GA)`),
        },
      ];
    });

    const featuredClubs = FEATURED_CLUB_PROFILES.slice(0, 12).map((c) => ({
      name: c.name,
      league: c.league,
      xgFor90: c.xgFor90,
      xgAgainst90: c.xgAgainst90,
      cleanSheetPct: c.cleanSheetPct,
      elo: c.elo,
      ppda: c.ppda,
    }));

    const activeFixtures = engineFixtures.slice(0, 10).map((m) => ({
      match: `${m.homeTeam} vs ${m.awayTeam}`,
      league: m.league,
      status: m.status,
      kickoffAt: m.kickoffAt,
      score:
        m.homeScore !== null && m.awayScore !== null ? `${m.homeScore}-${m.awayScore}` : null,
      expectedHomeGoals: m.probabilities.expectedHomeGoals,
      expectedAwayGoals: m.probabilities.expectedAwayGoals,
    }));

    return {
      leagueAverages,
      featuredClubs,
      activeFixtures,
    };
  }, [engineFixtures]);

  const askQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await fetch('/api/gemini-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'ai_chat',
          payload: {
            message: trimmed,
            context: verifiedContextSnapshot,
          },
        }),
      });
      const json = await res.json();
      const resultObj =
        json?.result && typeof json.result === 'object' ? json.result : null;

      const replyText =
        resultObj?.reply ||
        (typeof json?.result === 'string' ? json.result : null) ||
        json?.analysis ||
        'AI football research is currently unavailable because the server endpoint did not return a narrative response.';

      const sources: GroundingSource[] = Array.isArray(json?.groundingMetadata?.sources)
        ? json.groundingMetadata.sources
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          interpretationLabel:
            resultObj?.interpretationLabel ||
            (json?.unavailable
              ? 'AI Narrative Unavailable — Verified Engine Records Displayed'
              : 'AI Statistical Interpretation'),
          modelVersion:
            resultObj?.modelVersion || json?.groundingMetadata?.modelUsed || 'gemini-4-hydrogen',
          dataTimestamp: resultObj?.dataTimestamp || new Date().toISOString(),
          supportingMetrics: Array.isArray(resultObj?.supportingMetrics)
            ? resultObj.supportingMetrics
            : [],
          unavailableNotes: Array.isArray(resultObj?.unavailableNotes)
            ? resultObj.unavailableNotes
            : [],
          sources,
          unavailable: Boolean(json?.unavailable || !json?.success),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content:
            'Unable to reach the server-side football research endpoint right now. Verified statistics remain browsable in Match Centre and Football Explorer.',
          interpretationLabel: 'Connection Unavailable',
          unavailable: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D12] text-white flex flex-col">
      <SEO
        title="AI Football Research Assistant — Data-Grounded Analytics | PredictPro"
        description="Ask tactical, Expected Goals (xG), team comparison, player profiling, and league scoring trend questions grounded in PredictPro's Central Football Data Engine."
        canonical="/football-assistant"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-6xl px-4 sm:px-6 py-7 pb-20 space-y-6">
        <Breadcrumbs currentTitle="AI Football Research Assistant" />

        {/* Header */}
        <div className="border-b border-white/10 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16C784] uppercase tracking-wider">
              <Brain className="h-4 w-4" aria-hidden="true" />
              <span>AI Football Research Assistant</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Statistical Football Education &amp; Tactical Research
            </h1>
            <p className="text-xs sm:text-sm text-[#A7B2BE] max-w-2xl">
              Every query runs entity retrieval against PredictPro&apos;s Central Football Data Engine first, then summarizes verified facts separately from statistical model estimates. Strictly educational — never gambling advice.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#A7B2BE] bg-[#141E27] border border-white/10 px-3.5 py-2 rounded-lg shrink-0">
            <Database className="h-4 w-4 text-[#16C784]" aria-hidden="true" />
            <span>
              Engine Synced: {engineCompetitions.length || LEAGUES.length} leagues ·{' '}
              {engineFixtures.length} active fixtures
            </span>
          </div>
        </div>

        {/* Suggested Research Prompts */}
        <section className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#A7B2BE] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
            Research Prompts
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => askQuestion(q)}
                disabled={loading}
                className="px-3 py-2 rounded-lg border border-white/10 bg-[#141E27] hover:border-[#16C784]/60 hover:bg-[#101820] text-xs font-medium text-white text-left transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </section>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="flex gap-2"
        >
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about a match profile, team comparison, xG gap, player rates, or league trend..."
            aria-label="Ask a football research question"
            className="h-11 bg-[#101820] border-white/15 text-white placeholder:text-[#A7B2BE]"
          />
          <Button
            type="submit"
            disabled={loading || !question.trim()}
            className="gap-1.5 shrink-0 h-11 px-5 font-bold bg-[#16C784] text-[#080D12] hover:bg-[#16C784]/90"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Retrieving Data...' : 'Ask Analyst'}</span>
          </Button>
        </form>

        {/* Conversation Feed */}
        {messages.length > 0 ? (
          <div className="space-y-4">
            {messages.map((msg) => (
              <Card
                key={msg.id}
                className={
                  msg.role === 'user'
                    ? 'border-[#16C784]/35 bg-[#101820] text-white ml-auto max-w-3xl'
                    : 'border-white/10 bg-[#141E27] text-white'
                }
              >
                <CardContent className="p-4 sm:p-5 space-y-4">
                  {/* Role & AI Transparency Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold border-b border-white/10 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={msg.role === 'user' ? 'text-[#16C784]' : 'text-white'}>
                        {msg.role === 'user'
                          ? 'Your Research Query'
                          : msg.interpretationLabel || 'AI Statistical Interpretation'}
                      </span>
                      {msg.role === 'assistant' && msg.modelVersion && (
                        <Badge
                          variant="outline"
                          className="text-[10px] font-mono border-white/15 text-[#A7B2BE]"
                        >
                          {msg.modelVersion}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {msg.unavailable && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F5B942]">
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          AI Unavailable — Data Context Shown
                        </span>
                      )}
                      {msg.dataTimestamp && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#A7B2BE]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {new Date(msg.dataTimestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Narrative Content */}
                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-white/95">
                    {msg.content}
                  </div>

                  {/* Verified Supporting Statistics Cards */}
                  {msg.supportingMetrics && msg.supportingMetrics.length > 0 && (
                    <div
                      data-testid="assistant-supporting-metrics"
                      className="pt-3 border-t border-white/10 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#16C784]">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified Supporting Statistics &amp; Sample Sizes
                        </span>
                        <span className="text-[10px] font-mono text-[#A7B2BE] normal-case">
                          Facts vs Model Estimates labeled individually
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {msg.supportingMetrics.map((card, idx) => (
                          <div
                            key={`${card.category}-${card.title}-${idx}`}
                            className="rounded-xl border border-white/10 bg-[#101820] p-3.5 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-mono uppercase text-[#16C784]">
                                  {card.category} · {card.season}
                                </span>
                                <h3 className="text-sm font-extrabold text-white">{card.title}</h3>
                                {card.subtitle && (
                                  <p className="text-[11px] text-[#A7B2BE]">{card.subtitle}</p>
                                )}
                              </div>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-mono border-white/15 text-[#A7B2BE] shrink-0"
                              >
                                {card.sampleSize}
                              </Badge>
                            </div>
                            <div className="space-y-1.5 pt-1 border-t border-white/5 text-xs">
                              {card.metrics.map((m, mIdx) => (
                                <div key={mIdx} className="flex items-center justify-between gap-2">
                                  <span className="text-[#A7B2BE] flex items-center gap-1.5">
                                    <span>{m.label}</span>
                                    {m.isModelEstimate && (
                                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#F5B942]/15 text-[#F5B942]">
                                        Model Estimate
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-mono font-bold text-white text-right">
                                    {m.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <p className="text-[10px] font-mono text-[#A7B2BE] pt-1 border-t border-white/5">
                              Source: {card.source} · Synced {card.lastSyncedAt.slice(0, 16).replace('T', ' ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unavailable Telemetry Disclosures */}
                  {msg.unavailableNotes && msg.unavailableNotes.length > 0 && (
                    <div className="rounded-xl border border-[#F5B942]/30 bg-[#F5B942]/10 p-3 space-y-1 text-xs text-[#F5B942]">
                      <div className="font-bold flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Data Availability &amp; Uncertainty Notes</span>
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-white/90">
                        {msg.unavailableNotes.map((note, nIdx) => (
                          <li key={nIdx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Grounded Web Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-3 border-t border-white/10 space-y-1.5">
                      <span className="text-[11px] font-semibold text-[#A7B2BE] block">
                        Referenced Grounding Sources:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.slice(0, 5).map((src, i) => (
                          <a
                            key={i}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/15 bg-[#101820] text-[11px] text-[#16C784] hover:underline"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-white/10 bg-[#141E27] text-white">
            <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
              <div className="space-y-1.5">
                <p className="font-bold text-white flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-[#16C784]" />
                  Facts vs Model Estimates
                </p>
                <p className="text-[#A7B2BE]">
                  Verified league tables, match scores, and player events are visually separated from statistical Poisson or xG estimates, with sample sizes always displayed.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-white">International &amp; Kenyan Coverage</p>
                <p className="text-[#A7B2BE]">
                  Analyze Premier League, Champions League, CAF Champions League, and FKF Kenyan Premier League (<span className="font-mono text-white">ken.1</span>) datasets in plain English.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-white">Direct Analytical Tools</p>
                <p className="text-[#A7B2BE]">
                  Inspect raw numbers anytime inside{' '}
                  <Link to="/match-centre" className="text-[#16C784] hover:underline">
                    Match Centre
                  </Link>
                  ,{' '}
                  <Link to="/teams" className="text-[#16C784] hover:underline">
                    Team Analytics
                  </Link>
                  , or{' '}
                  <Link to="/football-explorer" className="text-[#16C784] hover:underline">
                    Competitions Explorer
                  </Link>
                  .
                </p>
              </div>
            </CardContent>
          </Card>
        )}
        <AdBannerCardFooter />
      </main>

      <Footer />
    </div>
  );
}
