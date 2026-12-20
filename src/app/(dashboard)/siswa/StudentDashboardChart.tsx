'use client';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface IbadahChartPoint {
  id: string;
  name: string;
  shortName: string;
  count: number;
  todayDone: boolean;
  todayUdzur: boolean;
}

export function StudentDashboardChart({
  data,
}: {
  data: IbadahChartPoint[];
}) {
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="shortName"
            tick={{ fontSize: 10, fill: '#475569' }}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={54}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip
            formatter={(value) => [`${String(value ?? 0)} kali`, 'Tercatat']}
            labelFormatter={(label) => String(label)}
          />
          <Bar dataKey="count" fill="#10B981" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
