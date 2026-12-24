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

export interface PlayerFormRatingChartProps {
  data: Array<Record<string, string | number>>;
}

export const PlayerFormRatingChart: React.FC<PlayerFormRatingChartProps> = ({ data }) => (
  <div className="h-44 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis dataKey="match" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <YAxis domain={[5, 10]} tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#101820',
            borderColor: 'rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            fontSize: '11px',
          }}
        />
        <Line
          type="monotone"
          dataKey="rating"
          stroke="#16C784"
          strokeWidth={2.5}
          dot={{ r: 4, fill: '#16C784' }}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export default PlayerFormRatingChart;
