'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  CheckSquare,
  Mic,
  BookOpen,
  History,
  Trophy,
  UserCircle,
  Users,
  School,
  SlidersHorizontal,
  Megaphone,
  FileSpreadsheet,
  ClipboardCheck,
  Settings,
  LogOut,
  Menu,
  X,
  Maximize2,
  CheckCircle2,
  KeyRound,
  type LucideIcon,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  clearAllLocalMasterCache,
  MASTER_CACHE_KEYS,
  setLocalMasterCache,
} from '@/lib/cache/local-master-cache';
import { useEmbedMode } from '@/hooks/use-embed-mode';
import { LogoutModal } from '@/components/layout/LogoutModal';
import { ChangePasswordModal } from '@/components/layout/ChangePasswordModal';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils/cn';
import type { ProfileWithKelas, UserRole } from '@/types/database';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  mobilePrimary?: boolean;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  admin: [
    { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Pengumuman', href: '/admin/pengumuman', icon: Megaphone },
    { label: 'Kelola Kelas', href: '/admin/kelas', icon: School },
    { label: 'Kelola Siswa', href: '/admin/siswa', icon: Users },
    { label: 'Master Ibadah', href: '/admin/ibadah', icon: SlidersHorizontal },
    { label: 'Ranking Sekolah', href: '/admin/ranking', icon: Trophy },
    { label: 'Download Laporan', href: '/admin/laporan', icon: FileSpreadsheet },
    { label: 'Pengaturan', href: '/admin/pengaturan', icon: Settings },
  ],
  walikelas: [
    { label: 'Dashboard Kelas', href: '/walikelas', icon: LayoutDashboard },
    { label: 'Daftar Siswa', href: '/walikelas/siswa', icon: Users },
    { label: 'Verifikasi Kultum', href: '/walikelas/verifikasi', icon: ClipboardCheck },
    { label: 'Pengumuman', href: '/walikelas/pengumuman', icon: Megaphone },
    { label: 'Ranking Kelas', href: '/walikelas/ranking', icon: Trophy },
    { label: 'Laporan Kelas', href: '/walikelas/laporan', icon: FileSpreadsheet },
  ],
  siswa: [
    { label: 'Dashboard', href: '/siswa', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Checklist Ibadah', href: '/siswa/checklist', icon: CheckSquare, mobilePrimary: true },
    { label: 'Jurnal Kultum', href: '/siswa/kultum', icon: Mic, mobilePrimary: true },
    { label: 'Tadarus', href: '/siswa/tadarus', icon: BookOpen, mobilePrimary: true },
    { label: 'Riwayat', href: '/siswa/riwayat', icon: History, mobilePrimary: true },
    { label: 'Ranking Kelas', href: '/siswa/ranking', icon: Trophy },
    { label: 'Profil & Sertifikat', href: '/siswa/profil', icon: UserCircle },
  ],
};

const ROLE_BADGE_LABEL: Record<UserRole, string> = {
  admin: 'ADMIN',
  walikelas: 'WALI KELAS',
  siswa: 'SISWA',
};

interface AppShellProps {
  profile: ProfileWithKelas;
  schoolName: string;
  tahunHijriah: string;
  children: ReactNode;
}

export function AppShell({
  profile,
  schoolName,
  tahunHijriah,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isEmbedded, fullscreenUrl, notifyParent } = useEmbedMode();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutSuccessOpen, setLogoutSuccessOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const navItems = NAV_BY_ROLE[profile.role] ?? NAV_BY_ROLE.siswa;
  const mobileBottomItems =
    profile.role === 'siswa' ? navItems.filter((item) => item.mobilePrimary) : [];

  const activeItem =
    navItems.find((item) =>
      item.href === `/${profile.role}`
        ? pathname === item.href
        : pathname.startsWith(item.href)
    ) ?? navItems[0];

  useEffect(() => {
    setLocalMasterCache(MASTER_CACHE_KEYS.appSettings, {
      schoolName,
      tahunHijriah,
    });
  }, [schoolName, tahunHijriah]);

  useEffect(() => {
    notifyParent('route', { pathname });
  }, [pathname, notifyParent]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      clearAllLocalMasterCache();
      notifyParent('logout');
      setLogoutOpen(false);
      setLogoutSuccessOpen(true);

      setTimeout(() => {
        setLogoutSuccessOpen(false);
        router.replace(isEmbedded ? '/?embed=1' : '/');
        router.refresh();
      }, 1000);
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  };

  const initial = profile.nama_lengkap.trim().charAt(0).toUpperCase() || 'S';

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-[#0F172A] text-slate-200">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm">
            <Image
              src="/logo-sirah.png"
              alt="Logo SIRAH"
              width={36}
              height={36}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-wide text-white">
              SIRAH
            </p>
            <p className="truncate text-[11px] text-emerald-400">
              Ramadhan {tahunHijriah}
            </p>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* User Card */}
      <div className="mx-3 mt-4 rounded-xl bg-slate-800/80 p-3 ring-1 ring-slate-700/70">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#10B981] to-[#065F46] text-sm font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {profile.nama_lengkap}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="inline-block rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">
                {ROLE_BADGE_LABEL[profile.role]}
              </span>
              {profile.kelas?.nama_kelas && (
                <span className="truncate text-[11px] text-slate-400">
                  {profile.kelas.nama_kelas}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Menu utama">
        {navItems.map((item) => {
          const isActive =
            item.href === `/${profile.role}`
              ? pathname === item.href
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const targetHref = isEmbedded ? `${item.href}?embed=1` : item.href;

          return (
            <Link
              key={item.href}
              href={targetHref}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-gradient-to-r from-[#10B981] to-emerald-600 text-white shadow-md shadow-emerald-950/30'
                  : 'text-slate-300 hover:bg-[#1E293B] hover:text-white'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Action Footer */}
      <div className="space-y-1 border-t border-slate-800 p-3 pb-safe">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setChangePasswordOpen(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          <span>Ubah Password</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setLogoutOpen(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-50 h-full w-72 max-w-[82vw] shadow-2xl">
            {renderSidebarContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="pt-safe flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka navigasi"
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                {activeItem?.label ?? 'SIRAH'}
              </h1>
              <p className="truncate text-xs text-slate-500">
                Selamat datang, {profile.nama_lengkap.split(' ')[0]}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-[#065F46]">{schoolName}</p>
              <p className="text-[11px] text-slate-500">Ramadhan {tahunHijriah}</p>
            </div>

            {isEmbedded && (
              <a
                href={fullscreenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-[#065F46] transition hover:bg-emerald-100"
                title="Buka SIRAH secara penuh di tab baru / pasang PWA"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Buka Layar Penuh</span>
              </a>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main
          className={cn(
            'flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-5',
            mobileBottomItems.length > 0 ? 'pb-24 lg:pb-6' : 'pb-6'
          )}
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>

        {/* Mobile Bottom Navigation untuk Siswa */}
        {mobileBottomItems.length > 0 && (
          <nav
            suppressHydrationWarning
            aria-label="Navigasi cepat siswa"
            className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
          >
            <div className="grid grid-cols-5">
              {mobileBottomItems.map((item) => {
                const isActive =
                  item.href === '/siswa'
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                const targetHref = isEmbedded ? `${item.href}?embed=1` : item.href;

                return (
                  <Link
                    key={item.href}
                    href={targetHref}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition',
                      isActive ? 'text-[#065F46] font-bold' : 'text-slate-500'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-5 w-5',
                        isActive ? 'text-[#10B981]' : 'text-slate-400'
                      )}
                    />
                    <span className="truncate max-w-[68px]">
                      {item.label.replace(' Ibadah', '').replace('Jurnal ', '')}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      <LogoutModal
        open={logoutOpen}
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutOpen(false)}
      />

      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />

      <Modal open={logoutSuccessOpen} maxWidthClass="max-w-sm">
        <div className="py-2 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-[#065F46]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Alhamdulillah!</h3>
          <p className="mt-2 text-sm text-slate-600">Semoga ibadahnya lancar.</p>
        </div>
      </Modal>
    </div>
  );
}
