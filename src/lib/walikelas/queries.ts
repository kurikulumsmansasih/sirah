import { createClient } from '@/lib/supabase/server';
import type { KelasRow, ProfileRow } from '@/types/database';

export async function getWalikelasContext(userId: string, fallbackKelasId: string | null) {
  const supabase = await createClient();

  const { data: classesData } = await supabase
    .from('kelas')
    .select('*')
    .order('nama_kelas', { ascending: true });

  const allClasses = (classesData ?? []) as KelasRow[];
  const assignedClasses = allClasses.filter(
    (k) => k.wali_kelas_id === userId || (fallbackKelasId && k.id === fallbackKelasId)
  );

  const activeClass = assignedClasses[0] ?? null;

  if (!activeClass) {
    return {
      activeClass: null,
      assignedClasses: [] as KelasRow[],
      students: [] as ProfileRow[],
    };
  }

  const { data: studentsData } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'siswa')
    .eq('kelas_id', activeClass.id)
    .order('nama_lengkap', { ascending: true });

  return {
    activeClass,
    assignedClasses,
    students: (studentsData ?? []) as ProfileRow[],
  };
}
