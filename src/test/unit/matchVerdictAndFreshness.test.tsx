import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { getKickoffFreshness } from '@/utils/kickoffFreshness';
import { MatchVerdictCard } from '@/components/MatchVerdictCard';

describe('Kickoff Freshness & Match Verdict Card', () => {
  it('classifies live, starting soon, upcoming, and completed matches accurately', () => {
    const now = Date.UTC(2026, 11, 24, 15, 0, 0);

    const live = getKickoffFreshness(new Date(now - 30 * 60_000).toISOString(), 'live', 'live-feed', now);
    expect(live.label).toBe('Live now');
    expect(live.tone).toBe('live');
    expect(live.isFallbackModel).toBe(false);

    const soon = getKickoffFreshness(new Date(now + 45 * 60_000).toISOString(), 'scheduled', 'live-feed', now);
    expect(soon.label).toBe('Starts in 45m');
    expect(soon.tone).toBe('soon');

    const upcomingHours = getKickoffFreshness(new Date(now + 3 * 3_600_000).toISOString(), 'pending', 'predictpro-statistical-v2', now);
    expect(upcomingHours.label).toBe('Starts in 3h');
    expect(upcomingHours.tone).toBe('soon');
    expect(upcomingHours.isFallbackModel).toBe(true);

    const finished = getKickoffFreshness(new Date(now - 5 * 3_600_000).toISOString(), 'finished', 'live-feed', now);
    expect(finished.label).toBe('Full time');
    expect(finished.tone).toBe('done');
  });

  it('renders MatchVerdictCard with pick, xG, goal signals, 1X2 odds, freshness badge, and tab jumps', () => {
    const onJumpToTab = vi.fn();
    render(
      <MatchVerdictCard
        homeTeam="Arsenal"
        awayTeam="Chelsea"
        outcome="Home Win"
        confidence={74}
        homeXg={1.85}
        awayXg={1.02}
        over25Pct={56}
        bttsPct={54}
        homeOdds={1.78}
        drawOdds={3.65}
        awayOdds={4.4}
        matchDate={new Date(Date.now() + 90 * 60_000).toISOString()}
        status="scheduled"
        aiModel="live-model-v3"
        formatOdds={(n) => n.toFixed(2)}
        onJumpToTab={onJumpToTab}
      />
    );

    expect(screen.getByTestId('match-verdict-card')).toBeInTheDocument();
    expect(screen.getByTestId('match-freshness-badge')).toBeInTheDocument();
    expect(screen.getByText('Home Win')).toBeInTheDocument();
    expect(screen.getByText('74%')).toBeInTheDocument();
    expect(screen.getByText('1.85 – 1.02')).toBeInTheDocument();
    expect(screen.getByText('1.78')).toBeInTheDocument();
    expect(screen.getByText('Live match feed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Head-to-Head/i }));
    expect(onJumpToTab).toHaveBeenCalledWith('h2h');
  });
});
