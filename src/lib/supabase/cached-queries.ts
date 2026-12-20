import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import type { AppSettingsRow, IbadahMasterRow } from '@/types/database';

/**
 * Deduplikasi query app_settings dalam 1 siklus render Server Component
 * (misal antara DashboardLayout dan halaman anak).
 */
export const getAppSettings = cache(async (): Promise<AppSettingsRow | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from('app_settings')
    .select(SUPABASE_COLUMNS.appSettings)
    .eq('id', 1)
    .maybeSingle();

  return (data as AppSettingsRow | null) ?? null;
});

/**
 * Deduplikasi query ibadah_master aktif dalam 1 siklus render Server Component.
 */
export const getActiveIbadahMaster = cache(async (): Promise<IbadahMasterRow[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from('ibadah_master')
    .select(SUPABASE_COLUMNS.ibadahMaster)
    .eq('is_active', true)
    .order('urutan', { ascending: true });

  return (data as IbadahMasterRow[] | null) ?? [];
});
