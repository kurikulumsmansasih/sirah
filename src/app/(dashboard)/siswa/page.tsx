import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getPrayerTimes } from '@/lib/prayer/service';
import { getTodayWib, getRamadhanDayNumber } from '@/lib/utils/date-wib';
import {
  calculateIbadahStreak,
  computeStudentBadges,
} from '@/lib/gamification/streak-badges';
import { StudentDashboardClient } from './StudentDashboardClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  KultumLogRow,
  LeaderboardEntry,
  PengumumanRow,
  TadarusLogRow,
} from '@/types/database';

export default async function SiswaDashboardPage() {
  const { userId, profile } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();

  const [
    { data: settings },
    { data: ibadahMasterData },
    { data: ibadahLogsData },
    { data: kultumLogsData },
    { data: tadarusLogsData },
    { data: announcementsData },
    { data: leaderboardData },
  ] = await Promise.all([
    supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('ibadah_master')
      .select('*')
      .eq('is_active', true)
      .order('urutan', { ascending: true }),
    supabase.from('ibadah_logs').select('*').eq('user_id', userId),
    supabase
      .from('kultum_logs')
      .select('*')
      .eq('user_id', userId)
      .order('tanggal', { ascending: false }),
    supabase
      .from('tadarus_logs')
      .select('*')
      .eq('user_id', userId)
      .order('tanggal', { ascending: false }),
    supabase
      .from('pengumuman')
      .select('*')
      .eq('is_active', true)
      .lte('tayang_mulai', new Date().toISOString())
      .order('tayang_mulai', { ascending: false })
      .limit(5),
    supabase.rpc('get_class_leaderboard', { p_kelas_id: null, p_limit: 50 }),
  ]);

  const schedule = await getPrayerTimes({
    date: todayWib,
    kotaId: settings?.kota_id ?? '1622',
    kotaNama: settings?.kota_nama ?? 'KAB. PROBOLINGGO',
    latitude: settings?.latitude ?? -7.7543,
    longitude: settings?.longitude ?? 113.2159,
  });

  const ibadahMaster = (ibadahMasterData ?? []) as IbadahMasterRow[];
  const ibadahLogs = (ibadahLogsData ?? []) as IbadahLogRow[];
  const kultumLogs = (kultumLogsData ?? []) as KultumLogRow[];
  const tadarusLogs = (tadarusLogsData ?? []) as TadarusLogRow[];
  const announcements = (announcementsData ?? []) as PengumumanRow[];
  const leaderboard = (leaderboardData ?? []) as LeaderboardEntry[];

  const activeDatesSet = new Set<string>();
  for (const l of ibadahLogs) {
    if (l.is_completed || l.is_udzur) activeDatesSet.add(l.tanggal);
  }
  for (const k of kultumLogs) activeDatesSet.add(k.tanggal);
  for (const t of tadarusLogs) activeDatesSet.add(t.tanggal);

  const activeDates = Array.from(activeDatesSet);
  const streak = calculateIbadahStreak(activeDates, todayWib);

  const subuhMaster = ibadahMaster.find((i) => i.jam_mulai_field === 'subuh');
  const subuhCount = subuhMaster
    ? ibadahLogs.filter((l) => l.ibadah_id === subuhMaster.id && l.is_completed).length
    : 0;
  const tadarusPages = tadarusLogs.reduce((acc, row) => acc + row.jumlah_halaman, 0);

  const badges = computeStudentBadges({
    streak,
    subuhCount,
    kultumApprovedOrSubmitted: kultumLogs.length,
    tadarusPages,
    totalPoin: profile.total_poin,
  });

  const myRankEntry = leaderboard.find((entry) => entry.user_id === userId);
  const ramadhanStart = settings?.tanggal_awal_ramadhan ?? '2027-02-08';
  const ramadhanDay = getRamadhanDayNumber(ramadhanStart, todayWib);

  const todayLogsMap = new Map(
    ibadahLogs
      .filter((l) => l.tanggal === todayWib)
      .map((l) => [l.ibadah_id, l])
  );

  const ibadahSummaryChart = ibadahMaster.map((item) => {
    const count = ibadahLogs.filter(
      (l) => l.ibadah_id === item.id && l.is_completed
    ).length;
    const todayLog = todayLogsMap.get(item.id);
    return {
      id: item.id,
      name: item.nama_ibadah,
      shortName:
        item.nama_ibadah.length > 14
          ? `${item.nama_ibadah.slice(0, 12)}..`
          : item.nama_ibadah,
      count,
      todayDone: Boolean(todayLog?.is_completed),
      todayUdzur: Boolean(todayLog?.is_udzur),
    };
  });

  return (
    <StudentDashboardClient
      schedule={schedule}
      totalPoin={profile.total_poin}
      activeDaysCount={activeDates.length}
      kultumCount={kultumLogs.length}
      classRank={myRankEntry?.rank ?? null}
      ramadhanDay={ramadhanDay}
      streak={streak}
      badges={badges}
      ibadahSummaryChart={ibadahSummaryChart}
      announcements={announcements}
      todayWib={todayWib}
    />
  );
}
