'use client';

import { useState, type FormEvent } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_COLUMNS } from '@/lib/supabase/columns';
import { StatusModal } from '@/components/ui/Modal';
import { formatTanggalSingkat } from '@/lib/utils/date-wib';
import type { KelasRow, PengumumanRow, PengumumanTargetRole } from '@/types/database';

interface AdminPengumumanClientProps {
  userId: string;
  initialItems: PengumumanRow[];
  classes: KelasRow[];
}

export function AdminPengumumanClient({
  userId,
  initialItems,
  classes,
}: AdminPengumumanClientProps) {
  const [items, setItems] = useState<PengumumanRow[]>(initialItems);
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [targetRole, setTargetRole] = useState<PengumumanTargetRole>('semua');
  const [kelasId, setKelasId] = useState('');
  const [tayangMulai, setTayangMulai] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [submitting, setSubmitting] = useState(false);

  const [modalState, setModalState] = useState<{
    open: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({ open: false, variant: 'success', title: '', message: '' });

  const kelasNameMap = new Map(classes.map((k) => [k.id, k.nama_kelas]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (targetRole === 'kelas' && !kelasId) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Pilih Kelas',
        message: 'Pilih kelas tujuan terlebih dahulu.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('pengumuman')
        .insert({
          judul: judul.trim(),
          isi: isi.trim(),
          target_role: targetRole,
          kelas_id: targetRole === 'kelas' ? kelasId : null,
          tayang_mulai: new Date(tayangMulai).toISOString(),
          is_active: true,
          created_by: userId,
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
        title: 'Pengumuman Dikirim!',
        message: 'Pengumuman berhasil disimpan dan dijadwalkan.',
      });
    } catch (err) {
      setModalState({
        open: true,
        variant: 'error',
        title: 'Gagal Mengirim',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from('pengumuman').delete().eq('id', id);
    if (!error) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
      >
        <div className="mb-4 flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#D97706]" />
          <h2 className="text-base font-extrabold text-slate-900">Buat Pengumuman</h2>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Judul Pengumuman
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Info Awal Ramadhan"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Isi Pesan
            </label>
            <textarea
              rows={4}
              required
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis pesan singkat dan jelas..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Jenis Tujuan
            </label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as PengumumanTargetRole)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            >
              <option value="semua">Seluruh Sekolah (Broadcast)</option>
              <option value="siswa">Seluruh Siswa</option>
              <option value="walikelas">Seluruh Wali Kelas</option>
              <option value="kelas">Satu Kelas Tertentu</option>
            </select>
          </div>

          {targetRole === 'kelas' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Pilih Kelas
              </label>
              <select
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              >
                <option value="">-- Pilih Kelas --</option>
                {classes.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama_kelas}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Tayang Mulai
            </label>
            <input
              type="datetime-local"
              required
              value={tayangMulai}
              onChange={(e) => setTayangMulai(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D97706] to-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:brightness-105 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Mengirim...' : 'Kirim Pengumuman'}</span>
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
        <h3 className="mb-3 text-base font-bold text-slate-900">
          Riwayat Terkirim ({items.length})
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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">
                      {item.target_role === 'kelas'
                        ? `Kelas ${kelasNameMap.get(item.kelas_id ?? '') ?? ''}`
                        : item.target_role}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Tayang: {formatTanggalSingkat(item.tayang_mulai.slice(0, 10))}
                    </span>
                  </div>
                  <h4 className="mt-1 text-sm font-bold text-slate-900">{item.judul}</h4>
                  <p className="mt-1 whitespace-pre-line text-xs text-slate-600">
                    {item.isi}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label="Hapus pengumuman"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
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
