import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const PerformancePnLChart: React.FC<{
  data: Array<{ date: string; pnl: number }>;
}> = ({ data }) => (
  <ResponsiveContainer width="100%" height={180}>
    <LineChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
      <YAxis tick={{ fontSize: 11 }} />
      <Tooltip formatter={(v: number) => [`KES ${v}`, 'P&L']} />
      <Line
        type="monotone"
        dataKey="pnl"
        stroke="hsl(var(--primary))"
        strokeWidth={2}
        dot={{ fill: 'hsl(var(--primary))' }}
      />
    </LineChart>
  </ResponsiveContainer>
);

export default PerformancePnLChart;
