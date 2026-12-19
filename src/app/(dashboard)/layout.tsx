import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/session';
import { getAppSettings } from '@/lib/supabase/cached-queries';
import { AppShell } from '@/components/layout/AppShell';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ profile }, settings] = await Promise.all([
    requireRole(['admin', 'walikelas', 'siswa']),
    getAppSettings(),
  ]);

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
