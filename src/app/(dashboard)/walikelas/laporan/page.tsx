import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getWalikelasContext } from '@/lib/walikelas/queries';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
import { buildStudentReportPayload } from '@/lib/reports/student-data';
import { WaliLaporanClient } from './WaliLaporanClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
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

export default async function WalikelasLaporanPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const supabase = await createClient();
  const [{ activeClass, students }, settings] = await Promise.all([
    getWalikelasContext(userId, profile.kelas_id),
    getAppSettings(),
  ]);

  const todayWib = getTodayWib();
  const ramadhanStart = settings?.tanggal_awal_ramadhan;
  const periodStart =
    ramadhanStart && ramadhanStart <= todayWib
      ? ramadhanStart
      : addDaysWib(todayWib, -60);

  const studentIds = students.map((s) => s.id);

  const [
    { data: masterData },
    { data: ibadahData },
    { data: kultumData },
    { data: tadarusData },
  ] = await Promise.all([
    supabase
      .from('ibadah_master')
      .select('id, nama_ibadah')
      .order('urutan', { ascending: true }),
    studentIds.length > 0
      ? supabase
          .from('ibadah_logs')
          .select(SUPABASE_COLUMNS.ibadahLogReport)
          .in('user_id', studentIds)
          .gte('tanggal', periodStart)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase
          .from('kultum_logs')
          .select(SUPABASE_COLUMNS.kultumLogReport)
          .in('user_id', studentIds)
          .gte('tanggal', periodStart)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase
          .from('tadarus_logs')
          .select(SUPABASE_COLUMNS.tadarusLogReport)
          .in('user_id', studentIds)
          .gte('tanggal', periodStart)
      : Promise.resolve({ data: [] }),
  ]);

  const schoolName = settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih';
  const tahunHijriah = settings?.tahun_hijriah ?? '1448 H';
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

  const studentPayloads = students.map((student) => {
    const withKelas: Pick<
      ProfileWithKelas,
      'nama_lengkap' | 'nis_nip' | 'total_poin' | 'kelas'
    > = {
      nama_lengkap: student.nama_lengkap,
      nis_nip: student.nis_nip,
      total_poin: student.total_poin,
      kelas: activeClass
        ? {
            id: activeClass.id,
            nama_kelas: activeClass.nama_kelas,
            tingkat: activeClass.tingkat,
          }
        : null,
    };

    return {
      userId: student.id,
      payload: buildStudentReportPayload({
        schoolName,
        tahunHijriah,
        student: withKelas,
        ibadahMaster,
        ibadahLogs: ibadahByUser.get(student.id) ?? [],
        kultumLogs: kultumByUser.get(student.id) ?? [],
        tadarusLogs: tadarusByUser.get(student.id) ?? [],
      }),
    };
  });

  return (
    <WaliLaporanClient
      className={activeClass?.nama_kelas ?? '-'}
      studentReports={studentPayloads}
    />
  );
}
