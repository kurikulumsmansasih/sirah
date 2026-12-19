'use client';

import { useEffect, useState } from 'react';
import { MapPin, RefreshCw, Clock } from 'lucide-react';
import { getNextPrayerInfo } from '@/lib/prayer/validation';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils/cn';
import type { PrayerSchedule } from '@/types/database';

const PRESET_CITIES = [
  { kotaId: '1622', label: 'Kab. Probolinggo (Default)' },
  { kotaId: '1637', label: 'Kota Probolinggo' },
  { kotaId: '1620', label: 'Kab. Pasuruan' },
  { kotaId: '1615', label: 'Kab. Lumajang' },
  { kotaId: '1610', label: 'Kab. Jember' },
  { kotaId: '1617', label: 'Kab. Malang' },
  { kotaId: '1638', label: 'Kota Surabaya' },
  { kotaId: '1301', label: 'DKI Jakarta' },
];

interface PrayerTimesWidgetProps {
  initialSchedule: PrayerSchedule;
}

export function PrayerTimesWidget({ initialSchedule }: PrayerTimesWidgetProps) {
  const [schedule, setSchedule] = useState<PrayerSchedule>(initialSchedule);
  const [now, setNow] = useState<Date>(() => new Date());
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const nextInfo = getNextPrayerInfo(schedule, now);

  const handleCitySelect = async (kotaId: string, label: string) => {
    setLoadingGeo(true);
    setGeoNotice(null);
    try {
      const res = await fetch(
        `/api/prayer-times?kotaId=${encodeURIComponent(kotaId)}&lokasi=${encodeURIComponent(label)}`
      );
      if (res.ok) {
        const data = (await res.json()) as PrayerSchedule;
        setSchedule(data);
        setCityModalOpen(false);
      }
    } finally {
      setLoadingGeo(false);
    }
  };

  const handleUpdateLocation = () => {
    setGeoNotice(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice('Browser tidak mendukung GPS. Silakan pilih kota secara manual.');
      setCityModalOpen(true);
      return;
    }

    setLoadingGeo(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `/api/prayer-times?lat=${latitude.toFixed(4)}&lng=${longitude.toFixed(4)}&lokasi=${encodeURIComponent(
              'Lokasi Saat Ini'
            )}`
          );
          if (res.ok) {
            const data = (await res.json()) as PrayerSchedule;
            setSchedule(data);
          } else {
            setCityModalOpen(true);
          }
        } catch {
          setCityModalOpen(true);
        } finally {
          setLoadingGeo(false);
        }
      },
      () => {
        setLoadingGeo(false);
        setGeoNotice(
          'Izin lokasi dibatasi di browser/iframe. Anda tetap dapat memilih kota secara manual.'
        );
        setCityModalOpen(true);
      },
      { timeout: 6000 }
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[#065F46]">
            <Clock className="h-4 w-4 text-[#10B981]" />
            <span>Jadwal Sholat</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-rose-500" />
              {schedule.lokasi}
            </span>
            <button
              type="button"
              onClick={handleUpdateLocation}
              disabled={loadingGeo}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#065F46] transition hover:bg-emerald-100 disabled:opacity-60"
            >
              <RefreshCw className={cn('h-3 w-3', loadingGeo && 'animate-spin')} />
              <span>Update Lokasi</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">{schedule.tanggalHijriah}</p>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-bold tracking-wider text-slate-400">
            MENUJU {nextInfo.nextLabel}
          </p>
          <p className="font-mono text-xl font-extrabold tracking-tight text-[#065F46] sm:text-2xl">
            {nextInfo.countdown}
          </p>
        </div>
      </div>

      {geoNotice && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
          {geoNotice}
        </p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {nextInfo.slots.map((slot) => {
          const isNext = slot.key === nextInfo.nextKey;
          return (
            <div
              key={slot.key}
              className={cn(
                'rounded-xl border px-2 py-2.5 text-center transition',
                isNext
                  ? 'border-orange-500 bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md shadow-orange-500/20'
                  : 'border-slate-200 bg-slate-50/70 text-slate-800'
              )}
            >
              <p
                className={cn(
                  'text-[10px] font-bold tracking-wider',
                  isNext ? 'text-orange-100' : 'text-slate-400'
                )}
              >
                {slot.label}
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold sm:text-base">
                {slot.time}
              </p>
            </div>
          );
        })}
      </div>

      <Modal
        open={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        title="Pilih Kota / Kabupaten Jadwal Sholat"
      >
        <p className="mb-3 text-xs text-slate-600">
          Gunakan pilihan manual berikut jika izin GPS dibatasi browser atau iframe.
        </p>
        <div className="space-y-2">
          {PRESET_CITIES.map((city) => (
            <button
              key={city.kotaId}
              type="button"
              disabled={loadingGeo}
              onClick={() => handleCitySelect(city.kotaId, city.label)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50"
            >
              <span>{city.label}</span>
              <span className="text-xs font-semibold text-[#065F46]">Pilih</span>
            </button>
          ))}
        </div>
      </Modal>
    </section>
  );
}
