import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { AdminKelasClient } from './AdminKelasClient';
import type { KelasRow, ProfileRow } from '@/types/database';

export default async function AdminKelasPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: kelasData }, { data: waliData }] = await Promise.all([
    supabase.from('kelas').select('*').order('nama_kelas', { ascending: true }),
    supabase
      .from('profiles')
      .select('*')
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
