'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { BookOpen, Calendar, Save, Trash2, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { StatusModal } from '@/components/ui/Modal';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';
import type { TadarusLogRow } from '@/types/database';

const TOTAL_QURAN_PAGES = 604;

interface TadarusClientProps {
  userId: string;
  todayWib: string;
  poinPerHalaman: number;
  initialLogs: TadarusLogRow[];
}

export function TadarusClient({
  userId,
  todayWib,
  poinPerHalaman,
  initialLogs,
}: TadarusClientProps) {
  const [logs, setLogs] = useState<TadarusLogRow[]>(initialLogs);
  const [tanggal, setTanggal] = useState(todayWib);
  const [juzMulai, setJuzMulai] = useState(1);
  const [juzSelesai, setJuzSelesai] = useState(1);
  const [namaSurah, setNamaSurah] = useState('');
  const [ayatMulai, setAyatMulai] = useState(1);
  const [ayatSelesai, setAyatSelesai] = useState(20);
  const [jumlahHalaman, setJumlahHalaman] = useState(2);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const totalPages = useMemo(
    () => logs.reduce((sum, row) => sum + row.jumlah_halaman, 0),
    [logs]
  );

  const khatamPercent = Math.min(
    100,
    Math.round((totalPages / TOTAL_QURAN_PAGES) * 100)
  );
  const estimatedJuz = Math.min(30, Math.floor(totalPages / 20));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (tanggal > todayWib) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Tanggal Tidak Valid',
        message: 'Tanggal tadarus tidak boleh melebihi hari ini.',
      });
      return;
    }

    if (juzSelesai < juzMulai) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Juz Tidak Valid',
        message: 'Juz selesai harus sama atau lebih besar dari juz mulai.',
      });
      return;
    }

    setSubmitting(true);
    const tempId = `temp-tadarus-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const optimisticRow: TadarusLogRow = {
      id: tempId,
      user_id: userId,
      tanggal,
      juz_mulai: juzMulai,
      juz_selesai: juzSelesai,
      nama_surah: namaSurah.trim(),
      ayat_mulai: ayatMulai,
      ayat_selesai: ayatSelesai,
      jumlah_halaman: jumlahHalaman,
      catatan: catatan.trim() || null,
      poin_earned: jumlahHalaman * poinPerHalaman,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setLogs((prev) => [optimisticRow, ...prev]);

    try {
      const supabase = createClient();
      const { data: insertedRow, error } = await supabase
        .from('tadarus_logs')
        .insert({
          user_id: userId,
          tanggal,
          juz_mulai: juzMulai,
          juz_selesai: juzSelesai,
          nama_surah: namaSurah.trim(),
          ayat_mulai: ayatMulai,
          ayat_selesai: ayatSelesai,
          jumlah_halaman: jumlahHalaman,
          catatan: catatan.trim() || null,
        })
        .select(SUPABASE_COLUMNS.tadarusLog)
        .single();

      if (error) throw error;

      if (insertedRow) {
        setLogs((prev) =>
          prev.map((row) => (row.id === tempId ? (insertedRow as TadarusLogRow) : row))
        );
      }

      setNamaSurah('');
      setCatatan('');
      setModalState({
        open: true,
        variant: 'success',
        title: 'Alhamdulillah!',
        message: 'Catatan tadarus berhasil disimpan.',
      });
    } catch (err) {
      setLogs((prev) => prev.filter((row) => row.id !== tempId));
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Menyimpan',
        message:
          err instanceof Error ? err.message : 'Gagal mencatat progres tadarus.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const previousLogs = logs;
    setLogs((prev) => prev.filter((item) => item.id !== id));

    const supabase = createClient();
    const { error } = await supabase
      .from('tadarus_logs')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      setLogs(previousLogs);
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Menghapus',
        message: error.message,
      });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Progres Khatam 30 Juz */}
      <div className="rounded-2xl bg-gradient-to-br from-[#065F46] to-[#10B981] p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-100 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Progres Khatam 30 Juz
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">
              {totalPages} / {TOTAL_QURAN_PAGES} Halaman
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100">
              Estimasi setara ~{estimatedJuz} Juz selesai dibaca
            </p>
          </div>
          <div className="rounded-2xl bg-white/20 px-4 py-2 text-center backdrop-blur-xs">
            <p className="text-2xl font-extrabold">{khatamPercent}%</p>
            <p className="text-[10px] font-semibold uppercase">Menuju Khatam</p>
          </div>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-emerald-950/40">
          <div
            className="h-full rounded-full bg-amber-400 transition-all"
            style={{ width: `${khatamPercent}%` }}
          />
        </div>
      </div>

      {/* Form Input Tadarus */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Catat Tadarus Harian
            </h3>
            <p className="text-xs text-slate-500">
              Reward: +{poinPerHalaman} poin per halaman yang dibaca
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tadarus-tanggal"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Tanggal
            </label>
            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="tadarus-tanggal"
                type="date"
                max={todayWib}
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tadarus-surah"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Nama Surah
            </label>
            <input
              id="tadarus-surah"
              type="text"
              required
              value={namaSurah}
              onChange={(e) => setNamaSurah(e.target.value)}
              placeholder="Contoh: Al-Baqarah"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="tadarus-juz-mulai"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Juz Mulai (1–30)
            </label>
            <input
              id="tadarus-juz-mulai"
              type="number"
              min={1}
              max={30}
              required
              value={juzMulai}
              onChange={(e) => setJuzMulai(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="tadarus-juz-selesai"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Juz Selesai (1–30)
            </label>
            <input
              id="tadarus-juz-selesai"
              type="number"
              min={1}
              max={30}
              required
              value={juzSelesai}
              onChange={(e) => setJuzSelesai(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="tadarus-ayat-mulai"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Ayat Mulai
            </label>
            <input
              id="tadarus-ayat-mulai"
              type="number"
              min={1}
              required
              value={ayatMulai}
              onChange={(e) => setAyatMulai(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="tadarus-ayat-selesai"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Ayat Selesai
            </label>
            <input
              id="tadarus-ayat-selesai"
              type="number"
              min={1}
              required
              value={ayatSelesai}
              onChange={(e) => setAyatSelesai(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="tadarus-halaman"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Jumlah Halaman
            </label>
            <input
              id="tadarus-halaman"
              type="number"
              min={1}
              max={604}
              required
              value={jumlahHalaman}
              onChange={(e) => setJumlahHalaman(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-[#065F46] focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="tadarus-catatan"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Catatan (Opsional)
            </label>
            <input
              id="tadarus-catatan"
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Tadarus ba'da Subuh"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#065F46] to-[#10B981] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{submitting ? 'Menyimpan...' : 'Simpan Catatan Tadarus'}</span>
        </button>
      </form>

      {/* Riwayat Tadarus */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-base font-bold text-slate-900">
          Riwayat Bacaan ({logs.length})
        </h3>
        {logs.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            Belum ada catatan tadarus. Yuk mulai membaca Al-Quran hari ini!
          </p>
        ) : (
          <div className="space-y-2.5">
            {logs.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    {formatTanggalSingkat(row.tanggal)} &bull; Juz {row.juz_mulai}
                    {row.juz_selesai !== row.juz_mulai ? `–${row.juz_selesai}` : ''}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    Surah {row.nama_surah} (Ayat {row.ayat_mulai}–{row.ayat_selesai})
                  </p>
                  {row.catatan && (
                    <p className="mt-0.5 text-xs text-slate-600">{row.catatan}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-[#065F46]">
                    {row.jumlah_halaman} hal (+{row.poin_earned} poin)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(row.id)}
                    aria-label="Hapus catatan tadarus"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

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
