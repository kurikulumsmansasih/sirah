import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getPrayerTimes } from '@/lib/prayer/service';
import { getTodayWib } from '@/lib/utils/date-wib';
import { ChecklistClient } from './ChecklistClient';
import type { IbadahLogRow, IbadahMasterRow } from '@/types/database';

export default async function SiswaChecklistPage() {
  const { userId } = await requireRole(['siswa']);
  const supabase = await createClient();
  const todayWib = getTodayWib();

  const [
    { data: settings },
    { data: masterData },
    { data: logsData },
  ] = await Promise.all([
    supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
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
  ]);

  const schedule = await getPrayerTimes({
    date: todayWib,
    kotaId: settings?.kota_id ?? '1622',
    kotaNama: settings?.kota_nama ?? 'KAB. PROBOLINGGO',
    latitude: settings?.latitude ?? -7.7543,
    longitude: settings?.longitude ?? 113.2159,
  });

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
