import type { PrayerSchedule } from '@/types/database';
import { getTodayWib } from '@/lib/utils/date-wib';

interface CachedEntry {
  data: PrayerSchedule;
  expiresAt: number;
}

const dailyPrayerCache = new Map<string, CachedEntry>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 jam

const FALLBACK_SCHEDULE: Omit<PrayerSchedule, 'tanggal' | 'lokasi' | 'kotaId'> = {
  tanggalHijriah: 'Ramadhan 1448 H',
  imsak: '04:00',
  subuh: '04:10',
  terbit: '05:25',
  dhuha: '05:50',
  dzuhur: '11:40',
  ashar: '14:50',
  maghrib: '17:50',
  isya: '19:02',
  sumber: 'fallback',
};

function sanitizeHhmm(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const match = raw.match(/\b(\d{2}:\d{2})\b/);
  return match ? match[1] : fallback;
}

function toDdmmyyyy(yyyyMmDd: string): string {
  const [y, m, d] = yyyyMmDd.split('-');
  if (!y || !m || !d) return yyyyMmDd;
  return `${d}-${m}-${y}`;
}

async function fetchAladhanData(params: {
  dateStr: string;
  latitude: number;
  longitude: number;
  lokasi: string;
  kotaId: string;
}): Promise<{ schedule: Partial<PrayerSchedule>; hijri: string | null }> {
  try {
    const ddmmyyyy = toDdmmyyyy(params.dateStr);
    const url = `https://api.aladhan.com/v1/timings/${ddmmyyyy}?latitude=${encodeURIComponent(
      String(params.latitude)
    )}&longitude=${encodeURIComponent(String(params.longitude))}&method=20`;

    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return { schedule: {}, hijri: null };

    const json = (await res.json()) as {
      code?: number;
      data?: {
        timings?: Record<string, string>;
        date?: {
          hijri?: {
            day?: string;
            month?: { en?: string };
            year?: string;
          };
        };
      };
    };

    const timings = json?.data?.timings;
    const hijriObj = json?.data?.date?.hijri;
    const hijri =
      hijriObj?.day && hijriObj?.month?.en && hijriObj?.year
        ? `${hijriObj.day} ${hijriObj.month.en} ${hijriObj.year} H`
        : null;

    if (!timings) return { schedule: {}, hijri };

    return {
      hijri,
      schedule: {
        tanggal: params.dateStr,
        lokasi: params.lokasi,
        kotaId: params.kotaId,
        imsak: sanitizeHhmm(timings.Imsak, FALLBACK_SCHEDULE.imsak),
        subuh: sanitizeHhmm(timings.Fajr, FALLBACK_SCHEDULE.subuh),
        terbit: sanitizeHhmm(timings.Sunrise, FALLBACK_SCHEDULE.terbit),
        dhuha: FALLBACK_SCHEDULE.dhuha,
        dzuhur: sanitizeHhmm(timings.Dhuhr, FALLBACK_SCHEDULE.dzuhur),
        ashar: sanitizeHhmm(timings.Asr, FALLBACK_SCHEDULE.ashar),
        maghrib: sanitizeHhmm(timings.Maghrib, FALLBACK_SCHEDULE.maghrib),
        isya: sanitizeHhmm(timings.Isha, FALLBACK_SCHEDULE.isya),
        sumber: 'aladhan',
      },
    };
  } catch {
    return { schedule: {}, hijri: null };
  }
}

