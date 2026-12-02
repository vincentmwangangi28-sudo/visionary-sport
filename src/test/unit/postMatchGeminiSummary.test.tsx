import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  handlePostMatchSummary,
  clearPostMatchSummaryCache,
  isConcludedStatus,
} from '@/server/postMatchSummaryHandler';
import {
  PostMatchGeminiSummary,
  isConcludedMatchStatus,
} from '@/components/PostMatchGeminiSummary';

const MOCK_SERVER_PAYLOAD = {
  headline: 'Arsenal Edge Chelsea 2–1 via Second-Half Press Trap Despite Negative xG Margin',
  paragraphs: [
    'Arsenal opened in a compact 4-3-3 mid-block that prioritized central compactness over early ball recovery, allowing Chelsea sustained first-half possession while restricting progressive passes into the half-spaces.',
    'The decisive tactical turning point arrived at 58 minutes when Arsenal raised their counter-pressing line and inverted the left fullback into midfield, creating immediate numerical superiority that produced two high-value transitions within eleven minutes.',
    'Expected Goals telemetry reveals a notable finishing anomaly: Arsenal scored twice from just 1.14 xG (+0.86 overperformance), whereas Chelsea converted only once despite generating 2.08 xG (-1.08 underperformance) and three unobstructed close-range efforts.',
  ] as [string, string, string],
  tacticalTurningPoints: [
    {
      minute: "58'",
      title: 'Aggressive Midfield Counter-Press Adjustment',
      impact: 'Disrupted Chelsea build-up through the central pivot and forced hurried turnovers.',
    },
    {
      minute: "71'",
      title: 'Double Wing-Back Overlap Shift',
      impact: 'Pinned Chelsea wide defenders deep and opened cut-back lanes at the edge of the box.',
    },
  ],
  xgAnomalies: [
    {
      metric: 'Arsenal Clinical Overperformance',
      expectedValue: '1.14 xG',
      actualValue: '2 Goals',
      verdict: 'Converted low-probability transitions at nearly double expected finishing rates.',
    },
    {
      metric: 'Chelsea Big-Chance Deficit',
      expectedValue: '2.08 xG',
      actualValue: '1 Goal',
      verdict: 'Goalkeeping interventions and hurried close-range contact suppressed conversion.',
    },
  ],
  homeXgUsed: 1.14,
  awayXgUsed: 2.08,
};

describe('handlePostMatchSummary server handler', () => {
  beforeEach(() => {
    clearPostMatchSummaryCache();
  });

  it('rejects matches that have not concluded yet', async () => {
    expect(isConcludedStatus('live')).toBe(false);
    expect(isConcludedStatus('finished')).toBe(true);

    const res = await handlePostMatchSummary(
      {
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        status: 'live',
        homeScore: 1,
        awayScore: 1,
      },
      { apiKey: 'test-key' }
    );

    expect(res.status).toBe(400);
    expect('error' in res.body && res.body.code).toBe('MATCH_NOT_CONCLUDED');
  });

  it('returns explicit HTTP 503 error instead of fake fallback when GEMINI_API_KEY is missing', async () => {
    const res = await handlePostMatchSummary(
      {
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        status: 'finished',
        homeScore: 2,
        awayScore: 1,
      },
      { apiKey: '' }
    );

    expect(res.status).toBe(503);
    expect('error' in res.body).toBe(true);
    if ('error' in res.body) {
      expect(res.body.code).toBe('MISSING_GEMINI_API_KEY');
    }
  });

  it('calls gemini-4-hydrogen with structured schema and returns 3 paragraphs, turning points, and xG anomalies', async () => {
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(MOCK_SERVER_PAYLOAD),
    }));

    const res = await handlePostMatchSummary(
      {
        matchId: 'match-ars-che-1',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        status: 'finished',
        homeScore: 2,
        awayScore: 1,
        homeXg: 1.14,
        awayXg: 2.08,
        homePossession: 44,
        awayPossession: 56,
        homeShots: 9,
        awayShots: 16,
      },
      {
        apiKey: 'unit-test-gemini-key',
        createClient: () => ({ models: { generateContent } }),
      }
    );

    expect(res.status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(1);
    const callArgs = generateContent.mock.calls[0][0];
    expect(callArgs.model).toBe('gemini-4-hydrogen');
    expect(callArgs.config.responseMimeType).toBe('application/json');
    expect(callArgs.config.responseSchema).toBeDefined();

    if (!('error' in res.body)) {
      expect(res.body.paragraphs).toHaveLength(3);
      expect(res.body.tacticalTurningPoints.length).toBeGreaterThanOrEqual(2);
      expect(res.body.xgAnomalies.length).toBeGreaterThanOrEqual(2);
      expect(res.body.model).toBe('gemini-4-hydrogen');
      expect(res.body.cached).toBe(false);
    }

    // Second identical call serves from server cache without invoking Gemini again
    const cachedRes = await handlePostMatchSummary(
      {
        matchId: 'match-ars-che-1',
        homeTeam: 'Arsenal',
        awayTeam: 'Chelsea',
        league: 'Premier League',
        status: 'finished',
        homeScore: 2,
        awayScore: 1,
      },
      {
        apiKey: 'unit-test-gemini-key',
        createClient: () => ({ models: { generateContent } }),
      }
    );
    expect(cachedRes.status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(1);
    if (!('error' in cachedRes.body)) {
      expect(cachedRes.body.cached).toBe(true);
    }
  });

  it('propagates upstream Gemini errors cleanly without synthesizing fake summaries', async () => {
    const generateContent = vi.fn(async () => {
      const err: any = new Error('Quota exhausted');
      err.status = 429;
      throw err;
    });

    const res = await handlePostMatchSummary(
      {
        homeTeam: 'Liverpool',
        awayTeam: 'Everton',
        status: 'finished',
        homeScore: 2,
        awayScore: 0,
      },
      {
        apiKey: 'unit-test-gemini-key',
        createClient: () => ({ models: { generateContent } }),
      }
    );

    expect(res.status).toBe(429);
    expect('error' in res.body).toBe(true);
    if ('error' in res.body) {
      expect(res.body.code).toBe('GEMINI_RATE_LIMIT');
    }
  });
});

