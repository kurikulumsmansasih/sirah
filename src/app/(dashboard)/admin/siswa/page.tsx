import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { AdminSiswaClient } from './AdminSiswaClient';
import type { KelasRow, ProfileWithKelas } from '@/types/database';

export default async function AdminSiswaPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const [{ data: siswaData }, { data: kelasData }] = await Promise.all([
    supabase
      .from('profiles')
      .select('*, kelas:kelas_id(id, nama_kelas, tingkat)')
      .eq('role', 'siswa')
      .order('nama_lengkap', { ascending: true }),
    supabase.from('kelas').select('*').order('nama_kelas', { ascending: true }),
  ]);

  return (
    <AdminSiswaClient
      initialStudents={(siswaData ?? []) as ProfileWithKelas[]}
      classes={(kelasData ?? []) as KelasRow[]}
    />
  );
}
