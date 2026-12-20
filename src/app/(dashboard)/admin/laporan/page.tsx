import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
import { buildStudentReportPayload } from '@/lib/reports/student-data';
import { AdminLaporanClient } from './AdminLaporanClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  KelasRow,
  KultumLogRow,
  ProfileWithKelas,
  TadarusLogRow,
} from '@/types/database';

function groupByUserId<T extends { user_id: string }>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row.user_id);
    if (list) {
      list.push(row);
    } else {
      map.set(row.user_id, [row]);
    }
  }
  return map;
}

export default async function AdminLaporanPage() {
  await requireRole(['admin']);
  const supabase = await createClient();
  const settings = await getAppSettings();
  const todayWib = getTodayWib();
  const ramadhanStart = settings?.tanggal_awal_ramadhan;
  const periodStart =
    ramadhanStart && ramadhanStart <= todayWib
      ? ramadhanStart
      : addDaysWib(todayWib, -60);

  const [
    { data: kelasData },
    { data: studentsData },
    { data: masterData },
    { data: ibadahData },
    { data: kultumData },
    { data: tadarusData },
  ] = await Promise.all([
    supabase
      .from('kelas')
      .select(SUPABASE_COLUMNS.kelas)
      .order('nama_kelas', { ascending: true }),
    supabase
      .from('profiles')
      .select(SUPABASE_COLUMNS.profileAdminSiswa)
      .eq('role', 'siswa')
      .order('nama_lengkap', { ascending: true }),
    supabase
      .from('ibadah_master')
      .select('id, nama_ibadah')
      .order('urutan', { ascending: true }),
    supabase
      .from('ibadah_logs')
      .select(SUPABASE_COLUMNS.ibadahLogReport)
      .gte('tanggal', periodStart),
    supabase
      .from('kultum_logs')
      .select(SUPABASE_COLUMNS.kultumLogReport)
      .gte('tanggal', periodStart),
    supabase
      .from('tadarus_logs')
      .select(SUPABASE_COLUMNS.tadarusLogReport)
      .gte('tanggal', periodStart),
  ]);

  const schoolName = settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih';
  const tahunHijriah = settings?.tahun_hijriah ?? '1448 H';
  const students = (studentsData ?? []) as unknown as ProfileWithKelas[];
  const ibadahMaster = (masterData ?? []) as Pick<IbadahMasterRow, 'id' | 'nama_ibadah'>[];
  const ibadahByUser = groupByUserId(
    (ibadahData ?? []) as Pick<
      IbadahLogRow,
      'user_id' | 'ibadah_id' | 'tanggal' | 'is_completed' | 'is_udzur' | 'poin_earned'
    >[]
  );
  const kultumByUser = groupByUserId(
    (kultumData ?? []) as Pick<
      KultumLogRow,
      'user_id' | 'tanggal' | 'judul' | 'penceramah' | 'poin_earned'
    >[]
  );
  const tadarusByUser = groupByUserId(
    (tadarusData ?? []) as Pick<
      TadarusLogRow,
      'user_id' | 'tanggal' | 'nama_surah' | 'jumlah_halaman' | 'poin_earned'
    >[]
  );

  const reports = students.map((student) => ({
    userId: student.id,
    kelasId: student.kelas_id,
    payload: buildStudentReportPayload({
      schoolName,
      tahunHijriah,
      student,
      ibadahMaster,
      ibadahLogs: ibadahByUser.get(student.id) ?? [],
      kultumLogs: kultumByUser.get(student.id) ?? [],
      tadarusLogs: tadarusByUser.get(student.id) ?? [],
    }),
  }));

  return (
    <AdminLaporanClient
      classes={(kelasData ?? []) as KelasRow[]}
      reports={reports}
    />
  );
}