describe('PostMatchGeminiSummary React component', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('does not render or call API before match concludes (live or pending status)', () => {
    expect(isConcludedMatchStatus('pending')).toBe(false);
    expect(isConcludedMatchStatus('live')).toBe(false);
    expect(isConcludedMatchStatus('FT')).toBe(true);

    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as any;

    const { container } = render(
      <PostMatchGeminiSummary
        matchId="m-live-1"
        homeTeam="Arsenal"
        awayTeam="Chelsea"
        league="Premier League"
        status="live"
        homeScore={1}
        awayScore={1}
      />
    );

    expect(container.firstChild).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('automatically fetches and renders a 3-paragraph summary, turning points, and xG anomalies when match concludes', async () => {
    const fetchSpy = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ...MOCK_SERVER_PAYLOAD,
          model: 'gemini-4-hydrogen',
          generatedAt: '2026-12-01T20:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchSpy as any;

    render(
      <PostMatchGeminiSummary
        matchId="m-ft-ars-che"
        homeTeam="Arsenal"
        awayTeam="Chelsea"
        league="Premier League"
        status="finished"
        homeScore={2}
        awayScore={1}
        homeXg={1.14}
        awayXg={2.08}
      />
    );

    await waitFor(() => {
      expect(screen.getAllByTestId('post-match-paragraph')).toHaveLength(3);
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/post-match-summary');

    expect(screen.getByText(MOCK_SERVER_PAYLOAD.headline)).toBeInTheDocument();
    expect(screen.getByTestId('post-match-turning-points')).toHaveTextContent(
      'Aggressive Midfield Counter-Press Adjustment'
    );
    expect(screen.getByTestId('post-match-xg-anomalies')).toHaveTextContent(
      'Arsenal Clinical Overperformance'
    );
  });

  it('displays honest error state and allows manual retry when server returns error', async () => {
    let callCount = 0;
    const fetchSpy = vi.fn(async () => {
      callCount += 1;
      if (callCount === 1) {
        return new Response(
          JSON.stringify({ error: 'GEMINI_API_KEY is not configured on the server.' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          ...MOCK_SERVER_PAYLOAD,
          model: 'gemini-4-hydrogen',
          generatedAt: '2026-12-01T20:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });
    globalThis.fetch = fetchSpy as any;

    render(
      <PostMatchGeminiSummary
        matchId="m-ft-retry"
        homeTeam="Arsenal"
        awayTeam="Chelsea"
        league="Premier League"
        status="FT"
        homeScore={2}
        awayScore={1}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('post-match-summary-error')).toBeInTheDocument();
    });
    expect(screen.getByText(/GEMINI_API_KEY is not configured/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('post-match-retry-btn'));

    await waitFor(() => {
      expect(screen.getAllByTestId('post-match-paragraph')).toHaveLength(3);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
