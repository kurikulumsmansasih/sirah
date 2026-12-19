import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { buildStudentReportPayload } from '@/lib/reports/student-data';
import { ProfilClient } from './ProfilClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  KultumLogRow,
  TadarusLogRow,
} from '@/types/database';

export default async function SiswaProfilPage() {
  const { userId, profile } = await requireRole(['siswa']);
  const supabase = await createClient();

  const [
    { data: settings },
    { data: masterData },
    { data: ibadahLogs },
    { data: kultumLogs },
    { data: tadarusLogs },
  ] = await Promise.all([
    supabase
      .from('app_settings')
      .select('nama_sekolah, tahun_hijriah')
      .eq('id', 1)
      .maybeSingle(),
    supabase.from('ibadah_master').select('*').order('urutan', { ascending: true }),
    supabase.from('ibadah_logs').select('*').eq('user_id', userId),
    supabase.from('kultum_logs').select('*').eq('user_id', userId),
    supabase.from('tadarus_logs').select('*').eq('user_id', userId),
  ]);

  const reportPayload = buildStudentReportPayload({
    schoolName: settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih',
    tahunHijriah: settings?.tahun_hijriah ?? '1448 H',
    student: profile,
    ibadahMaster: (masterData ?? []) as IbadahMasterRow[],
    ibadahLogs: (ibadahLogs ?? []) as IbadahLogRow[],
    kultumLogs: (kultumLogs ?? []) as KultumLogRow[],
    tadarusLogs: (tadarusLogs ?? []) as TadarusLogRow[],
  });

  return <ProfilClient profile={profile} reportPayload={reportPayload} />;
}
