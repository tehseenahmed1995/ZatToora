'use client';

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

/** Chart numeric axes stay left-to-right while labels are localized
 * (blueprint section 14: tables and charts rule). */
export default function MonthlyChart({
  data,
  labels,
}: {
  data: Array<{ label: string; billed: string; collected: string }>;
  labels: { billed: string; collected: string };
}) {
  return (
    <div dir="ltr" className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} width={90} />
          <Tooltip />
          <Legend />
          <Bar dataKey="billed" name={labels.billed} fill="#0f766e" radius={[4, 4, 0, 0]} />
          <Bar dataKey="collected" name={labels.collected} fill="#38bdf8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
