import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getActiveIbadahMaster, getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getPrayerTimes } from '@/lib/prayer/service';
import { addDaysWib, getTodayWib, getRamadhanDayNumber } from '@/lib/utils/date-wib';
import {
  calculateIbadahStreak,
  computeStudentBadges,
} from '@/lib/gamification/streak-badges';
import { StudentDashboardClient } from './StudentDashboardClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  LeaderboardEntry,
  PengumumanRow,
  TadarusLogRow,
} from '@/types/database';

export default async function SiswaDashboardPage() {
  const { userId, profile } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();
  const settings = await getAppSettings();
  const ramadhanStart = settings?.tanggal_awal_ramadhan ?? '2027-02-08';
  const periodStart =
    ramadhanStart <= todayWib ? ramadhanStart : addDaysWib(todayWib, -60);

  const [
    ibadahMasterData,
    { data: ibadahLogsData },
    { data: kultumLogsData },
    { data: tadarusLogsData },
    { data: announcementsData },
    { data: leaderboardData },
    schedule,
  ] = await Promise.all([
    getActiveIbadahMaster(),
    supabase
      .from('ibadah_logs')
      .select('ibadah_id, tanggal, is_completed, is_udzur')
      .eq('user_id', userId)
      .gte('tanggal', periodStart),
    supabase
      .from('kultum_logs')
      .select('tanggal')
      .eq('user_id', userId)
      .gte('tanggal', periodStart)
      .order('tanggal', { ascending: false }),
    supabase
      .from('tadarus_logs')
      .select('tanggal, jumlah_halaman')
      .eq('user_id', userId)
      .gte('tanggal', periodStart)
      .order('tanggal', { ascending: false }),
    supabase
      .from('pengumuman')
      .select(SUPABASE_COLUMNS.pengumuman)
      .eq('is_active', true)
      .lte('tayang_mulai', new Date().toISOString())
      .order('tayang_mulai', { ascending: false })
      .limit(5),
    supabase.rpc('get_class_leaderboard', { p_kelas_id: null, p_limit: 50 }),
    getPrayerTimes({
      date: todayWib,
      kotaId: settings?.kota_id ?? '1622',
      kotaNama: settings?.kota_nama ?? 'KAB. PROBOLINGGO',
      latitude: settings?.latitude ?? -7.7543,
      longitude: settings?.longitude ?? 113.2159,
    }),
  ]);

  const ibadahMaster = (ibadahMasterData ?? []) as IbadahMasterRow[];
  const ibadahLogs = (ibadahLogsData ?? []) as Pick<
    IbadahLogRow,
    'ibadah_id' | 'tanggal' | 'is_completed' | 'is_udzur'
  >[];
  const kultumLogs = (kultumLogsData ?? []) as Array<{ tanggal: string }>;
  const tadarusLogs = (tadarusLogsData ?? []) as Pick<
    TadarusLogRow,
    'tanggal' | 'jumlah_halaman'
  >[];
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
