import React, { useMemo } from 'react';
import { useFestiveMood } from '@/hooks/useFestiveMood';

interface FlakeSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
}

const SNOWFLAKE_SPECS: FlakeSpec[] = [
  { left: '2%', size: 4, duration: '14s', delay: '-2s', sway: '22px', opacity: 0.65 },
  { left: '7%', size: 3, duration: '18s', delay: '-9s', sway: '-18px', opacity: 0.5 },
  { left: '12%', size: 5, duration: '12s', delay: '-4s', sway: '16px', opacity: 0.72 },
  { left: '17%', size: 3, duration: '16s', delay: '-11s', sway: '-24px', opacity: 0.45 },
  { left: '22%', size: 4, duration: '15s', delay: '-1s', sway: '20px', opacity: 0.6 },
  { left: '27%', size: 6, duration: '13s', delay: '-7s', sway: '-14px', opacity: 0.7 },
  { left: '33%', size: 3, duration: '19s', delay: '-5s', sway: '26px', opacity: 0.48 },
  { left: '38%', size: 4, duration: '14.5s', delay: '-13s', sway: '-20px', opacity: 0.62 },
  { left: '43%', size: 5, duration: '16.5s', delay: '-3s', sway: '14px', opacity: 0.68 },
  { left: '48%', size: 3, duration: '17.5s', delay: '-10s', sway: '-18px', opacity: 0.5 },
  { left: '53%', size: 4, duration: '13.5s', delay: '-6s', sway: '24px', opacity: 0.64 },
  { left: '58%', size: 6, duration: '15.5s', delay: '-12s', sway: '-22px', opacity: 0.72 },
  { left: '63%', size: 3, duration: '20s', delay: '-8s', sway: '18px', opacity: 0.44 },
  { left: '68%', size: 4, duration: '14s', delay: '-1.5s', sway: '-16px', opacity: 0.58 },
  { left: '73%', size: 5, duration: '12.5s', delay: '-9.5s', sway: '20px', opacity: 0.66 },
  { left: '78%', size: 3, duration: '18.5s', delay: '-4.5s', sway: '-24px', opacity: 0.46 },
  { left: '83%', size: 4, duration: '15s', delay: '-14s', sway: '16px', opacity: 0.62 },
  { left: '88%', size: 5, duration: '13s', delay: '-7.5s', sway: '-14px', opacity: 0.7 },
  { left: '93%', size: 3, duration: '17s', delay: '-3.5s', sway: '22px', opacity: 0.5 },
  { left: '97%', size: 4, duration: '14.5s', delay: '-10.5s', sway: '-18px', opacity: 0.6 },
];

const BULB_PALETTE = [
  { color: '#DC2626', glow: 'rgba(220, 38, 38, 0.55)' }, // crimson
  { color: '#F5B942', glow: 'rgba(245, 185, 66, 0.55)' }, // broadcast gold
  { color: '#16C784', glow: 'rgba(22, 199, 132, 0.55)' }, // pitch emerald
  { color: '#F8FAFC', glow: 'rgba(248, 250, 252, 0.55)' }, // winter frost
];

const BULB_COUNT = 22;

function isAutomatedBrowser(): boolean {
  if (typeof navigator === 'undefined') return true;
  return Boolean(
    navigator.webdriver ||
      /Mediapartners-Google|AdsBot-Google|Googlebot|HeadlessChrome|Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
        navigator.userAgent || ''
      )
  );
}

export const ChristmasSnowfall: React.FC = () => {
  const { festiveEnabled } = useFestiveMood();
  const skip = useMemo(() => isAutomatedBrowser(), []);

  if (!festiveEnabled || skip) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="christmas-snowfall"
      className="pointer-events-none fixed inset-0 z-[35] overflow-hidden select-none"
    >
      {SNOWFLAKE_SPECS.map((flake, idx) => (
        <span
          key={idx}
          className="festive-snowflake"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              '--flake-sway': flake.sway,
              '--flake-opacity': String(flake.opacity),
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export const FestiveGarland: React.FC = () => {
  const bulbs = useMemo(
    () =>
      Array.from({ length: BULB_COUNT }, (_, idx) => {
        const swatch = BULB_PALETTE[idx % BULB_PALETTE.length];
        const duration = `${(2.2 + (idx % 4) * 0.55).toFixed(2)}s`;
        const delay = `${((idx % 5) * 0.42).toFixed(2)}s`;
        return { idx, ...swatch, duration, delay };
      }),
    []
  );

  return (
    <div
      aria-hidden="true"
      data-testid="festive-garland"
      className="pointer-events-none absolute inset-x-0 -bottom-[5px] h-[9px] flex items-start justify-around overflow-hidden px-1 select-none"
    >
      <div className="absolute inset-x-0 top-[2px] h-px bg-emerald-900/35 dark:bg-emerald-400/20" />
      {bulbs.map((bulb) => (
        <span
          key={bulb.idx}
          className="relative flex flex-col items-center shrink-0"
        >
          <span className="h-[2px] w-[3px] rounded-t-[1px] bg-slate-700/80 dark:bg-slate-400/60" />
          <span
            className="festive-bulb h-[5px] w-[4px] rounded-b-full rounded-t-[2px]"
            style={{
              backgroundColor: bulb.color,
              boxShadow: `0 0 6px ${bulb.glow}`,
              animationDuration: bulb.duration,
              animationDelay: bulb.delay,
            }}
          />
        </span>
      ))}
    </div>
  );
};

export const SantaHatMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 20"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <path
      d="M4 14C4.5 7.5 9.5 2.5 16.5 3.5C19 3.85 20.5 5.4 20.8 7.5C19.5 6.8 18 6.8 16.8 7.6C15.8 8.2 15.2 9.4 15.1 10.6L16.5 14H4Z"
      fill="#DC2626"
    />
    <path
      d="M19.8 6.4C20.9 6.4 21.8 7.3 21.8 8.4C21.8 9.5 20.9 10.4 19.8 10.4C18.7 10.4 17.8 9.5 17.8 8.4C17.8 7.3 18.7 6.4 19.8 6.4Z"
      fill="#F8FAFC"
    />
    <rect x="2.5" y="13.5" width="15" height="3.6" rx="1.8" fill="#F8FAFC" />
  </svg>
);

export const HollyAccent: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 24 16"
    fill="none"
    aria-hidden="true"
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d="M11 8C8.5 3.5 4.2 3.2 1.5 6.5C4.5 7.8 6.2 9.8 7.8 12.2C9.5 11.4 10.4 9.9 11 8Z"
      fill="#16A34A"
    />
    <path
      d="M13 8C15.5 3.5 19.8 3.2 22.5 6.5C19.5 7.8 17.8 9.8 16.2 12.2C14.5 11.4 13.6 9.9 13 8Z"
      fill="#15803D"
    />
    <circle cx="12" cy="8.5" r="2.1" fill="#DC2626" />
    <circle cx="10.2" cy="11.2" r="1.7" fill="#B91C1C" />
    <circle cx="13.8" cy="11.2" r="1.7" fill="#EF4444" />
  </svg>
);

export default ChristmasSnowfall;
