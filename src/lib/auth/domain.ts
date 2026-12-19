import type { UserRole } from '@/types/database';

const DEFAULT_APP_DOMAIN = 'smansasihsmart.online';

export function getAppDomain(): string {
  return (process.env.NEXT_PUBLIC_APP_DOMAIN || DEFAULT_APP_DOMAIN).trim().toLowerCase();
}

export function getStudentEmailDomain(): string {
  return `siswa.${getAppDomain()}`;
}

export function getStaffEmailDomain(): string {
  return `guru.${getAppDomain()}`;
}

/**
 * Mengubah Username (admin / NIS / NIP) atau Email menjadi daftar kandidat email untuk login Supabase Auth.
 * - Jika input sudah mengandung '@', gunakan langsung (lowercase).
 * - Jika tanpa '@':
 *   - 'admin' -> coba admin@smansasihsmart.online dan admin@guru.smansasihsmart.online
 *   - NIS/NIP -> coba <id>@siswa.smansasihsmart.online lalu <id>@guru.smansasihsmart.online
 */
export function resolveLoginEmailCandidates(identifier: string): string[] {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return [];

  if (clean.includes('@')) {
    return [clean];
  }

  const sanitizedId = clean.replace(/[^a-z0-9._-]/g, '');
  if (!sanitizedId) return [];

  if (sanitizedId === 'admin') {
    return [
      `admin@${getAppDomain()}`,
      `admin@${getStaffEmailDomain()}`,
      `admin@${getStudentEmailDomain()}`,
    ];
  }

  return [
    `${sanitizedId}@${getStudentEmailDomain()}`,
    `${sanitizedId}@${getStaffEmailDomain()}`,
    `${sanitizedId}@${getAppDomain()}`,
  ];
}

export function buildStudentInternalEmail(nis: string): string {
  const clean = nis.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return `${clean}@${getStudentEmailDomain()}`;
}

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'walikelas':
      return '/walikelas';
    default:
      return '/siswa';
  }
}
