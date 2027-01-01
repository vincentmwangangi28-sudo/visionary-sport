import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Calculator, Layers, Sparkles } from 'lucide-react';
import { getAdSenseConfig, subscribeAdSenseConfig, type AdSenseConfig } from '@/services/adsenseService';

export type PartnerContext = 'calculator' | 'jackpot' | 'converter' | 'analytics';

const PARTNER_CONTENT: Record<
  PartnerContext,
  { badge: string; title: string; description: string; ctaLabel: string; ctaPath: string; secondaryLabel: string; secondaryPath: string; icon: React.ReactNode }
> = {
  calculator: {
    badge: 'Pro Modeling Suite',
    title: 'Turn Fair Odds Into Actionable Daily Edges',
    description: 'Pair this calculator with live model calibration logs, Brier scores, and Expected Goals (xG) methodology across 115+ leagues.',
    ctaLabel: 'Calibration & ROI',
    ctaPath: '/model-transparency',
    secondaryLabel: 'xG Methodology',
    secondaryPath: '/methodology',
    icon: <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  jackpot: {
    badge: 'Matchday Tools',
    title: 'Pair Multi-Game Research With Form Streaks',
    description: 'Cross-check long scoring, win, and clean-sheet runs before finalizing multi-fixture selections and daily alert digests.',
    ctaLabel: 'Form Streaks Radar',
    ctaPath: '/streaks',
    secondaryLabel: 'Alert Digest',
    secondaryPath: '/alert-center',
    icon: <Layers className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  converter: {
    badge: 'Cross-Market Hub',
    title: 'Compare Head-to-Head Stats Before Any Slip',
    description: 'Inspect side-by-side xG differentials, recent form splits, and live match centre projections before locking any fixture.',
    ctaLabel: 'Match Centre',
    ctaPath: '/match-centre',
    secondaryLabel: 'H2H Compare',
    secondaryPath: '/h2h',
    icon: <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
  analytics: {
    badge: 'Quantitative Research',
    title: 'Go Deeper With Live xG & Poisson Simulations',
    description: 'Inspect rolling Expected Goals (xG), Expected Points (xPTS) justice tables, and 6×6 exact-score probability matrices.',
    ctaLabel: 'Poisson Simulator',
    ctaPath: '/poisson-calculator',
    secondaryLabel: 'xPTS Standings',
    secondaryPath: '/xpts-standings',
    icon: <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />,
  },
};

export const ContextualPartnerCard: React.FC<{
  context: PartnerContext;
  className?: string;
}> = ({ context, className = '' }) => {
  const [cfg, setCfg] = useState<AdSenseConfig>(getAdSenseConfig);
  useEffect(() => subscribeAdSenseConfig(setCfg), []);
  if (!cfg.sponsorFallbackEnabled) return null;
  const item = PARTNER_CONTENT[context];

  return (
    <aside
      aria-label="Related analytics tools"
      className={`rounded-xl border border-primary/25 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="space-y-1 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-primary">
          {item.icon}
          <span>{item.badge}</span>
        </div>
        <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Link
          to={item.ctaPath}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity"
        >
          <span>{item.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          to={item.secondaryPath}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition-colors"
        >
          <span>{item.secondaryLabel}</span>
        </Link>
      </div>
    </aside>
  );
};

export default ContextualPartnerCard;
