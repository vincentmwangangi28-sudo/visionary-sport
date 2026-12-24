import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const CalibrationReliabilityChart: React.FC<{
  data: Array<{ binLabel: string; expectedPct: number; observedPct: number }>;
}> = ({ data }) => (
  <div className="h-64 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={data}
        margin={{ top: 10, right: 18, left: -10, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
        <XAxis dataKey="binLabel" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#A7B2BE' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#101820',
            borderColor: 'rgba(255,255,255,0.15)',
            color: '#FFFFFF',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <ReferenceLine y={50} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
        <Line
          type="monotone"
          dataKey="expectedPct"
          name="Model Expected %"
          stroke="#F5B942"
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="observedPct"
          name="Observed Outcome %"
          stroke="#16C784"
          strokeWidth={2.5}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export default CalibrationReliabilityChart;
