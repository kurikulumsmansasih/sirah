import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { getWalikelasContext } from '@/lib/walikelas/queries';
import { WaliPengumumanClient } from './WaliPengumumanClient';
import type { PengumumanRow } from '@/types/database';

export default async function WalikelasPengumumanPage() {
  const { userId, profile } = await requireRole(['walikelas']);
  const supabase = await createClient();
  const { activeClass } = await getWalikelasContext(userId, profile.kelas_id);

  const { data } = activeClass
    ? await supabase
        .from('pengumuman')
        .select(SUPABASE_COLUMNS.pengumuman)
        .or(`created_by.eq.${userId},kelas_id.eq.${activeClass.id}`)
        .order('created_at', { ascending: false })
        .limit(100)
    : { data: [] };

  return (
    <WaliPengumumanClient
      userId={userId}
      activeClass={activeClass}
      initialAnnouncements={(data ?? []) as PengumumanRow[]}
    />
  );
}
