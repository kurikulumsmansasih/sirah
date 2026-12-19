import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { AdminPengumumanClient } from './AdminPengumumanClient';
import type { KelasRow, PengumumanRow } from '@/types/database';

export default async function AdminPengumumanPage() {
  const { userId } = await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: pengumumanData }, { data: kelasData }] = await Promise.all([
    supabase
      .from('pengumuman')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase.from('kelas').select('*').order('nama_kelas', { ascending: true }),
  ]);

  return (
    <AdminPengumumanClient
      userId={userId}
      initialItems={(pengumumanData ?? []) as PengumumanRow[]}
      classes={(kelasData ?? []) as KelasRow[]}
    />
  );
}
