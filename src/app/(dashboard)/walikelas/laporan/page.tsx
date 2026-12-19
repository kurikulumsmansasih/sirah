import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getWalikelasContext } from '@/lib/walikelas/queries';
import { buildStudentReportPayload } from '@/lib/reports/student-data';
import { WaliLaporanClient } from './WaliLaporanClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  KultumLogRow,
  ProfileWithKelas,
  TadarusLogRow,
} from '@/types/database';

export default async function WalikelasLaporanPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const supabase = await createClient();
  const { activeClass, students } = await getWalikelasContext(userId, profile.kelas_id);

  const studentIds = students.map((s) => s.id);

  const [
    { data: settings },
    { data: masterData },
    { data: ibadahData },
    { data: kultumData },
    { data: tadarusData },
  ] = await Promise.all([
    supabase
      .from('app_settings')
      .select('nama_sekolah, tahun_hijriah')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('ibadah_master').select('*').order('urutan', { ascending: true }),
    studentIds.length > 0
      ? supabase.from('ibadah_logs').select('*').in('user_id', studentIds)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase.from('kultum_logs').select('*').in('user_id', studentIds)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase.from('tadarus_logs').select('*').in('user_id', studentIds)
      : Promise.resolve({ data: [] }),
  ]);

  const schoolName = settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih';
  const tahunHijriah = settings?.tahun_hijriah ?? '1448 H';
  const ibadahMaster = (masterData ?? []) as IbadahMasterRow[];
  const ibadahLogs = (ibadahData ?? []) as IbadahLogRow[];
  const kultumLogs = (kultumData ?? []) as KultumLogRow[];
  const tadarusLogs = (tadarusData ?? []) as TadarusLogRow[];

  const studentPayloads = students.map((student) => {
    const withKelas: ProfileWithKelas = {
      ...student,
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
        ibadahLogs: ibadahLogs.filter((l) => l.user_id === student.id),
        kultumLogs: kultumLogs.filter((k) => k.user_id === student.id),
        tadarusLogs: tadarusLogs.filter((t) => t.user_id === student.id),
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
