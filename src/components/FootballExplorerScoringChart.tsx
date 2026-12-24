import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface FootballExplorerScoringChartProps {
  data: Array<Record<string, string | number | null | undefined>>;
  hasArchivedComparison: boolean;
}

export const FootballExplorerScoringChart: React.FC<FootballExplorerScoringChartProps> = ({
  data,
  hasArchivedComparison,
}) => (
  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis dataKey="team" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <YAxis tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#101820',
            borderColor: 'rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Bar name="2026/27 GF/gm" dataKey="currentGfPerGm" fill="#16C784" radius={[4, 4, 0, 0]} />
        <Bar name="2026/27 GA/gm" dataKey="currentGaPerGm" fill="#64748B" radius={[4, 4, 0, 0]} />
        {hasArchivedComparison && (
          <Bar name="2025/26 GF/gm" dataKey="archivedGfPerGm" fill="#F5B942" radius={[4, 4, 0, 0]} />
        )}
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export default FootballExplorerScoringChart;
