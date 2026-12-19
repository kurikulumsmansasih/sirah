'use client';

import Link from 'next/link';
import {
  Flame,
  Award,
  Star,
  CalendarCheck,
  BookMarked,
  Trophy,
  MoonStar,
  ArrowRight,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { PrayerTimesWidget } from '@/components/prayer/PrayerTimesWidget';
import { AnnouncementBox } from '@/components/announcements/AnnouncementBox';
import { useEmbedMode } from '@/hooks/use-embed-mode';
import { cn } from '@/lib/utils/cn';
import type { BadgeItem } from '@/lib/gamification/streak-badges';
import type { PengumumanRow, PrayerSchedule } from '@/types/database';

interface IbadahChartPoint {
  id: string;
  name: string;
  shortName: string;
  count: number;
  todayDone: boolean;
  todayUdzur: boolean;
}

interface StudentDashboardClientProps {
  schedule: PrayerSchedule;
  totalPoin: number;
  activeDaysCount: number;
  kultumCount: number;
  classRank: number | null;
  ramadhanDay: number;
  streak: number;
  badges: BadgeItem[];
  ibadahSummaryChart: IbadahChartPoint[];
  announcements: PengumumanRow[];
  todayWib: string;
}

export function StudentDashboardClient({
  schedule,
  totalPoin,
  activeDaysCount,
  kultumCount,
  classRank,
  ramadhanDay,
  streak,
  badges,
  ibadahSummaryChart,
  announcements,
}: StudentDashboardClientProps) {
  const { isEmbedded } = useEmbedMode();
  const q = isEmbedded ? '?embed=1' : '';
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const ramadhanPercent = Math.min(100, Math.round((ramadhanDay / 30) * 100));

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Jadwal Sholat + Countdown */}
      <PrayerTimesWidget initialSchedule={schedule} />

      {/* Ibadah Streak & Koleksi Badge */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-5 text-white shadow-md shadow-orange-500/20 lg:col-span-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-orange-100 uppercase">
                Ibadah Streak
              </p>
              <p className="mt-2 text-4xl font-extrabold tracking-tight">
                {streak} <span className="text-xl font-semibold">Hari</span>
              </p>
              <p className="mt-1.5 text-xs text-orange-50">
                {streak > 0
                  ? 'MasyaAllah, pertahankan konsistensi ibadahmu setiap hari!'
                  : 'Ayo mulai checklist hari ini untuk membangun streak pertamamu!'}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <Flame className="h-7 w-7 text-amber-200" />
            </div>
          </div>

          <Link
            href={`/siswa/checklist${q}`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/30"
          >
            <span>Isi Checklist Hari Ini</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#D97706]" />
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Koleksi Badge
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
              {unlockedCount}/{badges.length} Terkumpul
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={cn(
                  'rounded-xl border p-2.5 transition',
                  badge.unlocked
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-slate-100 bg-slate-50/70 opacity-75'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      'text-xs font-bold',
                      badge.unlocked ? 'text-[#065F46]' : 'text-slate-600'
                    )}
                  >
                    {badge.title}
                  </span>
                  {badge.unlocked ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                </div>
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  {badge.progressText}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#065F46] to-[#10B981] p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-100">Total Poin</span>
            <Star className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{totalPoin}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-100">Hari Aktif</span>
            <CalendarCheck className="h-4 w-4 text-blue-200" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{activeDaysCount}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-purple-600 to-fuchsia-600 p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-purple-100">Jurnal Kultum</span>
            <BookMarked className="h-4 w-4 text-purple-200" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{kultumCount}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-4 text-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-100">Peringkat Kelas</span>
            <Trophy className="h-4 w-4 text-amber-200" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">
            {classRank ? `#${classRank}` : '#-'}
          </p>
        </div>
      </div>

      {/* Grafik Ibadah & Progres Ramadhan Hari ke-X */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-7">
          <h2 className="mb-3 text-sm font-bold text-slate-900 sm:text-base">
            Grafik Keaktifan Per Ibadah
          </h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ibadahSummaryChart}
                margin={{ top: 8, right: 8, left: -20, bottom: 20 }}
              >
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
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#065F46] sm:text-base">
              {ramadhanDay > 0
                ? `Ramadhan Hari ke-${ramadhanDay}`
                : 'Menyambut Bulan Ramadhan'}
            </h2>
            <span className="text-xs font-extrabold text-[#10B981]">
              {ramadhanPercent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#065F46] to-[#10B981] transition-all"
              style={{ width: `${ramadhanPercent}%` }}
            />
          </div>

          <p className="mt-4 mb-2 text-xs font-semibold text-slate-500">
            Status Checklist Hari Ini
          </p>
          <div className="grid grid-cols-3 gap-2">
            {ibadahSummaryChart.slice(0, 9).map((item) => (
              <div
                key={item.id}
                className={cn(
                  'rounded-xl border p-2 text-center',
                  item.todayDone
                    ? 'border-emerald-200 bg-emerald-50 text-[#065F46]'
                    : item.todayUdzur
                    ? 'border-sky-200 bg-sky-50 text-sky-700'
                    : 'border-slate-100 bg-slate-50 text-slate-500'
                )}
              >
                <p className="text-sm font-extrabold">
                  {item.todayDone ? '✓' : item.todayUdzur ? 'U' : item.count}
                </p>
                <p className="mt-0.5 truncate text-[10px] font-medium">
                  {item.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Banner Motivasi Ramadhan */}
      <div className="rounded-2xl bg-gradient-to-r from-[#065F46] via-emerald-700 to-[#10B981] p-5 text-center text-white shadow-md">
        <MoonStar className="mx-auto mb-1.5 h-7 w-7 text-amber-300" />
        <h3 className="text-lg font-extrabold">Ramadhan Mubarak!</h3>
        <p className="mt-1 text-xs text-emerald-50 sm:text-sm">
          Semangat beribadah, kumpulkan poin kebaikan sebanyak-banyaknya.
        </p>
      </div>

      {/* Pengumuman */}
      <AnnouncementBox announcements={announcements} />
    </div>
  );
}
