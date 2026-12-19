import type { ReactNode } from 'react';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { AppShell } from '@/components/layout/AppShell';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { profile } = await requireRole(['admin', 'walikelas', 'siswa']);
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from('app_settings')
    .select('nama_sekolah, tahun_hijriah')
    .eq('id', 1)
    .maybeSingle();

  return (
    <AppShell
      profile={profile}
      schoolName={settings?.nama_sekolah ?? 'SMA Negeri 1 Sumberasih'}
      tahunHijriah={settings?.tahun_hijriah ?? '1448 H'}
    >
      {children}
    </AppShell>
  );
}
