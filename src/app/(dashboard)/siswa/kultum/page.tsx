import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getTodayWib } from '@/lib/utils/date-wib';
import { KultumClient } from './KultumClient';
import type { KultumLogRow } from '@/types/database';

export default async function SiswaKultumPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();

  const [{ data: settings }, { data: kultumData }] = await Promise.all([
    supabase.from('app_settings').select('poin_kultum').eq('id', 1).maybeSingle(),
    supabase
      .from('kultum_logs')
      .select('*')
      .eq('user_id', userId)
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false }),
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
