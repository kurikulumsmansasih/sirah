const WIB_TIMEZONE = 'Asia/Jakarta';

/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD pada zona waktu Asia/Jakarta (WIB).
 */
export function getTodayWib(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Mengembalikan jam & menit saat ini di zona waktu WIB dalam format { hours, minutes, seconds, hhmm, totalSeconds }.
 */
export function getNowWibParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: WIB_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const hours = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minutes = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const seconds = Number(parts.find((p) => p.type === 'second')?.value ?? '0');

  return {
    hours,
    minutes,
    seconds,
    hhmm: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
    totalMinutes: hours * 60 + minutes,
    totalSeconds: hours * 3600 + minutes * 60 + seconds,
  };
}

/**
 * Format tanggal YYYY-MM-DD menjadi label Indonesia (misal: "Senin, 8 Februari 2027").
 */
export function formatTanggalIndo(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d, 5, 0, 0));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export function formatTanggalSingkat(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d, 5, 0, 0));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

/**
 * Mengembalikan daftar 30 tanggal Ramadhan (YYYY-MM-DD) mulai dari tanggal_awal_ramadhan.
 */
export function getRamadhanDates(startDateStr: string, totalDays = 30): string[] {
  const [y, m, d] = startDateStr.split('-').map(Number);
  if (!y || !m || !d) return [];
  const startUtc = Date.UTC(y, m - 1, d);
  const dates: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    const dt = new Date(startUtc + i * 86_400_000);
    dates.push(dt.toISOString().slice(0, 10));
  }
  return dates;
}

/**
 * Menghitung hari ke-X Ramadhan berdasarkan tanggal hari ini (WIB) dan tanggal_awal_ramadhan.
 * Jika sebelum awal Ramadhan -> 0; jika lewat 30 -> 30.
 */
export function getRamadhanDayNumber(startDateStr: string, targetDateStr = getTodayWib()): number {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  if (!sy || !sm || !sd || !ty || !tm || !td) return 1;
  const startMs = Date.UTC(sy, sm - 1, sd);
  const targetMs = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.floor((targetMs - startMs) / 86_400_000) + 1;
  if (diffDays < 1) return 0;
  if (diffDays > 30) return 30;
  return diffDays;
}

/**
 * Menggeser tanggal YYYY-MM-DD sebanyak delta hari.
 */
export function addDaysWib(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + deltaDays * 86_400_000);
  return dt.toISOString().slice(0, 10);
}
