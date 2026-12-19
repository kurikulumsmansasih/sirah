import type { JamMulaiField, PrayerSchedule } from '@/types/database';
import { getNowWibParts, getTodayWib } from '@/lib/utils/date-wib';

const FIELD_LABELS: Record<JamMulaiField, string> = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
};

export function parseHhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Validasi apakah tanggal pengisian valid (tidak boleh melebihi hari ini WIB)
 * dan apakah waktu ibadah tertentu sudah masuk jika tanggal = hari ini WIB.
 */
export function validatePrayerTimeWindow(params: {
  selectedDate: string;
  jamMulaiField: JamMulaiField | null;
  prayerSchedule: PrayerSchedule;
  isUdzur?: boolean;
}): { allowed: boolean; reason?: string } {
  const todayWib = getTodayWib();
  if (params.selectedDate > todayWib) {
    return {
      allowed: false,
      reason: 'Tidak dapat mengisi amaliyah untuk tanggal yang belum tiba.',
    };
  }

  // Untuk tanggal lampau atau ibadah tanpa jam mulai atau saat Udzur Syar'i -> diizinkan
  if (params.selectedDate < todayWib || !params.jamMulaiField || params.isUdzur) {
    return { allowed: true };
  }

  const targetTimeStr = params.prayerSchedule[params.jamMulaiField];
  if (!targetTimeStr) return { allowed: true };

  const nowWib = getNowWibParts();
  const targetMinutes = parseHhmmToMinutes(targetTimeStr);

  if (nowWib.totalMinutes < targetMinutes) {
    const label = FIELD_LABELS[params.jamMulaiField];
    return {
      allowed: false,
      reason: `Belum masuk waktu ${label.toLowerCase()} (${targetTimeStr} WIB).`,
    };
  }

  return { allowed: true };
}

export function getNextPrayerInfo(schedule: PrayerSchedule, nowDate = new Date()) {
  const now = getNowWibParts(nowDate);
  const slots: Array<{ key: JamMulaiField; label: string; time: string }> = [
    { key: 'imsak', label: 'IMSAK', time: schedule.imsak },
    { key: 'subuh', label: 'SUBUH', time: schedule.subuh },
    { key: 'dzuhur', label: 'DZUHUR', time: schedule.dzuhur },
    { key: 'ashar', label: 'ASHAR', time: schedule.ashar },
    { key: 'maghrib', label: 'MAGHRIB', time: schedule.maghrib },
    { key: 'isya', label: 'ISYA', time: schedule.isya },
  ];

  for (const slot of slots) {
    const slotSec = parseHhmmToMinutes(slot.time) * 60;
    if (slotSec > now.totalSeconds) {
      const diff = slotSec - now.totalSeconds;
      return {
        nextKey: slot.key,
        nextLabel: slot.label,
        nextTime: slot.time,
        countdown: formatSecondsToHhMmSs(diff),
        slots,
      };
    }
  }

  // Setelah Isya -> hitung menuju Imsak esok hari
  const imsakSec = parseHhmmToMinutes(schedule.imsak) * 60;
  const diff = 24 * 3600 - now.totalSeconds + imsakSec;
  return {
    nextKey: 'imsak' as JamMulaiField,
    nextLabel: 'IMSAK',
    nextTime: schedule.imsak,
    countdown: formatSecondsToHhMmSs(diff),
    slots,
  };
}

function formatSecondsToHhMmSs(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}
