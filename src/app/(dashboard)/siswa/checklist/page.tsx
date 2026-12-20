import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getActiveIbadahMaster, getAppSettings } from '@/lib/supabase/cached-queries';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getPrayerTimes } from '@/lib/prayer/service';
import { addDaysWib, getTodayWib } from '@/lib/utils/date-wib';
import { ChecklistClient } from './ChecklistClient';
import type { IbadahLogRow, IbadahMasterRow } from '@/types/database';

export default async function SiswaChecklistPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();
  const settings = await getAppSettings();
  const periodStart = addDaysWib(todayWib, -45);

  const [masterData, { data: logsData }, schedule] = await Promise.all([
    getActiveIbadahMaster(),
    supabase
      .from('ibadah_logs')
      .select(SUPABASE_COLUMNS.ibadahLog)
      .eq('user_id', userId)
      .gte('tanggal', periodStart)
      .order('tanggal', { ascending: false }),
    getPrayerTimes({
      date: todayWib,
      kotaId: settings?.kota_id ?? '1622',
      kotaNama: settings?.kota_nama ?? 'KAB. PROBOLINGGO',
      latitude: settings?.latitude ?? -7.7543,
      longitude: settings?.longitude ?? 113.2159,
    }),
  ]);

  return (
    <ChecklistClient
      userId={userId}
      todayWib={todayWib}
      schedule={schedule}
      ibadahMaster={(masterData ?? []) as IbadahMasterRow[]}
      initialLogs={(logsData ?? []) as IbadahLogRow[]}
      poinTadarusPerHalaman={settings?.poin_tadarus_per_halaman ?? 2}
    />
  );
}
