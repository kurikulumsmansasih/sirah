'use client';

import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Calendar,
  Save,
  Info,
  HeartHandshake,
  Clock,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { validatePrayerTimeWindow } from '@/lib/prayer/validation';
import { StatusModal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils/cn';
import type { IbadahLogRow, IbadahMasterRow, PrayerSchedule } from '@/types/database';

interface DraftEntry {
  is_completed: boolean;
  is_udzur: boolean;
  catatan: string;
}

interface ChecklistClientProps {
  userId: string;
  todayWib: string;
  schedule: PrayerSchedule;
  ibadahMaster: IbadahMasterRow[];
  initialLogs: IbadahLogRow[];
  poinTadarusPerHalaman: number;
}

export function ChecklistClient({
  userId,
  todayWib,
  schedule,
  ibadahMaster,
  initialLogs,
  poinTadarusPerHalaman,
}: ChecklistClientProps) {
  const [selectedDate, setSelectedDate] = useState(todayWib);
  const [logs, setLogs] = useState<IbadahLogRow[]>(initialLogs);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'dirty' | 'saving' | 'saved' | 'error'>('idle');
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({
    open: false,
    variant: 'success',
    title: '',
    message: '',
  });

  const buildDraftForDate = (dateStr: string, sourceLogs: IbadahLogRow[]) => {
    const map: Record<string, DraftEntry> = {};
    const forDate = sourceLogs.filter((l) => l.tanggal === dateStr);
    for (const item of ibadahMaster) {
      const existing = forDate.find((l) => l.ibadah_id === item.id);
      map[item.id] = {
        is_completed: existing?.is_completed ?? false,
        is_udzur: existing?.is_udzur ?? false,
        catatan: existing?.catatan ?? '',
      };
    }
    return map;
  };

  const [draft, setDraft] = useState<Record<string, DraftEntry>>(() =>
    buildDraftForDate(todayWib, initialLogs)
  );

  const [sharedNote, setSharedNote] = useState<string>(() => {
    const withNote = initialLogs.find((l) => l.tanggal === todayWib && l.catatan);
    return withNote?.catatan ?? '';
  });

  const handleDateChange = (newDate: string) => {
    if (!newDate) return;
    if (newDate > todayWib) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Tanggal Belum Berlaku',
        message: 'Kamu hanya dapat mengisi checklist ibadah hingga tanggal hari ini.',
      });
      return;
    }
    setSelectedDate(newDate);
    setDraft(buildDraftForDate(newDate, logs));
    const withNote = logs.find((l) => l.tanggal === newDate && l.catatan);
    setSharedNote(withNote?.catatan ?? '');
    setSaveStatus('idle');
  };

  const toggleCompleted = (item: IbadahMasterRow) => {
    const current = draft[item.id] ?? { is_completed: false, is_udzur: false, catatan: '' };
    const nextCompleted = !current.is_completed;

    if (nextCompleted) {
      const check = validatePrayerTimeWindow({
        selectedDate,
        jamMulaiField: item.jam_mulai_field,
        prayerSchedule: schedule,
        isUdzur: false,
      });

      if (!check.allowed) {
        setModalState({
          open: true,
          variant: 'error',
          title: 'Error',
          message: check.reason ?? 'Belum masuk waktu ibadah ini.',
        });
        return;
      }
    }

    setDraft((prev) => ({
      ...prev,
      [item.id]: {
        ...current,
        is_completed: nextCompleted,
        is_udzur: nextCompleted ? false : current.is_udzur,
      },
    }));
    setSaveStatus('dirty');
  };

  const toggleUdzur = (item: IbadahMasterRow) => {
    if (!item.bisa_udzur) return;
    const current = draft[item.id] ?? { is_completed: false, is_udzur: false, catatan: '' };
    const nextUdzur = !current.is_udzur;

    setDraft((prev) => ({
      ...prev,
      [item.id]: {
        ...current,
        is_udzur: nextUdzur,
        is_completed: nextUdzur ? false : current.is_completed,
      },
    }));
    setSaveStatus('dirty');
  };

  const estimatedDailyPoints = useMemo(() => {
    return ibadahMaster.reduce((sum, item) => {
      const entry = draft[item.id];
      if (entry?.is_completed && !entry.is_udzur) {
        return sum + item.poin;
      }
      return sum;
    }, 0);
  }, [ibadahMaster, draft]);

  const handleSave = async () => {
    if (selectedDate > todayWib) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Error',
        message: 'Tidak dapat menyimpan checklist untuk tanggal mendatang.',
      });
      return;
    }

    // Validasi ulang jam sholat sebelum kirim
    for (const item of ibadahMaster) {
      const entry = draft[item.id];
      if (entry?.is_completed && !entry.is_udzur) {
        const check = validatePrayerTimeWindow({
          selectedDate,
          jamMulaiField: item.jam_mulai_field,
          prayerSchedule: schedule,
          isUdzur: false,
        });
        if (!check.allowed) {
          setModalState({
            open: true,
            variant: 'error',
            title: 'Error',
            message: check.reason ?? `Belum masuk waktu ${item.nama_ibadah}.`,
          });
          return;
        }
      }
    }

    setSaving(true);
    setSaveStatus('saving');
    const previousLogs = logs;
    try {
      const supabase = createClient();

      // Jangan pernah kirim poin_earned dari client — dihitung server-side oleh trigger DB
      const toUpsert = ibadahMaster
        .filter((item) => {
          const entry = draft[item.id];
          const existing = logs.find(
            (l) => l.tanggal === selectedDate && l.ibadah_id === item.id
          );
          return Boolean(entry?.is_completed || entry?.is_udzur || existing);
        })
        .map((item) => {
          const entry = draft[item.id];
          return {
            user_id: userId,
            ibadah_id: item.id,
            tanggal: selectedDate,
            is_completed: Boolean(entry?.is_completed && !entry?.is_udzur),
            is_udzur: Boolean(entry?.is_udzur && item.bisa_udzur),
            catatan: sharedNote.trim() || null,
          };
        });

      if (toUpsert.length > 0) {
        // Optimistic update agar UI langsung terasa instan
        const nowIso = new Date().toISOString();
        setLogs((prev) => {
          const next = [...prev];
          for (const item of toUpsert) {
            const idx = next.findIndex(
              (l) => l.tanggal === item.tanggal && l.ibadah_id === item.ibadah_id
            );
            const master = ibadahMaster.find((m) => m.id === item.ibadah_id);
            const optimisticPoin = item.is_completed && !item.is_udzur ? (master?.poin ?? 0) : 0;
            if (idx >= 0) {
              next[idx] = {
                ...next[idx],
                is_completed: item.is_completed,
                is_udzur: item.is_udzur,
                catatan: item.catatan,
                poin_earned: optimisticPoin,
                updated_at: nowIso,
              };
            } else {
              next.unshift({
                id: `temp-${item.ibadah_id}-${item.tanggal}`,
                user_id: userId,
                ibadah_id: item.ibadah_id,
                tanggal: item.tanggal,
                is_completed: item.is_completed,
                is_udzur: item.is_udzur,
                catatan: item.catatan,
                poin_earned: optimisticPoin,
                created_at: nowIso,
                updated_at: nowIso,
              });
            }
          }
          return next;
        });

        const { data: upsertedRows, error } = await supabase
          .from('ibadah_logs')
          .upsert(toUpsert, { onConflict: 'user_id,ibadah_id,tanggal' })
          .select(SUPABASE_COLUMNS.ibadahLog);

        if (error) {
          throw error;
        }

        if (upsertedRows) {
          const persisted = upsertedRows as IbadahLogRow[];
          setLogs((prev) => {
            const remaining = prev.filter(
              (l) =>
                !(
                  l.tanggal === selectedDate &&
                  persisted.some((p) => p.ibadah_id === l.ibadah_id)
                )
            );
            return [...persisted, ...remaining];
          });
        }
      }

      setSaveStatus('saved');
      setModalState({
        open: true,
        variant: 'success',
        title: 'Alhamdulillah!',
        message: 'Checklist ibadah harian berhasil disimpan.',
      });
    } catch (err) {
      setLogs(previousLogs);
      setSaveStatus('error');
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Menyimpan',
        message:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyimpan checklist ibadah.',
      });
    } finally {
      setSaving(false);
    }
  };

  const hasTadarusChecklistItem = ibadahMaster.some((item) =>
    item.nama_ibadah.toLowerCase().includes('tadarus')
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-[#065F46]">
            <CheckSquare className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Checklist Ibadah</h2>
          <p className="mt-1 text-xs text-slate-500">
            Isi target ibadah harianmu dengan jujur dan istiqomah
          </p>
        </div>

        {/* Pilih Tanggal */}
        <div className="mt-5">
          <label
            htmlFor="checklist-date"
            className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
          >
            Tanggal
          </label>
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              id="checklist-date"
              type="date"
              max={todayWib}
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm font-semibold text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {hasTadarusChecklistItem && poinTadarusPerHalaman > 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <span>
              Checklist <strong>Tadarus Al-Quran</strong> memberi poin konsistensi harian,
              sedangkan menu <strong>Tadarus Tracker</strong> mencatat detail surah &amp; ayat (
              +{poinTadarusPerHalaman} poin/halaman).
            </span>
          </div>
        )}

        {/* Daftar Ibadah */}
        <div className="mt-5 space-y-2.5">
          {ibadahMaster.map((item) => {
            const entry = draft[item.id] ?? {
              is_completed: false,
              is_udzur: false,
              catatan: '',
            };
            const timeCheck = validatePrayerTimeWindow({
              selectedDate,
              jamMulaiField: item.jam_mulai_field,
              prayerSchedule: schedule,
              isUdzur: false,
            });

            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-2xl border p-3.5 transition',
                  entry.is_completed
                    ? 'border-emerald-300 bg-emerald-50/70'
                    : entry.is_udzur
                    ? 'border-sky-300 bg-sky-50/70'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCompleted(item)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition',
                        entry.is_completed
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : 'border-slate-300 bg-white text-transparent'
                      )}
                    >
                      ✓
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-slate-900">
                          {item.nama_ibadah}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[10px] font-bold uppercase',
                            item.kategori === 'wajib'
                              ? 'bg-emerald-100 text-[#065F46]'
                              : 'bg-amber-100 text-amber-800'
                          )}
                        >
                          {item.kategori}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#10B981]">
                          +{item.poin} Poin
                        </span>
                        {item.jam_mulai_field && selectedDate === todayWib && !timeCheck.allowed && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <Clock className="h-3 w-3" />
                            Mulai {schedule[item.jam_mulai_field]} WIB
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {item.bisa_udzur && (
                    <button
                      type="button"
                      onClick={() => toggleUdzur(item)}
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition',
                        entry.is_udzur
                          ? 'border-sky-500 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700'
                      )}
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      <span>Udzur</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Catatan Opsional */}
        <div className="mt-5">
          <label
            htmlFor="checklist-note"
            className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
          >
            Catatan (Opsional)
          </label>
          <textarea
            id="checklist-note"
            rows={2}
            value={sharedNote}
            onChange={(e) => {
              setSharedNote(e.target.value);
              setSaveStatus('dirty');
            }}
            placeholder="Catatan tambahan..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Ringkasan Poin & Tombol Simpan */}
        <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <div>
            <p className="text-xs font-bold text-slate-700">Estimasi Poin Hari Ini:</p>
            <p className="text-[11px] text-slate-500">
              Belum termasuk kultum &amp; tadarus; final dihitung server
            </p>
          </div>
          <p className="text-2xl font-extrabold text-[#065F46]">
            {estimatedDailyPoints}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#065F46] to-[#10B981] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
        </button>

        {saveStatus !== 'idle' && (
          <p
            role="status"
            aria-live="polite"
            className={cn(
              'mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold',
              saveStatus === 'saved' && 'text-[#065F46]',
              saveStatus === 'dirty' && 'text-amber-700',
              saveStatus === 'saving' && 'text-slate-500',
              saveStatus === 'error' && 'text-rose-600'
            )}
          >
            {saveStatus === 'saved' && (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Tersimpan ke server</span>
              </>
            )}
            {saveStatus === 'dirty' && <span>Ada perubahan belum disimpan</span>}
            {saveStatus === 'saving' && <span>Menyinkronkan ke server...</span>}
            {saveStatus === 'error' && <span>Gagal menyinkronkan, silakan coba lagi</span>}
          </p>
        )}
      </div>

      <StatusModal
        open={modalState.open}
        variant={modalState.variant}
        title={modalState.title}
        message={modalState.message}
        onConfirm={() => setModalState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
