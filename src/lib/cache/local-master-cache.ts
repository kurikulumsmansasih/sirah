const CACHE_PREFIX = 'sirah_master_';
const DEFAULT_DAILY_TTL_MS = 24 * 60 * 60 * 1000;

interface CacheEnvelope<T> {
  data: T;
  expiresAt: number;
}

export const MASTER_CACHE_KEYS = {
  appSettings: 'app_settings',
  ibadahMaster: 'ibadah_master',
  kelasList: 'kelas_list',
} as const;

/**
 * Menyimpan data master non-sensitif di localStorage dengan masa berlaku (TTL) harian.
 * Jangan pernah digunakan untuk token, kredensial, atau data pribadi sensitif.
 */
export function setLocalMasterCache<T>(
  key: string,
  data: T,
  ttlMs: number = DEFAULT_DAILY_TTL_MS
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CacheEnvelope<T> = {
      data,
      expiresAt: Date.now() + ttlMs,
    };
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
  } catch {
    // Abaikan error quota atau mode privat browser
  }
}

/**
 * Mengambil data master non-sensitif dari localStorage jika belum kedaluwarsa.
 */
export function getLocalMasterCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      return null;
    }
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

/**
 * Menghapus satu kunci cache master (dipanggil setelah aksi tambah/edit/hapus).
 */
export function invalidateLocalMasterCache(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
  } catch {
    // Abaikan error storage
  }
}

/**
 * Membersihkan seluruh cache data master lokal saat logout.
 */
export function clearAllLocalMasterCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Abaikan error storage
  }
}
