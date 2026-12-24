import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COLORS = [
  '#6d28d9',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#84cc16',
];

export const CompetitionVolumeBarChart: React.FC<{
  data: Array<{ league: string; count: number; avgConf: number }>;
}> = ({ data }) => (
  <ResponsiveContainer width="100%" height={250}>
    <BarChart data={data} layout="vertical">
      <XAxis type="number" tick={{ fontSize: 10 }} />
      <YAxis type="category" dataKey="league" tick={{ fontSize: 10 }} width={90} />
      <Tooltip formatter={(v: number) => [v, 'Fixtures']} />
      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
    </BarChart>
  </ResponsiveContainer>
);

export const OutcomeDistributionPieChart: React.FC<{
  data: Array<{ name: string; value: number }>;
}> = ({ data }) => (
  <ResponsiveContainer width="100%" height={250}>
    <PieChart>
      <Pie
        data={data}
        dataKey="value"
        nameKey="name"
        cx="50%"
        cy="50%"
        outerRadius={90}
        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        labelLine={false}
      >
        {data.map((_, i) => (
          <Cell key={i} fill={COLORS[i % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip />
    </PieChart>
  </ResponsiveContainer>
);

export const ConfidenceDistributionBarChart: React.FC<{
  data: Array<{ range: string; count: number }>;
}> = ({ data }) => (
  <ResponsiveContainer width="100%" height={200}>
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
      <XAxis dataKey="range" tick={{ fontSize: 11 }} />
      <YAxis tick={{ fontSize: 11 }} />
      <Tooltip formatter={(v: number) => [v, 'Fixtures']} />
      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);
