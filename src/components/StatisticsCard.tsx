import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

export interface StatisticsCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: 'emerald' | 'gold' | 'neutral' | 'sky';
  className?: string;
}

export const StatisticsCard: React.FC<StatisticsCardProps> = ({
  label,
  value,
  sublabel,
  accent = 'neutral',
  className = '',
}) => {
  const valueClass =
    accent === 'emerald'
      ? 'text-[#16C784]'
      : accent === 'gold'
      ? 'text-[#F5B942]'
      : accent === 'sky'
      ? 'text-sky-400'
      : 'text-foreground';

  return (
    <Card className={`border-border/80 bg-card ${className}`}>
      <CardContent className="p-3.5 sm:p-4 space-y-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
          {label}
        </span>
        <span className={`text-xl font-black font-mono tabular-nums block ${valueClass}`}>
          {value}
        </span>
        {sublabel && (
          <span className="text-[11px] text-muted-foreground block truncate">{sublabel}</span>
        )}
      </CardContent>
    </Card>
  );
};

export default StatisticsCard;
