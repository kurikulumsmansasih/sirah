import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { getPrayerTimes } from '@/lib/prayer/service';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
import { AdminDashboardClient } from './AdminDashboardClient';
import type { LeaderboardEntry } from '@/types/database';

export default async function AdminDashboardPage() {
  await requireRole(['admin']);
  const supabase = await createClient();
  const todayWib = getTodayWib();
  const sevenDaysAgo = addDaysWib(todayWib, -6);

  const settings = await getAppSettings();

  const [
    { data: studentsData },
    { data: kelasData },
    { data: recentLogs },
    { data: top10Data },
    { count: pendingKultumCount },
    schedule,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, is_active, total_poin, kelas_id')
      .eq('role', 'siswa'),
    supabase.from('kelas').select('id, nama_kelas, tingkat'),
    supabase
      .from('ibadah_logs')
      .select('user_id, tanggal, is_completed, is_udzur')
      .gte('tanggal', sevenDaysAgo),
    supabase.rpc('get_school_leaderboard', { p_limit: 10 }),
    supabase
      .from('kultum_logs')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'menunggu'),
    getPrayerTimes({
      date: todayWib,
      kotaId: settings?.kota_id ?? '1622',
      kotaNama: settings?.kota_nama ?? 'KAB. PROBOLINGGO',
      latitude: settings?.latitude ?? -7.7543,
      longitude: settings?.longitude ?? 113.2159,
    }),
  ]);

  const activeStudents = (studentsData ?? []).filter((s) => s.is_active);
  const totalSchoolPoints = activeStudents.reduce(
    (sum, s) => sum + (s.total_poin ?? 0),
    0
  );

  const activeTodaySet = new Set<string>();
  const activeByDate = new Map<string, Set<string>>();

  for (let i = 6; i >= 0; i--) {
    activeByDate.set(addDaysWib(todayWib, -i), new Set());
  }

  for (const log of recentLogs ?? []) {
    if (!log.is_completed && !log.is_udzur) continue;
    if (log.tanggal === todayWib) activeTodaySet.add(log.user_id);
    const set = activeByDate.get(log.tanggal);
    if (set) set.add(log.user_id);
  }

  const dailyTrend = Array.from(activeByDate.entries()).map(([tanggal, users]) => ({
    tanggal: tanggal.slice(5),
    siswaAktif: users.size,
  }));

  const kelasTingkatById = new Map(
    (kelasData ?? []).map((k) => [k.id, k.tingkat as 'X' | 'XI' | 'XII'])
  );

  const tingkatStats = {
    X: { tingkat: 'Kelas X', totalSiswa: 0, totalPoin: 0 },
    XI: { tingkat: 'Kelas XI', totalSiswa: 0, totalPoin: 0 },
    XII: { tingkat: 'Kelas XII', totalSiswa: 0, totalPoin: 0 },
  };

  for (const s of activeStudents) {
    const t = s.kelas_id ? kelasTingkatById.get(s.kelas_id) : undefined;
    if (t && tingkatStats[t]) {
      tingkatStats[t].totalSiswa += 1;
      tingkatStats[t].totalPoin += s.total_poin ?? 0;
    }
  }

  const participationRate =
    activeStudents.length > 0
      ? Math.round((activeTodaySet.size / activeStudents.length) * 100)
      : 0;

  const classStudentMap = new Map<string, { total: number; activeToday: number }>();
  for (const s of activeStudents) {
    if (!s.kelas_id) continue;
    const prev = classStudentMap.get(s.kelas_id) ?? { total: 0, activeToday: 0 };
    prev.total += 1;
    if (activeTodaySet.has(s.id)) prev.activeToday += 1;
    classStudentMap.set(s.kelas_id, prev);
  }

  const classParticipationList = (kelasData ?? [])
    .map((k) => {
      const stat = classStudentMap.get(k.id);
      if (!stat || stat.total === 0) return null;
      return {
        namaKelas: k.nama_kelas,
        rate: Math.round((stat.activeToday / stat.total) * 100),
        activeCount: stat.activeToday,
        totalCount: stat.total,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.rate - b.rate || a.namaKelas.localeCompare(b.namaKelas));

  const lowestClass = classParticipationList[0] ?? null;
  const highestClass =
    classParticipationList.length > 0
      ? classParticipationList[classParticipationList.length - 1]
      : null;

  return (
    <AdminDashboardClient
      schedule={schedule}
      totalActiveStudents={activeStudents.length}
      totalClasses={(kelasData ?? []).length}
      totalSchoolPoints={totalSchoolPoints}
      participationRate={participationRate}
      reportedTodayCount={activeTodaySet.size}
      pendingKultumCount={pendingKultumCount ?? 0}
      lowestClass={lowestClass}
      highestClass={highestClass}
      dailyTrend={dailyTrend}
      gradeChartData={Object.values(tingkatStats)}
      top10={(top10Data ?? []) as LeaderboardEntry[]}
    />
  );
}
