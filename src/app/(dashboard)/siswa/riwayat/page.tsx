import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getActiveIbadahMaster, getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
import { RiwayatClient } from './RiwayatClient';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  KultumLogRow,
  TadarusLogRow,
} from '@/types/database';

export default async function SiswaRiwayatPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();
  const settings = await getAppSettings();
  const ramadhanStart = settings?.tanggal_awal_ramadhan ?? '2027-02-08';
  const periodStart =
    ramadhanStart <= todayWib ? ramadhanStart : addDaysWib(todayWib, -60);

  const [
    masterData,
    { data: ibadahLogs },
    { data: kultumLogs },
    { data: tadarusLogs },
  ] = await Promise.all([
    getActiveIbadahMaster(),
    supabase
      .from('ibadah_logs')
      .select(SUPABASE_COLUMNS.ibadahLog)
      .eq('user_id', userId)
      .gte('tanggal', periodStart)
      .order('tanggal', { ascending: false }),
    supabase
      .from('kultum_logs')
      .select(SUPABASE_COLUMNS.kultumLog)
      .eq('user_id', userId)
      .gte('tanggal', periodStart)
      .order('tanggal', { ascending: false }),
    supabase
      .from('tadarus_logs')
      .select(SUPABASE_COLUMNS.tadarusLog)
      .eq('user_id', userId)
      .gte('tanggal', periodStart)
      .order('tanggal', { ascending: false }),
  ]);

  return (
    <RiwayatClient
      todayWib={todayWib}
      ramadhanStart={ramadhanStart}
      tahunHijriah={settings?.tahun_hijriah ?? '1448 H'}
      ibadahMaster={(masterData ?? []) as IbadahMasterRow[]}
      ibadahLogs={(ibadahLogs ?? []) as IbadahLogRow[]}
      kultumLogs={(kultumLogs ?? []) as KultumLogRow[]}
      tadarusLogs={(tadarusLogs ?? []) as TadarusLogRow[]}
    />
  );
}
