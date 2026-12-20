import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getTodayWib } from '@/lib/utils/date-wib';
import { TadarusClient } from './TadarusClient';
import type { TadarusLogRow } from '@/types/database';

export default async function SiswaTadarusPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();

  const [settings, { data: tadarusData }] = await Promise.all([
    getAppSettings(),
    supabase
      .from('tadarus_logs')
      .select(SUPABASE_COLUMNS.tadarusLog)
      .eq('user_id', userId)
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100),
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
