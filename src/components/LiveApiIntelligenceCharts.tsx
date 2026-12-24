import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const MomentumProbabilityAreaChart: React.FC<{
  data: Array<Record<string, string | number>>;
  homeTeam: string;
  awayTeam: string;
}> = ({ data, homeTeam, awayTeam }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
      <XAxis dataKey="minute" tick={{ fontSize: 11 }} />
      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
      <Tooltip />
      <Area
        type="monotone"
        dataKey="homeWinPct"
        name={`${homeTeam} Win %`}
        stroke="#10b981"
        fill="#10b981"
        fillOpacity={0.2}
        strokeWidth={2}
      />
      <Area
        type="monotone"
        dataKey="drawPct"
        name="Draw %"
        stroke="#f59e0b"
        fill="#f59e0b"
        fillOpacity={0.12}
        strokeWidth={1.5}
      />
      <Area
        type="monotone"
        dataKey="awayWinPct"
        name={`${awayTeam} Win %`}
        stroke="#0ea5e9"
        fill="#0ea5e9"
        fillOpacity={0.18}
        strokeWidth={2}
      />
    </AreaChart>
  </ResponsiveContainer>
);

export const CumulativeXgAreaChart: React.FC<{
  data: Array<Record<string, string | number>>;
  homeTeam: string;
  awayTeam: string;
}> = ({ data, homeTeam, awayTeam }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
      <YAxis tick={{ fontSize: 11 }} />
      <Tooltip />
      <Area
        type="stepAfter"
        dataKey="homeXg"
        name={`${homeTeam} Cumulative xG`}
        stroke="#10b981"
        fill="#10b981"
        fillOpacity={0.18}
        strokeWidth={2.25}
      />
      <Area
        type="stepAfter"
        dataKey="awayXg"
        name={`${awayTeam} Cumulative xG`}
        stroke="#0ea5e9"
        fill="#0ea5e9"
        fillOpacity={0.14}
        strokeWidth={2}
      />
    </AreaChart>
  </ResponsiveContainer>
);

export const BacktestEquityCurveChart: React.FC<{
  data: Array<Record<string, string | number>>;
}> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
      <YAxis tick={{ fontSize: 11 }} />
      <Tooltip />
      <Area
        type="monotone"
        dataKey="cumulativeUnits"
        name="Net Units"
        stroke="#10b981"
        fill="#10b981"
        fillOpacity={0.18}
        strokeWidth={2.25}
      />
    </AreaChart>
  </ResponsiveContainer>
);
