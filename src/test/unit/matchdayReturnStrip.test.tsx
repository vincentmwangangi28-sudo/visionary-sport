import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MatchdayReturnStrip } from '@/components/MatchdayReturnStrip';
import { recordDailyVisit, recordLastViewedMatch } from '@/hooks/useDailyVisitStreak';

describe('MatchdayReturnStrip & useDailyVisitStreak', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('tracks real consecutive calendar-day visit streaks', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
      yesterday.getDate()
    ).padStart(2, '0')}`;

    window.localStorage.setItem(
      'predictpro_visit_streak_v1',
      JSON.stringify({ lastDate: yKey, currentStreak: 3, bestStreak: 5, totalVisitsDays: 8 })
    );

    const next = recordDailyVisit();
    expect(next.currentStreak).toBe(4);
    expect(next.bestStreak).toBe(5);
    expect(next.totalVisitsDays).toBe(9);
  });

  it('renders streak and resume link for last viewed match', () => {
    recordLastViewedMatch({
      slug: 'arsenal-vs-chelsea',
      label: 'Arsenal vs Chelsea',
      league: 'Premier League',
    });

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
      yesterday.getDate()
    ).padStart(2, '0')}`;

    window.localStorage.setItem(
      'predictpro_visit_streak_v1',
      JSON.stringify({ lastDate: yKey, currentStreak: 2, bestStreak: 2, totalVisitsDays: 2 })
    );

    render(
      <MemoryRouter>
        <MatchdayReturnStrip />
      </MemoryRouter>
    );

    expect(screen.getByText(/3-day matchday streak/i)).toBeInTheDocument();
    const resumeLink = screen.getByRole('link', { name: /Resume: Arsenal vs Chelsea/i });
    expect(resumeLink).toHaveAttribute('href', '/predict/arsenal-vs-chelsea');
  });
});
