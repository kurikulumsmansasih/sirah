import Link from 'next/link';
import {
  Users,
  Star,
  CheckCircle2,
  AlertTriangle,
  Trophy,
  ClipboardCheck,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getWalikelasContext } from '@/lib/walikelas/queries';
import { getPrayerTimes } from '@/lib/prayer/service';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
import { PrayerTimesWidget } from '@/components/prayer/PrayerTimesWidget';
import { AnnouncementBox } from '@/components/announcements/AnnouncementBox';
import type { LeaderboardEntry, PengumumanRow } from '@/types/database';

export default async function WalikelasDashboardPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const supabase = await createClient();
  const todayWib = getTodayWib();
  const { activeClass, students } = await getWalikelasContext(userId, profile.kelas_id);

  const [settings, { data: announcementsData }] = await Promise.all([
    getAppSettings(),
    supabase
      .from('pengumuman')
      .select(SUPABASE_COLUMNS.pengumuman)
      .eq('is_active', true)
      .lte('tayang_mulai', new Date().toISOString())
      .order('tayang_mulai', { ascending: false })
      .limit(4),
  ]);

  const schedule = await getPrayerTimes({
    date: todayWib,
    kotaId: settings?.kota_id ?? '1622',
    kotaNama: settings?.kota_nama ?? 'KAB. PROBOLINGGO',
    latitude: settings?.latitude ?? -7.7543,
    longitude: settings?.longitude ?? 113.2159,
  });

  if (!activeClass) {
    return (
      <div className="space-y-4">
        <PrayerTimesWidget initialSchedule={schedule} />
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <h2 className="text-lg font-bold text-amber-900">
            Kelas Binaan Belum Dipetakan
          </h2>
          <p className="mt-1 text-sm text-amber-800">
            Hubungi Admin sekolah untuk memetakan kelas binaan Anda di menu Kelola Kelas.
          </p>
        </div>
      </div>
    );
  }

  const studentIds = students.map((s) => s.id);
  const threeDaysAgo = addDaysWib(todayWib, -2);

  const [
    { data: recentIbadah },
    { data: recentKultum },
    { data: pendingKultum },
    { data: leaderboardData },
  ] = await Promise.all([
    studentIds.length > 0
      ? supabase
          .from('ibadah_logs')
          .select('user_id, tanggal, is_completed, is_udzur')
          .in('user_id', studentIds)
          .gte('tanggal', threeDaysAgo)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase
          .from('kultum_logs')
          .select('user_id, tanggal')
          .in('user_id', studentIds)
          .gte('tanggal', threeDaysAgo)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase
          .from('kultum_logs')
          .select('id')
          .in('user_id', studentIds)
          .eq('status', 'menunggu')
      : Promise.resolve({ data: [] }),
    supabase.rpc('get_class_leaderboard', {
      p_kelas_id: activeClass.id,
      p_limit: 5,
    }),
  ]);

  const activeByStudent = new Map<string, Set<string>>();
  for (const row of recentIbadah ?? []) {
    if (!row.is_completed && !row.is_udzur) continue;
    const set = activeByStudent.get(row.user_id) ?? new Set<string>();
    set.add(row.tanggal);
    activeByStudent.set(row.user_id, set);
  }
  for (const row of recentKultum ?? []) {
    const set = activeByStudent.get(row.user_id) ?? new Set<string>();
    set.add(row.tanggal);
    activeByStudent.set(row.user_id, set);
  }

  const reportedToday = students.filter((s) => activeByStudent.get(s.id)?.has(todayWib));
  const notReportedToday = students.filter(
    (s) => !activeByStudent.get(s.id)?.has(todayWib)
  );
  const inactiveThreeDays = students.filter(
    (s) => (activeByStudent.get(s.id)?.size ?? 0) === 0
  );

  const totalClassPoin = students.reduce((sum, s) => sum + s.total_poin, 0);
  const top5 = (leaderboardData ?? []) as LeaderboardEntry[];
  const pendingCount = (pendingKultum ?? []).length;

  return (
    <div className="space-y-5">
      <PrayerTimesWidget initialSchedule={schedule} />

      {/* Banner Wali Kelas */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#065F46] to-[#10B981] p-5 text-white shadow-md">
        <div>
          <h2 className="text-xl font-extrabold sm:text-2xl">
            Wali Kelas: {activeClass.nama_kelas}
          </h2>
          <p className="mt-1 text-xs text-emerald-50 sm:text-sm">
            Pantau perkembangan ibadah dan jurnal kultum siswa kelas binaan Anda.
          </p>
        </div>
        <Link
          href="/walikelas/verifikasi"
          className="inline-flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/30"
        >
          <ClipboardCheck className="h-4 w-4" />
          <span>Verifikasi Kultum ({pendingCount})</span>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#065F46] to-emerald-600 p-4 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-100">Jumlah Siswa</span>
            <Users className="h-4 w-4 text-emerald-200" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{students.length}</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 p-4 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs text-orange-100">Total Poin Kelas</span>
            <Star className="h-4 w-4 text-amber-200" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{totalClassPoin}</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-[#065F46]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Sudah Lapor Hari Ini</span>
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{reportedToday.length}</p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Belum Lapor Hari Ini</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{notReportedToday.length}</p>
        </div>
      </div>

      {(pendingCount > 0 || notReportedToday.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Perlu Tindak Lanjut:</strong>{' '}
              {pendingCount > 0 && `${pendingCount} jurnal kultum menunggu verifikasi`}
              {pendingCount > 0 && notReportedToday.length > 0 && ' · '}
              {notReportedToday.length > 0 &&
                `${notReportedToday.length} siswa belum melapor hari ini`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {pendingCount > 0 && (
              <Link
                href="/walikelas/verifikasi"
                className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white transition hover:bg-amber-700"
              >
                Verifikasi Sekarang
              </Link>
            )}
            {notReportedToday.length > 0 && (
              <Link
                href="/walikelas/siswa"
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold text-amber-900 transition hover:bg-amber-100"
              >
                Cek Siswa
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Pemantauan Siswa */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Siswa 3 hari tidak melapor */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <h3 className="text-base font-bold text-slate-900">
                Perlu Perhatian (3 Hari Tanpa Laporan)
              </h3>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {inactiveThreeDays.length} Siswa
            </span>
          </div>

          {inactiveThreeDays.length === 0 ? (
            <p className="rounded-xl bg-emerald-50 p-4 text-center text-xs font-medium text-[#065F46]">
              Alhamdulillah, seluruh siswa aktif melapor dalam 3 hari terakhir.
            </p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {inactiveThreeDays.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50/50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{s.nama_lengkap}</p>
                    <p className="text-slate-500">NIS: {s.nis_nip ?? '-'}</p>
                  </div>
                  <span className="font-semibold text-amber-700">
                    {s.total_poin} Poin
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Top 5 Siswa Terbaik */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#D97706]" />
              <h3 className="text-base font-bold text-slate-900">
                Top 5 Siswa Terbaik
              </h3>
            </div>
            <Link
              href="/walikelas/ranking"
              className="text-xs font-semibold text-[#065F46] hover:underline"
            >
              Lihat Semua
            </Link>
          </div>

          {top5.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada poin yang tercatat.
            </p>
          ) : (
            <div className="space-y-2">
              {top5.map((entry) => (
                <div
                  key={entry.user_id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 font-extrabold text-[#065F46]">
                      #{entry.rank}
                    </span>
                    <span className="font-bold text-slate-900">{entry.nama_lengkap}</span>
                  </div>
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-0.5 font-extrabold text-[#065F46]">
                    {entry.total_poin}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Ringkasan Lapor Hari Ini */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-base font-bold text-slate-900">
          Status Pelaporan Hari Ini ({reportedToday.length}/{students.length} Siswa)
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
            <p className="mb-2 text-xs font-bold text-[#065F46] uppercase">
              Sudah Melapor ({reportedToday.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {reportedToday.length === 0 ? (
                <span className="text-xs text-slate-500">Belum ada yang melapor hari ini.</span>
              ) : (
                reportedToday.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
                  >
                    {s.nama_lengkap}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-3.5">
            <p className="mb-2 text-xs font-bold text-rose-700 uppercase">
              Belum Melapor ({notReportedToday.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {notReportedToday.length === 0 ? (
                <span className="text-xs text-emerald-700">Semua siswa sudah melapor!</span>
              ) : (
                notReportedToday.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-rose-800 ring-1 ring-rose-200"
                  >
                    {s.nama_lengkap}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      <AnnouncementBox announcements={(announcementsData ?? []) as PengumumanRow[]} />
    </div>
  );
}
