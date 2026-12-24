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

export interface MatchCentreComparisonChartProps {
  data: Array<Record<string, string | number>>;
  homeTeam: string;
  awayTeam: string;
}

export const MatchCentreComparisonChart: React.FC<MatchCentreComparisonChartProps> = ({
  data,
  homeTeam,
  awayTeam,
}) => (
  <div className="h-64 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <YAxis tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#141E27',
            borderColor: '#334155',
            color: '#FFFFFF',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px', color: '#FFFFFF' }} />
        <Bar dataKey={homeTeam} fill="#16C784" radius={[4, 4, 0, 0]} />
        <Bar dataKey={awayTeam} fill="#F5B942" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export default MatchCentreComparisonChart;
