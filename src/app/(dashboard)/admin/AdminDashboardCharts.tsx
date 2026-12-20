'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

interface AdminDashboardChartsProps {
  dailyTrend: Array<{ tanggal: string; siswaAktif: number }>;
  gradeChartData: Array<{ tingkat: string; totalSiswa: number; totalPoin: number }>;
}

export function AdminDashboardCharts({
  dailyTrend,
  gradeChartData,
}: AdminDashboardChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-3 text-base font-bold text-slate-900">
          Tren Keaktifan Harian (7 Hari Terakhir)
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyTrend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="tanggal" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip formatter={(val) => [`${String(val ?? 0)} siswa`, 'Melapor']} />
              <Area
                type="monotone"
                dataKey="siswaAktif"
                stroke="#065F46"
                fill="#10B981"
                fillOpacity={0.25}
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-3 text-base font-bold text-slate-900">
          Total Poin Per Angkatan
        </h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={gradeChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="tingkat" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip formatter={(val) => [`${String(val ?? 0)} poin`, 'Total Poin']} />
              <Bar dataKey="totalPoin" fill="#D97706" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
