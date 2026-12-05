import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { LEAGUES, CURRENT_SEASON_STANDINGS } from '@/data/standingsData';
import { FEATURED_CLUB_PROFILES } from '@/pages/TeamAnalyticsHub';
import { usePredictions } from '@/hooks/usePredictions';
import { Brain, Send, Sparkles, Database, ExternalLink, AlertCircle, BookOpen } from 'lucide-react';

interface GroundingSource {
  title: string;
  uri: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: GroundingSource[];
  unavailable?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "Explain why Arsenal's expected goals trend changed recently",
  'Compare Gor Mahia and Tusker defensive records',
  'Which supported leagues currently have the highest average goals per match?',
  'Explain how Expected Goals (xG) work in football analytics',
  'Compare Manchester City and Real Madrid shot & xG profiles',
];

export default function FootballAssistant() {
  const { predictions } = usePredictions(7);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const verifiedContextSnapshot = useMemo(() => {
    const leagueAverages = LEAGUES.flatMap((lg) => {
      const rows = CURRENT_SEASON_STANDINGS[lg.id] || [];
      if (rows.length === 0) return [];
      const totalPlayed = rows.reduce((sum, r) => sum + r.played, 0);
      const totalGoals = rows.reduce((sum, r) => sum + r.gf, 0);
      const avgGoalsPerMatch =
        totalPlayed > 0 ? Number(((totalGoals * 2) / totalPlayed).toFixed(2)) : null;
      return [{
        league: lg.name,
        season: lg.season,
        avgGoalsPerMatch,
        topTwo: rows.slice(0, 2).map((r) => `${r.team} (${r.points} pts, ${r.gf} GF, ${r.ga} GA)`),
      }];
    });

    const featuredClubs = FEATURED_CLUB_PROFILES.slice(0, 18).map((c) => ({
      name: c.name,
      league: c.league,
      xgFor90: c.xgFor90,
      xgAgainst90: c.xgAgainst90,
      cleanSheetPct: c.cleanSheetPct,
      elo: c.elo,
      ppda: c.ppda,
    }));

    const activeFixtures = predictions.slice(0, 10).map((m) => ({
      match: `${m.home_team} vs ${m.away_team}`,
      league: m.league,
      date: m.match_date,
      home_xg: m.home_xg ?? 'Unavailable',
      away_xg: m.away_xg ?? 'Unavailable',
    }));

    return {
      leagueAverages,
      featuredClubs,
      activeFixtures,
    };
  }, [predictions]);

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
      const replyText =
        json?.result?.reply ||
        (typeof json?.result === 'string' ? json.result : null) ||
        json?.analysis ||
        'AI football research is currently unavailable because the server AI endpoint did not return a narrative response.';

      const sources: GroundingSource[] = Array.isArray(json?.groundingMetadata?.sources)
        ? json.groundingMetadata.sources
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: replyText,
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
          content: 'Unable to reach the server-side football research endpoint right now.',
          unavailable: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="AI Football Analyst — Research & Statistical Explanations | PredictPro"
        description="Ask tactical, Expected Goals (xG), team form, and league statistical questions grounded strictly in verified PredictPro football datasets."
        canonical="/football-assistant"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-5xl px-4 py-8 space-y-6">
        <div className="border-b border-border pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Brain className="h-4 w-4" aria-hidden="true" />
              <span>AI Football Analyst</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Football Education &amp; Statistical Research Analyst
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Explore tactical patterns, Expected Goals (xG), defensive strength, and competition scoring averages grounded in PredictPro standings and fixture telemetry. No betting advice, no fabricated events.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground bg-card border border-border px-3 py-2 rounded-lg shrink-0">
            <Database className="h-4 w-4 text-emerald-500" />
            <span>
              Grounded with {LEAGUES.length} competitions &amp; {FEATURED_CLUB_PROFILES.length} club profiles
            </span>
          </div>
        </div>

        {/* Suggested Research Prompts */}
        <section className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Research Prompts
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => askQuestion(q)}
                disabled={loading}
                className="px-3 py-2 rounded-lg border border-border bg-card hover:border-emerald-500/50 hover:bg-muted/50 text-xs font-medium text-left transition-colors cursor-pointer disabled:opacity-50"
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
            placeholder="Ask a football statistics, xG, team comparison, or tactical question..."
            aria-label="Ask a football research question"
            className="h-11"
          />
          <Button type="submit" disabled={loading || !question.trim()} className="gap-1.5 shrink-0 h-11 px-5 font-bold">
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Analyzing...' : 'Ask Analyst'}</span>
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
                    ? 'border-emerald-500/30 bg-emerald-500/5 ml-auto max-w-3xl'
                    : 'border-border bg-card'
                }
              >
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className={msg.role === 'user' ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary'}>
                      {msg.role === 'user' ? 'Your Research Query' : 'PredictPro AI Football Analyst'}
                    </span>
                    {msg.unavailable && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-500">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Server AI Unconfigured — Verified Feed Context Shown
                      </span>
                    )}
                  </div>
                  <div className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                    {msg.content}
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-3 border-t border-border/60 space-y-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground block">
                        Referenced Sources:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.slice(0, 5).map((src, i) => (
                          <a
                            key={i}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border text-[11px] text-primary hover:underline"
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
          <Card className="border-border/70 bg-card/60">
            <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  Statistical Education
                </p>
                <p className="text-muted-foreground">
                  Learn how Expected Goals (xG), Expected Assists (xA), and Bivariate Poisson models evaluate match performance.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-foreground">League &amp; Club Comparisons</p>
                <p className="text-muted-foreground">
                  Cross-examine Premier League, Champions League, CAF Champions League, and Kenyan Premier League records.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-foreground">Direct Data Tools</p>
                <p className="text-muted-foreground">
                  Jump directly into{' '}
                  <Link to="/match-centre" className="text-primary hover:underline">
                    Match Centre
                  </Link>{' '}
                  or{' '}
                  <Link to="/football-explorer" className="text-primary hover:underline">
                    Competitions Explorer
                  </Link>{' '}
                  to inspect raw tables.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      <Footer />
    </div>
  );
}
