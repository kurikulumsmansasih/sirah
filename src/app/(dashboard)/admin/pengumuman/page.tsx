import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { AdminPengumumanClient } from './AdminPengumumanClient';
import type { KelasRow, PengumumanRow } from '@/types/database';

export default async function AdminPengumumanPage() {
  const { userId } = await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: pengumumanData }, { data: kelasData }] = await Promise.all([
    supabase
      .from('pengumuman')
      .select(SUPABASE_COLUMNS.pengumuman)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('kelas')
      .select(SUPABASE_COLUMNS.kelas)
      .order('nama_kelas', { ascending: true }),
  ]);

  return (
    <AdminPengumumanClient
      userId={userId}
      initialItems={(pengumumanData ?? []) as PengumumanRow[]}
      classes={(kelasData ?? []) as KelasRow[]}
    />
  );
}
