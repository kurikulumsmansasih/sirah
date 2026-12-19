import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { AdminPengaturanClient } from './AdminPengaturanClient';
import type { AppSettingsRow } from '@/types/database';

export default async function AdminPengaturanPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const { data } = await supabase
    .from('app_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  const fallback: AppSettingsRow = {
    id: 1,
    nama_sekolah: 'SMA Negeri 1 Sumberasih',
    tahun_hijriah: '1448 H',
    tanggal_awal_ramadhan: '2027-02-08',
    kota_id: '1622',
    kota_nama: 'KAB. PROBOLINGGO',
    latitude: -7.7543,
    longitude: 113.2159,
    poin_kultum: 10,
    poin_tadarus_per_halaman: 2,
    updated_at: new Date().toISOString(),
  };

  return <AdminPengaturanClient initialSettings={(data as AppSettingsRow | null) ?? fallback} />;
}
