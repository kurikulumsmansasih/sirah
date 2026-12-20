import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getTodayWib } from '@/lib/utils/date-wib';
import { KultumClient } from './KultumClient';
import type { KultumLogRow } from '@/types/database';

export default async function SiswaKultumPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();

  const [settings, { data: kultumData }] = await Promise.all([
    getAppSettings(),
    supabase
      .from('kultum_logs')
      .select(SUPABASE_COLUMNS.kultumLog)
      .eq('user_id', userId)
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  return (
    <KultumClient
      userId={userId}
      todayWib={todayWib}
      poinKultum={settings?.poin_kultum ?? 10}
      initialLogs={(kultumData ?? []) as KultumLogRow[]}
    />
  );
}
