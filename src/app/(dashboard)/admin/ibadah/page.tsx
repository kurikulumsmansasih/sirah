import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { AdminIbadahClient } from './AdminIbadahClient';
import type { IbadahMasterRow } from '@/types/database';

export default async function AdminIbadahPage() {
  await requireRole(['admin']);
  const supabase = await createClient();

  const { data } = await supabase
    .from('ibadah_master')
    .select(SUPABASE_COLUMNS.ibadahMaster)
    .order('urutan', { ascending: true });

  return <AdminIbadahClient initialItems={(data ?? []) as IbadahMasterRow[]} />;
}
