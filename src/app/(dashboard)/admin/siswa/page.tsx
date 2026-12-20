import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { AdminSiswaClient } from './AdminSiswaClient';
import type { KelasRow, ProfileWithKelas } from '@/types/database';

export default async function AdminSiswaPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: siswaData }, { data: kelasData }] = await Promise.all([
    supabase
      .from('profiles')
      .select(SUPABASE_COLUMNS.profileAdminSiswa)
      .eq('role', 'siswa')
      .order('nama_lengkap', { ascending: true }),
    supabase
      .from('kelas')
      .select(SUPABASE_COLUMNS.kelas)
      .order('nama_kelas', { ascending: true }),
  ]);

  return (
    <AdminSiswaClient
      initialStudents={(siswaData ?? []) as unknown as ProfileWithKelas[]}
      classes={(kelasData ?? []) as KelasRow[]}
    />
  );
}
