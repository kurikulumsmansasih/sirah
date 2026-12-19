import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getTodayWib } from '@/lib/utils/date-wib';
import { TadarusClient } from './TadarusClient';
import type { TadarusLogRow } from '@/types/database';

export default async function SiswaTadarusPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();

  const [{ data: settings }, { data: tadarusData }] = await Promise.all([
    supabase
      .from('app_settings')
      .select('poin_tadarus_per_halaman')
      .eq('id', 1)
      .maybeSingle(),
    supabase
      .from('tadarus_logs')
      .select('*')
      .eq('user_id', userId)
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  return (
    <TadarusClient
      userId={userId}
      todayWib={todayWib}
      poinPerHalaman={settings?.poin_tadarus_per_halaman ?? 2}
      initialLogs={(tadarusData ?? []) as TadarusLogRow[]}
    />
  );
}
