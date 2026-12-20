import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import type { KelasRow, ProfileRow } from '@/types/database';

export const getWalikelasContext = cache(
  async (userId: string, fallbackKelasId: string | null) => {
    const supabase = await createClient();

    const { data: classesData } = await supabase
      .from('kelas')
      .select(SUPABASE_COLUMNS.kelas)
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
      .select(SUPABASE_COLUMNS.profileSiswaKelas)
      .eq('role', 'siswa')
      .eq('kelas_id', activeClass.id)
      .order('nama_lengkap', { ascending: true });

    return {
      activeClass,
      assignedClasses,
      students: (studentsData ?? []) as ProfileRow[],
    };
  }
);
