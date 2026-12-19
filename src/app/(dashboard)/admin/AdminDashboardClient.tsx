'use client';

import Link from 'next/link';
import { Users, School, Star, Activity, Trophy } from 'lucide-react';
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
import { PrayerTimesWidget } from '@/components/prayer/PrayerTimesWidget';
import type { LeaderboardEntry, PrayerSchedule } from '@/types/database';

interface AdminDashboardClientProps {
  schedule: PrayerSchedule;
  totalActiveStudents: number;
  totalClasses: number;
  totalSchoolPoints: number;
  participationRate: number;
  reportedTodayCount: number;
  dailyTrend: Array<{ tanggal: string; siswaAktif: number }>;
  gradeChartData: Array<{ tingkat: string; totalSiswa: number; totalPoin: number }>;
  top10: LeaderboardEntry[];
}

export function AdminDashboardClient({
  schedule,
  totalActiveStudents,
  totalClasses,
  totalSchoolPoints,
  participationRate,
  reportedTodayCount,
  dailyTrend,
  gradeChartData,
  top10,
}: AdminDashboardClientProps) {
  return (
    <div className="space-y-5">
      <PrayerTimesWidget initialSchedule={schedule} />

      {/* Stat Cards Sekolah */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-100">Total Siswa Aktif</span>
            <Users className="h-4 w-4 text-blue-200" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{totalActiveStudents}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-purple-600 to-fuchsia-600 p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-purple-100">Total Kelas</span>
            <School className="h-4 w-4 text-purple-200" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{totalClasses}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#065F46] to-[#10B981] p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-100">Total Poin Sekolah</span>
            <Star className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{totalSchoolPoints}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-orange-100">
              Partisipasi Hari Ini
            </span>
            <Activity className="h-4 w-4 text-orange-100" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{participationRate}%</p>
          <p className="mt-0.5 text-[11px] text-orange-100">
            {reportedTodayCount} siswa melapor
          </p>
        </div>
      </div>

      {/* Grafik Tren & Per Angkatan */}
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

      {/* Top 10 Siswa Terbaik */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#D97706]" />
            <h2 className="text-base font-bold text-slate-900">Top 10 Siswa Terbaik</h2>
          </div>
          <Link
            href="/admin/ranking"
            className="text-xs font-bold text-[#065F46] hover:underline"
          >
            Lihat Ranking Lengkap
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-3.5 py-2.5">Rank</th>
                <th className="px-3.5 py-2.5">NIS</th>
                <th className="px-3.5 py-2.5">Nama</th>
                <th className="px-3.5 py-2.5">Kelas</th>
                <th className="px-3.5 py-2.5 text-right">Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {top10.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-slate-500">
                    Belum ada data leaderboard.
                  </td>
                </tr>
              ) : (
                top10.map((item) => (
                  <tr key={item.user_id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2.5 font-extrabold text-[#065F46]">
                      #{item.rank}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-xs text-slate-600">
                      {item.nis_nip ?? '-'}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                      {item.nama_lengkap}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-600">
                      {item.nama_kelas}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-extrabold text-[#065F46]">
                      {item.total_poin}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
