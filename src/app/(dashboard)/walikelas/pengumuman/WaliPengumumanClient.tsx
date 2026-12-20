'use client';

import { useState, type FormEvent } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { StatusModal } from '@/components/ui/Modal';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';
import type { KelasRow, PengumumanRow } from '@/types/database';

interface WaliPengumumanClientProps {
  userId: string;
  activeClass: KelasRow | null;
  initialAnnouncements: PengumumanRow[];
}

export function WaliPengumumanClient({
  userId,
  activeClass,
  initialAnnouncements,
}: WaliPengumumanClientProps) {
  const [items, setItems] = useState<PengumumanRow[]>(initialAnnouncements);
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('pengumuman')
        .insert({
          judul: judul.trim(),
          isi: isi.trim(),
          target_role: 'kelas',
          kelas_id: activeClass.id,
          created_by: userId,
          is_active: true,
        })
        .select(SUPABASE_COLUMNS.pengumuman)
        .single();

      if (error) throw error;

      setItems((prev) => [data as PengumumanRow, ...prev]);
      setJudul('');
      setIsi('');
      setModalState({
        open: true,
        variant: 'success',
        title: 'Pengumuman Terkirim!',
        message: `Pengumuman untuk kelas ${activeClass.nama_kelas} berhasil diterbitkan.`,
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Mengirim',
        message: err instanceof Error ? err.message : 'Gagal menerbitkan pengumuman.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('pengumuman')
      .delete()
      .eq('id', id)
      .eq('created_by', userId);
    if (!error) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  if (!activeClass) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
        Kelas binaan Anda belum diatur oleh Administrator.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#D97706]" />
          <h2 className="text-base font-extrabold text-slate-900">
            Broadcast Kelas {activeClass.nama_kelas}
          </h2>
        </div>

        <div className="space-y-3.5">
          <div>
            <label
              htmlFor="wali-judul"
              className="mb-1 block text-xs font-bold text-slate-600"
            >
              Judul Pengumuman
            </label>
            <input
              id="wali-judul"
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Pengingat Pengumpulan Jurnal"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="wali-isi"
              className="mb-1 block text-xs font-bold text-slate-600"
            >
              Isi Pesan
            </label>
            <textarea
              id="wali-isi"
              rows={4}
              required
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis pesan untuk siswa kelas Anda..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#10B981] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D97706] to-orange-600 px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-105 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Mengirim...' : 'Kirim ke Kelas'}</span>
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
        <h3 className="mb-3 text-base font-bold text-slate-900">
          Riwayat Pengumuman Kelas
        </h3>
        {items.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
            Belum ada pengumuman terkirim.
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div>
                  <p className="text-xs text-slate-400">
                    {formatTanggalSingkat(item.tayang_mulai.slice(0, 10))}
                  </p>
                  <h4 className="text-sm font-bold text-slate-900">{item.judul}</h4>
                  <p className="mt-1 whitespace-pre-line text-xs text-slate-600">
                    {item.isi}
                  </p>
                </div>
                {item.created_by === userId && (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Hapus pengumuman"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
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
