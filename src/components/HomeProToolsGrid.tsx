import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Brain,
  Crosshair,
  Film,
  Globe,
  LineChart,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Users,
} from 'lucide-react';
import { AdBannerCardFooter } from '@/components/AdBanner';

type ToolCategory = 'core' | 'analytics' | 'research' | 'all';

interface IntelligenceModule {
  to: string;
  title: string;
  tag: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  category: Exclude<ToolCategory, 'all'>;
}

const INTELLIGENCE_MODULES: IntelligenceModule[] = [
  {
    to: '/match-centre',
    title: 'Match Intelligence Centre',
    tag: 'xG & Form',
    desc: 'Deep match analysis combining team form, Expected Goals (xG), head-to-head history, and plain-language explanations.',
    icon: BarChart3,
    category: 'core',
  },
  {
    to: '/teams',
    title: 'Team Intelligence Profiles',
    tag: 'Club Comparison',
    desc: 'Searchable club profiles with league position, home/away splits, defensive metrics, and side-by-side charts.',
    icon: ShieldCheck,
    category: 'core',
  },
  {
    to: '/player-centre',
    title: 'Player Intelligence Centre',
    tag: 'Verified Telemetry',
    desc: 'Inspect appearances, goals, assists, xG/xA, shots per 90, and verified player-to-player statistical comparisons.',
    icon: Users,
    category: 'core',
  },
  {
    to: '/football-explorer',
    title: 'Global Football Data Explorer',
    tag: 'Leagues & KPL',
    desc: 'Filter international competitions, African leagues, and the Kenyan Premier League by scoring trends and table metrics.',
    icon: Globe,
    category: 'core',
  },
  {
    to: '/live',
    title: 'Live Football Centre',
    tag: 'Real-Time',
    desc: 'Follow live matches, upcoming schedules, and completed results with competition filters and verified score feeds.',
    icon: Radio,
    category: 'analytics',
  },
  {
    to: '/xpts-standings',
    title: 'Expected Points (xPTS) Tables',
    tag: 'League Justice',
    desc: 'Spot clubs overperforming or underperforming league standings based on underlying shot quality.',
    icon: LineChart,
    category: 'analytics',
  },
  {
    to: '/pitch-telemetry',
    title: 'Pitch Shot Map & xT Matrix',
    tag: '12-Zone xT',
    desc: 'Explore shot locations, expected threat progression zones, and territorial attacking patterns.',
    icon: Crosshair,
    category: 'analytics',
  },
  {
    to: '/h2h',
    title: 'Head-to-Head Matchup Hub',
    tag: 'Historical H2H',
    desc: 'Compare recent club meetings, goal differentials, and balanced Bivariate Poisson score distributions.',
    icon: Activity,
    category: 'analytics',
  },
  {
    to: '/football-assistant',
    title: 'AI Football Research Analyst',
    tag: 'Educational AI',
    desc: 'Ask data-grounded football questions about team form, xG variance, tactical profiles, and league statistics.',
    icon: Brain,
    category: 'research',
  },
  {
    to: '/beyond-the-scoreline',
    title: 'Beyond the Scoreline Series',
    tag: 'Video & Guides',
    desc: 'Watch educational episodes breaking down Expected Goals, shot quality, form vs reputation, and tactical matchups.',
    icon: Film,
    category: 'research',
  },
  {
    to: '/model-transparency',
    title: 'Model Transparency & Calibration',
    tag: 'Open Audit',
    desc: 'Review Brier scores, calibration curves, data coverage boundaries, and honest statistical uncertainty notes.',
    icon: SlidersHorizontal,
    category: 'research',
  },
  {
    to: '/methodology',
    title: 'Statistical & xG Methodology',
    tag: 'Poisson Engine',
    desc: 'Understand how Dixon-Coles Bivariate Poisson distributions and rolling xG profiles are computed.',
    icon: Trophy,
    category: 'research',
  },
];

const CATEGORY_TABS: Array<{ id: ToolCategory; label: string }> = [
  { id: 'core', label: `Core Intelligence (${INTELLIGENCE_MODULES.filter((t) => t.category === 'core').length})` },
  { id: 'analytics', label: `Data & Telemetry (${INTELLIGENCE_MODULES.filter((t) => t.category === 'analytics').length})` },
  { id: 'research', label: `Research & Education (${INTELLIGENCE_MODULES.filter((t) => t.category === 'research').length})` },
  { id: 'all', label: `All Modules (${INTELLIGENCE_MODULES.length})` },
];

export const HomeProToolsGrid: React.FC = () => {
  const [category, setCategory] = useState<ToolCategory>('core');

  const visibleModules = useMemo(() => {
    if (category === 'all') return INTELLIGENCE_MODULES;
    return INTELLIGENCE_MODULES.filter((tool) => tool.category === category);
  }, [category]);

  return (
    <section
      aria-label="PredictPro Football Intelligence Suite"
      className="cv-auto container mx-auto max-w-7xl px-4 sm:px-6 py-8 border-t border-border/60"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-primary">
            Football Research &amp; Educational Suite
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
            Featured Football Intelligence Modules
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Filter intelligence modules by category"
            className="flex items-center gap-1 p-1 rounded-lg bg-muted/70 overflow-x-auto no-scrollbar max-w-full"
          >
            {CATEGORY_TABS.map((tab) => {
              const isSelected = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setCategory(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden">
        {visibleModules.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={`${tool.to}-${tool.title}`}
              to={tool.to}
              className="group bg-card p-3.5 hover:bg-muted/35 transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                    <h3 className="text-[13px] font-bold text-foreground group-hover:text-primary transition-colors truncate">
                      {tool.title}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                  {tool.desc}
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="font-mono text-muted-foreground">{tool.tag}</span>
                <span className="font-semibold text-primary inline-flex items-center gap-1">
                  Open <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <AdBannerCardFooter className="mt-6 rounded-xl border border-border" />
    </section>
  );
};

export default HomeProToolsGrid;