export async function getPrayerTimes(options?: {
  date?: string;
  kotaId?: string;
  kotaNama?: string;
  latitude?: number;
  longitude?: number;
  useCoordsOnly?: boolean;
}): Promise<PrayerSchedule> {
  const dateStr = options?.date || getTodayWib();
  const kotaId = (options?.kotaId || '1622').replace(/[^0-9]/g, '') || '1622';
  const kotaNama = options?.kotaNama || 'KAB. PROBOLINGGO';
  const latitude = typeof options?.latitude === 'number' ? options.latitude : -7.7543;
  const longitude = typeof options?.longitude === 'number' ? options.longitude : 113.2159;
  const useCoordsOnly = Boolean(options?.useCoordsOnly);

  const cacheKey = useCoordsOnly
    ? `${dateStr}:geo:${latitude.toFixed(2)}:${longitude.toFixed(2)}`
    : `${dateStr}:kota:${kotaId}`;

  const now = Date.now();
  const cached = dailyPrayerCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  if (useCoordsOnly) {
    const aladhan = await fetchAladhanData({
      dateStr,
      latitude,
      longitude,
      lokasi: kotaNama,
      kotaId,
    });

    if (aladhan.schedule.subuh) {
      const result: PrayerSchedule = {
        ...FALLBACK_SCHEDULE,
        ...aladhan.schedule,
        tanggal: dateStr,
        lokasi: kotaNama,
        kotaId: 'geo',
        tanggalHijriah: aladhan.hijri || FALLBACK_SCHEDULE.tanggalHijriah,
        sumber: 'aladhan',
      };
      dailyPrayerCache.set(cacheKey, { data: result, expiresAt: now + CACHE_TTL_MS });
      return result;
    }

    const fallbackResult: PrayerSchedule = {
      ...FALLBACK_SCHEDULE,
      tanggal: dateStr,
      lokasi: kotaNama,
      kotaId: 'geo',
      tanggalHijriah: aladhan.hijri || FALLBACK_SCHEDULE.tanggalHijriah,
      sumber: 'fallback',
    };
    dailyPrayerCache.set(cacheKey, { data: fallbackResult, expiresAt: now + 30 * 60 * 1000 });
    return fallbackResult;
  }

  // Jalankan MyQuran (utama) dan Aladhan (tanggal Hijriah & cadangan) secara paralel dengan timeout 2.5 detik
  const myQuranUrl = `https://api.myquran.com/v2/sholat/jadwal/${kotaId}/${dateStr}`;
  const [aladhan, myQuranRes] = await Promise.all([
    fetchAladhanData({
      dateStr,
      latitude,
      longitude,
      lokasi: kotaNama,
      kotaId,
    }),
    fetch(myQuranUrl, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2500),
    }).catch(() => null),
  ]);

  try {
    if (myQuranRes && myQuranRes.ok) {
      const json = (await myQuranRes.json()) as {
        status?: boolean;
        data?: {
          lokasi?: string;
          jadwal?: {
            imsak?: string;
            subuh?: string;
            terbit?: string;
            dhuha?: string;
            dzuhur?: string;
            ashar?: string;
            maghrib?: string;
            isya?: string;
          };
        };
      };

      const j = json?.data?.jadwal;
      if (json?.status && j) {
        const result: PrayerSchedule = {
          tanggal: dateStr,
          tanggalHijriah: aladhan.hijri || FALLBACK_SCHEDULE.tanggalHijriah,
          lokasi: json.data?.lokasi || kotaNama,
          kotaId,
          imsak: sanitizeHhmm(j.imsak, FALLBACK_SCHEDULE.imsak),
          subuh: sanitizeHhmm(j.subuh, FALLBACK_SCHEDULE.subuh),
          terbit: sanitizeHhmm(j.terbit, FALLBACK_SCHEDULE.terbit),
          dhuha: sanitizeHhmm(j.dhuha, FALLBACK_SCHEDULE.dhuha),
          dzuhur: sanitizeHhmm(j.dzuhur, FALLBACK_SCHEDULE.dzuhur),
          ashar: sanitizeHhmm(j.ashar, FALLBACK_SCHEDULE.ashar),
          maghrib: sanitizeHhmm(j.maghrib, FALLBACK_SCHEDULE.maghrib),
          isya: sanitizeHhmm(j.isya, FALLBACK_SCHEDULE.isya),
          sumber: 'myquran',
        };
        dailyPrayerCache.set(cacheKey, { data: result, expiresAt: now + CACHE_TTL_MS });
        return result;
      }
    }
  } catch {
    // Fallback ke Aladhan atau jadwal default
  }

  const fallbackResult: PrayerSchedule = {
    ...FALLBACK_SCHEDULE,
    ...aladhan.schedule,
    tanggal: dateStr,
    lokasi: kotaNama,
    kotaId,
    tanggalHijriah: aladhan.hijri || FALLBACK_SCHEDULE.tanggalHijriah,
    sumber: aladhan.schedule.subuh ? 'aladhan' : 'fallback',
  };

  dailyPrayerCache.set(cacheKey, { data: fallbackResult, expiresAt: now + 30 * 60 * 1000 });
  return fallbackResult;
}
