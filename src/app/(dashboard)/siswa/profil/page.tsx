import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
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
  const settings = await getAppSettings();
  const todayWib = getTodayWib();
  const ramadhanStart = settings?.tanggal_awal_ramadhan;
  const periodStart =
    ramadhanStart && ramadhanStart <= todayWib
      ? ramadhanStart
      : addDaysWib(todayWib, -60);

  const [
    { data: masterData },
    { data: ibadahLogs },
    { data: kultumLogs },
    { data: tadarusLogs },
  ] = await Promise.all([
    supabase
      .from('ibadah_master')
      .select('id, nama_ibadah')
      .order('urutan', { ascending: true }),
    supabase
      .from('ibadah_logs')
      .select(SUPABASE_COLUMNS.ibadahLogReport)
      .eq('user_id', userId)
      .gte('tanggal', periodStart),
    supabase
      .from('kultum_logs')
      .select(SUPABASE_COLUMNS.kultumLogReport)
      .eq('user_id', userId)
      .gte('tanggal', periodStart),
    supabase
      .from('tadarus_logs')
      .select(SUPABASE_COLUMNS.tadarusLogReport)
      .eq('user_id', userId)
      .gte('tanggal', periodStart),
  ]);

  const reportPayload = buildStudentReportPayload({
    schoolName: settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih',
    tahunHijriah: settings?.tahun_hijriah ?? '1448 H',
    student: profile,
    ibadahMaster: (masterData ?? []) as Pick<IbadahMasterRow, 'id' | 'nama_ibadah'>[],
    ibadahLogs: (ibadahLogs ?? []) as Pick<
      IbadahLogRow,
      'ibadah_id' | 'tanggal' | 'is_completed' | 'is_udzur' | 'poin_earned'
    >[],
    kultumLogs: (kultumLogs ?? []) as Pick<
      KultumLogRow,
      'tanggal' | 'judul' | 'penceramah' | 'poin_earned'
    >[],
    tadarusLogs: (tadarusLogs ?? []) as Pick<
      TadarusLogRow,
      'tanggal' | 'nama_surah' | 'jumlah_halaman' | 'poin_earned'
    >[],
  });

  return <ProfilClient profile={profile} reportPayload={reportPayload} />;
}
