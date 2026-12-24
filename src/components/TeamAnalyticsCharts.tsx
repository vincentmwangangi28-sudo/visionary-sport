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

export interface TeamComparisonBarChartProps {
  data: Array<Record<string, string | number>>;
  primaryName: string;
  compareName: string;
}

export const TeamComparisonBarChart: React.FC<TeamComparisonBarChartProps> = ({
  data,
  primaryName,
  compareName,
}) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
      <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#A7B2BE' }} />
      <YAxis tick={{ fontSize: 10, fill: '#A7B2BE' }} />
      <Tooltip
        contentStyle={{
          backgroundColor: '#101820',
          borderColor: 'rgba(255,255,255,0.15)',
          color: '#FFFFFF',
          fontSize: '11px',
        }}
      />
      <Legend wrapperStyle={{ fontSize: '11px', color: '#FFFFFF' }} />
      <Bar dataKey={primaryName} fill="#16C784" radius={[3, 3, 0, 0]} />
      <Bar dataKey={compareName} fill="#F5B942" radius={[3, 3, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);

export interface TeamScoringTrendBarChartProps {
  data: Array<Record<string, string | number>>;
}

export const TeamScoringTrendBarChart: React.FC<TeamScoringTrendBarChartProps> = ({
  data,
}) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
      <XAxis dataKey="fixture" tick={{ fontSize: 10, fill: '#A7B2BE' }} />
      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#A7B2BE' }} />
      <Tooltip
        contentStyle={{
          backgroundColor: '#101820',
          borderColor: 'rgba(255,255,255,0.15)',
          color: '#FFFFFF',
          fontSize: '11px',
        }}
      />
      <Legend wrapperStyle={{ fontSize: '11px' }} />
      <Bar dataKey="goalsScored" name="Goals Scored" fill="#16C784" radius={[3, 3, 0, 0]} />
      <Bar dataKey="goalsConceded" name="Goals Conceded" fill="#F5B942" radius={[3, 3, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);
