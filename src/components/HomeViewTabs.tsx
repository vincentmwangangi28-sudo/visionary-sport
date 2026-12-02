import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Zap, Layers, Newspaper, Archive, LayoutList, Activity } from 'lucide-react';

export type HomeViewMode = 'predictions' | 'live' | 'slips' | 'api_suite' | 'news' | 'archive' | 'all';

interface HomeViewTabsProps {
  activeMode: HomeViewMode;
  onModeChange: (mode: HomeViewMode) => void;
  matchesCount?: number;
  liveCount?: number;
}

export const HomeViewTabs: React.FC<HomeViewTabsProps> = ({
  activeMode,
  onModeChange,
}) => {
  const tabs: Array<{
    id: HomeViewMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'predictions', label: 'Fixtures & Odds', icon: Trophy },
    { id: 'api_suite', label: 'Props & Telemetry', icon: Activity },
    { id: 'live', label: 'In-Play & TV', icon: Zap },
    { id: 'slips', label: 'Acca Builder', icon: Layers },
    { id: 'news', label: 'Lineups & News', icon: Newspaper },
    { id: 'archive', label: 'Results', icon: Archive },
    { id: 'all', label: 'All Views', icon: LayoutList },
  ];

  return (
    <div className="container mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between gap-4">
      <div
        className="flex items-center gap-1 overflow-x-auto no-scrollbar"
        role="tablist"
        aria-label="Workspace view modes"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeMode === tab.id;

          return (
            <button
              key={tab.id}
              id={`home-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="main-content"
              aria-label={`View ${tab.label}`}
              onClick={() => onModeChange(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-all border-b-2 shrink-0 select-none cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${
                isActive
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Quiet right-edge utility links (replaces redundant standalone quick-strip row) */}
      <div className="hidden xl:flex items-center gap-3 text-xs text-muted-foreground shrink-0">
        <Link to="/jackpot-predictions" className="hover:text-foreground transition-colors whitespace-nowrap font-medium">
          Jackpot Hub
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/pick-em-challenge" className="hover:text-foreground transition-colors whitespace-nowrap font-medium">
          Pick&apos;em
        </Link>
        <span aria-hidden="true">·</span>
        <div className="flex items-center gap-1 font-mono text-[11px]" aria-label="Language switcher">
          <Link to="/?lang=en" className="px-1 py-0.5 rounded hover:bg-muted text-foreground font-semibold">EN</Link>
          <Link to="/?lang=sw" className="px-1 py-0.5 rounded hover:bg-muted hover:text-foreground">SW</Link>
          <Link to="/?lang=fr" className="px-1 py-0.5 rounded hover:bg-muted hover:text-foreground">FR</Link>
          <Link to="/?lang=pt" className="px-1 py-0.5 rounded hover:bg-muted hover:text-foreground">PT</Link>
        </div>
      </div>
    </div>
  );
};
