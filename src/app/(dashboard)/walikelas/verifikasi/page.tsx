import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { getWalikelasContext } from '@/lib/walikelas/queries';
import { VerifikasiClient } from './VerifikasiClient';
import type { KultumLogRow } from '@/types/database';

export default async function WalikelasVerifikasiPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const supabase = await createClient();
  const { activeClass, students } = await getWalikelasContext(userId, profile.kelas_id);

  const studentIds = students.map((s) => s.id);
  const { data: kultumData } =
    studentIds.length > 0
      ? await supabase
          .from('kultum_logs')
          .select('*')
          .in('user_id', studentIds)
          .order('tanggal', { ascending: false })
          .order('created_at', { ascending: false })
      : { data: [] };

  const studentMap = Object.fromEntries(
    students.map((s) => [
      s.id,
      { nama_lengkap: s.nama_lengkap, nis_nip: s.nis_nip ?? '-' },
    ])
  );

  return (
    <VerifikasiClient
      verifierId={userId}
      className={activeClass?.nama_kelas ?? '-'}
      initialKultums={(kultumData ?? []) as KultumLogRow[]}
      studentMap={studentMap}
    />
  );
}
