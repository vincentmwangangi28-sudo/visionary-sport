import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act, renderHook } from '@testing-library/react';
import { isFestiveSeason, useFestiveMood } from '@/hooks/useFestiveMood';
import {
  ChristmasSnowfall,
  FestiveGarland,
  SantaHatMark,
  HollyAccent,
} from '@/components/ChristmasAtmosphere';

describe('festive mood & Christmas atmosphere', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('detects the festive season from December 1 through January 6', () => {
    expect(isFestiveSeason(new Date('2026-12-01T12:00:00Z'))).toBe(true);
    expect(isFestiveSeason(new Date('2026-12-25T12:00:00Z'))).toBe(true);
    expect(isFestiveSeason(new Date('2027-01-06T12:00:00Z'))).toBe(true);
    expect(isFestiveSeason(new Date('2026-11-30T12:00:00Z'))).toBe(false);
    expect(isFestiveSeason(new Date('2027-01-07T12:00:00Z'))).toBe(false);
    expect(isFestiveSeason(new Date('2026-07-15T12:00:00Z'))).toBe(false);
  });

  it('persists and syncs festive mood toggles across hook instances', () => {
    const first = renderHook(() => useFestiveMood());
    const second = renderHook(() => useFestiveMood());

    act(() => {
      first.result.current.setFestiveEnabled(false);
    });
    expect(first.result.current.festiveEnabled).toBe(false);
    expect(second.result.current.festiveEnabled).toBe(false);
    expect(window.localStorage.getItem('predictpro_festive_mood')).toBe('off');

    act(() => {
      second.result.current.toggleFestiveMood();
    });
    expect(first.result.current.festiveEnabled).toBe(true);
    expect(second.result.current.festiveEnabled).toBe(true);
    expect(window.localStorage.getItem('predictpro_festive_mood')).toBe('on');
  });

  it('renders snowfall only when festive mode is enabled', () => {
    window.localStorage.setItem('predictpro_festive_mood', 'on');
    const { rerender } = render(<ChristmasSnowfall />);
    expect(screen.getByTestId('christmas-snowfall')).toBeInTheDocument();

    window.localStorage.setItem('predictpro_festive_mood', 'off');
    act(() => {
      window.dispatchEvent(new CustomEvent('predictpro:festive-mood-changed'));
    });
    rerender(<ChristmasSnowfall />);
    expect(screen.queryByTestId('christmas-snowfall')).not.toBeInTheDocument();
  });

  it('renders accessible decorative festive garland, Santa hat, and holly SVGs', () => {
    const { container } = render(
      <div>
        <FestiveGarland />
        <SantaHatMark />
        <HollyAccent />
      </div>
    );
    expect(screen.getByTestId('festive-garland')).toHaveAttribute('aria-hidden', 'true');
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(2);
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
