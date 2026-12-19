import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getTodayWib } from '@/lib/utils/date-wib';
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

  const [
    { data: settings },
    { data: masterData },
    { data: ibadahLogs },
    { data: kultumLogs },
    { data: tadarusLogs },
  ] = await Promise.all([
    supabase
      .from('app_settings')
      .select('tanggal_awal_ramadhan, tahun_hijriah')
      .eq('id', 1)
      .maybeSingle(),
    supabase
      .from('ibadah_master')
      .select('*')
      .eq('is_active', true)
      .order('urutan', { ascending: true }),
    supabase
      .from('ibadah_logs')
      .select('*')
      .eq('user_id', userId)
      .order('tanggal', { ascending: false }),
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
  ]);

  return (
    <RiwayatClient
      todayWib={todayWib}
      ramadhanStart={settings?.tanggal_awal_ramadhan ?? '2027-02-08'}
      tahunHijriah={settings?.tahun_hijriah ?? '1448 H'}
      ibadahMaster={(masterData ?? []) as IbadahMasterRow[]}
      ibadahLogs={(ibadahLogs ?? []) as IbadahLogRow[]}
      kultumLogs={(kultumLogs ?? []) as KultumLogRow[]}
      tadarusLogs={(tadarusLogs ?? []) as TadarusLogRow[]}
    />
  );
}
