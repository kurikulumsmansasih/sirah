'use client';

import { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  RotateCcw,
  Eye,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { Modal, StatusModal } from '@/components/ui/Modal';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';
import { cn } from '@/lib/utils/cn';
import type { KultumLogRow, KultumStatus } from '@/types/database';

interface VerifikasiClientProps {
  verifierId: string;
  className: string;
  initialKultums: KultumLogRow[];
  studentMap: Record<string, { nama_lengkap: string; nis_nip: string }>;
}

export function VerifikasiClient({
  verifierId,
  className,
  initialKultums,
  studentMap,
}: VerifikasiClientProps) {
  const [kultums, setKultums] = useState<KultumLogRow[]>(initialKultums);
  const [statusFilter, setStatusFilter] = useState<'semua' | KultumStatus>('semua');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const filtered = useMemo(() => {
    if (statusFilter === 'semua') return kultums;
    return kultums.filter((k) => k.status === statusFilter);
  }, [kultums, statusFilter]);

  const handleOpenPhoto = async (path: string) => {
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
        message: err instanceof Error ? err.message : 'Foto bukti tidak tersedia.',
      });
    }
  };

  const handleVerify = async (item: KultumLogRow, targetStatus: 'disetujui' | 'revisi') => {
    const note = (noteById[item.id] ?? item.catatan_walikelas ?? '').trim();
    if (targetStatus === 'revisi' && !note) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Catatan Wajib Diisi',
        message: 'Tuliskan catatan perbaikan sebelum meminta revisi kepada siswa.',
      });
      return;
    }

    setProcessingId(item.id);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('kultum_logs')
        .update({
          status: targetStatus,
          catatan_walikelas: note || null,
          verified_by: verifierId,
          verified_at: new Date().toISOString(),
        })
        .eq('id', item.id)
        .select(SUPABASE_COLUMNS.kultumLog)
        .single();

      if (error) throw error;

      setKultums((prev) =>
        prev.map((row) => (row.id === item.id ? (data as KultumLogRow) : row))
      );
      setModalState({
        open: true,
        variant: 'success',
        title: targetStatus === 'disetujui' ? 'Jurnal Disetujui' : 'Permintaan Revisi Dikirim',
        message:
          targetStatus === 'disetujui'
            ? 'Jurnal kultum siswa berhasil diverifikasi dan disetujui.'
            : 'Status jurnal diubah menjadi revisi dengan catatan Anda.',
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Memverifikasi',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan saat verifikasi.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Verifikasi Jurnal Kultum ({className})
              </h2>
              <p className="text-xs text-slate-500">
                Tinjau ringkasan ceramah &amp; foto bukti siswa kelas binaan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['semua', 'menunggu', 'disetujui', 'revisi'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition',
                  statusFilter === tab
                    ? 'bg-[#065F46] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {filtered.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
              Tidak ada jurnal kultum untuk filter ini.
            </p>
          ) : (
            filtered.map((item) => {
              const student = studentMap[item.user_id];
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#065F46]">
                        {student?.nama_lengkap ?? 'Siswa'} ({student?.nis_nip ?? '-'})
                      </p>
                      <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">
                        {item.judul}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {formatTanggalSingkat(item.tanggal)} &bull; {item.penceramah} &bull;{' '}
                        {item.lokasi}
                      </p>
                    </div>

                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                        item.status === 'disetujui' && 'bg-emerald-100 text-[#065F46]',
                        item.status === 'menunggu' && 'bg-amber-100 text-amber-800',
                        item.status === 'revisi' && 'bg-rose-100 text-rose-700'
                      )}
                    >
                      {item.status === 'disetujui' && <CheckCircle2 className="h-3 w-3" />}
                      {item.status === 'menunggu' && <Clock className="h-3 w-3" />}
                      {item.status === 'revisi' && <AlertTriangle className="h-3 w-3" />}
                      {item.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="mt-2.5 whitespace-pre-line rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-700">
                    {item.ringkasan}
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={noteById[item.id] ?? item.catatan_walikelas ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Catatan wali kelas (wajib diisi jika meminta revisi)..."
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 sm:col-span-6 focus:border-[#10B981] focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center gap-2 sm:col-span-6 sm:justify-end">
                      {item.foto_path && (
                        <button
                          type="button"
                          onClick={() => handleOpenPhoto(item.foto_path!)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#065F46]" />
                          <span>Foto Bukti</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => handleVerify(item, 'revisi')}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-60"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Revisi</span>
                      </button>

                      <button
                        type="button"
                        disabled={processingId === item.id}
                        onClick={() => handleVerify(item, 'disetujui')}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#10B981] px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Setujui</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      <Modal
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title="Foto Bukti Kultum Siswa"
        maxWidthClass="max-w-lg"
      >
        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Foto bukti kultum siswa"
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
