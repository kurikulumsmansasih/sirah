import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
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

export default async function AdminLaporanPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const [
    { data: settings },
    { data: kelasData },
    { data: studentsData },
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
    supabase.from('kelas').select('*').order('nama_kelas', { ascending: true }),
    supabase
      .from('profiles')
      .select('*, kelas:kelas_id(id, nama_kelas, tingkat)')
      .eq('role', 'siswa')
      .order('nama_lengkap', { ascending: true }),
    supabase.from('ibadah_master').select('*').order('urutan', { ascending: true }),
    supabase.from('ibadah_logs').select('*'),
    supabase.from('kultum_logs').select('*'),
    supabase.from('tadarus_logs').select('*'),
  ]);

  const schoolName = settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih';
  const tahunHijriah = settings?.tahun_hijriah ?? '1448 H';
  const students = (studentsData ?? []) as ProfileWithKelas[];
  const ibadahMaster = (masterData ?? []) as IbadahMasterRow[];
  const ibadahLogs = (ibadahData ?? []) as IbadahLogRow[];
  const kultumLogs = (kultumData ?? []) as KultumLogRow[];
  const tadarusLogs = (tadarusData ?? []) as TadarusLogRow[];

  const reports = students.map((student) => ({
    userId: student.id,
    kelasId: student.kelas_id,
    payload: buildStudentReportPayload({
      schoolName,
      tahunHijriah,
      student,
      ibadahMaster,
      ibadahLogs: ibadahLogs.filter((l) => l.user_id === student.id),
      kultumLogs: kultumLogs.filter((k) => k.user_id === student.id),
      tadarusLogs: tadarusLogs.filter((t) => t.user_id === student.id),
    }),
  }));

  return (
    <AdminLaporanClient
      classes={(kelasData ?? []) as KelasRow[]}
      reports={reports}
    />
  );
}
