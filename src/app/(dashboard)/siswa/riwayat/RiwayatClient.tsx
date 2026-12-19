'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, HeartHandshake, Mic, BookOpen } from 'lucide-react';
import { formatTanggalIndo, getRamadhanDates } from '@/lib/utils/date-wib';
import { cn } from '@/lib/utils/cn';
import type {
  IbadahLogRow,
  IbadahMasterRow,
  KultumLogRow,
  TadarusLogRow,
} from '@/types/database';

interface RiwayatClientProps {
  todayWib: string;
  ramadhanStart: string;
  tahunHijriah: string;
  ibadahMaster: IbadahMasterRow[];
  ibadahLogs: IbadahLogRow[];
  kultumLogs: KultumLogRow[];
  tadarusLogs: TadarusLogRow[];
}

export function RiwayatClient({
  todayWib,
  ramadhanStart,
  tahunHijriah,
  ibadahMaster,
  ibadahLogs,
  kultumLogs,
  tadarusLogs,
}: RiwayatClientProps) {
  const ramadhanDates = useMemo(() => getRamadhanDates(ramadhanStart, 30), [ramadhanStart]);
  const defaultSelected = ramadhanDates.includes(todayWib)
    ? todayWib
    : ramadhanDates[0] ?? todayWib;
  const [selectedDate, setSelectedDate] = useState(defaultSelected);

  const ibadahById = useMemo(
    () => new Map(ibadahMaster.map((item) => [item.id, item])),
    [ibadahMaster]
  );

  const totalActiveMaster = Math.max(1, ibadahMaster.length);

  const dayStatuses = useMemo(() => {
    return ramadhanDates.map((dateStr, index) => {
      const logsForDay = ibadahLogs.filter((l) => l.tanggal === dateStr);
      const completedCount = logsForDay.filter((l) => l.is_completed).length;
      const udzurCount = logsForDay.filter((l) => l.is_udzur).length;
      const kultumDay = kultumLogs.filter((k) => k.tanggal === dateStr);
      const tadarusDay = tadarusLogs.filter((t) => t.tanggal === dateStr);

      let status: 'tuntas' | 'sebagian' | 'udzur' | 'kosong' = 'kosong';
      if (udzurCount > 0 && completedCount === 0) {
        status = 'udzur';
      } else if (completedCount >= Math.ceil(totalActiveMaster * 0.7)) {
        status = 'tuntas';
      } else if (completedCount > 0 || kultumDay.length > 0 || tadarusDay.length > 0) {
        status = 'sebagian';
      }

      return {
        dayNumber: index + 1,
        dateStr,
        status,
        completedCount,
      };
    });
  }, [ramadhanDates, ibadahLogs, kultumLogs, tadarusLogs, totalActiveMaster]);

  const selectedIbadah = ibadahLogs.filter(
    (l) => l.tanggal === selectedDate && (l.is_completed || l.is_udzur)
  );
  const selectedKultum = kultumLogs.filter((k) => k.tanggal === selectedDate);
  const selectedTadarus = tadarusLogs.filter((t) => t.tanggal === selectedDate);

  return (
    <div className="space-y-5">
      {/* Grid Kalender 30 Hari Ramadhan */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                Kalender Ibadah Ramadhan {tahunHijriah}
              </h2>
              <p className="text-xs text-slate-500">
                Ketuk tanggal untuk melihat rincian catatan amaliyah
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#065F46]">
              <span className="h-3 w-3 rounded bg-[#10B981]" /> Tuntas
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="h-3 w-3 rounded bg-amber-400" /> Sebagian
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-700">
              <span className="h-3 w-3 rounded bg-sky-400" /> Udzur
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="h-3 w-3 rounded bg-slate-200" /> Kosong
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10">
          {dayStatuses.map((day) => {
            const isSelected = day.dateStr === selectedDate;
            return (
              <button
                key={day.dateStr}
                type="button"
                onClick={() => setSelectedDate(day.dateStr)}
                className={cn(
                  'flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition',
                  day.status === 'tuntas' &&
                    'border-emerald-300 bg-emerald-500 text-white',
                  day.status === 'sebagian' &&
                    'border-amber-300 bg-amber-100 text-amber-900',
                  day.status === 'udzur' && 'border-sky-300 bg-sky-100 text-sky-900',
                  day.status === 'kosong' &&
                    'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100',
                  isSelected && 'ring-2 ring-[#065F46] ring-offset-2'
                )}
              >
                <span className="text-[10px] font-bold uppercase opacity-80">
                  Hari
                </span>
                <span className="text-base font-extrabold">{day.dayNumber}</span>
                <span className="text-[10px] opacity-80">{day.dateStr.slice(5)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detail Tanggal Terpilih */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h3 className="text-base font-extrabold text-slate-900">
          Detail Catatan: {formatTanggalIndo(selectedDate)}
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Ibadah */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#065F46] uppercase">
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
              Checklist Ibadah ({selectedIbadah.length})
            </h4>
            {selectedIbadah.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada checklist pada tanggal ini.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {selectedIbadah.map((log) => {
                  const master = ibadahById.get(log.ibadah_id);
                  return (
                    <li
                      key={log.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5"
                    >
                      <span className="font-medium text-slate-800">
                        {master?.nama_ibadah ?? 'Ibadah'}
                      </span>
                      {log.is_udzur ? (
                        <span className="inline-flex items-center gap-1 font-bold text-sky-600">
                          <HeartHandshake className="h-3 w-3" /> Udzur
                        </span>
                      ) : (
                        <span className="font-bold text-[#10B981]">
                          +{log.poin_earned}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Kultum */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-purple-700 uppercase">
              <Mic className="h-4 w-4" />
              Jurnal Kultum ({selectedKultum.length})
            </h4>
            {selectedKultum.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada kultum pada tanggal ini.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {selectedKultum.map((k) => (
                  <li key={k.id} className="rounded-lg bg-white p-2.5">
                    <p className="font-bold text-slate-900">{k.judul}</p>
                    <p className="text-slate-500">{k.penceramah}</p>
                    <p className="mt-1 font-bold text-[#065F46]">+{k.poin_earned} poin</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Tadarus */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-700 uppercase">
              <BookOpen className="h-4 w-4" />
              Tadarus Al-Quran ({selectedTadarus.length})
            </h4>
            {selectedTadarus.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada tadarus pada tanggal ini.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {selectedTadarus.map((t) => (
                  <li key={t.id} className="rounded-lg bg-white p-2.5">
                    <p className="font-bold text-slate-900">
                      {t.nama_surah} (Ayat {t.ayat_mulai}–{t.ayat_selesai})
                    </p>
                    <p className="text-slate-500">
                      Juz {t.juz_mulai}–{t.juz_selesai} &bull; {t.jumlah_halaman} halaman
                    </p>
                    <p className="mt-1 font-bold text-[#065F46]">+{t.poin_earned} poin</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
