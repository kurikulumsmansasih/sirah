'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Mic,
  Calendar,
  Star,
  Save,
  ImagePlus,
  Eye,
  Pencil,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { compressImageToWebp } from '@/lib/image/compress-webp';
import { Modal, StatusModal } from '@/components/ui/Modal';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';
import { cn } from '@/lib/utils/cn';
import type { KultumLogRow, KultumStatus } from '@/types/database';

interface KultumClientProps {
  userId: string;
  todayWib: string;
  poinKultum: number;
  initialLogs: KultumLogRow[];
}

const STATUS_BADGE: Record<KultumStatus, { label: string; className: string }> = {
  menunggu: {
    label: 'Menunggu Verifikasi',
    className: 'bg-amber-100 text-amber-800',
  },
  disetujui: {
    label: 'Disetujui',
    className: 'bg-emerald-100 text-[#065F46]',
  },
  revisi: {
    label: 'Perlu Revisi',
    className: 'bg-rose-100 text-rose-700',
  },
};

export function KultumClient({
  userId,
  todayWib,
  poinKultum,
  initialLogs,
}: KultumClientProps) {
  const [logs, setLogs] = useState<KultumLogRow[]>(initialLogs);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState(todayWib);
  const [penceramah, setPenceramah] = useState('');
  const [judul, setJudul] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [ringkasan, setRingkasan] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileInfo, setFileInfo] = useState<string | null>(null);
  const [existingFotoPath, setExistingFotoPath] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const resetForm = () => {
    setEditingId(null);
    setTanggal(todayWib);
    setPenceramah('');
    setJudul('');
    setLokasi('');
    setRingkasan('');
    setSelectedFile(null);
    setFileInfo(null);
    setExistingFotoPath(null);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'File Tidak Valid',
        message: 'Pilih file gambar (JPG, PNG, atau WebP).',
      });
      return;
    }
    setSelectedFile(file);
    const sizeKb = Math.round(file.size / 1024);
    setFileInfo(`${file.name} (${sizeKb} KB — akan dikompresi ke WebP < 300 KB)`);
  };

  const handleEdit = (item: KultumLogRow) => {
    setEditingId(item.id);
    setTanggal(item.tanggal);
    setPenceramah(item.penceramah);
    setJudul(item.judul);
    setLokasi(item.lokasi);
    setRingkasan(item.ringkasan);
    setExistingFotoPath(item.foto_path);
    setSelectedFile(null);
    setFileInfo(item.foto_path ? 'Foto bukti tersimpan (pilih baru jika ingin mengganti)' : null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewPhoto = async (path: string) => {
    try {
      const res = await fetch('/api/kultum/signed-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path }),
      });
      const data = (await res.json()) as { signedUrl?: string; error?: string };
      if (!res.ok || !data.signedUrl) {
        throw new Error(data.error ?? 'Gagal memuat foto bukti.');
      }
      setPreviewUrl(data.signedUrl);
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Membuka Foto',
        message: err instanceof Error ? err.message : 'Foto bukti tidak dapat dibuka.',
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (tanggal > todayWib) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Tanggal Tidak Valid',
        message: 'Tanggal kultum tidak boleh melebihi hari ini.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      let fotoPath = existingFotoPath;

      if (selectedFile) {
        const compressed = await compressImageToWebp(selectedFile, {
          maxBytes: 300 * 1024,
          maxDimension: 1000,
        });
        const storagePath = `${userId}/${compressed.fileName}`;
        const { error: uploadError } = await supabase.storage
          .from('kultum-bukti')
          .upload(storagePath, compressed.blob, {
            contentType: compressed.mimeType,
            cacheControl: '31536000',
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Upload foto gagal: ${uploadError.message}`);
        }
        fotoPath = storagePath;
      }

      if (editingId) {
        const { error } = await supabase
          .from('kultum_logs')
          .update({
            tanggal,
            penceramah: penceramah.trim(),
            judul: judul.trim(),
            lokasi: lokasi.trim(),
            ringkasan: ringkasan.trim(),
            foto_path: fotoPath,
          })
          .eq('id', editingId)
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('kultum_logs').insert({
          user_id: userId,
          tanggal,
          penceramah: penceramah.trim(),
          judul: judul.trim(),
          lokasi: lokasi.trim(),
          ringkasan: ringkasan.trim(),
          foto_path: fotoPath,
        });

        if (error) throw error;
      }

      const { data: refreshed } = await supabase
        .from('kultum_logs')
        .select(SUPABASE_COLUMNS.kultumLog)
        .eq('user_id', userId)
        .order('tanggal', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100);

      if (refreshed) {
        setLogs(refreshed as KultumLogRow[]);
      }

      resetForm();
      setModalState({
        open: true,
        variant: 'success',
        title: 'Alhamdulillah!',
        message: 'Jurnal kultum berhasil disimpan dan siap diperiksa wali kelas.',
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Menyimpan',
        message:
          err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan jurnal.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Form Jurnal Kultum */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? 'Perbaiki Jurnal Kultum' : 'Tulis Jurnal Kultum'}
              </h2>
              <p className="text-xs text-slate-500">
                Catat hikmah dan inti materi kajian Ramadhan
              </p>
            </div>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="kultum-tanggal"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Tanggal
            </label>
            <div className="relative flex items-center">
              <Calendar className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="kultum-tanggal"
                type="date"
                max={todayWib}
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm font-medium text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="kultum-penceramah"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Nama Penceramah
            </label>
            <input
              id="kultum-penceramah"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={penceramah}
              onChange={(e) => setPenceramah(e.target.value)}
              placeholder="Contoh: Ust. Ahmad Fauzi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="kultum-judul"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Judul / Topik
            </label>
            <input
              id="kultum-judul"
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Keutamaan Puasa Ramadhan"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="kultum-lokasi"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Nama Masjid / Lokasi / Link Kajian
            </label>
            <input
              id="kultum-lokasi"
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Contoh: Masjid Al-Ikhlas / Musholla / YouTube Kajian"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="kultum-ringkasan"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Ringkasan Materi
            </label>
            <textarea
              id="kultum-ringkasan"
              rows={4}
              required
              minLength={10}
              maxLength={2000}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              placeholder="Tuliskan poin-poin penting ceramah..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Upload Foto Bukti dengan graceful fallback galeri */}
          <div>
            <label
              htmlFor="kultum-foto"
              className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase"
            >
              Foto Bukti Kegiatan (Opsional)
            </label>
            <label
              htmlFor="kultum-foto"
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 transition hover:border-[#10B981] hover:bg-emerald-50/40"
            >
              <ImagePlus className="h-5 w-5 shrink-0 text-[#065F46]" />
              <span className="truncate">
                {fileInfo ??
                  'Pilih foto dari galeri atau kamera (otomatis dikompresi WebP < 300 KB)'}
              </span>
              <input
                id="kultum-foto"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800">
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-4 w-4 text-[#D97706]" />
              Reward Jurnal Kultum:
            </span>
            <span className="text-sm text-[#065F46]">+{poinKultum} Poin</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#065F46] to-[#10B981] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Jurnal'}</span>
          </button>
        </div>
      </form>

      {/* Riwayat Jurnal Kultum */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-base font-bold text-slate-900">
          Riwayat Jurnal Kultum ({logs.length})
        </h3>

        {logs.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            Belum ada jurnal kultum yang dicatat.
          </p>
        ) : (
          <div className="space-y-3">
            {logs.map((item) => {
              const badge = STATUS_BADGE[item.status] ?? STATUS_BADGE.menunggu;
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {formatTanggalSingkat(item.tanggal)} &bull; {item.lokasi}
                      </p>
                      <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                        {item.judul}
                      </h4>
                      <p className="text-xs text-slate-600">
                        Penceramah: <span className="font-semibold">{item.penceramah}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                          badge.className
                        )}
                      >
                        {item.status === 'disetujui' && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {item.status === 'menunggu' && <Clock className="h-3 w-3" />}
                        {item.status === 'revisi' && (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {badge.label}
                      </span>
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-bold text-[#065F46]">
                        +{item.poin_earned}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                    {item.ringkasan}
                  </p>

                  {item.catatan_walikelas && (
                    <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <strong>Catatan Wali Kelas:</strong> {item.catatan_walikelas}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {item.foto_path && (
                      <button
                        type="button"
                        onClick={() => handleViewPhoto(item.foto_path!)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#065F46]" />
                        <span>Lihat Foto Bukti</span>
                      </button>
                    )}

                    {item.status !== 'disetujui' && (
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-[#065F46] hover:bg-emerald-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{item.status === 'revisi' ? 'Perbaiki Jurnal' : 'Edit'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Preview Foto Signed URL */}
      <Modal
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title="Foto Bukti Kultum"
        maxWidthClass="max-w-lg"
      >
        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Foto bukti kultum"
            loading="lazy"
            decoding="async"
            className="max-h-[70dvh] w-full rounded-xl object-contain"
          />
        )}
      </Modal>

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
