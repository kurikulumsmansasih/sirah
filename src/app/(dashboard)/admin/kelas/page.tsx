import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { AdminKelasClient } from './AdminKelasClient';
import type { KelasRow, ProfileRow } from '@/types/database';

export default async function AdminKelasPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: kelasData }, { data: waliData }] = await Promise.all([
    supabase
      .from('kelas')
      .select(SUPABASE_COLUMNS.kelas)
      .order('nama_kelas', { ascending: true }),
    supabase
      .from('profiles')
      .select(SUPABASE_COLUMNS.profileWalikelas)
      .eq('role', 'walikelas')
      .order('nama_lengkap', { ascending: true }),
  ]);

  return (
    <AdminKelasClient
      initialClasses={(kelasData ?? []) as KelasRow[]}
      initialWalikelas={(waliData ?? []) as ProfileRow[]}
    />
  );
}
